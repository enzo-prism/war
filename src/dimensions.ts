import { hero } from "./cast.ts";

// Standing height in metres, including the horse asset at the last index.
// Indices >= 17 in a battle refer to the cast, not to scenery or mounts.
export const modelHeights = [
  1.87, 2.04, 1.84, 3.09, 3.58, 2.94, 1.84, 1.81, 1.68, 1.29, 4.92, 3.94, 1.83,
  1.99, 1.79, 2.06, 1.45, 2.26,
];
export const stature = (k: number) => hero(k)?.height ?? modelHeights[k];
export const zones = [0.912, 0.674, 0.742, 0.348];

// At extreme scale ratios, hit a part the attacker can physically reach.
// A grounded fighter can break a giant's stance. A flier can climb to the jaw.
export function reachableRegion(k: number, b: number, region: number) {
  const ratio = stature(k) / stature(b);
  if (ratio > 2.65) return 0;
  if (ratio < 0.59 && !hero(k)?.flight) return 3;
  if (ratio < 0.77 && !hero(k)?.flight && region === 0) return 1;
  return region;
}
