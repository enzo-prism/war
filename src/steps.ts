import * as T from "three";
import { hz, stride, types, type Replay } from "./battle.ts";
import { chain } from "./articulation.ts";
import { ease } from "./motion.ts";
import { ground } from "./ground.ts";
import { stature } from "./dimensions.ts";
import { hero } from "./cast.ts";
import type { BodyPose } from "./contact.ts";
import type { State } from "./poses.ts";

const left = new T.Vector3(),
  right = new T.Vector3(),
  next = new T.Vector3(),
  inv = new T.Quaternion(),
  leg = new T.Vector3();
const result = new Float32Array(8);
const infantry = new Set([0, 1, 2, 6, 7, 12, 13, 14, 15]);

// A shoe has two world-space destinations per stride. The time of each
// plant is fixed, even if the player approaches it by scrubbing backwards.
function printAt(
  p: T.Vector3,
  r: Replay,
  t: number,
  i: number,
  side: number,
  width: number,
  lead: number,
) {
  const n = T.MathUtils.clamp(t * hz, 0, r.frames.length - 1);
  const f = Math.floor(n),
    a = r.frames[f],
    b = r.frames[f + 1] ?? a,
    j = i * stride;
  const yaw = a[j + 2] + (b[j + 2] - a[j + 2]) * (n - f);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  p.set(
    a[j] + (b[j] - a[j]) * (n - f) + side * (c * width + s * lead),
    0,
    a[j + 1] + (b[j + 1] - a[j + 1]) * (n - f) + side * (c * lead - s * width),
  );
}
function step(
  out: T.Vector3,
  r: Replay,
  i: number,
  t: number,
  period: number,
  side: number,
  h: number,
  width: number,
  run: number,
) {
  const phase = (i * 0.381966 + (side < 0 ? 0.5 : 0)) % 1;
  const cycle = t / period + phase;
  const at = (Math.floor(cycle) - phase) * period;
  // Flight time increases at speed. Ease away from the toe and roll
  // down onto the next heel, leaving a stationary support interval.
  const hold = 0.22 - 0.104 * run;
  const progress = ease(hold, 1 - hold, cycle % 1);
  const lead = h * 0.067 * (1 - run);
  printAt(out, r, at, i, side, width, lead);
  printAt(next, r, at + period, i, side, width, lead);
  const distance = Math.min(out.distanceTo(next) / h, 1);
  const lift = Math.sin(Math.PI * progress);
  out.lerp(next, progress);
  out.y =
    ground(r, t, out.x, out.z) +
    h *
      (0.039 +
        distance * (0.132 + 0.063 * run) * lift * (1.24 - 0.48 * progress));
}

// Do not snap to a second foot target when a kick or an aerial pose
// takes over. Blend directions and renormalize each bone separately.
function blendLeg(d: Float32Array, j: number, w: number) {
  const prev = d[j + 3] * (1 - w),
    total = w + prev;
  if (!total) return;
  for (const n of [0, 4]) {
    leg.fromArray(d, j + n).multiplyScalar(prev);
    leg.x += w * result[n];
    leg.y += w * result[n + 1];
    leg.z += w * result[n + 2];
    if (leg.lengthSq() < 1e-10) leg.fromArray(result, n);
    leg.setLength(n ? 0.439 : 0.428).toArray(d, j + n);
  }
  d[j + 3] = total;
  d[j + 7] *= prev / total;
}
export function plant(a: BodyPose, s: State, t: number, r: Replay) {
  const { k, i, root, data: d } = a,
    spec = hero(k);
  if (a.dead || (!spec && !infantry.has(k))) return;
  const h = stature(k),
    build = spec?.build ?? 1;
  const period = T.MathUtils.clamp((0.86 * h) / types[k].speed, 0.32, 0.68);
  const run = s.moving;
  // Yield to the airborne solver, kicks, inverted throws and vehicles.
  const y = root.position.y - a.floor;
  const up = root.matrix.elements[5];
  const support =
    (1 - ease(0.026, 0.134, y / h)) *
    ease(0.68, 0.96, up) *
    (1 - ease(0.1, 0.58, s.flight)) *
    (1 - ease(0.13, 0.74, Math.abs(d[45]) * d[43])) *
    (1 - ease(0.1, 0.61, s.alt)) *
    (1 - ease(0.12, 0.78, s.paired[2])) *
    (1 - ease(0.2, 0.85, Math.max(d[79], d[87])));
  if (support < 0.001) return;
  const width = h * (0.057 * build + 0.033 - 0.022 * run);
  step(left, r, i, t, period, -1, h, width, run);
  step(right, r, i, t, period, 1, h, width, run);
  const reach =
    Math.max(
      Math.hypot(left.x - root.position.x, left.z - root.position.z),
      Math.hypot(right.x - root.position.x, right.z - root.position.z),
    ) / h;
  const w = support * (1 - ease(0.29, 0.54, reach));
  if (w < 0.001) return;

  // Let the pelvis settle between the contacts instead of extending a
  // knee beyond its length. A heel strike absorbs more on a long stride.
  const settle = 0.012 + 0.019 * run;
  const lower = Math.min(0.034 * h, Math.max(0, y + settle * h)) * w;
  root.position.y -= lower;
  root.updateMatrix();
  inv.copy(root.quaternion).invert();
  for (const side of [-1, 1]) {
    const j = side < 0 ? 72 : 80;
    const goal = side < 0 ? left : right;
    goal
      .sub(root.position)
      .applyQuaternion(inv)
      .multiplyScalar(2 / h);
    goal.x -= side * 0.109 * build;
    goal.y -= 0.943;
    if (goal.lengthSq() < 0.0001) continue;
    chain(result, 0, goal, 0.428, 0.439, 0.16 * side, 0.08, 1, 1);
    blendLeg(d, j, w);
  }
}
