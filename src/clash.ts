import { profiles } from "./affinity.ts";
import { hero } from "./cast.ts";
import type { Fighter } from "./battle.ts";

// World-space envelopes shared by collision detection and the render meshes.
export type Site = {
  x: number;
  z: number;
  h: number;
  r: number;
  twist: number;
};
export function district(units: Fighter[], radius: (k: number) => number) {
  const sites: Site[] = [];
  for (const side of [-1, 1]) {
    for (const [x, z, h, r, twist] of [
      [4.25, -8.6, 5.35, 1.84, 0.22],
      [10.45, -0.7, 4.23, 1.73, -0.36],
      [8.9, 6.65, 1.27, 1.25, 0.62],
      [2.28, -5.86, 1.2, 1.12, -0.31],
    ]) {
      let px = x * side,
        pz = z;
      for (let n = 0; n < 46; n++) {
        if (
          units.every(
            (u) => Math.hypot(u.x - px, u.z - pz) > radius(u.kind) + r + 0.65,
          ) &&
          sites.every((s) => Math.hypot(s.x - px, s.z - pz) > s.r + r + 0.14)
        ) {
          sites.push({ x: px, z: pz, h, r, twist: twist * side });
          break;
        }
        if (x < 6) pz -= 0.9;
        else px += side * 0.9;
      }
    }
  }
  return sites;
}
export type Wreck = {
  site: number;
  time: number;
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  from: number;
  victim?: number;
};
export type Dent = { time: number; x: number; z: number; r: number };
export type Move = "hurl" | "dive" | "slam" | "riposte" | "reversal";
export const labels = {
  hurl: "Power throw",
  dive: "Aerial takedown",
  slam: "Overhead slam",
  riposte: "Slip & counter",
  reversal: "Midair reversal",
};
export type Exchange = {
  from: number;
  to: number;
  kind: Move;
  start: number;
  end: number;
  abort?: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  ay: number;
  by: number;
  angle: number;
  yaw: number;
  reach: number;
  distance: number;
  rise: number;
  hand: number;
  lift: number;
  site: number;
  carry: number;
};
export type Body = Fighter & {
  i: number;
  angle: number;
  altitude: number;
  lift: number;
  stat: { r: number; power: number; range: number };
  profile: (typeof profiles)[number];
};
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
const delta = (a: number, b: number) =>
  Math.atan2(Math.sin(b - a), Math.cos(b - a));
const canGrab = new Set(
  "4 8 gda rogue peter immortal prime grim hank arthur".split(" "),
);
const duelist = new Set(
  "0 13 14 15 logan panther steve bruce diana anissa thragg widow arcee kurt flash spidey dark shayera hank".split(
    " ",
  ),
);
export function parry(k: number, source: number) {
  const a = profiles[k],
    b = profiles[source];
  if (
    !duelist.has(a.id) ||
    b.sonic ||
    b.mind ||
    ((b.titan || b.cyber) && a.fragile)
  )
    return 0;
  return (
    (a.id === "13" || a.id === "14" || a.id === "panther" || a.id === "steve"
      ? 0.24
      : 0.14) * (b.area ? 0.4 : 1)
  );
}
export function grapple(a: Body, b: Body) {
  const p = a.profile,
    q = b.profile;
  if (
    a.stat.range >= 5 ||
    !(p.titan || canGrab.has(p.id)) ||
    b.kind === 10 ||
    b.kind === 16 ||
    b.kind === 3
  )
    return false;
  if (
    !p.titan &&
    !p.cyber &&
    (q.cyber || q.titan || q.heavy) &&
    !(p.id === "peter" || p.id === "immortal" || p.id === "rogue")
  )
    return false;
  if ((q.cyber || b.kind === 5) && !(p.titan || p.cyber || p.id === "peter"))
    return false;
  return true;
}
export function plan(
  a: Body,
  b: Body,
  tick: number,
  hz: number,
  sites: Site[],
  broken: Set<number>,
  round: number,
  roll: number,
  counter: boolean,
): Exchange {
  const angle = Math.atan2(b.x - a.x, b.z - a.z);
  const bothFly = a.profile.flyer && b.profile.flyer;
  const air =
    a.profile.flyer && (round % 2 === 0 || roll < 0.35) && !b.profile.cyber;
  const kind: Move = counter
    ? "riposte"
    : air
      ? bothFly && roll < 0.32
        ? "reversal"
        : "dive"
      : round % 3 === 1 || a.kind === 8 || a.kind === 34
        ? "slam"
        : "hurl";
  const hand = roll < 0.5 ? -1 : 1;
  const reach = Math.max(0.74, a.stat.r * 0.96 + b.stat.r * 0.79);
  let yaw = angle + hand * 0.39,
    site = -1,
    distance = 5.5,
    best = Infinity;
  if (kind === "dive" || kind === "hurl") {
    sites.forEach((s, i) => {
      if (broken.has(i) || s.h < 3) return;
      const d = Math.hypot(s.x - a.x, s.z - a.z);
      const heading = Math.atan2(s.x - a.x, s.z - a.z);
      const cost = d + 0.98 * Math.abs(delta(angle, heading));
      if (d < reach + 2.4 || d > 13.8 || cost >= best) return;
      best = cost;
      yaw = heading;
      site = i;
      distance = d + s.r + 1.22;
    });
  }
  if (site < 0 && Math.hypot(a.x, a.z) > 8) yaw = Math.atan2(-a.x, -a.z);
  if (kind === "slam") distance = reach + 0.72;
  if (kind === "reversal") distance = reach + 2.16;
  const height = hero(a.kind)?.height ?? (a.kind === 4 ? 3.58 : 1.85);
  const target = hero(b.kind)?.height ?? (b.kind === 4 ? 3.58 : 1.85);
  return {
    from: a.i,
    to: b.i,
    kind,
    start: tick / hz,
    end: (tick + (counter ? 8 : air ? 27 : kind === "slam" ? 16 : 19)) / hz,
    ax: a.x,
    az: a.z,
    bx: b.x,
    bz: b.z,
    ay: (hero(a.kind)?.flight ?? 0) * a.altitude,
    by: (hero(b.kind)?.flight ?? 0) * b.altitude,
    angle,
    yaw,
    reach,
    distance,
    hand,
    site,
    rise: 4.8 + roll * 1.7,
    lift: Math.max(0.12, height * 0.81 - target * 0.61),
    carry: air ? Math.max(0, distance - reach - 5.6) : 0,
  };
}
export const releaseAt = (kind: Move) =>
  kind === "riposte"
    ? 0.39
    : kind === "hurl"
      ? 0.46
      : kind === "slam"
        ? 0.58
        : 0.71;
export function stage(e: Exchange, t: number) {
  const p = clamp((t - e.start) / (e.end - e.start)),
    r = releaseAt(e.kind);
  const wind = smooth(p / r),
    letGo = clamp((p - r) / (1 - r));
  const air = e.kind === "dive" || e.kind === "reversal";
  const lift = smooth(p / (air ? 0.4 : r * 0.77));
  const reverse = e.kind === "reversal",
    slip = e.kind === "riposte";
  const arc = Math.sin(Math.PI * p),
    thrust = smooth((p - 0.38) / 0.14) * (1 - smooth((p - 0.54) / 0.13));
  const swing =
    e.kind === "hurl" ? -e.hand * 1.29 * Math.sin(wind * Math.PI) : 0;
  const theta = e.angle + delta(e.angle, e.yaw) * wind + swing;
  const dx = Math.sin(theta),
    dz = Math.cos(theta);
  const lock = smooth(p / 0.17),
    travel = letGo * (1.31 - 0.31 * letGo);
  const drift = e.carry * wind;
  const weave = air
    ? Math.sin(p * Math.PI * 2) * e.hand * 1.07 * (1 - wind * 0.6) * (1 - letGo)
    : 0;
  const ax = e.ax + drift * dx + weave * dz,
    az = e.az + drift * dz - weave * dx;
  const drop = 1 - letGo * letGo;
  let aHeight = air ? lerp(e.ay, e.rise, lift) * drop : e.ay * (1 - lock);
  let bHeight = air
    ? lerp(e.by, e.rise + 0.48 * thrust, lift) * drop
    : lerp(e.by, e.lift + (e.kind === "slam" ? 1.1 : 0.21), lift) * drop;
  if (e.kind === "hurl") bHeight += 0.95 * Math.sin(Math.PI * letGo);
  let aMove = 0,
    bMove = lerp(
      e.reach + (air ? 0.41 * thrust : 0),
      e.distance - drift,
      travel,
    );
  if (reverse) {
    aMove = -travel * 2.6;
    bMove = e.reach + 0.56 * travel;
    aHeight += 0.78 * Math.sin(Math.PI * letGo);
  } else if (air) aMove = 0.52 * travel;
  if (slip) {
    const cut = arc * e.hand * (e.reach + 0.37);
    const lunge = smooth((p - 0.18) / 0.64);
    return {
      p,
      letGo,
      lock,
      ax: e.ax + Math.sin(e.angle) * 0.74 * lunge + Math.cos(e.angle) * cut,
      az: e.az + Math.cos(e.angle) * 0.74 * lunge - Math.sin(e.angle) * cut,
      bx: e.bx,
      bz: e.bz,
      ay: e.ay * (1 - p),
      by: e.by * (1 - p),
    };
  }
  return {
    p,
    letGo,
    lock,
    ax: ax + aMove * dx,
    az: az + aMove * dz,
    bx: lerp(e.bx, ax + bMove * dx, lock),
    bz: lerp(e.bz, az + bMove * dz, lock),
    ay: aHeight,
    by: bHeight,
  };
}
