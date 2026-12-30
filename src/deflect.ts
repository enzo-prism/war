import { chain } from "./articulation.ts";
import * as T from "three";
import { nearest, shell, torso, type Capsule, type Shell } from "./spacing.ts";
import type { State } from "./poses.ts";
import { hero } from "./cast.ts";
import { profiles } from "./affinity.ts";
import { ease } from "./motion.ts";
const V = T.Vector3,
  Y = new V(0, 1, 0),
  Z = new V(0, 0, 1);
export type Weapon = Capsule & {
  owner: Shell;
  grip: T.Vector3;
  axis: T.Vector3;
  lo: number;
  hi: number;
  slot: number;
  frame: T.Quaternion;
  weight: number;
  arm: number;
};
export function weapons(s: Shell): Weapon[] {
  const { body: a, h } = s,
    { root, k, data: d, gear: g } = a;
  const set: Weapon[] = [];
  function add(
    grip: T.Vector3,
    axis: T.Vector3,
    lo: number,
    hi: number,
    r: number,
    slot: number,
    frame: T.Quaternion,
    weight = 1,
    arm = 0,
  ) {
    set.push({
      owner: s,
      grip,
      axis,
      a: grip.clone().addScaledVector(axis, lo),
      b: grip.clone().addScaledVector(axis, hi),
      lo,
      hi,
      slot,
      frame,
      weight,
      arm,
      r,
      part: "arm",
    });
  }
  if (g && [0, 1, 6, 7, 12, 13, 14].includes(k)) {
    const gun = [6, 7, 12].includes(k);
    const axis = (gun ? Z : Y)
      .clone()
      .applyEuler(new T.Euler(g.pitch, g.yaw, g.roll, "YXZ"))
      .applyQuaternion(root.quaternion);
    add(
      new V(g.x, g.y, g.z).applyQuaternion(root.quaternion).add(root.position),
      axis,
      k === 1 ? -0.962 : gun ? -0.37 : -0.112,
      k === 1 || k === 7 ? 1.46 : k === 12 ? 1.18 : k === 6 ? 0.73 : 1,
      gun ? 0.052 : 0.029,
      0,
      root.quaternion,
    );
  } else if (profiles[k].saber || [43, 49, 72, 87, 88].includes(k)) {
    const rot = torso(a);
    for (const side of [-1, 1]) {
      const slot = side < 0 ? 92 : 96,
        j = d[55] * side > 0 ? 52 : 60;
      if (d[slot + 3] < 0.015 || side * d[j + 3] < 0.015) continue;
      const hand = new V(0.304 * hero(k)!.build * side, 0.51, d[88])
        .add(new V().fromArray(d, j))
        .add(new V().fromArray(d, j + 4))
        .multiplyScalar(0.5 * h)
        .applyQuaternion(rot)
        .add(new V(0, 0.5 * h, 0).applyQuaternion(root.quaternion))
        .add(root.position);
      const half = h * 0.5;
      const len =
        k === 78 && side > 0
          ? 0.82
          : k === 83 || k === 87
            ? 1.03
            : k === 88
              ? 0.965
              : k === 49 || k === 72
                ? 0.42
                : k === 43
                  ? 0.65
                  : 1.19;
      add(
        hand,
        new V().fromArray(d, slot).normalize().applyQuaternion(rot),
        half * (k === 88 ? -0.965 : k === 79 ? -1.19 : -0.13),
        half * len,
        half * ([49, 72].includes(k) ? 0.113 : 0.026),
        slot,
        rot,
        ease(0.03, 0.64, side * d[j + 3]),
        j,
      );
    }
  }
  return set;
}
const n = new V(),
  axis = new V(),
  spin = new T.Quaternion(),
  local = new V(),
  rot = new T.Quaternion(),
  euler = new T.Euler(0, 0, 0, "YXZ");
function avoid(w: Weapon, p: Capsule, soft: number) {
  const t = nearest(w, p, n),
    r = w.r + p.r;
  if (n.lengthSq() >= r * r) return;
  const lever = w.lo + (w.hi - w.lo) * t;
  const depth = r - n.length();
  if (depth < 0.0005) return;

  // A thrust meeting a breastplate backs the hand up. A grazing strike
  // imparts torque about the grip. The hilt and blade never change length.
  if (n.lengthSq() < 1e-9) n.set(-w.axis.z, 0, w.axis.x);
  if (n.lengthSq() < 1e-9) n.set(1, 0, 0);
  n.normalize();
  respond(w, lever, depth * soft * w.weight);
}
function respond(w: Weapon, lever: number, reach: number) {
  const self = w.owner.body,
    h = w.owner.h;
  const axial = n.dot(w.axis);
  if (!w.slot) {
    const g = self.gear!;
    local
      .copy(n)
      .multiplyScalar(
        reach * (0.18 + 0.62 * (1 - ease(0.04, 0.38, Math.abs(lever)))),
      );
    local
      .addScaledVector(w.axis, reach * axial * 0.66)
      .applyQuaternion(rot.copy(w.frame).invert());
    axis.set(g.x, g.y, g.z).add(local);
    const pivot = new V(-0.129 * h, 0.742 * h, -0.017 * h);
    axis
      .sub(pivot)
      .clampLength(0.091 * h, 0.367 * h)
      .add(pivot);
    local
      .set(axis.x - g.x, axis.y - g.y, axis.z - g.z)
      .clampLength(0, Math.min(0.063 * h, reach));
    g.x += local.x;
    g.y += local.y;
    g.z += local.z;
    w.grip.add(local.applyQuaternion(w.frame));
  } else if (w.arm && Math.abs(lever) < 0.35 * h) {
    // Recoil through the elbow on axial contact. Retain the current pole
    // instead of selecting the opposite elbow branch on a parry.
    const d = self.data,
      j = w.arm;
    const pole = new V().fromArray(d, j),
      hand = pole.clone().add(local.fromArray(d, j + 4));
    const retreat = local
      .copy(n)
      .multiplyScalar(0.44)
      .addScaledVector(w.axis, axial * 0.54)
      .multiplyScalar((2 * reach) / h)
      .clampLength(0, 0.052)
      .applyQuaternion(rot.copy(w.frame).invert());
    const goal = hand.clone().add(retreat);
    chain(d, j, goal, 0.32, 0.357, pole.x, pole.y, pole.z, d[j + 3]);
    w.grip.add(
      pole
        .fromArray(d, j)
        .add(local.fromArray(d, j + 4))
        .sub(hand)
        .multiplyScalar(h * 0.5)
        .applyQuaternion(w.frame),
    );
  }
  axis
    .copy(w.axis)
    .addScaledVector(
      n,
      Math.sign(lever) *
        Math.min(0.32, reach / Math.max(0.15, Math.abs(lever))),
    )
    .normalize();
  if (w.slot)
    local
      .copy(axis)
      .applyQuaternion(rot.copy(w.frame).invert())
      .toArray(self.data, w.slot);
  else {
    const g = self.gear!;
    spin.setFromUnitVectors(w.axis, axis);
    rot
      .copy(w.frame)
      .invert()
      .multiply(spin)
      .multiply(w.frame)
      .multiply(spin.setFromEuler(euler.set(g.pitch, g.yaw, g.roll)));
    euler.setFromQuaternion(rot);
    g.pitch = euler.x;
    g.yaw = euler.y;
    g.roll = euler.z;
  }
  w.axis.copy(axis);
  w.a.copy(w.grip).addScaledVector(axis, w.lo);
  w.b.copy(w.grip).addScaledVector(axis, w.hi);
}
// Immutable weapon samples keep sweeping independent of seek direction.
// Work in the defender's translating frame, so a fast moving target can
// run into a stationary edge as well as the reverse.
export type Start = {
  roots: T.Vector3[];
  edges: Map<number, [T.Vector3, T.Vector3]>;
};
export function startEdges(bodies: Shell["body"][]): Start {
  const edges: Start["edges"] = new Map();
  for (const a of bodies) {
    if (a.dead || (!a.gear && a.k < 17) || a.k >= 89) continue;
    if (
      ![0, 1, 6, 7, 12, 13, 14, 43, 49, 72, 87, 88].includes(a.k) &&
      !profiles[a.k].saber
    )
      continue;
    for (const w of weapons(shell(a)))
      edges.set(a.i * 128 + w.slot, [w.a, w.b]);
  }
  return { roots: bodies.map((a) => a.root.position.clone()), edges };
}
export function sweepEdge(
  w: Weapon,
  old: [T.Vector3, T.Vector3],
  target: Shell,
  origin: T.Vector3,
) {
  const shift = target.body.root.position.clone().sub(origin);
  const path: Capsule = { a: new V(), b: new V(), r: w.r, part: "arm" };
  for (const u of [0.99, 0.69, 0.39, 0.03]) {
    path.a.lerpVectors(old[0], old[1], u).add(shift);
    path.b.lerpVectors(w.a, w.b, u);
    const dist = path.a.distanceTo(path.b);
    if (dist < 0.065 || dist > 1.7) continue;
    const movement = path.b.clone().sub(path.a);
    for (const p of target.parts) {
      if (p.part === "arm" || p.part === "leg") continue;
      const t = nearest(path, p, n),
        radius = p.r + w.r;
      const gap = n.lengthSq();
      if (t <= 0 || t >= 1 || gap >= radius * radius) continue;
      const back = Math.sqrt(radius * radius - gap) / dist;
      // Contact on the entry side, before the endpoint exits the far side.
      if (t < back) continue;
      n.addScaledVector(movement, -back).normalize();
      respond(
        w,
        w.lo + (w.hi - w.lo) * u,
        Math.min(0.115, (1 - t + back) * dist) * w.weight,
      );
      return;
    }
  }
}
export function deflect(
  shells: Shell[],
  s: State[],
  finish = false,
  start?: Start,
) {
  const blades = shells.flatMap(weapons);
  if (!blades.length) return;
  const neighbours = blades.map((w) =>
    shells.filter((o) => {
      const r = Math.max(-w.lo, w.hi) + w.r + 0.24,
        g = w.grip;
      return (
        o.min < g.x + r &&
        o.max > g.x - r &&
        o.near < g.z + r &&
        o.far > g.z - r &&
        o.low < g.y + r &&
        o.high > g.y - r
      );
    }),
  );
  if (start)
    for (let i = 0; i < blades.length; i++) {
      const w = blades[i],
        old = start.edges.get(w.owner.body.i * 128 + w.slot);
      if (old)
        for (const o of neighbours[i])
          if (o !== w.owner) sweepEdge(w, old, o, start.roots[o.body.i]);
    }
  for (let pass = 0; pass < (finish ? 2 : 3); pass++) {
    for (let i = 0; i < blades.length; i++) {
      const w = blades[i];
      for (let j = i + 1; j < blades.length; j++) {
        const b = blades[j];
        if (w.owner === b.owner || w.grip.distanceToSquared(b.grip) > 12)
          continue;
        const share = s[w.owner.body.i].guard
          ? 0.24
          : s[b.owner.body.i].guard
            ? 0.76
            : 0.5;
        avoid(w, b, share);
        avoid(b, w, 1 - share);
      }
      for (const o of neighbours[i]) {
        const own = o === w.owner;
        for (const p of o.parts) {
          if (own && (p.part === "arm" || [6, 7, 12].includes(o.body.k)))
            continue;
          if (
            p.part === "arm" &&
            !own &&
            o.body.pair &&
            o.body.pair === w.owner.body.pair
          )
            continue;
          avoid(
            w,
            p,
            (finish ? 0.55 : 1) *
              (p.part === "arm" ? 0.34 : p.part === "guard" ? 0.94 : 0.78),
          );
        }
      }
    }
  }
}
