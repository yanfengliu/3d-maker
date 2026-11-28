import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';
import { MOTION_PACK_MAGIC, MOTION_QUANT_SCALE, type MotionClipHeader } from './pack-format.ts';

const VIRTUAL_ID = 'virtual:humanoid-motions-pack';
const RESOLVED_VIRTUAL_ID = '\0' + VIRTUAL_ID;
const ASSET_PATH = 'motions/humanoid-motions.bin';

interface RawClipJson {
  name: string;
  times: number[];
  hips: number[];
  tracks: Record<string, number[]>;
}

let cachedPack: Uint8Array | null = null;

function encodeClipPayload(raw: RawClipJson, sourceName: string): Uint8Array {
  const trackNames = Object.keys(raw.tracks);
  const frames = raw.times.length;
  if (frames < 2 || !trackNames.length) throw new Error(`Invalid frame/track count in ${sourceName}`);
  if (raw.hips.length !== frames * 3) throw new Error(`Invalid hips length in ${sourceName}`);
  const channels = 1 + 3 + trackNames.length * 4;
  const totalInts = channels * frames;
  const split = Buffer.allocUnsafe(totalInts * 2);
  let off = 0;

  const writeChannel = (arr: readonly number[], stride: number, offset: number) => {
    let prev = 0;
    for (let i = 0; i < frames; i++) {
      const value = arr[i * stride + offset];
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(`Non-finite motion keyframe value in ${sourceName}`);
      }
      const q = Math.round(value * MOTION_QUANT_SCALE);
      if (Math.abs(q / MOTION_QUANT_SCALE - value) > 1e-6) {
        throw new Error(`Motion quantization precision mismatch in ${sourceName}`);
      }
      const delta = q - prev;
      if (delta < -32768 || delta > 32767) {
        throw new Error(`Motion Int16 delta overflow (${String(delta)}) in ${sourceName}`);
      }
      split[off] = delta & 0xff;
      split[totalInts + off] = (delta >> 8) & 0xff;
      off++;
      prev = q;
    }
  };

  writeChannel(raw.times, 1, 0);
  for (let c = 0; c < 3; c++) writeChannel(raw.hips, 3, c);
  for (const trackName of trackNames) {
    const vals = raw.tracks[trackName];
    if (!vals || vals.length !== frames * 4) throw new Error(`Invalid track ${trackName} length in ${sourceName}`);
    for (let c = 0; c < 4; c++) writeChannel(vals, 4, c);
  }
  return gzipSync(split, { level: 9 });
}

/** Build the compact FMBP binary humanoid motion pack from source `src/animation/motions/*.clip.gz`. */
export function buildHumanoidMotionPackBytes(): Uint8Array {
  if (cachedPack) return cachedPack;
  const motionsDir = join(dirname(fileURLToPath(import.meta.url)), 'motions');
  const files = readdirSync(motionsDir)
    .filter(name => name.endsWith('.clip.gz'))
    .sort();
  if (!files.length) throw new Error('No .clip.gz files found in src/animation/motions');

  const headers: MotionClipHeader[] = [];
  const blobs: Uint8Array[] = [];
  let byteOffset = 0;

  for (const file of files) {
    const raw = JSON.parse(gunzipSync(readFileSync(join(motionsDir, file))).toString('utf8')) as RawClipJson;
    const trackNames = Object.keys(raw.tracks);
    const frames = raw.times.length;
    const duration = raw.times[frames - 1] ?? 0;
    const blob = encodeClipPayload(raw, file);
    headers.push({
      name: raw.name,
      duration,
      frames,
      tracks: trackNames,
      byteOffset,
      byteLength: blob.byteLength,
    });
    blobs.push(blob);
    byteOffset += blob.byteLength;
  }

  const manifestBytes = Buffer.from(JSON.stringify(headers), 'utf8');
  const headerBuf = Buffer.allocUnsafe(8);
  headerBuf.write(MOTION_PACK_MAGIC, 0, 'ascii');
  headerBuf.writeUInt32LE(manifestBytes.byteLength, 4);
  cachedPack = Buffer.concat([headerBuf, manifestBytes, ...blobs]);
  return cachedPack;
}

/** Vite plugin serving and emitting `motions/humanoid-motions.bin` and the inline virtual pack for the single-file SDK. */
export function humanoidMotionPack(options: { emitAsset?: boolean } = {}): Plugin {
  const emitAsset = options.emitAsset !== false;
  return {
    name: 'form-foundry-humanoid-motion-pack',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return null;
      const bytes = buildHumanoidMotionPackBytes();
      const b64 = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
      return `export default ${JSON.stringify(b64)};\n`;
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = request.url?.split('?')[0] ?? '';
        if (!pathname.endsWith('/' + ASSET_PATH) || (request.method !== 'GET' && request.method !== 'HEAD')) {
          next();
          return;
        }
        const bytes = buildHumanoidMotionPackBytes();
        response.setHeader('Content-Type', 'application/octet-stream');
        response.setHeader('Content-Length', String(bytes.byteLength));
        response.end(request.method === 'HEAD' ? undefined : bytes);
      });
    },
    generateBundle() {
      if (!emitAsset) return;
      this.emitFile({ type: 'asset', fileName: ASSET_PATH, source: buildHumanoidMotionPackBytes() });
    },
  };
}
