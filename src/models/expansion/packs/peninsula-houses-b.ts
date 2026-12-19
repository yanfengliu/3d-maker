import type * as T from 'three';
import { group } from '../../parts';
import type { Finish } from '../../parts';
import {
  doorSwingClip,
  frontEntryDoor,
  garageDoor,
  hbox,
  hcyl,
  hippedRoof,
  houseMat,
  shadeCol,
  wallWindow,
} from './peninsula-houses-kit';

export function buildMidCenturyEichler(root: T.Group, p: Finish, detail: boolean): void {
  const wall = houseMat('Eichler redwood siding', p.primary.color, 0.90);
  const accent = houseMat('Mid-century door', p.accent.color, 0.82);
  const darkBeam = houseMat('Exposed beam', '#423830', 0.88);
  const trim = houseMat('Crisp fascia', '#ece8de', 0.86);
  const gravelRoof = houseMat('Tar gravel roof', '#6d6b66', 0.93);
  const plinth = houseMat('Concrete slab', '#8c8a84', 0.92);
  const glass = houseMat('Clerestory glass', '#2e485c', 0.26, 0.14);
  const garageCol = houseMat('Horizontal slat garage', shadeCol(p.primary.color, 0.86), 0.88);
  const brass = houseMat('Mid-century pull', '#cca85e', 0.40, 0.56);
  const g = group(root, 'MidCenturyEichler');

  // Low-slung concrete slab & main Mid-Century volume (4.24 x 2.74 m).
  hbox(g, p, [0, 0.07, 0], [4.26, 0.14, 2.78], plinth);
  hbox(g, p, [0, 0.78, -0.04], [4.16, 1.32, 2.60], wall);
  // Subtle vertical redwood groove battens across facade when detailed.
  if (detail) {
    for (let x = -1.92; x <= 1.92; x += 0.32) {
      hbox(g, p, [x, 0.78, -1.35], [0.025, 1.24, 0.02], darkBeam);
    }
  }

  // Iconic raised clerestory monitor pop-up with ribbon glazing across the center roof.
  hbox(g, p, [-0.52, 1.62, -0.10], [2.66, 0.42, 1.48], wall);
  hbox(g, p, [-0.52, 1.64, 0.65], [2.36, 0.24, 0.026], glass);
  hbox(g, p, [-0.52, 1.64, -0.85], [2.36, 0.24, 0.026], glass);
  // Pitched modern roof planes with fascia & exposed ceiling beam tails sharing the exact roof tilt (zero slit!).
  const mainRoof = group(g, '', [0, 1.48, -0.04]);
  mainRoof.rotation.x = 0.05;
  hbox(mainRoof, p, [0, 0, 0], [4.54, 0.10, 3.04], gravelRoof);
  hbox(mainRoof, p, [0, -0.01, 1.52], [4.56, 0.10, 0.07], trim);
  hbox(mainRoof, p, [0, -0.01, -1.52], [4.56, 0.10, 0.07], trim);
  for (let i = -3; i <= 3; i++) {
    hbox(mainRoof, p, [i * 0.62, -0.08, 1.38], [0.065, 0.09, 0.34], darkBeam);
    hbox(mainRoof, p, [i * 0.62, -0.08, -1.38], [0.065, 0.09, 0.34], darkBeam);
  }
  const upperRoof = group(g, '', [-0.52, 1.88, -0.10]);
  upperRoof.rotation.x = -0.08;
  hbox(upperRoof, p, [0, 0, 0], [2.98, 0.10, 1.88], gravelRoof);
  hbox(upperRoof, p, [0, -0.015, 0.94], [3.00, 0.09, 0.07], trim);
  hbox(upperRoof, p, [0, -0.015, -0.94], [3.00, 0.09, 0.07], trim);

  // Entry stepping pad, mid-century bright accent front door, floor-to-ceiling glass & wide garage.
  hbox(g, p, [-0.14, 0.045, 1.44], [0.84, 0.09, 0.36], plinth);
  frontEntryDoor(g, p, [-0.14, 0.68, 1.26], 0.48, 1.06, accent, darkBeam, glass, brass, detail);
  // Post-and-beam window wall left of entry & rear atrium wall.
  wallWindow(g, p, [-1.26, 0.78, 1.26], 1.24, 0.96, '+z', darkBeam, glass, undefined, detail);
  wallWindow(g, p, [-0.94, 0.78, -1.34], 1.56, 0.96, '-z', darkBeam, glass, undefined, detail);
  wallWindow(g, p, [1.14, 0.78, -1.34], 1.18, 0.92, '-z', darkBeam, glass, undefined, detail);
  wallWindow(g, p, [-2.08, 0.80, -0.04], 0.92, 0.74, '-x', darkBeam, glass, undefined, detail);
  wallWindow(g, p, [2.08, 0.80, -0.04], 0.76, 0.66, '+x', darkBeam, glass, undefined, detail);
  garageDoor(g, p, [1.18, 0.68, 1.26], 1.34, 1.06, garageCol, darkBeam, glass, detail);

  // Detachable minimalist mid-century metal fireplace flue seated deep into the pitched clerestory roof.
  const flue = group(g, 'ModernFlue', [-1.42, 1.84, -0.44]);
  hbox(flue, p, [0, 0.18, 0], [0.34, 0.36, 0.34], darkBeam);
  hcyl(flue, p, [0, 0.42, 0], 0.095, 0.105, 0.18, darkBeam, 12);

  root.animations = [doorSwingClip(44, 2.8)];
}

export function buildTwoStoryPeninsulaBay(root: T.Group, p: Finish, detail: boolean): void {
  const wall = houseMat('Peninsula stucco', p.primary.color, 0.90);
  const accent = houseMat('Coastal shutter', p.accent.color, 0.86);
  const trim = houseMat('White casing', '#f4f1ea', 0.85);
  const roof = houseMat('Slate shingle', '#4b5058', 0.91);
  const plinth = houseMat('Concrete foundation', '#87857f', 0.92);
  const brick = houseMat('Side chimney brick', '#8c5342', 0.92);
  const glass = houseMat('Window glass', '#2a4156', 0.28, 0.12);
  const garageCol = houseMat('Garage panel', '#eae6dc', 0.86);
  const brass = houseMat('Entry hardware', '#c4a460', 0.42, 0.52);
  const g = group(root, 'TwoStoryBayHome');

  // Grounded plinth + two-story main stucco body (3.44 x 2.76 m, height 2.52 m).
  hbox(g, p, [0, 0.08, 0], [3.52, 0.16, 2.84], plinth);
  hbox(g, p, [0, 1.38, -0.04], [3.44, 2.48, 2.72], wall);
  // Crisp horizontal second-floor belt course & corner trims.
  hbox(g, p, [0, 1.40, -0.04], [3.50, 0.085, 2.78], trim);

  // Ground floor: recessed 2-car garage on left + covered entry portico with steps on right.
  garageDoor(g, p, [-0.62, 0.72, 1.32], 1.48, 1.08, garageCol, trim, glass, detail);
  hbox(g, p, [0.96, 0.08, 1.54], [0.96, 0.16, 0.44], plinth);
  hbox(g, p, [0.96, 0.04, 1.80], [0.74, 0.08, 0.18], plinth);
  hbox(g, p, [1.38, 0.78, 1.66], [0.10, 1.28, 0.10], trim);
  hbox(g, p, [0.96, 1.40, 1.54], [1.02, 0.12, 0.46], trim);
  hbox(g, p, [0.96, 1.52, 1.58], [1.08, 0.09, 0.52], roof, [0.22, 0, 0]);
  frontEntryDoor(g, p, [0.94, 0.72, 1.32], 0.48, 1.06, accent, trim, glass, brass, detail);

  // Signature San Francisco Peninsula cantilevered upper Bay Window over the garage!
  const bay = group(g, 'UpperBayWindow', [-0.62, 1.98, 1.48]);
  hbox(bay, p, [0, 0, 0], [1.46, 0.96, 0.38], wall);
  hbox(bay, p, [0, 0.51, 0.02], [1.58, 0.08, 0.46], trim);
  hbox(bay, p, [0, -0.50, 0.02], [1.54, 0.075, 0.44], trim);
  wallWindow(bay, p, [0, 0.02, 0.19], 0.72, 0.66, '+z', trim, glass, undefined, detail);
  wallWindow(bay, p, [-0.73, 0.02, 0.02], 0.24, 0.64, '-x', trim, glass, undefined, detail);
  wallWindow(bay, p, [0.73, 0.02, 0.02], 0.24, 0.64, '+x', trim, glass, undefined, detail);
  // Shuttered upper bedroom window on right front + full 360-degree 2-story fenestration.
  wallWindow(g, p, [0.94, 2.00, 1.32], 0.74, 0.66, '+z', trim, glass, accent, detail);

  for (const wy of [0.84, 2.00]) {
    wallWindow(g, p, [-0.88, wy, -1.40], 0.80, 0.64, '-z', trim, glass, accent, detail);
    wallWindow(g, p, [0.88, wy, -1.40], 0.80, 0.64, '-z', trim, glass, accent, detail);
    wallWindow(g, p, [-1.72, wy, -0.04], 0.74, 0.62, '-x', trim, glass, undefined, detail);
    wallWindow(g, p, [1.72, wy, -0.04], 0.74, 0.62, '+x', trim, glass, undefined, detail);
  }

  // Broad hipped slate-shingle roof crowning the 2-story home.
  hippedRoof(g, p, 2.64, 3.84, 3.12, 1.24, 0.82, roof, trim, detail);

  // Detachable full-height side brick chimney grounded cleanly at y=0 strictly outside the plinth (-1.76).
  const chimney = group(g, 'SideBrickChimney', [-1.90, 0, -0.68]);
  hbox(chimney, p, [0, 1.62, 0], [0.27, 3.24, 0.44], brick);
  hbox(chimney, p, [0.16, 1.72, 0], [0.16, 2.98, 0.40], brick);
  hbox(chimney, p, [0.03, 3.26, 0], [0.38, 0.065, 0.50], trim);
  hcyl(chimney, p, [0.03, 3.34, 0], 0.08, 0.09, 0.12, brick, 10);

  root.animations = [doorSwingClip(42, 2.8)];
}
