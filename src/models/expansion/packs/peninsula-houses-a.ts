import type * as T from 'three';
import { group } from '../../parts';
import type { Finish } from '../../parts';
import {
  doorSwingClip,
  frontEntryDoor,
  gabledRoof,
  garageDoor,
  hbox,
  hcyl,
  hippedRoof,
  houseMat,
  shadeCol,
  wallWindow,
} from './peninsula-houses-kit';

export function buildCaliforniaRanch(root: T.Group, p: Finish, detail: boolean): void {
  const wall = houseMat('Ranch stucco', p.primary.color, 0.90);
  const shutter = houseMat('Ranch shutter', p.accent.color, 0.86);
  const trim = houseMat('Crisp fascia', '#f2eee6', 0.86);
  const roof = houseMat('Charcoal shingle', '#554d48', 0.91);
  const plinth = houseMat('Concrete foundation', '#8b8882', 0.92);
  const brick = houseMat('Brick chimney', '#8f503f', 0.92);
  const glass = houseMat('Window glass', '#2e4459', 0.28, 0.12);
  const doorCol = houseMat('Garage panel', shadeCol(p.primary.color, 0.93), 0.85);
  const brass = houseMat('Porch brass', '#c4a462', 0.42, 0.52);
  const g = group(root, 'CaliforniaRanch');

  // Crisp concrete foundation plinth + water-table ledge & single-story stucco body.
  hbox(g, p, [0, 0.08, 0], [4.16, 0.16, 2.74], plinth);
  hbox(g, p, [0, 0.84, -0.06], [4.08, 1.38, 2.54], wall);
  hbox(g, p, [0, 0.175, -0.06], [4.14, 0.045, 2.60], trim);

  // Recessed covered front porch tucked cleanly under the overhanging hipped eaves.
  hbox(g, p, [-0.06, 0.08, 1.38], [1.06, 0.16, 0.34], plinth);
  hbox(g, p, [-0.06, 0.04, 1.62], [0.84, 0.08, 0.20], plinth);
  for (const px of [-0.50, 0.38]) {
    hbox(g, p, [px, 0.84, 1.45], [0.095, 1.38, 0.095], trim);
  }
  hbox(g, p, [-0.06, 1.50, 1.36], [1.14, 0.09, 0.32], trim);
  frontEntryDoor(g, p, [-0.06, 0.74, 1.21], 0.48, 1.04, shutter, trim, glass, brass, detail);

  // Left picture window with decorative shutters + attached right 2-car garage.
  wallWindow(g, p, [-1.32, 0.90, 1.21], 0.92, 0.66, '+z', trim, glass, shutter, detail);
  garageDoor(g, p, [1.26, 0.75, 1.21], 1.26, 1.06, doorCol, trim, glass, detail);

  // Full 360-degree side and rear windows so every elevation holds up cleanly.
  wallWindow(g, p, [-1.24, 0.90, -1.33], 0.86, 0.64, '-z', trim, glass, shutter, detail);
  wallWindow(g, p, [0.08, 0.90, -1.33], 0.96, 0.66, '-z', trim, glass, undefined, detail);
  wallWindow(g, p, [1.32, 0.90, -1.33], 0.72, 0.62, '-z', trim, glass, shutter, detail);
  wallWindow(g, p, [-2.04, 0.90, -0.06], 0.74, 0.62, '-x', trim, glass, shutter, detail);
  wallWindow(g, p, [2.04, 0.90, -0.06], 0.72, 0.62, '+x', trim, glass, undefined, detail);

  // Broad California hipped roof with crisp fascia eaves.
  hippedRoof(g, p, 1.56, 4.46, 3.06, 1.76, 0.76, roof, trim, detail);

  // Detachable masonry brick chimney with terracotta flue pot.
  const chimney = group(g, 'BrickChimney', [-1.32, 1.84, -0.66]);
  hbox(chimney, p, [0, 0.24, 0], [0.36, 0.66, 0.36], brick);
  hbox(chimney, p, [0, 0.58, 0], [0.42, 0.065, 0.42], trim);
  hcyl(chimney, p, [0, 0.66, 0], 0.085, 0.095, 0.12, brick, 10);

  if (detail) {
    for (const sx of [0.54, 1.96]) {
      hbox(g, p, [sx, 1.12, 1.24], [0.065, 0.14, 0.07], brass);
    }
  }
  root.animations = [doorSwingClip(44, 2.8)];
}

export function buildCraftsmanBungalow(root: T.Group, p: Finish, detail: boolean): void {
  const wall = houseMat('Craftsman clapboard', p.primary.color, 0.90);
  const accent = houseMat('Craftsman timber', p.accent.color, 0.87);
  const trim = houseMat('Cream trim', '#f3efe6', 0.86);
  const roof = houseMat('Cedar shingle', '#5c4d43', 0.92);
  const stone = houseMat('River stone', '#7c7770', 0.93);
  const glass = houseMat('Window glass', '#2c4257', 0.28, 0.12);
  const brass = houseMat('Craftsman lantern', '#bd9a58', 0.42, 0.52);
  const g = group(root, 'CraftsmanBungalow');

  // Stone foundation plinth + main Craftsman house volume (3.36 x 2.66 m).
  hbox(g, p, [0, 0.11, -0.14], [3.44, 0.22, 2.74], stone);
  hbox(g, p, [0, 0.94, -0.14], [3.34, 1.48, 2.64], wall);
  // Wide Craftsman vertical corner boards + optional horizontal clapboard ribs.
  for (const sx of [-1.66, 1.66]) {
    for (const sz of [-1.45, 1.17]) {
      hbox(g, p, [sx, 0.94, sz], [0.10, 1.48, 0.10], trim);
    }
  }
  if (detail) {
    for (let k = 0; k < 4; k++) {
      hbox(g, p, [0, 0.42 + k * 0.30, -0.14], [3.356, 0.022, 2.60], wall);
    }
  }

  // Deep front Craftsman porch (z in [1.18, 1.88]) with stone piers, tapered columns & steps.
  hbox(g, p, [0, 0.11, 1.54], [3.26, 0.22, 0.74], stone);
  hbox(g, p, [-0.56, 0.06, 2.02], [0.84, 0.12, 0.26], stone);
  for (const px of [-1.48, -0.10, 1.48]) {
    hbox(g, p, [px, 0.48, 1.80], [0.24, 0.56, 0.24], stone);
    hbox(g, p, [px, 0.78, 1.80], [0.28, 0.055, 0.28], trim);
    hbox(g, p, [px, 1.24, 1.80], [0.12, 0.88, 0.12], trim);
  }
  // Porch guard railing between right piers.
  hbox(g, p, [0.69, 0.66, 1.80], [1.38, 0.06, 0.07], trim);
  hbox(g, p, [0.69, 0.30, 1.80], [1.38, 0.05, 0.06], trim);
  if (detail) {
    for (let i = 0; i < 6; i++) {
      hbox(g, p, [0.10 + i * 0.23, 0.48, 1.80], [0.032, 0.34, 0.032], trim);
    }
  }

  // Rigged recessed front Craftsman entry door + divided-light windows on all 4 facades.
  frontEntryDoor(g, p, [-0.56, 0.76, 1.18], 0.50, 1.08, accent, trim, glass, brass, detail);
  wallWindow(g, p, [0.68, 0.98, 1.18], 1.08, 0.68, '+z', trim, glass, undefined, detail);
  wallWindow(g, p, [-0.82, 0.98, -1.46], 0.86, 0.66, '-z', trim, glass, accent, detail);
  wallWindow(g, p, [0.82, 0.98, -1.46], 0.86, 0.66, '-z', trim, glass, accent, detail);
  wallWindow(g, p, [-1.67, 0.98, -0.14], 0.88, 0.66, '-x', trim, glass, undefined, detail);
  wallWindow(g, p, [1.67, 0.98, -0.14], 0.88, 0.66, '+x', trim, glass, undefined, detail);

  // Broad side-gable main roof + forward front-gabled porch roof with attic louver!
  gabledRoof(g, p, [0, 1.68, -0.14], 3.84, 3.16, 0.86, roof, wall, trim, true, detail);
  gabledRoof(g, p, [0, 1.66, 1.48], 1.16, 3.56, 0.56, roof, wall, trim, false, detail);
  hbox(g, p, [0, 1.94, 1.92], [0.34, 0.20, 0.06], accent);

  // Detachable river-stone side chimney rising cleanly clear of the right roof slope.
  const chimney = group(g, 'StoneChimney', [1.74, 0, -0.58]);
  hbox(chimney, p, [0, 1.36, 0], [0.34, 2.72, 0.46], stone);
  hbox(chimney, p, [0, 2.74, 0], [0.40, 0.065, 0.52], trim);
  hcyl(chimney, p, [0, 2.82, 0], 0.08, 0.09, 0.12, accent, 10);

  root.animations = [doorSwingClip(42, 2.8)];
}

export function buildSpanishMission(root: T.Group, p: Finish, detail: boolean): void {
  const stucco = houseMat('Mission stucco', p.primary.color, 0.90);
  const terra = houseMat('Clay barrel tile', p.accent.color, 0.86);
  const terraDark = houseMat('Clay ridge tile', shadeCol(p.accent.color, 0.82), 0.88);
  const darkWood = houseMat('Spanish walnut', '#4e3325', 0.86);
  const iron = houseMat('Wrought iron', '#2a2d32', 0.46, 0.48);
  const plinth = houseMat('Stucco base', '#9a9285', 0.92);
  const glass = houseMat('Window glass', '#273c4f', 0.28, 0.12);
  const brass = houseMat('Entry brass', '#c4a15a', 0.42, 0.52);
  const g = group(root, 'SpanishMissionHome');

  // Grounded plinth + stepped warm cream stucco volumes (living wing left + garage right).
  hbox(g, p, [0, 0.08, 0], [3.96, 0.16, 2.86], plinth);
  hbox(g, p, [-0.54, 0.96, -0.06], [2.82, 1.62, 2.66], stucco);
  hbox(g, p, [1.34, 0.82, 0.08], [1.18, 1.34, 2.40], stucco);

  // Iconic stepped curved Spanish mission parapet on front left facade.
  hbox(g, p, [-1.18, 1.94, 1.24], [1.46, 0.36, 0.14], stucco);
  hbox(g, p, [-1.18, 2.16, 1.24], [0.84, 0.16, 0.14], stucco);
  hbox(g, p, [-1.18, 2.26, 1.24], [0.92, 0.06, 0.18], terraDark);
  // Decorative terracotta coping along garage parapet.
  hbox(g, p, [1.34, 1.52, 0.08], [1.24, 0.07, 2.46], terraDark);

  // Arched front portico wing + rigged dark walnut entry door.
  hbox(g, p, [0.16, 0.08, 1.48], [0.94, 0.16, 0.46], plinth);
  for (const px of [-0.24, 0.56]) {
    hbox(g, p, [px, 0.84, 1.60], [0.14, 1.38, 0.14], stucco);
  }
  hbox(g, p, [0.16, 1.56, 1.48], [0.98, 0.18, 0.46], stucco);
  hbox(g, p, [0.16, 1.72, 1.50], [1.06, 0.12, 0.54], terra, [0.24, 0, 0]);
  frontEntryDoor(g, p, [0.16, 0.72, 1.27], 0.48, 1.06, darkWood, stucco, glass, brass, detail);

  // Front picture window with clay sill + wrought-iron Juliette bars, plus garage & 360° windows.
  wallWindow(g, p, [-1.18, 0.98, 1.27], 0.96, 0.72, '+z', darkWood, glass, undefined, detail);
  hbox(g, p, [-1.18, 0.59, 1.33], [1.08, 0.065, 0.12], terra);
  if (detail) {
    hbox(g, p, [-1.18, 0.70, 1.35], [1.02, 0.03, 0.04], iron);
    for (let i = -2; i <= 2; i++) {
      hbox(g, p, [-1.18 + i * 0.22, 0.65, 1.35], [0.025, 0.12, 0.03], iron);
    }
  }
  garageDoor(g, p, [1.34, 0.70, 1.28], 0.96, 1.04, darkWood, stucco, glass, detail);
  wallWindow(g, p, [-1.18, 0.98, -1.39], 0.88, 0.66, '-z', darkWood, glass, undefined, detail);
  wallWindow(g, p, [0.20, 0.98, -1.39], 0.84, 0.66, '-z', darkWood, glass, undefined, detail);
  wallWindow(g, p, [-1.95, 0.98, -0.06], 0.80, 0.64, '-x', darkWood, glass, undefined, detail);
  wallWindow(g, p, [1.93, 0.88, 0.08], 0.70, 0.58, '+x', darkWood, glass, undefined, detail);

  // Terracotta clay-tile hipped roof centered squarely over the living wing (-0.54, -0.06)!
  hippedRoof(g, p, 1.78, 3.16, 2.94, 1.24, 0.68, terra, terraDark, detail, -0.54, -0.06);

  // Detachable stucco chimney with tiled terracotta cap.
  const chimney = group(g, 'MissionChimney', [-1.42, 1.88, -0.62]);
  hbox(chimney, p, [0, 0.30, 0], [0.38, 0.78, 0.38], stucco);
  hbox(chimney, p, [0, 0.72, 0], [0.46, 0.09, 0.46], terraDark);

  root.animations = [doorSwingClip(44, 2.8)];
}
