import type { Fighter } from "./battle.ts";
import type { Site, Wreck, Dent } from "./clash.ts";

export type Prop = {
  x: number;
  z: number;
  kind: "fuel" | "tree" | "rock";
  r: number;
  h: number;
  angle: number;
};
export type Breakage = Prop & {
  index: number;
  time: number;
  from: number;
  dx: number;
  dz: number;
  strength: number;
  depth: number;
};
export type Shock = {
  x: number;
  z: number;
  from: number;
  time: number;
  radius: number;
  power: number;
  depth: number;
  kind: Prop["kind"] | "collapse";
};
export function outposts(
  units: Fighter[],
  radius: (k: number) => number,
  sites: Site[],
) {
  const props: Prop[] = [];
  function place(
    x: number,
    z: number,
    kind: Prop["kind"],
    r: number,
    h: number,
    angle: number,
  ) {
    if (
      units.some(
        (u) => Math.hypot(u.x - x, u.z - z) < radius(u.kind) + r + 0.28,
      ) ||
      sites.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + r + 0.04) ||
      props.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r + 0.1)
    )
      return;
    props.push({ x, z, kind, r, h, angle });
  }
  for (const s of sites) {
    if (s.h < 2) continue;
    const side = Math.sign(s.x);
    const back = Math.abs(s.z) > 5;
    const v = back ? 1 : -1;
    place(s.x + side * 2.66, s.z + v * 1.18, "fuel", 0.64, 1.24, s.twist);
    place(s.x + side * 2.99, s.z - v * 1.21, "tree", 0.51, 4.5 + s.r, s.twist);
    place(s.x - side * 0.7, s.z - 2.91, "rock", 0.74, 1.37, -s.twist);
    place(s.x - side * 2.06, s.z - 2.84, "tree", 0.46, 4.6, s.twist + 2.2);
  }
  for (const side of [-1, 1]) {
    for (const [x, z, h] of [
      [5.89, -4.25, 3.9],
      [10.82, 4.6, 4.45],
      [6.76, -10.92, 5.25],
      [12.75, -4.63, 4.15],
    ]) {
      place(side * x, z, "tree", 0.46, h, z * side);
    }
    place(2.06 * side, -4.13, "fuel", 0.53, 1.05, -0.37 * side);
    place(3.38 * side, 4.62, "rock", 0.55, 0.84, side * 0.94);
    place(7.82 * side, 4.38, "fuel", 0.62, 1.21, -side * 0.5);
    place(5.32 * side, 6.84, "rock", 0.75, 1.02, side * 1.14);
  }
  return props;
}

// Pressure waves propagate on the same fixed clock as combat. A support,
// tank or trunk can fail once. Queued secondaries cannot recurse in one tick.
export function destruction(props: Prop[], sites: Site[], dents: Dent[]) {
  const broken = new Set<number>(),
    queue: Shock[] = [],
    failures: Breakage[] = [];
  function shock(
    x: number,
    z: number,
    y: number,
    r: number,
    t: number,
    from: number,
    depth = 0,
  ) {
    if (depth > 5) return;
    for (let index = 0; index < props.length; index++) {
      const p = props[index];
      if (broken.has(index) || Math.abs(p.x - x) > r + p.r || y > p.h + r)
        continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d > r + p.r) continue;
      const dx = (p.x - x) / (d || 1),
        dz = (p.z - z) / (d || 1),
        fuel = p.kind === "fuel",
        tree = p.kind === "tree";
      const strength = Math.min(1.8, Math.max(0.55, (r + 0.8) / (d + 0.9)));
      const time = t + d / 27 + (fuel ? 0.11 : 0.025);
      failures.push({ ...p, index, time, dx, dz, from, strength, depth });
      broken.add(index);
      const len = tree ? p.h * 0.76 : 0;
      queue.push({
        kind: p.kind,
        time: time + (tree ? 0.67 : fuel ? 0 : 0.28),
        x: p.x + len * dx,
        z: p.z + len * dz,
        from,
        depth: depth + 1,
        radius: fuel ? 4.25 : tree ? 1.42 : 1.09,
        power: fuel ? 44 : tree ? 17 : 9,
      });
    }
  }
  function collapse(w: Wreck, depth: number) {
    const s = sites[w.site];
    if (s.h < 2) return;
    queue.push({
      x: s.x + w.dx * 0.58,
      z: s.z + w.dz * 0.58,
      kind: "collapse",
      time: w.time + 0.41,
      from: w.from,
      depth: depth + 1,
      radius: 3.34,
      power: 26,
    });
  }
  function advance(t: number, apply: (s: Shock) => void) {
    for (let i = queue.length - 1; i >= 0; i--) {
      const s = queue[i];
      if (s.time > t) continue;
      queue.splice(i, 1);
      if (s.kind === "fuel" || s.kind === "collapse")
        dents.push({
          time: t,
          x: s.x,
          z: s.z,
          r: s.kind === "fuel" ? 2.46 : 1.72,
        });
      apply(s);
    }
  }
  return { shock, collapse, advance, failures };
}
