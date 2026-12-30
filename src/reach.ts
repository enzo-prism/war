import * as T from "three";
import { ease, type Strike } from "./motion.ts";

// Solve in the chest's bind frame. Never stretch an arm if contact is
// out of reach. The authored swing is still in charge outside the hit.
const target = new T.Vector3(),
  pole = new T.Vector3(),
  inverse = new T.Quaternion();
export function reach(
  root: T.Object3D,
  height: number,
  build: number,
  hit: Strike,
  t: number,
  data: Float32Array,
  off: number,
) {
  const dt = t - hit.contact;
  if (
    !hit.landed ||
    (!hit.move && hit.hit.technique !== "strike") ||
    dt < -0.145 ||
    dt > 0.105 ||
    data[off + 43] < 0.3 ||
    (hit.move
      ? !["jab", "cross", "palm", "glide", "rise", "hook", "grasp"].includes(
          hit.move.form,
        )
      : !/hook|spike|feed|return|pass|rush|save|check|jab|blind spot|punch|slingshot|sky strike|counter|jaw|strike|uppercut|launcher/i.test(
          hit.hit.combo ?? "",
        )) ||
    /leg|shoulder|wrist|guard|forearm/i.test(hit.hit.combo ?? "")
  )
    return;
  target
    .set(hit.x, hit.y, hit.z)
    .sub(root.position)
    .applyQuaternion(inverse.copy(root.quaternion).invert())
    .multiplyScalar(2 / height);
  const lean = -data[off + 44],
    twist = -data[off + 42];
  const y = target.y - 1;
  target.y = 1 + Math.cos(lean) * y - Math.sin(lean) * target.z;
  target.z = Math.sin(lean) * y + Math.cos(lean) * target.z;
  const x = target.x;
  target.x = Math.cos(twist) * x - Math.sin(twist) * target.z;
  target.z = Math.sin(twist) * x + Math.cos(twist) * target.z;
  const hand = target.x < 0 ? -1 : 1;
  target.x -= 0.304 * build * hand;
  target.y -= 1.51;
  const length = target.length();
  if (length < 0.2 || length > 1.56 || target.z < -0.12) return;
  const f =
    ease(-0.145, -0.008, dt) *
    (1 - ease(0.012, 0.105, dt)) *
    (1 - ease(0.93, 1.56, length));
  // Law of cosines with an outward elbow pole. Leave a bend at full extension.
  const d = Math.min(0.672, length);
  const along = (0.32 ** 2 - 0.36 ** 2 + d * d) / (2 * d);
  target.normalize();
  pole.set(0.79 * hand, -1, -0.27);
  pole
    .addScaledVector(target, -pole.dot(target))
    .normalize()
    .multiplyScalar(Math.sqrt(Math.max(0, 0.32 ** 2 - along ** 2)));
  pole.addScaledVector(target, along);
  target.multiplyScalar(d).sub(pole);
  pole.toArray(data, off + 52);
  target.toArray(data, off + 56);
  data[off + 55] = hand * f;
}
