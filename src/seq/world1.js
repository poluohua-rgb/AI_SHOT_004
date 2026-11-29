// Shared layout of the first kingdom (0 – 46.5 s): the island fenced in the opening, the stake grove claimed
// next to it, the gold outcrop below, and the red camp reached over the causeway.
import { ISLAND } from './croc.js';
import { resample } from '../core/util.js';
import { boulder, cactus, mesa } from '../models/props.js';
import { shoals, water } from '../core/ground.js';
import { group, lights } from '../core/build.js';

export const TOWER = ISLAND.tower;
/** Where the crossbow tower stands in the later shots (a little further in from the fence). */
export const TOWER2 = [ISLAND.tower[0], ISLAND.tower[1] + 1.9];
// The layout below was measured in screen fractions of the reference shots; S1 converts it to world units
// (fence posts are the yardstick: 0.52 apart), scaling about the tower.
export const S1 = 1.0;
export const sc = (p) => [(p[0] - TOWER[0]) * S1 + TOWER[0], (p[1] - TOWER[1]) * S1 + TOWER[1]];
/** Scale walker keys [t, x, z, face?] / camera keys [t, [x, z, dist, ...], ease?] into world units. */
export const scKeys = (keys) => keys.map((k) => { const q = sc([k[1], k[2]]); return [k[0], q[0], q[1], ...k.slice(3)]; });
export const scCam = (keys) => keys.map((k) => { const q = sc(k[1]); return [k[0], [q[0], q[1], k[1][2] * S1, ...k[1].slice(3)], ...k.slice(2)]; });
export const ISLE_C = ISLAND.outline.map(sc);
export const ISLE = resample(ISLE_C, 0.5, true);
export const STK = sc(ISLAND.stake);

// stake grove lobe: fence laid from B1 on the island's top side, round the grove, back to the island (J2)
export const L1C = [
  [5.6, -1.85],
  [5.0, -5.0],
  [7.0, -7.8],
  [11.5, -8.4],
  [15.0, -6.5],
  [16.8, -3.0],
  [16.6, 0.8],
  [15.0, 3.6],
  [12.6, 5.2],
  [10.55, 5.4],
].map(sc);
export const L1POLY = [...resample(L1C, 0.5), sc([9.0, 3.0]), sc([6.5, 0.5])];

// gold lobe: from the grove's bottom fence (B2) round the outcrop to the island's lower right (J3)
export const L2C = [
  [12.6, 5.2],
  [14.4, 6.6],
  [16.3, 9.5],
  [16.7, 13.6],
  [15.4, 16.8],
  [12.2, 18.5],
  [8.6, 17.9],
  [5.9, 16.6],
  [4.4, 14.5],
].map(sc);
L2C.push(ISLE.reduce((b, p) => (Math.hypot(p[0] - 3.9, p[1] - 13.6) < Math.hypot(b[0] - 3.9, b[1] - 13.6) ? p : b)));
export const L2POLY = [...resample(L2C, 0.5), sc([8.0, 10.5]), sc([10.4, 4.6])];

export const SPOT = {
  yard: sc([7.5, -4.9]),
  grove: [
    [9.7, -4.7],
    [10.6, -5.3],
    [11.3, -4.3],
    [10.4, -3.7],
  ].map(sc),
  gold: sc([10.9, 14.2]),
  barracks: sc([8.4, 2.2]),
  pad2: sc([11.3, 7.0]),
};

export const SAND = 0xe3a25b;
export const SAND_O = { dark: 0xd8934f, light: 0xedb06a };

/** Water, lights and the scenery scattered around the first kingdom. */
export function seaWorld(root, o = {}) {
  const rig = lights(root, { range: o.range ?? 30, dir: [-7, 13, 6] });
  const sea = water();
  root.add(sea);
  const props = group();
  props.add(
    shoals([
      [-4.5, 5, 2.2, 0.4],
      [18, 6, 2.4, 1],
      [14, -11, 2.5, 0.2],
      [-7, -6, 3, 0.7],
      [3, 19, 3, 0.2],
      [20, 12, 2.6, 1.2],
      [-8, 13, 2.6, 2],
      [22, -4, 2.2, 0.5],
      [14, 21, 3, 0.3],
    ]),
  );
  const deco = [
    [cactus(2.2), -1.6, -5.3],
    [cactus(1.3), -4.6, -0.6],
    [cactus(1.5), 19.5, 2],
    [cactus(1.4), 18.5, 16.5],
    [boulder(0.7, 0x86b8ac, 2), -3.6, -1.6],
    [boulder(0.6, 0x86b8ac, 5), -7.5, 6.5],
    [boulder(0.8, 0x86b8ac, 7), 19.5, -6.5],
    [boulder(0.5, 0x86b8ac, 8), -1.2, -8.4],
    [boulder(0.6, 0x86b8ac, 9), 18.6, 8.4],
    [boulder(0.7, 0x86b8ac, 4), 5.0, 19.5],
    [mesa(5, 2.4, 4, 3), -6.5, -9.5],
  ];
  for (const [m, x, z] of deco) {
    m.position.set(x, -0.15, z);
    props.add(m);
  }
  root.add(props);
  return { rig, sea, props };
}
