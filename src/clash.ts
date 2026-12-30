import { combination, sequence } from "./sequence.ts";
import { profiles } from "./affinity.ts";
import { stature } from "./dimensions.ts";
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
export type Move =
  | "relay"
  | "pincer"
  | "rescue"
  | "comet"
  | "bridge"
  | "blitz"
  | "blink"
  | "rake"
  | "reap"
  | "flip"
  | "clinch"
  | "tackle"
  | "draw"
  | "wheel"
  | "bind"
  | "scissors"
  | "vault"
  | "yield"
  | "catch"
  | "rush"
  | "flurry"
  | "check"
  | "rebound"
  | "crusher"
  | "sweep"
  | "hurl"
  | "dive"
  | "slam"
  | "riposte"
  | "reversal";
export const labels = {
  relay: "Return to sender",
  pincer: "High & low",
  rescue: "Break the hold",
  comet: "Orbital spike",
  bridge: "Bridge suplex",
  blitz: "Slipstream",
  blink: "Vanishing act",
  rake: "Under the guard",
  reap: "Leg scythe",
  flip: "Axe somersault",
  clinch: "Clinch barrage",
  tackle: "Running tackle",
  draw: "Broken cadence",
  wheel: "Step-through kick",
  bind: "Turn the bind",
  scissors: "Scissor guard",
  vault: "Above the guard",
  yield: "Yield & redirect",
  catch: "Catch the return",
  rush: "Forearm rush",
  flurry: "Sky barrage",
  check: "Inside counter",
  rebound: "Boot breakaway",
  crusher: "Meteor driver",
  sweep: "Shoulder wheel",
  hurl: "Power throw",
  dive: "Aerial takedown",
  slam: "Overhead slam",
  riposte: "Slip & counter",
  reversal: "Midair reversal",
};
export type Exchange = {
  partner?: { i: number; x: number; z: number; y: number };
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
  climb?: number;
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
  "4 8 9 0 1 13 14 15 logan panther kurt flash dark shayera wade slade rogue peter immortal prime grim hank arthur".split(
    " ",
  ),
);
const duelist = new Set(
  "0 13 14 15 logan panther steve bruce diana anissa thragg widow arcee kurt flash spidey dark shayera hank".split(
    " ",
  ),
);
export function parry(k: number, source: number) {
  const a = profiles[k],
    b = profiles[source];
  if (a.blade && b.blade && (k >= 77 || source >= 77))
    return a.id === "kenobi" ? 0.37 : 0.22;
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
    [
      "0",
      "1",
      "9",
      "13",
      "14",
      "15",
      "logan",
      "panther",
      "kurt",
      "flash",
      "dark",
      "shayera",
      "wade",
      "slade",
    ].includes(p.id) &&
    (b.stat.range >= 5 || b.stat.r > a.stat.r * 1.65)
  )
    return false;
  if (
    p.blade &&
    q.blade &&
    (a.kind >= 77 || b.kind >= 77) &&
    a.stat.range < 5 &&
    b.stat.range < 5
  )
    return true;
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
  previous?: Move,
): Exchange {
  const angle = Math.atan2(b.x - a.x, b.z - a.z);
  const bothFly = a.profile.flyer && b.profile.flyer;
  const air =
    a.profile.flyer && (round % 2 === 0 || roll < 0.35) && !b.profile.cyber;
  let kind: Move = counter
    ? "riposte"
    : air
      ? bothFly && roll < 0.32
        ? "reversal"
        : "dive"
      : round % 3 === 1 || a.kind === 8 || a.kind === 34
        ? "slam"
        : "hurl";
  const id = a.profile.id;
  if (!counter && !b.profile.cyber && !b.profile.heavy) {
    const peer = b.stat.range < 5 && b.stat.r <= a.stat.r * 1.58;
    if (id === "nolan" && peer && round > 0)
      kind = round % 2 ? "check" : "catch";
    else if (id === "nolan" && bothFly && roll > 0.66) kind = "catch";
    else if (id === "mark" && peer && kind !== "reversal" && roll > 0.45)
      kind = "rush";
    else if (id === "beast" && peer && round % 2 === 0) kind = "rebound";
    else if (
      ["hulk", "allen", "conquest", "4", "gda"].includes(id) &&
      round % 2 === 1
    )
      kind = "crusher";
    else if (
      ["lucan", "kregg", "vidor", "arthur", "peter"].includes(id) &&
      peer &&
      round % 2 === 0
    )
      kind = "sweep";
    else if (peer && kind === "dive" && bothFly && roll > 0.5) kind = "flurry";
    else if (peer && kind === "hurl" && roll < 0.5) kind = "sweep";
  }
  if (a.profile.blade && b.profile.blade && (a.kind >= 77 || b.kind >= 77)) {
    kind =
      id === "wade"
        ? "draw"
        : id === "maul"
          ? "wheel"
          : id === "yoda"
            ? "vault"
            : id === "kenobi" || id === "slade"
              ? "yield"
              : ["ventress", "ahsoka", "grievous"].includes(id)
                ? "scissors"
                : "bind";
    // Change the exchange after a successful read instead of looping a bind.
    if (previous === kind)
      kind =
        kind === "bind"
          ? roll < 0.5
            ? "yield"
            : "wheel"
          : kind === "vault"
            ? "riposte"
            : "bind";
    if (id === "logan" && b.profile.id === "wade" && previous !== "bind")
      kind = "bind";
  }
  const nimble = ["panther", "hank", "dark", "14", "ahsoka", "wade", "yoda"];
  const close =
    !b.profile.cyber && b.stat.r <= a.stat.r * 1.65 && b.stat.range < 5;
  if (!counter && close && id !== "nolan") {
    if (id === "flash") kind = previous === "blitz" ? "flip" : "blitz";
    else if (id === "kurt") kind = previous === "blink" ? "reap" : "blink";
    else if (id === "logan" && (b.kind < 77 || previous === "bind"))
      kind = "rake";
    else if (a.kind >= 77 && b.profile.blade) {
      if (round > 1 && roll < 0.58)
        kind = nimble.includes(id) ? "flip" : "reap";
    } else if (nimble.includes(id))
      kind = previous === "flip" ? "reap" : "flip";
    else if (["0", "1", "13", "15", "slade"].includes(id))
      kind = previous === "reap" ? "clinch" : "reap";
    else if (id === "9" || id === "8" || (id === "4" && round % 2 === 0))
      kind = "tackle";
    else if (
      ["peter", "hulk", "allen", "conquest", "gda", "beast"].includes(id) &&
      (round >= 2 || (round === 0 && roll < 0.26 && id !== "beast"))
    )
      kind = previous === "bridge" ? "tackle" : "bridge";
    else if (
      a.profile.flyer &&
      (["kara", "diana", "thor", "anissa", "rogue", "shayera"].includes(id) ||
        round >= 2) &&
      kind !== "reversal"
    )
      kind = previous === "comet" ? "clinch" : "comet";
    else if (round >= 2 && !a.profile.cyber)
      kind = previous === "clinch" ? "tackle" : "clinch";
  }
  const hand = roll < 0.5 ? -1 : 1;
  const reach = Math.max(0.74, a.stat.r * 0.96 + b.stat.r * 0.79);
  let yaw = angle + hand * 0.39,
    site = -1,
    distance = 5.5,
    best = Infinity;
  if (["dive", "hurl", "catch", "rush", "flurry", "sweep"].includes(kind)) {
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
  if (combination(kind)) yaw = angle;
  if (kind === "check" || kind === "rebound") distance = reach + 3.6;
  if (kind === "slam" || kind === "crusher") distance = reach + 0.72;
  if (kind === "reversal") distance = reach + 2.16;
  const height = stature(a.kind);
  const target = stature(b.kind);
  return {
    from: a.i,
    to: b.i,
    kind,
    start: tick / hz,
    end: (tick + lengths[kind]) / hz,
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
    climb: a.profile.flyer ? Math.max(0, 0.695 * target - 0.79 * height) : 0,
    lift: Math.max(0.12, height * 0.81 - target * 0.61),
    carry: airborne(kind) ? Math.max(0, distance - reach - 5.6) : 0,
  };
}
export const lengths: Record<Move, number> = {
  relay: 34,
  pincer: 26,
  rescue: 25,
  comet: 31,
  bridge: 20,
  blitz: 23,
  blink: 23,
  rake: 23,
  reap: 20,
  flip: 23,
  clinch: 25,
  tackle: 22,
  draw: 25,
  wheel: 24,
  bind: 21,
  scissors: 24,
  vault: 22,
  yield: 25,
  dive: 27,
  reversal: 27,
  slam: 16,
  hurl: 19,
  riposte: 8,
  catch: 29,
  rush: 24,
  flurry: 34,
  check: 19,
  rebound: 21,
  crusher: 23,
  sweep: 22,
};
const releases: Record<Move, number> = {
  relay: 26 / 34,
  pincer: 20 / 26,
  rescue: 18 / 25,
  comet: 23 / 31,
  bridge: 14 / 20,
  blitz: 17 / 23,
  blink: 17 / 23,
  rake: 17 / 23,
  reap: 14 / 20,
  flip: 17 / 23,
  clinch: 19 / 25,
  tackle: 15 / 22,
  draw: 0.78,
  wheel: 0.7,
  bind: 0.72,
  scissors: 0.72,
  vault: 0.75,
  yield: 0.76,
  dive: 0.71,
  reversal: 0.71,
  slam: 0.58,
  hurl: 0.46,
  riposte: 0.39,
  catch: 0.68,
  rush: 0.66,
  flurry: 0.755,
  check: 0.6,
  rebound: 0.61,
  crusher: 0.72,
  sweep: 0.59,
};
export const airborne = (kind: Move) =>
  ["dive", "reversal", "flurry", "rush", "catch"].includes(kind);
export const releaseAt = (kind: Move) => releases[kind];
type Beat = {
  helper?: boolean;
  tick: number;
  mult: number;
  reverse?: boolean;
  name: string;
};
export const footwork = (kind: Move) =>
  kind === "wheel" ||
  kind === "draw" ||
  kind === "bind" ||
  kind === "scissors" ||
  kind === "vault" ||
  kind === "yield";
export const beats: Partial<Record<Move, Beat[]>> = {
  relay: [
    { tick: 6, mult: 0.19, name: "Rising feed" },
    { tick: 16, mult: 0.31, name: "Air return", helper: true },
    { tick: 26, mult: 0.39, name: "Jump spike" },
  ],
  pincer: [
    { tick: 6, mult: 0.15, name: "Collar trap" },
    { tick: 13, mult: 0.26, name: "Outside sweep", helper: true },
    { tick: 20, mult: 0.46, name: "Crossfire elbow" },
  ],
  rescue: [
    { tick: 6, mult: 0.14, name: "Body lock" },
    {
      tick: 12,
      mult: 0.24,
      name: "Blindside save",
      reverse: true,
      helper: true,
    },
    { tick: 18, mult: 0.45, name: "Breakout kick", reverse: true },
  ],
  comet: [
    { tick: 6, mult: 0.21, name: "Launch hook" },
    { tick: 15, mult: 0.12, name: "Air check", reverse: true },
    { tick: 23, mult: 0.42, name: "Heel drop" },
  ],
  bridge: [
    { tick: 6, mult: 0.13, name: "Waist lock" },
    { tick: 12, mult: 0.23, name: "Lift & arch" },
  ],
  blitz: [
    { tick: 4, mult: 0.21, name: "First pass" },
    { tick: 10, mult: 0.24, name: "Backhand pass" },
    { tick: 17, mult: 0.46, name: "Lightning rush" },
  ],
  blink: [
    { tick: 4, mult: 0.14, name: "Decoy jab" },
    { tick: 10, mult: 0.3, name: "Blind spot" },
    { tick: 17, mult: 0.37, name: "Phase kick" },
  ],
  rake: [
    { tick: 5, mult: 0.1, name: "High parry", reverse: true },
    { tick: 11, mult: 0.34, name: "Rising rake" },
    { tick: 17, mult: 0.47, name: "Cross rake" },
  ],
  reap: [
    { tick: 5, mult: 0.11, name: "Wrist check", reverse: true },
    { tick: 10, mult: 0.2, name: "Leg hook" },
    { tick: 14, mult: 0.22, name: "Turning sweep" },
  ],
  flip: [
    { tick: 5, mult: 0.15, name: "Palm lift" },
    { tick: 17, mult: 0.58, name: "Somersault kick" },
  ],
  clinch: [
    { tick: 5, mult: 0.15, name: "Short elbow" },
    { tick: 10, mult: 0.24, name: "Knee drive" },
    { tick: 14, mult: 0.15, name: "Hook reply", reverse: true },
    { tick: 19, mult: 0.42, name: "Headbutt" },
  ],
  tackle: [
    { tick: 6, mult: 0.18, name: "Body check" },
    { tick: 15, mult: 0.28, name: "Shoulder drive" },
  ],
  draw: [
    { tick: 6, mult: 0.12, reverse: true, name: "Flat catch" },
    { tick: 19, mult: 0.44, name: "Low crosscut" },
  ],
  wheel: [
    { tick: 5, mult: 0.15, name: "High guard" },
    { tick: 16, mult: 0.43, name: "Boot drive" },
  ],
  bind: [
    { tick: 6, mult: 0.11, reverse: true, name: "High bind" },
    { tick: 15, mult: 0.33, name: "Wrist turn" },
  ],
  scissors: [
    { tick: 8, mult: 0.18, name: "Blade trap" },
    { tick: 17, mult: 0.4, name: "Split cut" },
  ],
  vault: [
    { tick: 10, mult: 0.26, name: "High pass" },
    { tick: 16, mult: 0.36, name: "Shoulder cut" },
  ],
  yield: [
    { tick: 7, mult: 0.09, reverse: true, name: "Guard check" },
    { tick: 18, mult: 0.34, name: "Inside redirect" },
  ],

  catch: [
    { tick: 13, mult: 0.21, name: "Shoulder catch" },
    { tick: 19, mult: 0.26, name: "Slingshot" },
  ],
  rush: [
    { tick: 7, mult: 0.19, name: "Forearm check" },
    { tick: 15, mult: 0.32, name: "Guard burst" },
  ],
  flurry: [
    { tick: 7, mult: 0.16, name: "Rising cross" },
    { tick: 12, mult: 0.12, reverse: true, name: "Midair hook" },
    { tick: 17, mult: 0.16, name: "Rib strike" },
    { tick: 21, mult: 0.19, name: "Uppercut" },
    { tick: 26, mult: 0.27, name: "Hammer blow" },
  ],
  check: [
    { tick: 6, mult: 0.19, reverse: true, name: "Jaw hook" },
    { tick: 11, mult: 0.41, name: "Rib counter" },
  ],
  rebound: [
    { tick: 6, mult: 0.17, name: "Wrist trap" },
    { tick: 13, mult: 0.45, name: "Boot drive" },
  ],
  sweep: [
    { tick: 8, mult: 0.23, name: "Collar lift" },
    { tick: 13, mult: 0.31, name: "Hip throw" },
  ],
  crusher: [
    { tick: 7, mult: 0.32, name: "Launcher" },
    { tick: 16, mult: 0.45, name: "Double hammer" },
  ],
};
export function stage(e: Exchange, t: number) {
  const p = clamp((t - e.start) / (e.end - e.start)),
    r = releaseAt(e.kind);
  if (combination(e.kind)) return sequence(e, p, r, lengths[e.kind]);
  // A bind keeps boots planted, unlike the ballistic trajectory of a throw.
  if (footwork(e.kind)) {
    const lock = smooth(p / 0.22),
      go = smooth((p - r) / (1 - r)),
      s = e.hand;
    const dx = Math.sin(e.angle),
      dz = Math.cos(e.angle);
    const gap = Math.max(1.28, e.reach + 0.59);
    const hop = Math.sin(Math.PI * clamp((p - 0.13) / 0.7));
    const half = smooth((p - 0.22) / 0.53) * Math.PI;
    const back =
      smooth(p / 0.22) * 0.36 +
      smooth((p - 0.27) / 0.21) * 0.41 +
      smooth((p - 0.53) / 0.15) * 0.34;
    let x = 0,
      z = 0,
      y = 0,
      v = gap;
    switch (e.kind) {
      case "draw":
        x = s * 0.56 * smooth((p - 0.48) / 0.33);
        z = 0.37 * hop;
        v += 0.57 * go;
        break;
      case "wheel":
        x = s * 0.28 * Math.sin(Math.PI * p);
        z = 0.42 * hop;
        y = 0.18 * hop;
        v += 1.5 * go;
        break;
      case "bind":
        x = s * 0.48 * smooth((p - 0.34) / 0.4);
        z = 0.28 * Math.sin(Math.PI * p);
        v += 0.74 * go;
        break;
      case "scissors":
        x = s * 0.43 * Math.sin(p * 2 * Math.PI);
        z = 0.19 * hop;
        v += 1.06 * go;
        break;
      case "yield":
        z = -back + 0.51 * smooth((p - 0.61) / 0.17);
        x = s * 0.6 * smooth((p - 0.52) / 0.25);
        v += -back + 0.42 * smooth((p - 0.6) / 0.2) + 1.65 * go;
        break;
      case "vault":
        z = gap * (1 - Math.cos(half));
        x = s * Math.sin(half) * 0.84;
        y = 2.02 * hop;
        v -= 0.62 * go;
        break;
    }
    return {
      p,
      letGo: go,
      lock,
      ax: e.ax + dx * z + dz * x,
      az: e.az + dz * z - dx * x,
      bx: lerp(e.bx, e.ax + dx * v, lock),
      bz: lerp(e.bz, e.az + dz * v, lock),
      ay: y + e.ay * (1 - lock),
      by: e.by * (1 - lock),
    };
  }
  const wind = smooth(p / r),
    letGo = clamp((p - r) / (1 - r));
  const air = airborne(e.kind);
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
    travel = e.kind === "hurl" ? letGo : letGo * (1.31 - 0.31 * letGo);
  const drift = e.carry * wind;
  const weave = air
    ? Math.sin(p * Math.PI * 2) * e.hand * 1.07 * (1 - wind * 0.6) * (1 - letGo)
    : 0;
  const ax = e.ax + drift * dx + weave * dz,
    az = e.az + drift * dz - weave * dx;
  const drop = 1 - letGo * letGo;
  let aHeight = air ? lerp(e.ay, e.rise, lift) * drop : e.ay * (1 - lock);
  if (e.climb && !reverse && !slip) {
    const follow = air ? 1 : Math.min(1, e.climb / 1.3);
    aHeight +=
      (e.climb + (e.kind === "slam" ? 1.03 : air ? 0 : 0.29)) *
      follow *
      lock *
      drop;
  }
  let bHeight = air
    ? lerp(e.by, e.rise + 0.48 * thrust, lift) * drop
    : lerp(e.by, e.lift + (e.kind === "slam" ? 1.1 : 0.21), lift) * drop;
  if (e.kind === "hurl" && letGo > 0) {
    // Solve launch velocity from the scheduled landing and release height.
    const duration = (e.end - e.start) * (1 - r);
    bHeight =
      (1 - letGo) * (e.lift + 0.21 + 4.905 * duration * duration * letGo);
  }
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
  // Resolve both roots in one local frame. Use the same sampled paths
  // for impacts, scenery sweeps, tracking cameras and the replay.
  if (beats[e.kind]) {
    let side = 0,
      offset = 0;
    const arc = Math.sin(letGo * Math.PI);
    const pulse = (at: number, span: number) =>
      Math.max(0, 1 - Math.abs(p * lengths[e.kind] - at) / span) ** 2;
    switch (e.kind) {
      case "catch": {
        const loop = smooth((p - 0.06) / 0.43) * Math.PI * 2;
        side = e.hand * Math.sin(loop) * 2.23;
        offset = (Math.cos(loop) - 1) * 1.73;
        bHeight += Math.sin(loop) * 0.6;
        aHeight *= 0.74;
        bHeight *= 0.74;
        break;
      }
      case "flurry":
        aHeight += 0.54 * pulse(12, 4);
        bHeight += 0.74 * pulse(8, 4) + 1.22 * pulse(22, 4);
        bMove += 0.64 * pulse(8, 4) + 0.48 * pulse(18, 3) + 0.58 * pulse(22, 4);
        side = e.hand * Math.sin(4 * Math.PI * p) * 0.36 * (1 - letGo);
        break;
      case "rush":
        aHeight *= 0.52;
        bHeight *= 0.52;
        bMove += pulse(8, 5) * 0.87;
        aMove += 0.62 * travel;
        break;
      case "sweep": {
        const turn = Math.PI * 2 * smooth((p - 0.08) / 0.51);
        side = Math.sin(turn) * e.reach * e.hand;
        offset = (Math.cos(turn) - 1) * e.reach;
        bHeight += 0.76 * Math.sin(wind * Math.PI) + 0.92 * arc;
        break;
      }
      case "crusher":
        aHeight += 1.27 * smooth((p - 0.32) / 0.41) * drop;
        bHeight += 2.35 * smooth((p - 0.21) / 0.32) * (1 - letGo);
        bMove -= 0.21 * Math.sin(wind * Math.PI);
        break;
      case "check":
        bHeight = 0.37 * arc;
        bMove -= 0.22 * pulse(11, 5);
        aMove -= 0.13 * pulse(6, 3);
        break;
      case "rebound":
        aMove = -1.56 * travel;
        aHeight += 0.68 * arc;
        bHeight += 0.64 * arc;
        break;
    }
    return {
      p,
      letGo,
      lock,
      ax: ax + dx * aMove,
      az: az + dz * aMove,
      bx: lerp(e.bx, ax + dx * (bMove + offset) + dz * side, lock),
      bz: lerp(e.bz, az + dz * (bMove + offset) - dx * side, lock),
      ay: Math.max(0, aHeight),
      by: Math.max(0, bHeight),
    };
  }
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
