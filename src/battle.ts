import { cast, hero, faction, start } from "./cast.ts";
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
        first + Math.max(1, Math.floor(width / 1.64)),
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
  fatal?: boolean;
  time: number;
  x: number;
  z: number;
};
export type Replay = {
  frames: Float32Array[];
  hits: Hit[];
  duration: number;
  deaths: number[];
  ragdolls: (Float32Array | null)[];
  kills: number[];
};
export const stride = 9;
export function simulate(units: Fighter[], seed: number): Replay {
  const random = seeded(seed),
    hits: Hit[] = [],
    frames: Float32Array[] = [];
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
    champion: hero(u.kind),
    strikes: 0,
    wounds: 0,
    revived: false,
    slow: 0,
    blink: 0,
  }));
  type Actor = (typeof fighters)[number];
  const deaths = fighters.map(() => Infinity);
  const ragdolls: (Float32Array | null)[] = units.map(() => null),
    kills = units.map(() => 0);
  const debris = seeded(seed ^ 1721);
  const pending: { hit: Hit; power: number }[] = [];
  let end = Infinity;
  const distance = (a: Actor, b: Actor) => (b.x - a.x) ** 2 + (b.z - a.z) ** 2;
  for (let tick = 0; tick <= hz * 180; tick++) {
    const t = tick / hz;
    const alive = fighters.filter((f) => f.hp > 0);
    if (!alive.some((a) => a.side === 0) || !alive.some((a) => a.side === 1))
      end = Math.min(end, t + 2.24);
    // Decide movement and attacks from the same snapshot for both armies.
    const guards = alive.filter((a) => a.champion?.id === "argall");
    for (const a of alive) {
      const spec = a.champion,
        key = spec?.id;
      a.dx = a.dz = 0;
      let target: Actor | undefined,
        best = Infinity,
        score = Infinity;
      for (const b of alive) {
        if (a.side === b.side) continue;
        const d = distance(a, b);
        const weight = a.kind === 14 && b.stat.range > 5 ? 0.1 : 1;
        const rank =
          key === "beast"
            ? d / b.stat.hp ** 2
            : key === "kregg"
              ? d * (b.hp / b.stat.hp) ** 2
              : (key === "anissa" || key === "dark") && b.stat.range >= 5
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
      if (a.kind === 10)
        a.altitude +=
          (Math.min(1, Math.max(0, (6 - d) / 2.7)) - a.altitude) * 0.23;
      if (spec?.flight)
        a.altitude +=
          (Math.max(0, Math.min(1, (d - 1.4) / 3.5)) - a.altitude) * 0.31;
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
        const warp = key === "dark" && d > 3 && t >= a.blink;
        if (warp) a.blink = t + 3.7;
        const step = warp
          ? Math.min(8, d - 1.22)
          : (a.stat.speed / hz) * (a.slow > t ? 0.38 : 1);
        a.dx = dx * step;
        a.dz = dz * step;
        if (a.kind === 14 && d > 5) a.dz += Math.sign(a.z || 1) * step * 0.45;
      } else if (t >= a.ready) {
        const charge =
          (a.kind === 3 || a.kind === 9 || a.kind === 16) && a.last < 0;
        a.last = t;
        a.strikes++;
        a.ready =
          t +
          a.stat.period *
            (0.9 + random() * 0.2) *
            (key === "mark" && a.hp < a.stat.hp / 2 ? 0.59 : 1);
        const splash = spec
          ? spec.splash
          : a.kind === 4 || a.kind === 16
            ? 2
            : a.kind === 11
              ? 4
              : a.kind === 5 || a.kind === 10
                ? 3
                : 0;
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
                      (key === "cecil" ? 15 : spec ? 8 : a.kind === 11 ? 9 : 5),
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
                        : key === "thaedus" && faction(o.kind) === 1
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
          const hit = {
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
            power: a.stat.power * mult * skill * (0.88 + random() * 0.24),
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
    for (let i = pending.length - 1; i >= 0; i--) {
      const { hit, power } = pending[i];
      if (hit.time > t) continue;
      pending.splice(i, 1);
      const a = fighters[hit.to];
      if (a.hp <= 0) continue;
      const id = a.champion?.id,
        effect = fighters[hit.from].champion;
      const guarded = guards.some(
        (g) => g !== a && g.hp > 0 && g.side === a.side && distance(a, g) < 25,
      );
      const resist =
        id === "allen"
          ? Math.min(0.4, 0.055 * a.wounds)
          : id === "eve" && fighters[hit.from].stat.range >= 5
            ? 0.44
            : 0;
      if (guarded || resist > 0) hit.ward = true;
      a.hp = Math.max(0, a.hp - power * (guarded ? 0.8 : 1) * (1 - resist));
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
      hit.applied = t;
      hit.fatal = a.hp === 0;
      a.impact = t;
      const attacker = fighters[hit.from];
      if (
        (effect?.impulse || [4, 5, 11, 16].includes(attacker.kind)) &&
        a.stat.r < 1.4
      ) {
        const length = Math.sqrt(distance(a, attacker)) || 1;
        const impulse =
          (effect?.impulse ?? (attacker.kind === 5 ? 1.32 : 0.78)) /
          (1 + a.stat.r);
        a.dx += ((a.x - attacker.x) / length) * impulse;
        a.dz += ((a.z - attacker.z) / length) * impulse;
      }
      if (a.hp === 0) {
        deaths[a.i] = t;
        kills[attacker.i]++;
        if (humanoid(a.kind)) {
          const bearing =
            Math.atan2(a.x - attacker.x, a.z - attacker.z) - a.angle;
          const force =
            ([4, 5, 11, 16].includes(attacker.kind)
              ? 6.25
              : 2.26 + power * 0.029) * (a.kind === 4 ? 0.63 : 1);
          ragdolls[a.i] = tumble(
            a.champion?.height ?? (a.kind === 4 ? 3.58 : 1.85),
            force,
            bearing,
            debris,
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
      if (a.hp > 0) {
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
    hits,
    deaths,
    ragdolls,
    kills,
    duration: (frames.length - 1) / hz,
  };
}
