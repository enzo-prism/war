import {
  liftFor,
  chooseFinish,
  releasePhysics,
  type Finish,
} from "./finish.ts";
import { type Breakage, destruction, outposts } from "./destruction.ts";
import { combination, grounds } from "./sequence.ts";
import { arsenal, chooseForm, resolveForm } from "./techniques.ts";
import { trigger, type Effect } from "./powers.ts";
import {
  district,
  lengths,
  beats,
  grapple,
  footwork,
  plan,
  stage,
  parry,
  labels,
  type Exchange,
  type Dent,
  type Wreck,
} from "./clash.ts";
import { profiles, matchup } from "./affinity.ts";
import { cast, hero, start } from "./cast.ts";
import { landingFloor } from "./ground.ts";
import { releasePose } from "./throw.ts";
import { stature } from "./dimensions.ts";
import { humanoid, tumble } from "./physics.ts";
export const types = [
  {
    name: "Knight",
    hp: 115,
    power: 20,
    speed: 2.05,
    range: 1.22,
    period: 0.98,
    r: 0.44,
    role: "Shield blocks half of incoming arrow damage.",
  },
  {
    name: "Spearman",
    hp: 90,
    power: 19,
    speed: 1.84,
    range: 2.25,
    period: 1.24,
    r: 0.43,
    role: "Long reach and double damage against cavalry.",
  },
  {
    name: "Archer",
    hp: 60,
    power: 16,
    speed: 1.68,
    range: 15,
    period: 1.85,
    r: 0.4,
    role: "Fires arrows from behind the front ranks.",
  },
  {
    name: "Cavalry",
    hp: 155,
    power: 27,
    speed: 3.75,
    range: 1.86,
    period: 1.18,
    r: 1.08,
    role: "Fast riders deal double damage on the charge.",
  },
  {
    name: "Giant",
    hp: 380,
    power: 52,
    speed: 1.34,
    range: 2.05,
    period: 2.05,
    r: 0.89,
    role: "Heavy club hits up to three nearby enemies.",
  },
  {
    name: "WWII Tank",
    hp: 560,
    power: 87,
    speed: 1.17,
    range: 17,
    period: 3.8,
    r: 2.86,
    role: "Armored cannon blasts up to four targets.",
  },
  {
    name: "Navy SEAL",
    hp: 96,
    power: 11,
    speed: 2.36,
    range: 13,
    period: 0.39,
    r: 0.43,
    role: "Rapid rifle fire with a short recovery time.",
  },
  {
    name: "Civil War Soldier",
    hp: 85,
    power: 51,
    speed: 1.78,
    range: 12,
    period: 3.2,
    r: 0.43,
    role: "Musket volleys hit hard but reload slowly.",
  },
  {
    name: "Gorilla",
    hp: 248,
    power: 34,
    speed: 2.73,
    range: 1.46,
    period: 1.1,
    r: 0.64,
    role: "Closes quickly and pounds enemies with heavy fists.",
  },
  {
    name: "Lion",
    hp: 117,
    power: 22,
    speed: 4.4,
    range: 1.45,
    period: 0.84,
    r: 0.87,
    role: "Fast predator with a powerful first strike.",
  },
  {
    name: "Dragon",
    hp: 415,
    power: 43,
    speed: 2.35,
    range: 6.2,
    period: 2.3,
    r: 2.25,
    role: "Hovers low to breathe fire across clusters of enemies.",
  },
  {
    name: "Catapult",
    hp: 165,
    power: 76,
    speed: 0.83,
    range: 22,
    period: 4.9,
    r: 1.43,
    role: "Lobs boulders over troops, hitting up to five targets.",
  },
  {
    name: "Sniper",
    hp: 62,
    power: 74,
    speed: 1.52,
    range: 27,
    period: 3.36,
    r: 0.41,
    role: "Long-range rifle singles out the weakest nearby foe.",
  },
  {
    name: "Samurai",
    hp: 128,
    power: 32,
    speed: 2.29,
    range: 1.38,
    period: 1.02,
    r: 0.46,
    role: "Swift, powerful katana strikes pierce the front line.",
  },
  {
    name: "Ninja",
    hp: 73,
    power: 15,
    speed: 3.7,
    range: 1.18,
    period: 0.53,
    r: 0.4,
    role: "Flanks the enemy to hunt ranged units first.",
  },
  {
    name: "Spartan",
    hp: 152,
    power: 22,
    speed: 1.88,
    range: 1.88,
    period: 1.25,
    r: 0.47,
    role: "Bronze shield reduces incoming ranged damage.",
  },
  {
    name: "Chariot",
    hp: 235,
    power: 39,
    speed: 3.16,
    range: 2.8,
    period: 1.48,
    r: 2.1,
    role: "A mounted warrior rams through the front rank.",
  },
  ...cast,
];
export const cap = 100,
  hz = 15;
export type Armies = [number[], number[]];
export type Fighter = { side: number; kind: number; x: number; z: number };
export const sum = (a: number[]) => a.reduce((p, n) => p + n, 0);
export function formation(armies: Armies) {
  const units: Fighter[] = [];
  armies.forEach((army, side) => {
    const sign = side ? 1 : -1;
    const width = Math.max(
      9,
      Math.sqrt(
        army.reduce(
          (n, c, k) => n + c * Math.max(1.28, types[k].r * 2.35) ** 2,
          0,
        ) * 2.6,
      ),
    );
    let depth = 3.64;
    // Pack mixed specialists into shared ranks instead of spawning
    // a single file when the roster includes many different heroes.
    const roster = cast
      .flatMap((_, i) => Array<number>(army[start + i] || 0).fill(start + i))
      .sort((a, b) => types[a].range - types[b].range);
    for (let first = 0; first < roster.length;) {
      const slice = roster.slice(
        first,
        first +
          Math.max(
            1,
            Math.floor(
              width /
                Math.max(
                  1.64,
                  ...roster.slice(first).map((k) => types[k].r * 2.32),
                ),
            ),
          ),
      );
      const gaps = slice.map((k) => Math.max(1.31, types[k].r * 2.32));
      const row = Math.max(...gaps);
      depth += row * 0.5;
      let z = -sum(gaps) / 2;
      slice.forEach((kind, j) => {
        units.push({ kind, side, x: sign * depth, z: z + gaps[j] * 0.5 });
        z += gaps[j];
      });
      depth += row * 0.5;
      first += slice.length;
    }
    for (const kind of [
      0, 15, 13, 14, 1, 8, 9, 3, 16, 4, 7, 6, 2, 5, 11, 12, 10,
    ]) {
      const count = army[kind] || 0,
        spacing = Math.max(1.28, types[kind].r * 2.35);
      const rows = Math.ceil(count / Math.max(1, Math.round(width / spacing)));
      let left = count;
      for (let j = 0; j < rows; j++) {
        const n = Math.ceil(left / (rows - j));
        depth += spacing * 0.5;
        for (let i = 0; i < n; i++) {
          const z = (i - (n - 1) / 2) * spacing;
          if (kind === 10 && count === 1 && sum(army) > 1) {
            const back = Math.min(
              0,
              ...units.filter((u) => u.side === side).map((u) => u.z),
            );
            units.push({ side, kind, x: sign * 6.58, z: back - 3.7 });
          } else
            units.push({
              side,
              kind,
              x:
                sign *
                (depth + Math.min(1, z * z * 0.006) + (kind === 3 ? 0.42 : 0)),
              z,
            });
        }
        depth += kind === 3 ? 1.65 : spacing * 0.5;
        left -= n;
      }
    }
  });
  return units;
}
export function seeded(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export type Hit = {
  from: number;
  to: number;
  launch: number;
  applied?: number;
  revived?: boolean;
  ward?: boolean;
  evade?: boolean;
  event?: string;
  combo?: string;
  attack?: number;
  form?: number;
  covered?: number;
  converted?: boolean;
  secondary?: boolean;
  damage?: number;
  pin?: number;
  grounded?: boolean;
  fatal?: boolean;
  finish?: Finish;
  liftAtDeath?: number;
  thrown?: boolean;
  hand?: number;
  signature?: string;
  aim?: [number, number, number];
  miss?: [number, number, number];
  technique?: "strike" | "landing" | "counter" | "collision" | "environment";
  time: number;
  x: number;
  z: number;
};
export type Replay = {
  exchanges: Exchange[];
  wrecks: Wreck[];
  failures: Breakage[];
  dents: Dent[];
  frames: Float32Array[];
  hits: Hit[];
  duration: number;
  deaths: number[];
  ragdolls: (Float32Array | null)[];
  kills: number[];
};
export const stride = 10;
export function simulate(units: Fighter[], seed: number): Replay {
  const random = seeded(seed),
    hits: Hit[] = [],
    frames: Float32Array[] = [];
  const formationSlots = [
    new Uint8Array(types.length),
    new Uint8Array(types.length),
  ];
  const fighters = units.map((u, i) => ({
    ...u,
    i,
    stat: types[u.kind],
    hp: types[u.kind].hp,
    angle: u.side ? -Math.PI / 2 : Math.PI / 2,
    ready: random() * 0.6,
    last: -10,
    walk: 0,
    dx: 0,
    dz: 0,
    impact: -10,
    altitude: 0,
    impulseSource: i,
    lift: 0,
    vy: 0,
    kx: 0,
    kz: 0,
    shield: 0,
    airborne: false,
    busy: undefined as Exchange | undefined,
    respite: 0,
    grabs: 0,
    lastDuel: undefined as Exchange["kind"] | undefined,
    dodgeReady: 0,
    champion: hero(u.kind),
    strikes: 0,
    forms: 0,
    previous: -1,
    window: 0,
    slot: formationSlots[u.side][u.kind]++,
    reset: false,
    wounds: 0,
    revived: false,
    slow: 0,
    blink: 0,
    snared: 0,
    exposed: 0,
    weakened: 0,
    stored: 0,
    reserve: u.kind === 37 ? 360 : 240,
    charge: 0,
    soaked: 0,
    compromised: 0,
    lock: -1,
    chain: 0,
    profile: profiles[u.kind],
  }));
  type Actor = (typeof fighters)[number];
  const deaths = fighters.map(() => Infinity);
  const ragdolls: (Float32Array | null)[] = units.map(() => null),
    kills = units.map(() => 0);
  const debris = seeded(seed ^ 1721);
  const pending: { hit: Hit; power: number }[] = [];
  const sites = district(units, (k) => types[k].r),
    broken = new Set<number>();
  const wrecks: Wreck[] = [],
    dents: Dent[] = [],
    exchanges: Exchange[] = [],
    active = new Set<Exchange>();
  const struck = new WeakMap<Exchange, Set<number>>();
  const fieldDamage = destruction(
    outposts(units, (k) => types[k].r, sites),
    sites,
    dents,
  );
  const stunt = seeded(seed ^ 0xd4272);
  function smash(
    x: number,
    z: number,
    y: number,
    r: number,
    t: number,
    src: Actor,
    victim?: Actor,
    depth = 0,
  ) {
    fieldDamage.shock(x, z, y, r, t, src.i, depth);
    if (depth > 4) return;
    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      if (
        broken.has(i) ||
        s.h + r < y ||
        Math.hypot(s.x - x, s.z - z) > s.r + r
      )
        continue;
      const theta = Math.atan2(s.x - src.x, s.z - src.z);
      broken.add(i);
      wrecks.push({
        site: i,
        time: t,
        x: s.x,
        z: s.z,
        y: Math.min(y, s.h * 0.78),
        dx: Math.sin(theta),
        dz: Math.cos(theta),
        from: src.i,
        victim: victim?.i,
      });
      fieldDamage.collapse(wrecks.at(-1)!, depth);
    }
  }
  function contact(
    src: Actor,
    b: Actor,
    t: number,
    mult: number,
    technique: Hit["technique"],
    combo: string,
    secondary = false,
  ) {
    const hit: Hit = {
      from: src.i,
      to: b.i,
      x: src.x,
      z: src.z,
      launch: t,
      time: t,
      technique,
      combo,
      secondary,
    };
    hits.push(hit);
    pending.push({ hit, power: src.stat.power * mult });
  }
  function link(src: Actor, b: Actor, tick: number, counter: boolean) {
    const e = plan(
      src,
      b,
      tick,
      hz,
      sites,
      broken,
      src.grabs,
      stunt(),
      counter,
      src.lastDuel,
    );
    // Reserve a real third fighter, including their recovery. Never pull
    // ranged units, pinned allies or a fighter committed to another duel.
    let ally: Actor | undefined;
    // Space out assists in crowded formations so a wave of simultaneous
    // grabs leaves uncommitted fighters for collisions and normal attacks.
    const eligible = (a: Actor) =>
      a.kind >= 17 && a.stat.range < 5 && !a.profile.cyber;
    if (
      !counter &&
      eligible(src) &&
      eligible(b) &&
      fighters.length >= 3 &&
      (fighters.length <= 6 || (tick + src.i + b.i) % 3 === 0)
    ) {
      let best = 4.6 ** 2;
      for (const u of fighters) {
        if (
          u === src ||
          u === b ||
          !eligible(u) ||
          !u.hp ||
          u.busy ||
          u.respite > e.start ||
          u.snared > e.start ||
          u.slow > e.start ||
          u.weakened > e.start ||
          u.lift > 0.45 ||
          u.airborne
        )
          continue;
        const saving = u.side === b.side;
        const d = distance(u, saving ? src : b);
        if (
          d >= best ||
          (saving && src.profile.titan && !u.profile.titan && !u.profile.mind)
        )
          continue;
        best = d;
        ally = u;
      }
      if (ally) {
        const saving = ally.side === b.side;
        const high = src.profile.titan || ally.profile.flyer;
        e.kind = saving
          ? "rescue"
          : high && src.lastDuel !== "relay"
            ? "relay"
            : "pincer";
        e.partner = {
          i: ally.i,
          x: ally.x,
          z: ally.z,
          y: (ally.champion?.flight ?? 0) * ally.altitude + ally.lift,
        };
        e.yaw = e.angle;
        e.site = -1;
        e.carry = 0;
        e.end = (tick + lengths[e.kind]) / hz;
        // Enter on the helper's own side of the line.
        const cross =
          (ally.x - src.x) * Math.cos(e.angle) -
          (ally.z - src.z) * Math.sin(e.angle);
        e.hand = (cross < 0 ? -1 : 1) * (e.kind === "relay" ? 1 : -1);
      }
    }
    if (footwork(e.kind) || combination(e.kind))
      src.lastDuel = b.lastDuel = e.kind;
    if (!counter) src.grabs++;
    active.add(e);
    exchanges.push(e);
    struck.set(e, new Set());
    for (const unit of ally ? [src, b, ally] : [src, b]) {
      unit.busy = e;
      unit.respite = e.end + (counter ? 0.76 : 1.14);
      unit.ready = Math.max(unit.ready, e.end + (unit === src ? 0.21 : 0.34));
      unit.dx = unit.dz = unit.vy = unit.kx = unit.kz = 0;
      unit.airborne = false;
    }
  }
  let end = Infinity;
  const distance = (a: Actor, b: Actor) => (b.x - a.x) ** 2 + (b.z - a.z) ** 2;
  for (let tick = 0; tick <= hz * 180; tick++) {
    const t = tick / hz;
    const alive = fighters.filter((f) => f.hp > 0);
    if (!alive.some((a) => a.side === 0) || !alive.some((a) => a.side === 1))
      end = Math.min(end, t + 2.24);
    // All participants share a clock. Ordinary targeting cannot pull them
    // apart while the hold is live. Outside hits can interrupt a carry.
    for (const e of active) {
      const a = fighters[e.from],
        b = fighters[e.to],
        c = e.partner && fighters[e.partner.i];
      if (
        !a.hp ||
        !b.hp ||
        (c && (!c.hp || c.snared > t || c.slow > t)) ||
        ((a.snared > t || a.slow > t) &&
          e.kind !== "riposte" &&
          t < e.end - 0.48)
      ) {
        e.abort = t;
        active.delete(e);
        a.busy = b.busy = undefined;
        if (c) c.busy = undefined;
        continue;
      }
      const pose = stage(e, t);
      const flying = e.kind === "reversal" ? a : b;
      const ox = flying.x,
        oz = flying.z,
        oy = flying.lift;
      a.x = pose.ax;
      a.z = pose.az;
      b.x = pose.bx;
      b.z = pose.bz;
      a.altitude = b.altitude = 0;
      a.lift = pose.ay;
      b.lift = pose.by;
      if (c && "cx" in pose) {
        c.x = pose.cx;
        c.z = pose.cz;
        c.lift = pose.cy;
        c.altitude = 0;
        const target = e.kind === "rescue" ? a : b;
        const turn = Math.atan2(target.x - c.x, target.z - c.z) - c.angle;
        c.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.74;
      }
      const theta =
        e.kind === "bridge" ? e.angle : Math.atan2(b.x - a.x, b.z - a.z);
      for (const unit of [a, b]) {
        const turn = theta + (unit === a ? 0 : Math.PI) - unit.angle;
        unit.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.82;
      }
      const age = t - e.start,
        air = e.kind === "dive" || e.kind === "reversal";
      const reverse = e.kind === "reversal";
      const src = reverse ? b : a,
        victim = reverse ? a : b;
      if (
        air &&
        Math.round(age * hz) === 9 &&
        b.profile.flyer &&
        b.stat.range < 5
      )
        contact(b, a, t, 0.23, "strike", "Midair hook");
      if (air && Math.round(age * hz) === 14)
        contact(
          src,
          victim,
          t,
          0.41,
          "strike",
          reverse ? "Break hold" : "Sky strike",
        );
      for (const beat of beats[e.kind] ?? []) {
        if (Math.round(age * hz) !== beat.tick) continue;
        if (beat.helper && c)
          contact(c, beat.reverse ? a : b, t, beat.mult, "strike", beat.name);
        else if (beat.reverse) contact(b, a, t, beat.mult, "strike", beat.name);
        else contact(a, b, t, beat.mult, "strike", beat.name);
      }
      const noLanding = combination(e.kind) && !grounds(e.kind);
      const slip = e.kind === "riposte" || footwork(e.kind) || noLanding;
      if (!slip && pose.letGo > 0) {
        // Sweep the released body over the entire tick, including at
        // high launch speeds. A body can transfer momentum only once.
        const vx = victim.x - ox,
          vz = victim.z - oz,
          vy = victim.lift - oy;
        const length = vx * vx + vz * vz + vy * vy;
        const samples = Math.max(1, Math.ceil(Math.sqrt(length) / 0.62));
        for (let n = 1; n <= samples; n++)
          smash(
            ox + (vx * n) / samples,
            oz + (vz * n) / samples,
            oy + (vy * n) / samples + 0.79,
            Math.max(0.65, victim.stat.r),
            t,
            src,
            victim,
          );
        const touched = struck.get(e)!;
        for (const o of alive) {
          if (
            o.side === src.side ||
            o === victim ||
            o.busy ||
            touched.has(o.i) ||
            length < 0.03
          )
            continue;
          const rx = o.x - ox,
            rz = o.z - oz,
            ry = o.lift + o.altitude * (o.champion?.flight ?? 0) - oy;
          const u = Math.min(
            1,
            Math.max(0, (rx * vx + rz * vz + ry * vy) / length),
          );
          if (
            Math.hypot(rx - u * vx, ry - u * vy, rz - u * vz) >
            victim.stat.r + o.stat.r
          )
            continue;
          touched.add(o.i);
          const impulse = Math.min(
            2.4,
            (Math.sqrt(length) * 2 * victim.stat.r) /
              (o.stat.r + victim.stat.r),
          );
          o.impulseSource = src.i;
          o.kx += (vx * impulse) / Math.sqrt(length);
          o.kz += (vz * impulse) / Math.sqrt(length);
          o.ready = Math.max(o.ready, t + 0.27);
          contact(
            src,
            o,
            t,
            0.28 + 0.19 * impulse,
            "collision",
            "Body collision",
            true,
          );
        }
      }
      if (t >= e.end) {
        const through = wrecks.some(
          (w) => w.victim === victim.i && w.time >= e.start,
        );
        if (!noLanding)
          contact(
            src,
            victim,
            t,
            slip
              ? 0.77
              : through
                ? 1.04
                : e.kind === "slam" || e.kind === "crusher"
                  ? 0.93
                  : air
                    ? 0.74
                    : 0.68,
            slip ? "counter" : "landing",
            through ? "Wall breaker" : labels[e.kind],
          );
        if (!slip) {
          const r = Math.min(3.5, 1.2 + src.stat.power * 0.011);
          dents.push({ time: t, x: victim.x, z: victim.z, r });
          smash(victim.x, victim.z, 0.3, r, t, src, victim);
          let count = 0;
          for (const o of alive)
            if (
              o !== victim &&
              o.side !== src.side &&
              o.lift < 1.2 &&
              distance(o, victim) < r * r
            ) {
              contact(src, o, t, 0.32, "collision", "Shockwave", true);
              if (++count === 4) break;
            }
        }
        a.busy = b.busy = undefined;
        if (c) c.busy = undefined;
        active.delete(e);
      }
    }
    // Decide movement and attacks from the same snapshot for both armies.
    const guards = alive.filter((a) => a.champion?.id === "argall");
    const support = alive.filter((a) =>
      [
        "john",
        "prime",
        "thor",
        "peter",
        "steve",
        "scott",
        "robot",
        "eve",
      ].includes(a.profile.id),
    );
    for (const a of alive) {
      const spec = a.champion,
        key = spec?.id;
      a.dx = a.dz = 0;
      if (a.busy) continue;
      if (a.lift > 0 || a.vy !== 0) {
        a.vy -= 15 / hz;
        a.lift += a.vy / hz;
        if (a.lift <= 0) {
          if (a.vy < -5 && a.airborne && dents.length < 220)
            dents.push({
              time: t,
              x: a.x,
              z: a.z,
              r: Math.min(1.45, -a.vy * 0.13),
            });
          a.lift = 0;
          a.vy = a.vy < -6 ? -a.vy * 0.2 : 0;
          a.airborne = false;
        }
      }
      if (a.lift > 1.33 && !a.profile.flyer && a.stat.range < 5) continue;
      if (
        (key === "logan" || key === "wade") &&
        a.hp < a.stat.hp &&
        a.reserve > 0
      ) {
        const regen = Math.min(
          a.stat.hp - a.hp,
          a.reserve,
          (t - a.impact > 0.7 ? 38 : 16) / hz,
        );
        a.hp += regen;
        a.reserve -= regen;
      }
      const fastball =
        key === "logan" &&
        a.last < 0 &&
        support.some(
          (p) =>
            p.side === a.side &&
            p.profile.id === "peter" &&
            distance(a, p) < 144,
        );
      let target: Actor | undefined,
        best = Infinity,
        score = Infinity;
      for (const b of alive) {
        if (a.side === b.side) continue;
        if (b.lift > Math.max(1.4, a.stat.range) && a.stat.range < 5) continue;
        const d = distance(a, b);
        const weight = a.kind === 14 && b.stat.range > 5 ? 0.1 : 1;
        const rank =
          key === "magneto" && b.profile.metal
            ? d * 0.025
            : key === "shock"
              ? d / b.stat.hp ** 2
              : (key === "sound" || key === "jazz") && b.profile.viltrum
                ? d * 0.04
                : (key === "scream" || key === "widow") && b.profile.circuitry
                  ? d * 0.08
                  : key === "jean"
                    ? d / b.stat.speed ** 2
                    : key === "beast"
                      ? d / b.stat.hp ** 2
                      : key === "kregg"
                        ? d * (b.hp / b.stat.hp) ** 2
                        : (key === "anissa" ||
                              key === "dark" ||
                              key === "clint" ||
                              key === "kurt" ||
                              key === "bruce") &&
                            b.stat.range >= 5
                          ? d * 0.06
                          : a.kind === 12 && d < 27 ** 2
                            ? b.hp / 1000
                            : d * weight;
        if (rank < score) {
          target = b;
          best = d;
          score = rank;
        }
      }
      if (!target) continue;
      const b = target,
        d = Math.sqrt(best) || 0.001,
        dx = (b.x - a.x) / d,
        dz = (b.z - a.z) / d;
      // A dragon has to descend to fight at point-blank range.
      if (a.kind === 10 && a.snared > t) a.altitude = 1;
      else if (a.kind === 10)
        a.altitude +=
          (Math.min(1, Math.max(0, (6 - d) / 2.7)) - a.altitude) * 0.23;
      if (spec?.flight)
        a.altitude +=
          ((a.snared > t ? 0 : Math.max(0, Math.min(1, (d - 1.4) / 3.5))) -
            a.altitude) *
          0.31;
      if (key === "cecil" && d < 3.8 && t >= a.blink) {
        a.blink = t + 5.5;
        a.dx = -dx * 6;
        a.dz = -dz * 6;
      }
      const turn = Math.atan2(dx, dz) - a.angle;
      a.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.48;
      if (
        d >
        Math.max(
          a.stat.r + b.stat.r + 0.22,
          a.stat.range + Math.max(0, b.stat.r - 0.44),
        )
      ) {
        const warp =
          (key === "dark" || key === "kurt") &&
          a.snared <= t &&
          d > 3 &&
          t >= a.blink;
        if (warp) a.blink = t + (key === "kurt" ? 1.3 : 3.7);
        const step = warp
          ? Math.min(key === "kurt" ? 14 : 8, d - 1.22)
          : Math.min(
              d - 1,
              (a.stat.speed / hz) *
                (a.snared > t ? 0.17 : a.slow > t ? 0.38 : fastball ? 3.4 : 1),
            );
        a.dx = dx * step;
        a.dz = dz * step;
        if (a.kind === 14 && d > 5) a.dz += Math.sign(a.z || 1) * step * 0.45;
      } else if (t >= a.ready) {
        const charge =
          (a.kind === 3 || a.kind === 9 || a.kind === 16) && a.last < 0;
        a.last = t;
        a.strikes++;
        a.chain = a.lock === b.i ? Math.min(5, a.chain + 1) : 1;
        a.lock = b.i;
        const fury = 1 - a.hp / a.stat.hp;
        const team = (name: string) =>
          support.some(
            (p) =>
              p.side === a.side &&
              p !== a &&
              p.profile.id === name &&
              distance(a, p) < 64,
          );
        const partner = fastball
          ? "Fastball special"
          : key === "tony" && team("thor")
            ? "Lightning overcharge"
            : key === "mark" && team("eve")
              ? "Prism assist"
              : a.profile.cyber && a.kind <= 62 && team("prime")
                ? "Convoy"
                : key === "clint" && team("steve")
                  ? "Shield cover"
                  : key === "jean" && team("scott")
                    ? "Psychic link"
                    : key === "tech" && team("robot")
                      ? "Shared targeting"
                      : key === "widow" && team("steve")
                        ? "Shield cover"
                        : "";
        const surge =
          key === "hulk"
            ? 1 + fury * 0.95
            : key === "flash" || key === "shock"
              ? 1 + 0.18 * (a.chain - 1)
              : key === "tony" && a.strikes % 3 === 0
                ? 1.8
                : key === "prime" && a.strikes === 1
                  ? 1.52
                  : key === "kal" && a.strikes === 1
                    ? 1.6
                    : key === "kara" && a.strikes % 2 === 0
                      ? 1.28
                      : 1;
        const bonus = a.stored;
        a.stored = 0;
        const charged = key === "tony" && a.charge > t;
        const heat = (key === "kal" || key === "kara") && a.strikes % 3 === 0;
        const teamBoost =
          partner === "Convoy"
            ? 1.12
            : partner === "Lightning overcharge"
              ? 1.39
              : partner === "Fastball special"
                ? 2.5
                : partner === "Prism assist"
                  ? 1.19
                  : partner === "Psychic link"
                    ? 1.17
                    : 1;
        if (key === "thor" && a.strikes % 2 === 1)
          for (const p of alive) {
            if (
              p.side === a.side &&
              p.profile.id === "tony" &&
              distance(a, p) < 144
            )
              p.charge = t + 1.7;
          }
        a.ready =
          t +
          a.stat.period *
            (key === "grievous" && a.hp < a.stat.hp * 0.38
              ? 1.28
              : key === "vader" && a.hp < a.stat.hp * 0.28
                ? 1.19
                : 1) *
            (0.9 + random() * 0.2) *
            (partner === "Shared targeting"
              ? 0.76
              : partner === "Shield cover"
                ? 0.81
                : 1) *
            (key === "mark" && a.hp < a.stat.hp / 2
              ? 0.66
              : key === "hulk"
                ? 1 - fury * 0.32
                : key === "arcee" && b.exposed > t
                  ? 0.5
                  : 1);
        const sig = trigger(a.kind, a.strikes);
        let form: number | undefined;
        if (!sig) {
          const pressured =
            t - a.impact < 0.63 ||
            (a.hp < a.stat.hp * 0.32 && b.hp > b.stat.hp * 0.24);
          const opening =
            b.window > t ||
            b.exposed > t ||
            b.snared > t ||
            b.airborne ||
            b.hp < b.stat.hp * 0.33;
          // In a lull, return to an ordinary attack between full sets.
          if (a.forms === 7 && !a.reset && !pressured && !opening) {
            a.reset = true;
          } else {
            const style =
              a.slot === 0
                ? 0
                : 1 + (((seed + a.slot + a.kind + a.strikes) >>> 0) % 2);
            form = chooseForm(a.forms, a.previous, pressured, opening, style);
            a.previous = form;
            a.forms = (a.forms === 7 ? 0 : a.forms) | (1 << form);
            a.reset = false;
          }
        }
        const splash =
          sig?.resolve(b.profile).splash ??
          (spec
            ? spec.splash
            : a.kind === 4 || a.kind === 16
              ? 2
              : a.kind === 11
                ? 4
                : a.kind === 5 || a.kind === 10
                  ? 3
                  : 0);
        const targets = splash
          ? [
              b,
              ...alive
                .filter(
                  (o) =>
                    o !== b &&
                    o.side !== a.side &&
                    (a.kind !== 4 || distance(o, a) < 6.25) &&
                    distance(o, b) <
                      (key === "cecil"
                        ? 15
                        : a.profile.cyber
                          ? 9
                          : spec
                            ? 8
                            : a.kind === 11
                              ? 9
                              : 5),
                )
                .slice(0, splash),
            ]
          : [b];
        for (const o of targets) {
          const mounted = o.kind === 3 || o.kind === 16;
          const mult =
            (charge && o.kind !== 1 && o.kind !== 15) ||
            (a.kind === 1 && mounted)
              ? 2
              : a.kind === 2 && o.kind === 0
                ? 0.5
                : o.kind === 15 && a.stat.range > 5
                  ? 0.64
                  : 1;
          const skill =
            key === "nolan" && a.strikes === 1
              ? 2
              : key === "thragg" && (o.champion?.flight || o.kind === 10)
                ? 1.3
                : key === "conquest" && a.hp < a.stat.hp / 2
                  ? 1.47
                  : key === "kregg" && o.hp < o.stat.hp * 0.35
                    ? 1.8
                    : key === "anissa" && o.stat.range >= 5
                      ? 1.6
                      : key === "vidor" && a.strikes % 3 === 0
                        ? 2
                        : key === "thaedus" && o.profile.viltrum
                          ? 1.6
                          : key === "robot" &&
                              [0, 1, 5, 15, 16].includes(o.kind)
                            ? 1.6
                            : 1;
          const flight =
            key === "cecil"
              ? 0.91
              : spec
                ? spec.range > 5
                  ? 0.19 + d / 63
                  : key === "thula"
                    ? 0.33
                    : 0.22
                : a.kind === 2
                  ? d / 16 + 0.12
                  : a.kind === 11
                    ? 0.66 + d / 13
                    : a.kind === 5
                      ? 0.12 + d / 32
                      : a.kind === 10
                        ? 0.45
                        : a.stat.range > 5
                          ? 0.12
                          : a.kind === 4
                            ? 0.36
                            : 0.2;
          const hit: Hit = {
            attack: a.strikes,
            form: o === b ? form : undefined,
            aim:
              spec &&
              spec.range >= 5 &&
              !a.profile.sonic &&
              !a.profile.mind &&
              !a.profile.electric &&
              !a.profile.arcane &&
              key !== "magneto" &&
              key !== "john" &&
              key !== "eve" &&
              key !== "cecil" &&
              sig?.art !== "missile"
                ? [o.x, o.z, o.lift]
                : undefined,
            signature: sig?.name,
            secondary: o !== b,
            combo: heat
              ? "Heat vision"
              : bonus > 0
                ? "Kinetic discharge"
                : charged
                  ? "Lightning overcharge"
                  : partner || undefined,
            from: a.i,
            to: o.i,
            launch: t,
            time: t + flight,
            x: a.x,
            z: a.z,
          };
          hits.push(hit);
          pending.push({
            hit,
            power:
              (a.stat.power *
                mult *
                skill *
                surge *
                (a.weakened > t ? 0.69 : 1) *
                teamBoost *
                (charged ? 1.23 : 1) +
                bonus) *
              (spec ? 0.76 + random() * 0.48 : 0.88 + random() * 0.24),
          });
        }
      }
    }
    // Resolve collisions in pairs so each unit yields according to its size.
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j],
          min = a.stat.r + b.stat.r + 0.07;
        if (a.busy || b.busy || Math.abs(a.lift - b.lift) > 1.32) continue;
        if (Math.abs(a.x - b.x) > min || Math.abs(a.z - b.z) > min) continue;
        const d = Math.sqrt(distance(a, b));
        if (d >= min) continue;
        const shift = ((min - d) * 0.45) / (d || 1);
        const x = (b.x - a.x) * shift,
          z = (d ? b.z - a.z : 1) * shift;
        a.dx -= x;
        a.dz -= z;
        b.dx += x;
        b.dz += z;
      }
    }
    fieldDamage.advance(t, (s) => {
      const src = fighters[s.from];
      smash(
        s.x,
        s.z,
        0.61,
        s.radius * (s.kind === "collapse" ? 0.95 : 0.87),
        t,
        src,
        undefined,
        s.depth,
      );
      for (const a of alive) {
        const x = a.x - s.x,
          z = a.z - s.z;
        const d = Math.hypot(
          x,
          z,
          a.lift + (a.champion?.flight ?? 0) * a.altitude,
        );
        if (d >= s.radius + a.stat.r || a.busy) continue;
        const fall = Math.min(1, 1 - (d - a.stat.r) / s.radius);
        const strength = (fall * s.power) / (21 * (0.64 + a.stat.r));
        a.impulseSource = src.i;
        a.kx += (x * strength) / (d || 1);
        a.kz += (z * strength) / (d || 1);
        if (strength > 0.96) {
          a.vy = Math.max(a.vy, 2.46 * strength);
          a.airborne = true;
        }
        if (a.side === src.side || fall < 0.08) continue;
        const hit: Hit = {
          from: s.from,
          to: a.i,
          time: t,
          launch: t,
          x: s.x,
          z: s.z,
          technique: "environment",
          secondary: true,
          combo:
            s.kind === "fuel"
              ? "Fuel explosion"
              : s.kind === "collapse"
                ? "Falling rubble"
                : s.kind === "tree"
                  ? "Falling trunk"
                  : "Rock fragments",
        };
        hits.push(hit);
        pending.push({ hit, power: s.power * fall });
      }
    });
    for (let i = pending.length - 1; i >= 0; i--) {
      const { hit, power } = pending[i];
      if (hit.time > t) continue;
      pending.splice(i, 1);
      const a = fighters[hit.to];
      if (a.hp <= 0) continue;
      const environmental = hit.technique === "environment";
      const id = a.champion?.id,
        effect = environmental ? undefined : fighters[hit.from].champion;
      const src = fighters[hit.from];
      // A strike can trade on the killing tick but a fallen fighter
      // cannot finish winding up a punch. Fired projectiles survive.
      const special = !!hit.technique;
      if (
        !environmental &&
        src.stat.range < 5 &&
        hit.combo !== "Returned bolt" &&
        (deaths[src.i] < t ||
          (!special &&
            ((src.busy && src.busy.start < t) ||
              Math.abs(src.lift - a.lift) > Math.max(1.45, src.stat.range) ||
              Math.sqrt(distance(a, src)) >
                src.stat.range + a.stat.r + Math.max(1.5, a.stat.r + 1))))
      )
        continue;
      // Aimed weapons commit to the launch position. A crossing target
      // can leave the firing line before impact. Suppression and guidance
      // preserve target lock, and missed cannon shots can still hit scenery.
      if (hit.aim && a.exposed <= t && a.snared <= t) {
        const [tx, tz, ty] = hit.aim;
        const vx = tx - hit.x,
          vz = tz - hit.z,
          len = Math.hypot(vx, vz) || 1;
        const lateral = ((a.x - tx) * vz - (a.z - tz) * vx) / len;
        if (
          Math.hypot(lateral, a.lift - ty) >
          a.stat.r + (src.profile.area ? 1.36 : 0.68)
        ) {
          hit.applied = t;
          hit.evade = true;
          hit.event = "Lost lock";
          hit.damage = 0;
          hit.miss = hit.aim;
          if (!hit.secondary && src.stat.power > 70)
            smash(tx, tz, ty + 0.72, 2.36, t, src);
          continue;
        }
      }
      const rule = matchup(environmental ? 11 : src.kind, a.kind);
      // Deflect individual blaster bolts only. A returned bolt is already
      // in flight, so it can resolve after the defender moves or falls.
      if (
        !special &&
        !hit.secondary &&
        !hit.signature &&
        a.profile.saber &&
        !a.busy &&
        a.snared <= t &&
        a.dodgeReady <= t &&
        (src.profile.id === "din" || src.profile.id === "boba") &&
        src.hp > 0
      ) {
        hit.evade = true;
        hit.damage = 0;
        hit.applied = t;
        hit.event = "Deflected";
        a.dodgeReady = t + (id === "kenobi" ? 1.16 : 1.75);
        if (id !== "grievous") {
          const back: Hit = {
            from: a.i,
            to: src.i,
            x: a.x,
            z: a.z,
            launch: t,
            time: t + 0.12 + Math.sqrt(distance(a, src)) / 68,
            technique: "counter",
            combo: "Returned bolt",
          };
          hits.push(back);
          pending.push({ hit: back, power: power * 0.71 });
        }
        continue;
      }
      const canDodge =
        !special && !a.busy && a.exposed <= t && a.snared <= t && a.slow <= t;
      const freePair =
        !special &&
        !hit.secondary &&
        !src.busy &&
        !a.busy &&
        src.hp > 0 &&
        a.respite <= t &&
        src.respite <= t &&
        src.stat.range < 5 &&
        distance(src, a) < (src.stat.r + a.stat.r + 2.2) ** 2;
      const counter =
        freePair &&
        canDodge &&
        a.dodgeReady <= t &&
        stunt() < parry(a.kind, src.kind);
      if (counter || (canDodge && rule.dodge && random() < rule.dodge)) {
        hit.applied = t;
        hit.evade = true;
        hit.damage = 0;
        hit.event = id === "jonn" || id === "vision" ? "Phase" : "Dodge";
        if (
          counter ||
          (freePair && parry(a.kind, src.kind) > 0 && a.dodgeReady <= t)
        ) {
          a.dodgeReady = t + 2.3;
          link(a, src, tick, true);
          hit.event = "Counter";
          continue;
        }
        a.dx += (a.i % 2 ? 1 : -1) * 0.45 * Math.cos(a.angle);
        a.dz -= (a.i % 2 ? 1 : -1) * 0.45 * Math.sin(a.angle);
        continue;
      }
      const sig = hit.signature ? trigger(src.kind, hit.attack!) : undefined;
      const tactic =
        hit.form === undefined ? undefined : arsenal[src.kind][hit.form].tactic;
      const opening =
        a.window > t || a.exposed > t || a.snared > t || a.airborne;
      const skill =
        tactic && resolveForm(tactic, a.profile, opening, a.shield > t);
      const ability: Effect | undefined = skill ?? sig?.resolve(a.profile);
      if (tactic === "cleave" && opening) hit.converted = true;
      const field =
        effect?.id !== "shayera" &&
        support.some(
          (p) =>
            p.side === a.side &&
            p.hp > 0 &&
            p !== a &&
            p.profile.id === "john" &&
            distance(a, p) < 30,
        );
      const prism =
        effect?.id !== "shayera" &&
        support.some(
          (p) =>
            p.side === a.side &&
            p.hp > 0 &&
            p !== a &&
            p.profile.id === "eve" &&
            distance(a, p) < 37,
        );
      const guarded =
        field ||
        prism ||
        guards.some(
          (g) =>
            g !== a && g.hp > 0 && g.side === a.side && distance(a, g) < 25,
        );
      const resist =
        id === "allen"
          ? Math.min(0.4, 0.055 * a.wounds)
          : id === "eve" && fighters[hit.from].stat.range >= 5
            ? 0.44
            : 0;
      if (guarded || a.shield > t || resist > 0 || rule.scale < 0.7)
        hit.ward = true;
      const exposed = a.exposed > t,
        trap = a.snared > t;
      const exploit =
        (exposed || trap) &&
        (effect?.id === "bruce" || effect?.id === "gambit");
      // Large explosions lose energy away from the primary victim.
      const falloff = environmental
        ? 1
        : hit.secondary
          ? a.profile.flyer && src.stat.range >= 5 && a.snared <= t
            ? 0.36
            : src.profile.cyber
              ? 0.52
              : src.champion
                ? 0.73
                : 1
          : 1;
      const breach =
        !environmental &&
        a.compromised > t &&
        (src.profile.energy || src.profile.electric);
      const chain = !environmental && a.soaked > t && src.profile.electric;
      const disrupt =
        !environmental && a.charge > t && id === "tony" && src.profile.electric;
      const reactive = disrupt ? 0.35 : breach ? 1.62 : chain ? 1.55 : 1;
      if (effect?.id === "arthur" || effect?.id === "storm") a.soaked = t + 2.5;
      if (
        (effect?.id === "vision" ||
          effect?.id === "widow" ||
          effect?.id === "tony") &&
        a.profile.circuitry
      )
        a.compromised = t + 2.2;
      if (effect?.id === "scream" && id === "tony") a.charge = 0;
      if (effect?.id === "gambit" && trap)
        a.ready = Math.max(a.ready, t + 0.45);
      if (effect?.id === "shayera")
        a.weakened =
          id === "john" || id === "eve" || id === "wanda"
            ? t + 1.4
            : a.weakened;
      const dmg =
        power *
        rule.scale *
        (ability?.power ?? 1) *
        (a.window > t && !environmental && !special ? 1.09 : 1) *
        (a.shield > t ? 0.74 : 1) *
        falloff *
        reactive *
        (field ? 0.8 : prism ? 0.895 : guarded ? 0.8 : 1) *
        (1 - resist) *
        (exploit ? 1.74 : exposed ? 1.16 : 1);
      const grab =
        freePair &&
        src.snared <= t &&
        src.slow <= t &&
        src.weakened <= t &&
        grapple(src, a) &&
        !hit.combo?.includes("Heat") &&
        (src.grabs === 0 || stunt() < 0.58);
      // Bank a lethal opening hit until the landing so a light target can
      // actually be thrown. Other attackers can still interrupt the move.
      const dealt = grab && dmg >= a.hp ? Math.max(0, a.hp - 1) : dmg;
      hit.damage = Math.min(dealt, a.hp);
      a.hp = Math.max(0, a.hp - dealt);
      hit.event = breach
        ? "Systems breach"
        : chain
          ? "Conductive strike"
          : disrupt
            ? "Charge absorbed"
            : exploit
              ? "Setup exploited"
              : field
                ? "Lantern shield"
                : prism
                  ? "Matter prism"
                  : guarded
                    ? "Royal guard"
                    : rule.reason || undefined;
      if (rule.hold && !special) {
        hit.pin = rule.hold;
        hit.grounded = a.profile.flyer;
        a.snared = Math.max(a.snared, t + rule.hold);
        if (id === "flash" || id === "kurt")
          a.ready = Math.max(a.ready, t + Math.min(0.54, rule.hold));
      }
      if (rule.interrupt) a.ready = Math.max(a.ready, t + rule.interrupt);
      if (id === "panther" && src.profile.physical)
        a.stored = Math.min(110, a.stored + power * 0.35);
      if (effect && !special) {
        if (["scott", "clint", "bee", "sound"].includes(effect.id))
          a.exposed = t + 1.66;
        if (effect.id === "wanda") a.weakened = t + 1.67;
        if (effect.id === "rogue" && !a.profile.machine && src.hp > 0) {
          a.weakened = t + 1.1;
          const drain = Math.min(
            hit.damage * 0.44,
            src.reserve,
            src.stat.hp - src.hp,
          );
          src.hp += drain;
          src.reserve -= drain;
        }
      }
      a.wounds++;
      if (id === "immortal" && !a.hp && !a.revived) {
        hit.revived = true;
        a.revived = true;
        a.hp = a.stat.hp * 0.35;
      }
      if (effect?.id === "thula" || effect?.id === "gda") {
        a.slow = t + 1.12;
        if (effect.id === "gda") a.ready = Math.max(a.ready, t + 0.33);
      }
      if (!special) a.window = skill?.window ? t + skill.window : 0;
      if (skill && src.hp > 0) {
        if (skill.tempo && !src.busy)
          src.ready = Math.max(
            t + 0.08,
            src.ready - src.stat.period * skill.tempo,
          );
        if (skill.cover) {
          let ward = src,
            ratio = 1;
          for (const ally of alive) {
            if (
              ally === src ||
              ally.side !== src.side ||
              ally.hp <= 0 ||
              distance(ally, src) > 36
            )
              continue;
            if (ally.hp / ally.stat.hp < ratio) {
              ratio = ally.hp / ally.stat.hp;
              ward = ally;
            }
          }
          hit.covered = ward.i;
          ward.shield = Math.max(ward.shield, t + skill.cover);
        }
      }
      if (ability) {
        if (ability.pin) {
          hit.pin = Math.max(hit.pin ?? 0, ability.pin);
          hit.grounded = a.profile.flyer;
          a.snared = Math.max(a.snared, t + ability.pin);
        }
        if (ability.stagger) a.ready = Math.max(a.ready, t + ability.stagger);
        if (ability.slow && !(skill && (grab || a.busy)))
          a.slow = Math.max(a.slow, t + ability.slow);
        if (ability.mark) a.exposed = Math.max(a.exposed, t + ability.mark);
        if (ability.weaken)
          a.weakened = Math.max(a.weakened, t + ability.weaken);
        if (ability.shield)
          src.shield = Math.max(src.shield, t + ability.shield);
        if (ability.heal && src.hp > 0) {
          const n = Math.min(
            hit.damage * ability.heal,
            src.reserve,
            src.stat.hp - src.hp,
          );
          src.hp += n;
          src.reserve -= n;
        }
        const len = Math.max(0.05, Math.sqrt(distance(a, src))),
          ux = (a.x - src.x) / len,
          uz = (a.z - src.z) / len;
        if (!a.busy && !grab && a.hp > 0) {
          const mass = 1 / Math.max(1, a.stat.r * 0.85);
          const push =
            (ability.push ?? 0) * mass -
            Math.min(
              Math.max(0, len - src.stat.r - a.stat.r),
              ability.pull ?? 0,
            );
          const cross =
            (skill?.side ?? 0) * mass * ((hit.attack! + src.i) % 2 ? 1 : -1);
          if (cross) {
            a.kx += cross * uz;
            a.kz -= cross * ux;
          }
          if (push || cross) a.impulseSource = src.i;
          a.kx += push * ux;
          a.kz += push * uz;
          if (ability.lift) {
            a.airborne = true;
            a.vy = Math.max(a.vy, Math.sqrt(30 * ability.lift * mass));
          }
        }
        if (skill && src.hp > 0 && !src.busy && !grab && src.snared <= t) {
          const step =
            Math.min(
              skill.advance ?? 0,
              Math.max(0, len - src.stat.r - a.stat.r - 0.12),
            ) - (skill.back ?? 0);
          src.kx += ux * step;
          src.kz += uz * step;
        }
        if (
          src.hp > 0 &&
          ability.dash &&
          !hit.secondary &&
          !src.busy &&
          !grab &&
          src.snared <= t
        ) {
          const s = src.strikes % 2 ? 1 : -1;
          if (effect?.id === "kurt") {
            src.dx = a.x + ux * (a.stat.r + src.stat.r + 0.36) - src.x;
            src.dz = a.z + uz * (a.stat.r + src.stat.r + 0.36) - src.z;
          } else if (effect?.id === "spidey") {
            src.kx += ux * ability.dash;
            src.kz += uz * ability.dash;
          } else {
            src.kx += uz * s * ability.dash;
            src.kz -= ux * s * ability.dash;
          }
        }
      }
      if (grab && a.hp > 0) link(src, a, tick, false);
      if (
        !special &&
        !hit.secondary &&
        (ability?.breakRadius ||
          [5, 10, 11].includes(src.kind) ||
          src.stat.power >= 98) &&
        a.lift < 2
      ) {
        const r = ability?.breakRadius ?? (src.stat.range >= 5 ? 3.52 : 1.72);
        smash(a.x, a.z, a.lift + 1, r, t, src);
        if (r > 2 && dents.length < 220)
          dents.push({ time: t, x: a.x, z: a.z, r: r * 0.42 });
      }
      hit.applied = t;
      hit.fatal = a.hp === 0;
      a.impact = t;
      const attacker = fighters[hit.from];
      if (
        !environmental &&
        (effect?.impulse || [4, 5, 11, 16].includes(attacker.kind)) &&
        (a.stat.r < 1.4 ||
          effect?.id === "magneto" ||
          src.profile.titan ||
          src.profile.cyber)
      ) {
        const length = Math.sqrt(distance(a, attacker)) || 1;
        const impulse =
          ((effect?.impulse ?? (attacker.kind === 5 ? 1.32 : 0.78)) *
            (a.profile.cyber ? 0.62 : 1)) /
          (1 + a.stat.r);
        a.dx += ((a.x - attacker.x) / length) * impulse;
        a.dz += ((a.z - attacker.z) / length) * impulse;
      }
      if (a.hp === 0) {
        deaths[a.i] = t;
        hit.finish = chooseFinish(
          src.kind,
          a.kind,
          hit,
          seed,
          kills[src.i],
          a.lift,
        );
        const hand = (hit.hand =
          (a.i + src.i + kills[src.i] + seed) & 1 ? 1 : -1);
        const release = hit.finish
          ? releasePhysics(hit.finish, a.kind, hand)
          : undefined;
        if (
          hit.finish &&
          !hit.technique &&
          !hit.secondary &&
          !a.busy &&
          humanoid(a.kind) &&
          !a.profile.heavy &&
          !a.profile.cyber
        ) {
          const lift = liftFor(hit.finish);
          if (lift) hit.liftAtDeath = lift;
        }
        kills[attacker.i]++;
        if (humanoid(a.kind)) {
          const bearing =
            Math.atan2(
              a.x - (environmental ? hit.x : attacker.x),
              a.z - (environmental ? hit.z : attacker.z),
            ) - a.angle;
          const force =
            ([4, 5, 11, 16].includes(attacker.kind)
              ? 6.25
              : 2.26 + power * 0.029) * (a.kind === 4 ? 0.63 : 1);
          const prev = frames.at(-1),
            j = a.i * stride;
          const vx = prev ? (a.x - prev[j]) * hz : 0,
            vz = prev ? (a.z - prev[j + 1]) * hz : 0;
          const rate = Math.min(1, 13 / Math.max(0.01, Math.hypot(vx, vz)));
          const hover = a.champion?.flight ?? 0;
          const height = a.lift + hover * a.altitude + (hit.liftAtDeath ?? 0);
          const engaged = a.busy;
          const carried =
            engaged &&
            !footwork(engaged.kind) &&
            engaged.kind !== "riposte" &&
            (engaged.kind === "reversal" ? engaged.from : engaged.to) === a.i &&
            t - engaged.start > 0.16;
          const landing = carried
            ? engaged
            : hit.technique === "landing"
              ? exchanges.find(
                  (e) =>
                    (e.kind === "reversal" ? e.from : e.to) === a.i &&
                    e.start <= t &&
                    t <= (e.abort ?? e.end) + 1 / hz &&
                    !footwork(e.kind) &&
                    e.kind !== "riposte",
                )
              : undefined;
          const size = stature(a.kind);
          const pose = landing ? releasePose(landing, t, size, hz) : undefined;
          if (pose) hit.thrown = true;
          ragdolls[a.i] = tumble(
            size,
            force,
            bearing,
            debris,
            {
              height,
              x: rate * (vx * Math.cos(a.angle) - vz * Math.sin(a.angle)),
              z: rate * (vx * Math.sin(a.angle) + vz * Math.cos(a.angle)),
              y: prev
                ? Math.min(
                    6,
                    Math.max(
                      -12,
                      (height -
                        (hit.liftAtDeath ?? 0) -
                        prev[j + 9] -
                        hover * prev[j + 8]) *
                        hz,
                    ),
                  )
                : 0,
            },
            release,
            pose,
            pose ? landingFloor(dents, t, a.x, a.z, a.angle, size) : undefined,
          );
        }
      }
    }
    const frame = new Float32Array(fighters.length * stride);
    for (const a of fighters) {
      const k = a.i * stride;
      frame[k] = a.x;
      frame[k + 1] = a.z;
      frame[k + 2] = a.angle;
      frame[k + 3] = a.walk;
      frame[k + 4] = a.last;
      frame[k + 5] = a.impact;
      frame[k + 6] = a.hp;
      frame[k + 7] = kills[a.i];
      frame[k + 8] = a.altitude;
      frame[k + 9] = a.lift;
      if (a.busy) continue;
      if (a.hp > 0) {
        a.dx += a.kx * 0.47;
        a.dz += a.kz * 0.47;
        a.kx *= 0.53;
        a.kz *= 0.53;
        if (Math.hypot(a.kx, a.kz) > 0.12 && a.lift < 4)
          smash(
            a.x + a.dx,
            a.z + a.dz,
            a.lift + 0.63,
            a.stat.r,
            t,
            fighters[a.impulseSource],
            a,
          );
        // Glide around intact buildings. A charging heavy can demolish
        // a wall. Ignore low cover under a flying or vaulting fighter.
        for (let j = 0; j < sites.length; j++) {
          const s = sites[j],
            r = s.r + a.stat.r * 0.74;
          if (
            broken.has(j) ||
            Math.abs(a.x + a.dx - s.x) >= r ||
            Math.abs(a.z + a.dz - s.z) >= r ||
            a.lift + (a.champion?.flight ?? 0) * a.altitude >= s.h ||
            a.kind === 10
          )
            continue;
          const x = a.x + a.dx - s.x,
            z = a.z + a.dz - s.z,
            d = Math.hypot(x, z);
          if (d >= r) continue;
          if (
            a.profile.titan ||
            a.profile.cyber ||
            a.kind === 5 ||
            a.kind === 4 ||
            Math.hypot(a.kx, a.kz) > 0.18
          ) {
            smash(a.x + a.dx, a.z + a.dz, 0.58, a.stat.r, t, a);
            continue;
          }
          const nx = d ? x / d : 1,
            nz = d ? z / d : 0;
          const turn =
            (a.dx * nz - a.dz * nx >= 0 ? 1 : -1) *
            Math.min(0.16, Math.hypot(a.dx, a.dz)) *
            0.71;
          a.dx += nx * (r - d) + turn * nz;
          a.dz += nz * (r - d) - turn * nx;
        }
        a.x += a.dx;
        a.z += a.dz;
        a.walk += Math.hypot(a.dx, a.dz);
      }
    }
    frames.push(frame);
    if (t >= end) break;
  }
  return {
    frames,
    exchanges,
    wrecks,
    failures: fieldDamage.failures,
    dents,
    hits,
    deaths,
    ragdolls,
    kills,
    duration: (frames.length - 1) / hz,
  };
}
