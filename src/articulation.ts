import * as T from "three";
import { hero } from "./cast.ts";
import { profiles } from "./affinity.ts";
import { ease, melee } from "./motion.ts";
import type { FinishPose } from "./finishPose.ts";
import { ground } from "./ground.ts";
import type { Replay } from "./battle.ts";

// Per-instance bone directions in the two-metre bind pose. The same two-link
// solve serves an elbow, knee, or a second hand clamped around a shoulder.
const v = new T.Vector3(),
  axis = new T.Vector3(),
  pole = new T.Vector3(),
  inv = new T.Quaternion(),
  Y = new T.Vector3(0, 1, 0),
  X = new T.Vector3(1, 0, 0);
export function chain(
  data: Float32Array,
  j: number,
  delta: T.Vector3,
  a: number,
  b: number,
  px: number,
  py: number,
  pz: number,
  weight: number,
) {
  const len = delta.length();
  if (len < 1e-6 || !weight) return;
  const d = T.MathUtils.clamp(len, Math.abs(a - b) + 0.025, a + b - 0.002);
  axis.copy(delta).multiplyScalar(1 / len);
  const projection = (a * a - b * b + d * d) / (2 * d);
  pole.set(px, py, pz);
  pole.addScaledVector(axis, -pole.dot(axis));
  if (pole.lengthSq() < 1e-7)
    pole.crossVectors(axis, Math.abs(axis.x) < 0.95 ? X : Y);
  pole
    .setLength(Math.sqrt(Math.max(0, a * a - projection * projection)))
    .addScaledVector(axis, projection);
  pole.toArray(data, j);
  axis
    .multiplyScalar(d)
    .sub(pole)
    .toArray(data, j + 4);
  data[j + 3] = weight;
}

function contactMode(f: FinishPose) {
  const { cue, impact, hit } = f.info;
  if (
    !melee(f.a.kind) ||
    (["void", "frost", "burn"].includes(impact) && cue !== "drain") ||
    ["force", "tether", "mind", "web", "cage", "cyclone"].includes(cue ?? "")
  )
    return "remote";
  if (hit === "heel" || cue === "kick" || (hit === "sweep" && f.a.kind === 44))
    return "heel";
  if (hit === "knee" || cue === "knee") return "knee";
  if (hit === "ram") return "ram";
  if (profiles[f.a.kind].saber || [43, 87, 88].includes(f.a.kind))
    return "blade";
  if ([49, 72].includes(f.a.kind)) return "hammer";
  if (
    hit === "double" ||
    hit === "hammer" ||
    cue === "clamp" ||
    cue === "drain" ||
    hit === "grasp" ||
    f.info.path === "haul"
  )
    return "double";
  return "hand";
}

export function lockDistance(f: FinishPose, height: number) {
  const m = contactMode(f);
  return (
    height *
      (m === "blade"
        ? 0.59
        : m === "hammer"
          ? 0.47
          : m === "ram"
            ? 0.145
            : m === "knee"
              ? 0.22
              : m === "heel"
                ? 0.41
                : 0.268) +
    Math.min(f.a.targetRadius * 0.64, 1.05)
  );
}

// Shift the hips instead of stretching the arm. Feet absorb the change in
// height through the knee solver below. A flier can correct farther vertically.
export function alignBody(
  root: T.Object3D,
  f: FinishPose,
  height: number,
  tx: number,
  tz: number,
) {
  const mode = contactMode(f);
  if (mode === "remote" || f.victim) return;
  const grip = f.info.cue === "clamp" || f.info.cue === "drain";
  const strength =
    f.w *
    ease(grip ? 0.25 : 0.58, grip ? 0.52 : 0.95, f.p) *
    (1 - ease(0.035, 0.255, f.dt));
  const dx = tx - root.position.x,
    dz = tz - root.position.z;
  const yaw = Math.atan2(dx, dz);
  const change = yaw - root.rotation.y;
  root.rotation.y += Math.atan2(Math.sin(change), Math.cos(change)) * strength;
  const reach = lockDistance(f, height);
  const distance = Math.hypot(dx, dz);
  const slide = T.MathUtils.clamp(
    distance - reach,
    -0.55 * height,
    0.91 * height,
  );
  root.position.x += Math.sin(yaw) * slide * strength;
  root.position.z += Math.cos(yaw) * slide * strength;
  const joint = mode === "knee" || mode === "heel" ? 0.49 : 0.75;
  const room =
    mode === "blade"
      ? 0.39
      : mode === "heel"
        ? 0.31
        : mode === "knee"
          ? 0.13
          : 0.145;
  const diff = f.a.y - root.position.y - height * joint;
  const lift = Math.sign(diff) * Math.max(0, Math.abs(diff) - room * height);
  const profile = profiles[f.a.kind];
  const jump = profile.flyer
    ? 2.65
    : f.info.path === "leap"
      ? 1.32
      : 0.24 * height;
  root.position.y +=
    T.MathUtils.clamp(
      lift,
      Math.max(-0.28 * height, -0.15 * height - root.position.y),
      jump,
    ) * strength;
  root.rotation.x *= 1 - strength * 0.74;
  root.rotation.z *= 1 - strength * 0.67;
}

// Texture layout after the existing injury and pose rows:
// 13–16 both arms, 17 hand and head expression, 18–21 both legs,
// 22 shoulder extension and rib cage, 23–24 weapon axes.
export function articulate(
  root: T.Object3D,
  k: number,
  f: FinishPose | undefined,
  t: number,
  replay: Replay,
  data: Float32Array,
  j: number,
  floor: number,
  moving: number,
  flight: number,
  walk: number,
  reaction: number,
  wind: number,
  attack: number,
  follow: number,
) {
  const spec = hero(k)!;
  const h = spec.height,
    b = spec.build,
    scale = 2 / h;
  const w = f?.w ?? 0,
    p = f?.p ?? 0,
    side = f?.hand ?? 1;
  const catching = !!f && !f.victim;
  const cue = f?.info.cue;
  const mode = catching ? contactMode(f) : "remote";
  const grip = cue === "clamp" || cue === "drain";
  const hit = w * (f?.hit ?? 0) * (1 - (f?.exit ?? 0));
  const load = w * (f?.wind ?? 0) * (1 - (f?.hit ?? 0));
  const catchBeat = w * (f?.catchBeat ?? 0) * (1 - (f?.wind ?? 0));
  const reach = w * ease(0.68, 0.987, p) * (1 - ease(0.025, 0.175, f?.dt ?? 0));
  const cast = mode === "remote" && !f?.victim;
  const open = grip ? catchBeat + 0.24 * load : cast ? 0.83 * w : 0.18 * load;
  const holds =
    profiles[k].saber ||
    [30, 42, 43, 49, 53, 72, 74, 75, 80, 82, 87, 88].includes(k);
  data[j + 68] = holds ? 0 : Math.min(1, open + (f?.victim ? 0.55 * hit : 0));
  data[j + 69] = f?.victim
    ? 0.44 * hit - 0.28 * load
    : 0.13 * load - 0.105 * hit + 0.055 * wind;
  data[j + 70] =
    side * (f?.victim ? 0.35 * hit : -0.14 * load) + 0.06 * reaction;
  data[j + 71] = w;
  const protract = catching
    ? 0.103 * hit + 0.049 * catchBeat - 0.036 * load
    : 0;
  data[j + 88] = protract;
  data[j + 89] = side;
  data[j + 90] = w * (f?.victim ? -0.08 : 0.07) * side;
  data[j + 91] = f?.victim ? reaction + hit : 0;
  inv.copy(root.quaternion).invert();
  // The caught fighter grabs at the controlling wrist. Fold the elbows
  // in toward the ribs, then lose the grip just as the body is released.
  if (
    f?.victim &&
    (grip ||
      f.info.path === "haul" ||
      (cue === "force" && f.info.impact === "void"))
  ) {
    const panic = f.catchBeat * (1 - ease(0.86, 1.07, p)) * w;
    data[j + 68] = panic * (1 - 0.74 * f.wind);
    for (const hand of [-1, 1]) {
      v.set(
        -hand * (0.304 * b - 0.102),
        f.info.region === 0 ? 0.17 : -0.18,
        0.32 + 0.04 * hand,
      );
      chain(
        data,
        j + (hand < 0 ? 52 : 60),
        v,
        0.32,
        0.357,
        0.67 * hand,
        -1,
        -0.28,
        hand * panic,
      );
    }
  }
  if (
    catching &&
    mode !== "remote" &&
    mode !== "heel" &&
    mode !== "knee" &&
    mode !== "ram"
  ) {
    const primary = [19, 49, 72, 77, 79, 81, 84, 85, 88].includes(k)
      ? -1
      : -side;
    const two =
      mode === "double" ||
      cue === "cross" ||
      (cue === "claw" && f.info.hit === "rake");
    const sword = mode === "blade" || mode === "hammer";
    const turn = two ? 0 : 0.47 * primary;
    const aim = grip
      ? w * ease(0.22, 0.49, p) * (1 - ease(0.018, 0.22, f.dt))
      : reach;
    data[j + 42] += aim * (turn - data[j + 42]);
    data[j + 44] += aim * (0.092 - data[j + 44]);
    const bearing =
      Math.atan2(f.a.dx, f.a.dz) + (f.info.path === "behind" ? Math.PI : 0);
    for (const hand of [-1, 1]) {
      const secondary = hand !== primary;
      const weight = grip
        ? w * ease(0.22, 0.49, p) * (1 - ease(0.018, 0.22, f.dt))
        : secondary && !two
          ? cue === "flurry" || cue === "check"
            ? catchBeat
            : 0
          : reach;
      if (!weight) continue;
      const tilt = (hand * (two ? 0.09 : 0.015) * h) / 2;
      const r = Math.min(1.05, f.a.targetRadius * 0.45);
      v.set(
        f.a.x + f.a.dx * f.a.targetRadius * 0.74,
        f.a.y + floor,
        f.a.z + f.a.dz * f.a.targetRadius * 0.74,
      );
      v.x += Math.cos(bearing) * tilt - Math.sin(bearing) * r;
      v.z -= Math.sin(bearing) * tilt + Math.cos(bearing) * r;
      if (secondary && !two) v.y -= 0.16 * h;
      v.sub(root.position).applyQuaternion(inv).multiplyScalar(scale);
      v.y -= 1;
      v.applyAxisAngle(X, -data[j + 44]).applyAxisAngle(Y, data[j + 42]);
      v.y += 1;
      v.sub(new T.Vector3(0.304 * b * hand, 1.51, protract));
      const off = secondary ? j + 60 : j + 52;
      if (sword) {
        // Place the hilt, then aim the weapon separately from the forearm.
        const dir = v.clone().normalize();
        const wrist = v
          .clone()
          .setLength(
            Math.max(
              0.23,
              Math.min(0.654, v.length() - (mode === "hammer" ? 0.41 : 0.69)),
            ),
          );
        wrist.x += hand * 0.13;
        wrist.y += mode === "hammer" ? 0.03 : hand * 0.145;
        if (wrist.length() > 0.673) wrist.setLength(0.673);
        dir
          .subVectors(v, wrist)
          .normalize()
          .toArray(data, j + (hand < 0 ? 92 : 96));
        data[j + (hand < 0 ? 95 : 99)] = weight;
        v.copy(wrist);
      } else
        v.setLength(Math.max(0.15, v.length() - (k === 37 ? 0.26 : 0.055)));
      chain(data, off, v, 0.32, 0.357, 0.71 * hand, -1, -0.33, weight * hand);
    }
  }
  // Feet stay level through a weight transfer. In a kick only the driving leg
  // leaves the floor. Keep air poses and already-authored paired kicks intact.
  const onGround =
    (1 - ease(0.07, 0.37, (root.position.y - floor) / h)) * (1 - 0.98 * flight);
  const plant =
    Math.max(
      w,
      Math.min(
        1,
        data[j + 100] +
          2 * data[j + 101] +
          0.62 * wind +
          0.48 * attack +
          0.34 * follow +
          0.48 * reaction,
      ),
    ) *
    (1 - moving * 0.68);
  const yaw = root.rotation.y,
    sy = Math.sin(yaw),
    cy = Math.cos(yaw);
  for (const hand of [-1, 1]) {
    const o = j + (hand < 0 ? 72 : 80);
    const drive = hand === side && (mode === "heel" || mode === "knee");
    const extend = drive
      ? ease(0.58, 0.98, p) * (1 - ease(0.03, 0.23, f!.dt)) * w
      : 0;
    const stance =
      plant *
      onGround *
      (1 - Math.min(1, Math.abs(data[j + 45]) * data[j + 43] * 1.56));
    if (stance < 0.001 && !extend) continue;
    const x = hand * (0.113 * b + 0.083 + 0.034 * load + 0.082 * data[j + 101]);
    const z =
      hand * side * (0.133 + 0.092 * load + 0.07 * hit) +
      0.027 * moving * Math.sin(walk);
    const fx = root.position.x + (cy * x + sy * z) / scale;
    const fz = root.position.z + (cy * z - sy * x) / scale;
    const fy = ground(replay, t, fx, fz) + 0.078 / scale;
    v.set(fx, fy, fz);
    if (extend && mode === "knee") {
      // The knee itself contacts the body. Keep the shin folded back,
      // independently of the angle between the fighters.
      v.set(f!.a.x, f!.a.y + floor, f!.a.z)
        .sub(root.position)
        .applyQuaternion(inv)
        .multiplyScalar(scale);
      v.x -= 0.109 * b * hand;
      v.y -= 0.943;
      if (v.lengthSq() > 0.001) {
        v.setLength(0.428).toArray(data, o);
        axis
          .set(hand * 0.09, -0.84, -0.55)
          .setLength(0.439)
          .toArray(data, o + 4);
        data[o + 3] = extend;
        data[o + 7] = extend;
        continue;
      }
    }
    if (extend) v.lerp(new T.Vector3(f!.a.x, f!.a.y + floor, f!.a.z), extend);
    v.sub(root.position).applyQuaternion(inv).multiplyScalar(scale);
    v.x -= 0.109 * b * hand;
    v.y -= 0.943;
    chain(
      data,
      o,
      v,
      0.428,
      0.439,
      hand * 0.17,
      mode === "knee" ? 1 : 0.13,
      1,
      Math.max(stance, extend),
    );
    data[o + 7] = extend;
  }
}
