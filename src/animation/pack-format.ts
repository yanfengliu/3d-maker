import { gunzipSync, strFromU8 } from 'three/addons/libs/fflate.module.js';

export const MOTION_PACK_MAGIC = 'FMBP';
export const MOTION_QUANT_SCALE = 10000;

export interface MotionClipHeader {
  readonly name: string;
  readonly duration: number;
  readonly frames: number;
  readonly tracks: readonly string[];
  readonly byteOffset: number;
  readonly byteLength: number;
}

export interface MotionPack {
  readonly headers: readonly MotionClipHeader[];
  readonly payload: Uint8Array;
}

export interface DecodedMotion {
  readonly name: string;
  readonly times: number[];
  readonly hips: number[];
  readonly tracks: Record<string, number[]>;
}

const FORBIDDEN_TRACK_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Parse a binary FMBP humanoid motion pack header without decoding individual clips. */
export function parseMotionPack(input: ArrayBuffer | Uint8Array): MotionPack {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.byteLength < 8) throw new Error('Invalid motion pack: truncated header.');
  const magic = String.fromCharCode(bytes[0] ?? 0, bytes[1] ?? 0, bytes[2] ?? 0, bytes[3] ?? 0);
  if (magic !== MOTION_PACK_MAGIC) throw new Error(`Invalid motion pack magic: ${magic}`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const manifestLen = view.getUint32(4, true);
  const payloadStart = 8 + manifestLen;
  if (payloadStart > bytes.byteLength) throw new Error('Invalid motion pack: truncated manifest.');
  const rawManifest: unknown = JSON.parse(strFromU8(bytes.subarray(8, payloadStart)));
  if (!Array.isArray(rawManifest)) throw new Error('Invalid motion pack: manifest must be an array.');
  const payload = bytes.subarray(payloadStart);
  const headers: MotionClipHeader[] = [];
  for (const item of rawManifest) {
    if (!item || typeof item !== 'object') throw new Error('Invalid motion pack entry.');
    const rec = item as Record<string, unknown>;
    const name = rec.name;
    const duration = rec.duration;
    const frames = rec.frames;
    const tracks = rec.tracks;
    const byteOffset = rec.byteOffset;
    const byteLength = rec.byteLength;
    if (
      typeof name !== 'string' || name.length === 0 ||
      typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0 ||
      typeof frames !== 'number' || !Number.isInteger(frames) || frames < 2 ||
      !Array.isArray(tracks) || tracks.length === 0 ||
      !tracks.every((t): t is string => typeof t === 'string' && t.length > 0 && !FORBIDDEN_TRACK_KEYS.has(t)) ||
      typeof byteOffset !== 'number' || !Number.isInteger(byteOffset) || byteOffset < 0 ||
      typeof byteLength !== 'number' || !Number.isInteger(byteLength) || byteLength <= 0 ||
      byteOffset + byteLength > payload.byteLength
    ) {
      throw new Error('Invalid motion pack clip header.');
    }
    headers.push({ name, duration, frames, tracks, byteOffset, byteLength });
  }
  return { headers, payload };
}

/** Decode one clip from a parsed FMBP binary motion pack (byte-split delta-encoded Int16 @ 1e-4). */
export function decodeClipFromPack(pack: MotionPack, index: number): DecodedMotion {
  const header = pack.headers[index];
  if (!header) throw new Error(`Motion pack clip index out of range: ${String(index)}`);
  const compressed = pack.payload.subarray(header.byteOffset, header.byteOffset + header.byteLength);
  const split = gunzipSync(compressed);
  const frames = header.frames;
  const expectedChannels = 1 + 3 + header.tracks.length * 4;
  const expectedInts = expectedChannels * frames;
  if (split.byteLength !== expectedInts * 2) {
    throw new Error(`Corrupt motion clip payload for ${header.name}: unexpected byte length.`);
  }

  const invScale = 1 / MOTION_QUANT_SCALE;
  let off = 0;

  const readDelta = (): number => {
    const lo = split[off] ?? 0;
    const hi = split[expectedInts + off] ?? 0;
    off++;
    return ((hi << 24) >> 16) | lo;
  };

  const times = new Array<number>(frames);
  let prev = 0;
  for (let i = 0; i < frames; i++) {
    prev += readDelta();
    times[i] = prev * invScale;
  }

  const hips = new Array<number>(frames * 3);
  for (let c = 0; c < 3; c++) {
    prev = 0;
    for (let i = 0; i < frames; i++) {
      prev += readDelta();
      hips[i * 3 + c] = prev * invScale;
    }
  }

  const tracks = Object.create(null) as Record<string, number[]>;
  for (const trackName of header.tracks) {
    const values = new Array<number>(frames * 4);
    for (let c = 0; c < 4; c++) {
      prev = 0;
      for (let i = 0; i < frames; i++) {
        prev += readDelta();
        values[i * 4 + c] = prev * invScale;
      }
    }
    tracks[trackName] = values;
  }

  return { name: header.name, times, hips, tracks };
}

/** Decode a base64-encoded FMBP pack (used by the single-file synchronous studio-sdk.js bundle). */
export function decodeMotionPackBase64(b64: string): MotionPack {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return parseMotionPack(bytes);
}
