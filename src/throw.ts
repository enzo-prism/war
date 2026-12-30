import { airborne, beats, stage, type Exchange } from "./clash.ts";
import { combination, balance } from "./sequence.ts";
export type ReleasePose = {
  pitch: number;
  roll: number;
  dip: number;
  centre: number;
};
const ramp = (a: number, b: number, x: number) => {
  const p = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return p * p * (3 - 2 * p);
};

// Pitch and roll about the centre of mass in victim-local YXZ order.
// Used on both sides of a lethal impact, with no render-time history.
export function thrown(e: Exchange, time: number, height: number): ReleasePose {
  const { p, lock, letGo: q } = stage(e, time);
  const hold = lock * (1 - ramp(0, 0.52, q));
  const punch = airborne(e.kind)
    ? ramp(0.36, 0.52, p) * (1 - ramp(0.54, 0.65, p))
    : 0;
  let prep = -0.37 * hold - 0.67 * punch;
  if (beats[e.kind]) {
    prep *= 0.69;
    if (e.kind === "crusher") prep -= 1.63 * ramp(0.29, 0.58, p) * (1 - q);
    if (e.kind === "catch")
      prep += 0.82 * ramp(0.04, 0.13, p) * (1 - ramp(0.31, 0.46, p));
  }
  const inertia = Math.min(1.24, Math.max(0.48, Math.sqrt(1.96 / height)));
  const wheel = e.kind === "sweep" || e.kind === "reversal";
  const drive = e.kind === "slam" || e.kind === "dive" || e.kind === "crusher";
  const side = e.kind === "check" || e.kind === "rebound";
  const arc = Math.sin(Math.PI * q);
  const settle = ramp(0.38, 1, q);
  // Small bodies can make an extra turn. Heavy ones swing broadside.
  const somersault = wheel && height < 2.7;
  const turn = somersault ? -2 * Math.PI * ramp(0, 1, q) : 0;
  const pitch =
    prep +
    turn -
    (drive ? 1.56 : 1.49) * ramp(0, 0.82, q) +
    (drive ? -0.87 : side ? 0.18 : -0.27) * inertia * arc;
  const roll =
    e.hand *
    (0.38 * hold +
      (wheel ? 1.33 : side ? 0.98 : 0.59) * inertia * arc +
      0.22 * settle);
  return { pitch, roll, dip: 0.396 * ramp(0.39, 1, q), centre: 0.53 };
}
export function releasePose(
  e: Exchange,
  t: number,
  height: number,
  hz: number,
): ReleasePose {
  if (!combination(e.kind)) return thrown(e, t, height);
  const body = balance(e, (t - e.start) * hz, e.to);
  return {
    pitch: body.spin + body.pitch,
    roll: body.roll,
    dip: body.dip,
    centre: 0.52,
  };
}
