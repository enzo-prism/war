import { chain } from "./articulation.ts";
import { dna } from "./omnitrix.ts";
import * as T from "three";
import { hero } from "./cast.ts";
import { stature } from "./dimensions.ts";
import { surface, type BodyPose } from "./contact.ts";
import { humanoid } from "./physics.ts";
import { types } from "./battle.ts";
import { profiles } from "./affinity.ts";
import { ease } from "./motion.ts";
import type { State } from "./poses.ts";

const V = T.Vector3,
  clamp = T.MathUtils.clamp;
type Part = "core" | "head" | "leg" | "plate" | "guard" | "arm";
export type Capsule = {
  a: T.Vector3;
  b: T.Vector3;
  r: number;
  part: Part;
  j?: number;
};
export type Shell = {
  body: BodyPose;
  min: number;
  max: number;
  near: number;
  far: number;
  low: number;
  high: number;
  parts: Capsule[];
  mobility: number;
  h: number;
};
const d1 = new V(),
  d2 = new V(),
  gap = new V();
const eps = 1e-10;
// Closest pair on two finite segments. Point caps and parallel shafts
// are common here, especially two spears in the same rank.
export function nearest(a: Capsule, b: Capsule, normal: T.Vector3) {
  d1.subVectors(a.b, a.a);
  d2.subVectors(b.b, b.a);
  gap.subVectors(a.a, b.a);
  const u = d1.lengthSq(),
    v = d2.lengthSq(),
    q = d1.dot(d2),
    x = d1.dot(gap),
    y = d2.dot(gap);
  const denom = u * v - q * q;
  let s = denom > eps ? clamp((q * y - v * x) / denom, 0, 1) : 0;
  const t = v > eps ? clamp((s * q + y) / v, 0, 1) : 0;
  s = u > eps ? clamp((q * t - x) / u, 0, 1) : 0;
  normal.copy(gap).addScaledVector(d1, s).addScaledVector(d2, -t);
  return s;
}
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0);
export function torso(a: BodyPose) {
  const d = a.data;
  return new T.Quaternion()
    .setFromAxisAngle(
      X,
      d[101] * 0.25 +
        d[103] * 0.123 +
        0.07 * d[100] -
        0.105 * d[105] +
        d[43] * d[44],
    )
    .multiply(new T.Quaternion().setFromAxisAngle(Y, -d[42] * d[43]))
    .premultiply(a.root.quaternion);
}
export function shell(body: BodyPose, state?: State): Shell {
  const { k, root, data: d } = body,
    h = stature(k),
    spec = hero(k),
    b = spec?.build ?? (k === 4 ? 1.26 : 1);
  const alien = dna(k);
  const plate = profiles[k].armor,
    robot = profiles[k].cyber;
  const shell: Shell = {
    body,
    min: Infinity,
    max: -Infinity,
    near: Infinity,
    far: -Infinity,
    low: Infinity,
    high: -Infinity,
    parts: [],
    h,
    mobility:
      1 /
      (Math.max(0.6, h * b) ** 1.85 *
        (robot || k === 5 ? 1.75 : plate ? 1.24 : 1) *
        (state?.guard ? 1.35 : 1)),
  };
  const world = (x: number, y: number, z: number) =>
    new V(x, y, z)
      .multiplyScalar(h)
      .applyQuaternion(root.quaternion)
      .add(root.position);
  const add = (a: T.Vector3, b: T.Vector3, r: number, part: Part) => {
    shell.parts.push({ a, b, r, part });
    shell.min = Math.min(shell.min, a.x - r, b.x - r);
    shell.max = Math.max(shell.max, a.x + r, b.x + r);
    shell.near = Math.min(shell.near, a.z - r, b.z - r);
    shell.far = Math.max(shell.far, a.z + r, b.z + r);
    shell.low = Math.min(shell.low, a.y - r, b.y - r);
    shell.high = Math.max(shell.high, a.y + r, b.y + r);
  };
  if ([91, 111, 159, 203].includes(k)) {
    add(world(0, 0.54, -0.315), world(0, 0.67, 0.218), 0.249 * h, "core");
    add(world(0, 0.65, 0.33), world(0, 0.606, 0.529), 0.184 * h, "head");
    for (const sign of [-1, 1])
      for (const end of [-0.303, 0.221]) {
        add(
          world(0.172 * sign, 0.532, end),
          world(0.19 * sign, 0.089, end),
          0.081 * h,
          "leg",
        );
      }
    return shell;
  }
  if (!humanoid(k) || (state && state.alt > 0.62)) {
    const rad = types[k].r;
    const span =
      k === 5 ? 0.76 : k === 10 ? 0.93 : k === 3 || k === 16 ? 0.82 : 0.48;
    const y = k === 10 ? 0.34 : k === 5 ? 0.43 : 0.48;
    add(
      world(0, y, (-span * rad) / h),
      world(0, y, (span * rad) / h),
      rad * (k === 5 ? 0.59 : 0.71),
      "core",
    );
    if (k === 3 || k === 16)
      add(world(0, 0.53, 0), world(0, 0.9, 0), 0.31, "core");
    return shell;
  }
  const rot = torso(body),
    waist = world(0, 0.5, 0);
  const chest = (x: number, y: number, z: number) =>
    new V(x, y - 0.5, z).multiplyScalar(h).applyQuaternion(rot).add(waist);
  const round = alien?.shape === "round" || alien?.shape === "crab";
  const thick = round ? 0.185 : robot ? 0.135 : plate ? 0.122 : 0.107;
  add(world(0, 0.434, 0), chest(0, 0.715, 0.005), h * b * thick, "core");
  const w = b * (robot ? 0.145 : 0.118);
  add(
    chest(-w, 0.726, 0.01),
    chest(w, 0.726, 0.01),
    h * (robot ? 0.092 : plate ? 0.083 : 0.071) * Math.sqrt(b),
    "plate",
  );
  const head = surface(body, 0, false);
  add(
    chest(0, 0.852, 0),
    head.point,
    h *
      (k === 85
        ? 0.147
        : alien?.shape === "frog"
          ? 0.119
          : plate
            ? 0.086
            : 0.076) *
      Math.sqrt(b),
    "head",
  );
  for (const side of [-1, 1]) {
    const j = side < 0 ? 72 : 80;
    const hip = world(side * 0.0545 * b, 0.4715, 0),
      knee = world(side * 0.074 * b, 0.26, 0.018),
      foot = world(side * 0.085 * b, 0.066, 0.024);
    if (d[j + 3] > 0.01) {
      const target = new V()
        .fromArray(d, j)
        .multiplyScalar(0.5 * h)
        .applyQuaternion(root.quaternion)
        .add(hip);
      knee.lerp(target, d[j + 3]);
      foot.lerp(
        new V()
          .fromArray(d, j + 4)
          .multiplyScalar(0.5 * h)
          .applyQuaternion(root.quaternion)
          .add(target),
        d[j + 3],
      );
    }
    const r = h * Math.sqrt(b) * (robot ? 0.079 : plate ? 0.061 : 0.054);
    if (alien?.shape !== "wraith" && alien?.shape !== "star") {
      add(hip, knee, r, "leg");
      add(knee, foot, r * 0.88, "leg");
      shell.parts[shell.parts.length - 1].j = j;
    }
    const arm = side * d[55] > 0 ? 52 : side * d[63] > 0 ? 60 : 0;
    const shoulder = chest(side * 0.152 * b, 0.755, d[88] * 0.5);
    const elbow = chest(side * 0.174 * b, 0.61, 0.066),
      palm = chest(side * 0.153 * b, 0.49, 0.167);
    if (arm) {
      const target = new V()
        .fromArray(d, arm)
        .multiplyScalar(h * 0.5)
        .applyQuaternion(rot)
        .add(shoulder);
      elbow.lerp(target, Math.abs(d[arm + 3]));
      palm.lerp(
        new V()
          .fromArray(d, arm + 4)
          .multiplyScalar(h * 0.5)
          .applyQuaternion(rot)
          .add(target),
        Math.abs(d[arm + 3]),
      );
    } else if (side < 0 && body.gear && k < 17 && k !== 4 && k !== 15) {
      const g = body.gear;
      palm
        .set(g.x, g.y, g.z)
        .applyQuaternion(root.quaternion)
        .add(root.position);
      elbow.lerp(palm, 0.36);
    }
    add(shoulder, elbow, r, "arm");
    add(elbow, palm, r * 0.83, "arm");
    shell.parts[shell.parts.length - 1].j = arm;
    if (alien?.detail === "four" || alien?.detail === "spider") {
      add(
        chest(side * 0.14 * b, 0.621, 0),
        chest(side * 0.207 * b, 0.405, 0.115),
        r,
        "arm",
      );
    }
    if (side === 1 && [0, 1, 15, 48, 69].includes(k)) {
      const z =
        0.115 +
        0.052 * (state?.guard ? state.reaction : 0) +
        0.024 * (state?.attack ?? 0);
      const pivot = k >= 17 ? palm : chest(0.154, 0.579, z);
      const rim = (x: number, y: number) =>
        new V(x * h, y * h, 0).applyQuaternion(rot).add(pivot);
      for (const x of [-0.081, 0, 0.081]) {
        const dy = x ? 0.092 : 0.144;
        add(rim(x, -dy), rim(x, dy), h * 0.052, "guard");
      }
    }
  }
  return shell;
}
function push(a: Shell, x: number, z: number) {
  a.min += x;
  a.max += x;
  a.near += z;
  a.far += z;
  a.body.root.position.x += x;
  a.body.root.position.z += z;
  // Endpoints at adjacent joint seams are shared. Translate each only once.
  let prev: T.Vector3 | undefined;
  for (const p of a.parts) {
    if (p.a !== prev) {
      p.a.x += x;
      p.a.z += z;
    }
    p.b.x += x;
    p.b.z += z;
    prev = p.b;
  }
  a.body.root.updateMatrix();
}
const n = new V();
export function penetration(a: Shell, b: Shell, out: T.Vector3) {
  let depth = 0;
  const paired = !!(
    (a.body.pair && a.body.pair === b.body.pair) ||
    (a.body.finish && a.body.finish.a === b.body.finish?.a)
  );
  const scale = Math.min(a.h, b.h);
  const centerA = a.parts[0].b,
    centerB = b.parts[0].b;
  for (const p of a.parts) {
    for (const q of b.parts) {
      const arm = p.part === "arm" || q.part === "arm";
      if (arm && (paired || (p.part === "arm" && q.part === "arm"))) continue;
      const leg = p.part === "leg" || q.part === "leg";
      const r = p.r + q.r;
      if (
        Math.max(p.a.y, p.b.y) + r < Math.min(q.a.y, q.b.y) ||
        Math.max(q.a.y, q.b.y) + r < Math.min(p.a.y, p.b.y)
      )
        continue;
      nearest(p, q, n);
      const length = n.lengthSq();
      if (length >= r * r) continue;
      const y = Math.abs(n.y) / r;
      let d = (r - Math.sqrt(length)) * (1 - ease(0.64, 1, y));
      if (arm) d = (d - 0.016 * scale) * 0.38;
      // A leg caught inside a hold bends at the knee instead of levering
      // two torsos out of hand range. Resolve the remaining depth locally.
      if (leg) d = paired ? Math.min(0.0015 * scale, d * 0.18) : d * 0.88;
      if (d <= depth) continue;
      // A limb that has crossed the midline must not pull the other torso
      // further inside. Project along the main body normal in that case.
      const dx = centerA.x - centerB.x,
        dz = centerA.z - centerB.z;
      if (n.x * dx + n.z * dz < 0 || n.x * n.x + n.z * n.z < eps)
        n.set(dx, 0, dz);
      n.y = 0;
      if (n.lengthSq() < eps) n.x = a.body.i < b.body.i ? -1 : 1;
      out.copy(n).normalize();
      depth = d;
    }
  }
  return depth;
}
export function separate(
  bodies: BodyPose[],
  strength = 1,
  states?: State[],
  residual = false,
) {
  const list: Shell[] = [];
  for (const a of bodies) if (!a.dead) list.push(shell(a, states?.[a.i]));
  const dir = new V();
  // Rebuild sweep order on each iteration. Resolving a front rank may
  // bring it into a previously disconnected second rank.
  for (let pass = 0; pass < (residual ? 2 : 6); pass++) {
    let worst = 0;
    list.sort((a, b) => a.min - b.min || a.body.i - b.body.i);
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length && list[j].min < a.max; j++) {
        const b = list[j];
        if (
          a.near > b.far ||
          b.near > a.far ||
          a.high < b.low ||
          b.high < a.low
        )
          continue;
        const depth = penetration(a, b, dir);
        if (depth < 0.001) continue;
        worst = Math.max(worst, depth);
        const f = a.mobility / (a.mobility + b.mobility);
        const move =
          strength *
          Math.min(depth, (residual ? 0.017 : 0.12) * Math.min(a.h, b.h)) *
          (pass === 0 ? 0.84 : 0.72);
        push(a, dir.x * move * f, dir.z * move * f);
        push(b, -dir.x * move * (1 - f), -dir.z * move * (1 - f));
      }
    }
    if (worst < 0.003) break;
  }
  return list;
}

// Deflect a bent chain in rig coordinates. The knee or elbow can swivel
// around the limb axis even when its foot or gripping hand must stay put.
export function foldLimbs(list: Shell[]) {
  const delta = new V(),
    bend = new V(),
    inv = new T.Quaternion(),
    goal = new V(),
    pole = new V();
  for (const a of list) {
    const { body, h } = a,
      d = body.data;
    if (!hero(body.k)) continue;
    for (let idx = 1; idx < a.parts.length; idx++) {
      const limb = a.parts[idx],
        upper = a.parts[idx - 1],
        j = limb.j;
      if (!j || Math.abs(d[j + 3]) < 0.25) continue;
      const arm = limb.part === "arm";
      delta.setScalar(0);
      bend.setScalar(0);
      for (const b of list) {
        if (
          a === b ||
          a.min > b.max ||
          b.min > a.max ||
          a.near > b.far ||
          b.near > a.far ||
          a.low > b.high ||
          a.high < b.low
        )
          continue;
        for (const p of b.parts) {
          if (p.part === "arm" || (p.part === "leg" && arm)) continue;
          for (let pass = 0; pass < 2; pass++) {
            const piece = pass ? limb : upper,
              t = nearest(piece, p, n),
              gap = piece.r + p.r - n.length();
            if (gap <= 0.005 || n.lengthSq() < 1e-9) continue;
            n.setLength((gap - 0.005) * 0.58);
            bend.addScaledVector(n, pass ? 1 - t : t);
            if (pass) delta.addScaledVector(n, t);
          }
        }
      }
      if (bend.lengthSq() + delta.lengthSq() < 1e-9) continue;
      inv.copy(arm ? torso(body) : body.root.quaternion).invert();
      const w = ease(0.25, 0.86, Math.abs(d[j + 3]));
      bend
        .applyQuaternion(inv)
        .multiplyScalar((w * 2) / h)
        .clampLength(0, 0.12);
      delta
        .applyQuaternion(inv)
        .multiplyScalar((w * 2) / h)
        .clampLength(0, 0.149);
      const anchor = arm
        ? body.pair || body.finish
          ? 1
          : 0.87
        : 1 - ease(0.052, 0.126, (limb.b.y - body.floor) / h);
      goal
        .fromArray(d, j)
        .add(pole.fromArray(d, j + 4))
        .addScaledVector(delta, 1 - anchor);
      pole.fromArray(d, j).add(bend);
      chain(
        d,
        j,
        goal,
        arm ? 0.32 : 0.428,
        arm ? 0.357 : 0.439,
        pole.x,
        pole.y,
        pole.z,
        d[j + 3],
      );
    }
  }
}
