import { finishes } from "./finish.ts";
import { arsenal, type Technique } from "./techniques.ts";
import { type Exchange } from "./clash.ts";
import { hero } from "./cast.ts";
// All poses are sampled in battle seconds, including the preparation before
// a simulated hit. Scrubbing never needs to replay an animation mixer.
import {
  hz,
  stride,
  types,
  type Fighter,
  type Hit,
  type Replay,
} from "./battle.ts";

export const clamp = (x: number) => Math.max(0, Math.min(x, 1));
export function ease(a: number, b: number, t: number) {
  const v = clamp((t - a) / (b - a));
  return v * v * (3 - 2 * v);
}
export const melee = (k: number) => types[k].range < 5;
export const heavy = (k: number) => [4, 5, 10, 11, 16].includes(k);
const preparation = [
  0.37, 0.39, 0.58, 0.53, 0.83, 0.52, 0.12, 0.52, 0.43, 0.48, 0.71, 0.92, 0.55,
  0.42, 0.211, 0.46, 0.43,
];
const recovery = [
  0.4, 0.48, 0.54, 0.46, 0.84, 0.61, 0.21, 1.08, 0.5, 0.33, 0.85, 1.24, 0.79,
  0.42, 0.21, 0.47, 0.5,
];

export type Strike = {
  hit: Hit;
  move?: Technique;
  kind: number;
  region: number;
  targetRadius: number;
  contact: number;
  release: number;
  start: number;
  end: number;
  variant: number;
  landed: boolean;
  fatal: boolean;
  primary: boolean;
  guarded: boolean;
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  strength: number;
};
export type Score = {
  executions: Strike[];
  finishing: Strike[][];
  fallen: (Strike | undefined)[];
  pairs: Exchange[][];
  out: Strike[][];
  incoming: Strike[][];
  events: Strike[];
};
const library = new WeakMap<Replay, Score>();
export function score(replay: Replay, units: Fighter[]) {
  const cached = library.get(replay);
  if (cached) return cached;
  const out = units.map(() => [] as Strike[]),
    incoming = units.map(() => [] as Strike[]);
  const events: Strike[] = [];
  const impacts = new Uint32Array(units.length);
  for (const hit of replay.hits) {
    const { from, to, launch } = hit,
      k = units[from].kind,
      victim = units[to].kind;
    const tick = Math.min(
      replay.frames.length - 1,
      Math.round((hit.applied ?? hit.time) * hz),
    );
    const f = replay.frames[tick],
      contact = tick / hz;
    const landed = hit.applied !== undefined && !hit.evade;
    const prev = out[from].at(-1);
    const primary =
      hit.technique !== "environment" && prev?.hit.launch !== launch;
    const release =
      melee(k) && hit.combo !== "Returned bolt"
        ? contact
        : launch +
          Math.min(
            (contact - launch) * 0.45,
            k === 11 ? 0.47 : k === 2 ? 0.105 : k === 10 ? 0.055 : 0.019,
          );
    const x = hit.miss?.[0] ?? f[to * stride],
      z = hit.miss?.[1] ?? f[to * stride + 1];
    const rx = x - hit.x,
      rz = z - hit.z,
      d = Math.hypot(rx, rz) || 1;
    const dx = rx / d,
      dz = rz / d;
    const fatal = !!hit.fatal;
    const guarded =
      !fatal &&
      ((victim === 0 && k === 2) ||
        (victim === 15 && !melee(k)) ||
        ([0, 1, 15].includes(victim) &&
          melee(k) &&
          (tick + from + to) % 4 === 0));
    const move = hit.form === undefined ? undefined : arsenal[k][hit.form];
    const variant =
      move && [0, 13, 14].includes(k)
        ? move.form === "point"
          ? 4
          : move.form === "chop"
            ? 2
            : move.form === "sweep" || move.form === "draw"
              ? 3
              : move.form === "vault"
                ? 5
                : move.form === "wheel"
                  ? 1
                  : 0
        : move && k === 8
          ? move.form === "hammer"
            ? 2
            : move.form === "leap"
              ? 1
              : 0
          : primary
            ? (out[from].length + from * 7) % ([0, 13, 14].includes(k) ? 6 : 3)
            : (prev?.variant ?? 0);
    const radius = Math.min(types[victim].r * 0.74, d * 0.45);
    const target = hero(victim);
    // Share the contact point between particles, flinches and the wound map.
    const label = hit.combo ?? "";
    const region = hit.finish
      ? finishes[hit.finish].region
      : move
        ? move.tactic === "trip" || move.form === "sweep"
          ? 3
          : [
                "rise",
                "hammer",
                "chop",
                "heel",
                "elbow",
                "dive",
                "bite",
                "hook",
                "backhand",
              ].includes(move.form)
            ? 0
            : ["guard", "fold", "grasp", "draw", "throw"].includes(move.form)
              ? 2
              : 1
        : /leg hook|outside sweep|turning sweep/i.test(label)
          ? 3
          : hit.event === "Deflected" ||
              label === "Returned bolt" ||
              /bind|catch|guard|trap/i.test(label)
            ? 1
            : /headbutt|jump spike|heel drop|somersault|rising rake|hook|jaw|chin|Sky strike|Break hold|uppercut|cross|hammer/i.test(
                  label,
                )
              ? 0
              : /kick|rush|pass|feed|rake|rib|drive|body|burst|launcher|slingshot/i.test(
                    label,
                  )
                ? 1
                : /wrist|collar|forearm|shoulder/i.test(label) ||
                    hit.technique === "landing"
                  ? 2
                  : hit.technique === "environment"
                    ? 3
                    : [1, 0, 2, 1, 3, 0, 1, 2][
                        (impacts[to] + from + Math.floor(contact * 3)) % 8
                      ];
    if (landed && hit.damage && hit.damage > 0) impacts[to]++;
    const classicHeight = [
      1.87, 2.04, 1.84, 0, 3.58, 0, 1.84, 1.81, 0, 0, 0, 0, 1.83, 1.99, 1.79,
      2.06,
    ][victim];
    const y =
      hit.finish && classicHeight
        ? classicHeight * [0.906, 0.667, 0.735, 0.34][region]
        : target
          ? target.height *
              (landed ? [0.916, 0.674, 0.742, 0.361][region] : 0.66) +
            target.flight * f[to * stride + 8]
          : victim === 10
            ? 4.7 - 2.19 * f[to * stride + 8]
            : victim === 4
              ? 1.95
              : victim === 5
                ? 1.63
                : victim === 9
                  ? 0.83
                  : victim === 3
                    ? 1.75
                    : victim === 11
                      ? 1.55
                      : guarded
                        ? 1.26
                        : 1.07 + 0.1 * variant;
    const cue: Strike = {
      move,
      hit,
      kind: k,
      region,
      targetRadius: types[victim].r,
      contact,
      release,
      start: Math.max(
        0,
        release - (preparation[k] ?? Math.min(0.54, types[k].period * 0.38)),
      ),
      end: release + (recovery[k] ?? Math.min(0.56, types[k].period * 0.47)),
      variant,
      landed,
      fatal,
      primary,
      guarded,
      x: x - dx * radius,
      y: y + (hit.miss?.[2] ?? f[to * stride + 9]) + (hit.liftAtDeath ?? 0),
      z: z - dz * radius,
      dx,
      dz,
      strength: hero(k)
        ? Math.min(1, types[k].power / 116)
        : k === 5
          ? 1
          : k === 11 || k === 4
            ? 0.86
            : heavy(k)
              ? 0.66
              : [8, 9, 3].includes(k)
                ? 0.48
                : 0.26,
    };
    if (primary) out[from].push(cue);
    if (landed || hit.evade) incoming[to].push(cue);
    events.push(cue);
  }
  for (const row of incoming) row.sort((a, b) => a.contact - b.contact);
  for (const row of out)
    for (let j = 1; j < row.length; j++) {
      const a = row[j - 1],
        b = row[j];
      if (a.end > b.start)
        a.end = b.start = a.release + (b.release - a.release) * 0.49;
    }
  const pairs = units.map(() => [] as Exchange[]);
  for (const e of replay.exchanges) {
    pairs[e.from].push(e);
    pairs[e.to].push(e);
    if (e.partner) pairs[e.partner.i].push(e);
  }
  const executions = events
    .filter((a) => a.hit.finish && a.fatal && a.landed)
    .sort(
      (a, b) => a.contact - b.contact || Number(b.primary) - Number(a.primary),
    );
  const finishing = units.map(() => [] as Strike[]);
  const fallen = units.map((): Strike | undefined => undefined);
  for (const a of executions) {
    fallen[a.hit.to] = a;
    if (a.primary && !a.hit.technique && a.release < replay.deaths[a.hit.from])
      finishing[a.hit.from].push(a);
  }
  const result = {
    out,
    incoming,
    events,
    pairs,
    executions,
    finishing,
    fallen,
  };
  library.set(replay, result);
  return result;
}

function find(row: Strike[], t: number, key: "start" | "contact") {
  let l = 0,
    r = row.length;
  while (l < r) {
    const m = (l + r) >> 1;
    if (row[m][key] <= t) l = m + 1;
    else r = m;
  }
  return row[l - 1] as Strike | undefined;
}
export function actionAt(sheet: Score, i: number, t: number) {
  const a = find(sheet.out[i], t, "start");
  return a && t < a.end ? a : undefined;
}
export function reactionAt(sheet: Score, i: number, t: number) {
  const a = find(sheet.incoming[i], t, "contact");
  return a && t - a.contact < 0.46 ? a : undefined;
}
// The fast part of each stroke ends precisely on the damage/release tick.
// Hold it for a few frames, then decelerate through follow-through.
export function movement(a: Strike | undefined, t: number) {
  const empty = {
    wind: 0,
    strike: 0,
    follow: 0,
    recoil: 0,
    arc: 0,
    variant: 0,
  };
  if (!a || t < a.start || t >= a.end) return empty;
  const dt = t - a.release,
    span = a.release - a.start;
  const sweep = Math.min(
    span * 0.55,
    a.kind === 4 ? 0.235 : a.kind === 14 ? 0.088 : 0.151,
  );
  const accelerate = ease(-sweep, 0, dt);
  const wind = ease(-span, -sweep, dt) * (1 - accelerate);
  const hold = (a.end - a.release) * 0.105;
  const settle = ease(hold, a.end - a.release, dt);
  const strike = accelerate * (1 - settle);
  const follow =
    ease(hold * 0.35, (a.end - a.release) * 0.39, dt) * (1 - settle);
  const recoil =
    dt <= 0
      ? 0
      : ease(0, 0.034, dt) *
        (1 - ease(0.034, Math.min(0.326, a.end - a.release), dt));
  const arc = ease(-sweep, hold * 2.7, dt) * (1 - settle);
  return { wind, strike, follow, recoil, arc, variant: a.variant };
}
export type Motion = ReturnType<typeof movement>;
export function weaponPose(k: number, m: Motion) {
  const { wind: w, strike: s, follow: f, variant: v, recoil } = m;
  const direction = v === 1 ? -1 : 1;
  if (k === 2)
    return {
      x: -0.166,
      y: 1.012 + 0.38 * (w + s),
      z: 0.365 + 0.279 * (w + s),
      pitch: 0.14 - 0.18 * (w + s),
      roll: -0.91 + 0.96 * (w + s),
      yaw: 0,
    };
  if (k === 1)
    return {
      x: -0.29,
      y: 1.09 + 0.11 * w,
      z: 0.19 - 0.38 * w + 0.583 * s,
      pitch: 0.42 + 0.25 * w + 1.16 * s,
      roll: 0,
      yaw: 0.08 * s,
    };
  if (k === 6 || k === 12 || k === 7)
    return {
      x: -0.109,
      y: 1.29 + 0.107 * w + 0.096 * s,
      z: 0.434 - 0.125 * recoil,
      pitch: 0.13 - 0.14 * (w + s) - 0.269 * recoil + 0.44 * f,
      roll: 0,
      yaw: 0,
    };
  // Low rising draw, point-first thrust and a descending reverse cut.
  // The weapon and the IK hand share this curve.
  if (v >= 3 && (k === 0 || k === 13 || k === 14)) {
    const rise = v === 3,
      point = v === 4;
    return {
      x:
        -0.263 +
        (rise ? 0.27 : point ? 0.12 : -0.21) * w +
        (rise ? -0.14 : point ? 0.17 : 0.32) * s +
        0.14 * f,
      y:
        1.017 +
        (rise ? -0.19 : point ? 0.24 : 0.62) * w +
        (rise ? 0.34 : point ? 0.2 : -0.06) * s +
        (rise ? 0.26 : -0.17) * f,
      z: 0.29 - (point ? 0.28 : 0.14) * w + (point ? 0.46 : 0.31) * s - 0.1 * f,
      pitch:
        0.48 +
        (rise ? 1.62 : point ? 0.91 : -0.75) * w +
        (rise ? 0.45 : point ? 1.08 : 1.56) * s +
        (rise ? -0.8 : 0.46) * f,
      roll: -0.28 * (1 - s) + (rise ? -1.25 : point ? 0.11 : 0.88) * w,
      yaw:
        (rise ? 0.96 : point ? -0.19 : -1.26) * w +
        (point ? 0.05 : rise ? -0.19 : 0.31) * s +
        (point ? 0.15 : rise ? -1.1 : 1.18) * f,
    };
  }
  const high = v === 2;
  const spread = k === 13 ? 1.08 : k === 14 ? 1.15 : 0.76;
  const cross = (m.arc - 0.72 * s) * spread * 2.1;
  return {
    x: -0.263 - 0.207 * direction * w + direction * (0.145 * s + 0.31 * f),
    y: 1.017 + (high ? 0.773 : 0.437) * w + 0.22 * s - 0.219 * f,
    z: 0.29 - 0.25 * w + 0.341 * s - 0.112 * f,
    pitch: 0.48 - (high ? 1.37 : 0.62) * w + 1.06 * s + 0.99 * f,
    roll: -0.28 * (1 - s) - 0.86 * w * direction,
    yaw: direction * (-0.91 * w + cross + 0.17 * s + 0.973 * f),
  };
}
