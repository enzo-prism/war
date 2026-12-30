import { Quaternion, Vector3 } from "three";
import type { Wreck } from "./clash.ts";
export type Brick = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  tilt: number;
  yaw: number;
  spin: number;
  seed: number;
};
export const rubbleHz = 24,
  last = 54;
const up = new Vector3(0, 1, 0),
  right = new Vector3(1, 0, 0),
  front = new Vector3(0, 0, 1);
// Bake a short, isolated collapse. The ground uses oriented half extents,
// fragment pairs use equal-volume spheres and mass-weighted normal impulses.
export function fracture(parts: Brick[], w: Wreck) {
  const dt = 1 / rubbleHz;
  const bodies = parts.map((b) => {
    const p = new Vector3(b.x, b.y, b.z),
      rel = p.clone().sub(new Vector3(w.x, w.y, w.z));
    const d = rel.length(),
      delay = 0.024 * d + 0.05 * b.seed;
    const volume = b.w * b.h * b.d,
      radius = Math.min(0.51, Math.cbrt(volume) * 0.57);
    const energy = (4 + 3 * b.seed) / ((1 + 0.28 * d) * (1 + 0.55 * volume));
    const v = rel
      .normalize()
      .multiplyScalar(energy * 0.58)
      .addScaledVector(new Vector3(w.dx, 0.32, w.dz), energy * 0.76);
    const q = new Quaternion()
      .setFromAxisAngle(up, b.yaw)
      .multiply(new Quaternion().setFromAxisAngle(front, b.tilt));
    const spin = new Vector3(
      b.spin,
      b.seed - 0.5,
      0.67 * Math.cos(b.seed * 44),
    ).multiplyScalar(energy * 1.7);
    const clips = new Float32Array((last + 1) * 7);
    return {
      p,
      v,
      q,
      spin,
      b,
      radius,
      weight: 1 / Math.max(0.04, volume),
      delay,
      clips,
    };
  });
  const diff = new Vector3(),
    axis = new Vector3(),
    dq = new Quaternion();
  for (let f = 0; f <= last; f++) {
    const t = f * dt;
    for (const { p, v, spin, q, delay } of bodies) {
      if (t <= delay) continue;
      v.y -= 9.81 * dt;
      p.addScaledVector(v, dt);
      const s = spin.length();
      if (s > 0.001)
        q.premultiply(
          dq.setFromAxisAngle(axis.copy(spin).normalize(), s * dt),
        ).normalize();
    }
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (t <= a.delay) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j],
          r = a.radius + b.radius;
        if (
          t <= b.delay ||
          Math.abs(a.p.x - b.p.x) > r ||
          Math.abs(a.p.z - b.p.z) > r
        )
          continue;
        const d = diff.subVectors(b.p, a.p).length();
        if (d >= r || d === 0) continue;
        diff.divideScalar(d);
        const split = a.weight / (a.weight + b.weight);
        a.p.addScaledVector(diff, -split * (r - d) * 0.81);
        b.p.addScaledVector(diff, (1 - split) * (r - d) * 0.81);
        const speed = diff.dot(a.v) - diff.dot(b.v);
        if (speed < 0) continue;
        a.v.addScaledVector(diff, -speed * 1.18 * split);
        b.v.addScaledVector(diff, speed * 1.18 * (1 - split));
        a.spin.multiplyScalar(0.92);
        b.spin.multiplyScalar(0.92);
      }
    }
    for (const { p, q, b, v, spin, clips, delay } of bodies) {
      if (t > delay) {
        // The lowest corner generates a restoring torque on long beams.
        const height =
          0.5 *
          (b.w * Math.abs(axis.copy(right).applyQuaternion(q).y) +
            b.h * Math.abs(axis.copy(up).applyQuaternion(q).y) +
            b.d * Math.abs(axis.copy(front).applyQuaternion(q).y));
        if (p.y < height) {
          p.y = height;
          v.y = Math.abs(v.y) > 0.95 ? Math.abs(v.y) * 0.29 : 0;
          v.x *= 0.77;
          v.z *= 0.77;
          const hinge =
            b.h > Math.max(b.w, b.d) ? up : b.w > b.d ? right : front;
          axis.copy(hinge).applyQuaternion(q);
          const k = axis.y;
          spin.addScaledVector(axis.cross(up), -k * 4.1).multiplyScalar(0.65);
        }
      }
      p.toArray(clips, f * 7);
      q.toArray(clips, f * 7 + 3);
    }
  }
  return bodies.map((b) => b.clips);
}
