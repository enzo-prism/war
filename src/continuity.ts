import { deflect, startEdges, type Start } from "./deflect.ts";
// Finite replay-time filters. Every displayed pose uses the same neighbours
// independent of frame rate, direction, dropped frames and direct seeks.
import * as T from "three";
import { hz, stride, type Replay, type Fighter } from "./battle.ts";
import { releaseAt } from "./clash.ts";
import { foldLimbs, separate } from "./spacing.ts";
import { physicsHz, poseSize } from "./physics.ts";
import { retarget, surface, type BodyPose } from "./contact.ts";
import { samplePoses, skeletons, type State } from "./poses.ts";
import { stature } from "./dimensions.ts";
import { plant } from "./steps.ts";
import { ease, score } from "./motion.ts";
import { injuries, record } from "./damage.ts";
import { ground } from "./ground.ts";

const rate = hz * 2;
const v = new T.Vector3(),
  q = new T.Quaternion(),
  offset = new T.Vector3(),
  tmp = new T.Quaternion();
const scalar = [
  "walk",
  "moving",
  "flight",
  "attack",
  "wind",
  "reaction",
  "idle",
  "recoil",
  "follow",
  "alt",
  "lift",
  "collapse",
] as const;

// Cubic basis with continuous velocity and acceleration. A broader kernel
// gives the pelvis more inertia than a fist, especially on heavy bodies.
function basis(x: number) {
  x = Math.abs(x);
  return x < 1 ? 2 / 3 - x * x * (1 - 0.5 * x) : x < 2 ? (2 - x) ** 3 / 6 : 0;
}
type Frame = {
  b: BodyPose[];
  s: State[];
  tick: number;
  ready: boolean;
  centres: Float64Array;
  start?: Start;
};
function hemisphere(
  sum: T.Quaternion,
  rot: T.Quaternion,
  w: number,
  sign: number,
) {
  sum.x += rot.x * w * sign;
  sum.y += rot.y * w * sign;
  sum.z += rot.z * w * sign;
  sum.w += rot.w * w * sign;
}
function normalize(d: Float32Array, j: number, len: number) {
  const r = Math.hypot(d[j], d[j + 1], d[j + 2]);
  if (r < 1e-7) return false;
  const s = len / r;
  d[j] *= s;
  d[j + 1] *= s;
  d[j + 2] *= s;
  return true;
}
// Source slots identify the attacking and supporting arms. Resolve them to
// anatomical left/right before blending, or a hand change swaps the elbows.
function limb(
  out: Float32Array,
  slot: number,
  d: Float32Array,
  src: number,
  w: number,
) {
  const alpha = w * d[src + 3];
  if (!alpha) return;
  out[slot + 3] += alpha;
  const f = Math.abs(alpha);
  for (let n = 0; n < 3; n++) {
    out[slot + n] += d[src + n] * f;
    out[slot + 4 + n] += d[src + 4 + n] * f;
  }
  out[slot + 7] += d[src + 7] * f;
}
function hand(out: Float32Array, d: Float32Array, side: number, w: number) {
  const src = side * d[55] > 0 ? 52 : side * d[63] > 0 ? 60 : 0;
  if (src) limb(out, side < 0 ? 52 : 60, d, src, w);
}
function align(d: Float32Array, j: number, upper: number, lower: number) {
  if (!d[j + 3]) return;
  if (!normalize(d, j, upper) || !normalize(d, j + 4, lower)) d[j + 3] = 0;
  else d[j + 7] /= Math.abs(d[j + 3]);
}
const angles = new T.Euler(0, 0, 0, "YXZ");
function mix(
  out: BodyPose,
  state: State,
  frames: Frame[],
  coarse: number[],
  fine: number[],
  t: number,
  r: Replay,
) {
  const { root, i, k, data: d } = out;
  const h = stature(k),
    centre = 0.53 * h,
    gear = state.grip;
  const inertia = ease(1.1, 5.5, h);
  root.position.setScalar(0);
  root.rotation.order = "YXZ";
  root.quaternion.set(0, 0, 0, 0);
  q.set(0, 0, 0, 0);
  for (const key of scalar) state[key] = 0;
  gear.x = gear.y = gear.z = 0;
  state.paired.fill(0);
  d.fill(0, 36);
  let shoulder = 0,
    sign = 1,
    weaponSign = 1;
  for (let n = 0; n < frames.length; n++) {
    const f = frames[n],
      a = f.b[i],
      s = f.s[i],
      g = s.grip;
    const w = fine[n],
      mass = coarse[n] + inertia * 0.38 * (coarse[n] - w);
    if (n && a.root.quaternion.dot(frames[n - 1].b[i].root.quaternion) < 0)
      sign = -sign;
    hemisphere(root.quaternion, a.root.quaternion, mass, sign);
    // Rotate around the torso. Blending the foot origin directly would cut
    // through the ground during a somersault.
    v.set(0, centre, 0).applyQuaternion(a.root.quaternion).add(a.root.position);
    root.position.addScaledVector(v, mass);
    for (const key of scalar) state[key] += s[key] * w;
    for (let j = 0; j < 4; j++) state.paired[j] += s.paired[j] * w;
    if (k < 17) {
      gear.x += g.x * w;
      gear.y += g.y * w;
      gear.z += g.z * w;
      tmp.setFromEuler(angles.set(g.pitch, g.yaw, g.roll));
      if (n && tmp.dot(previous) < 0) weaponSign = -weaponSign;
      hemisphere(q, tmp, w, weaponSign);
      previous.copy(tmp);
    }
    const row = a.data;
    const weight = row[43] * w;
    shoulder += weight;
    for (let j = 36; j < 48; j++) d[j] += row[j] * weight;
    for (let j = 48; j < 52; j++) d[j] += row[j] * w;
    for (let j = 68; j < 72; j++) d[j] += row[j] * w;
    for (let j = 88; j < 92; j++) d[j] += row[j] * w;
    for (let j = 100; j < 108; j++) d[j] += row[j] * w;
    if (k < 17) continue;
    hand(d, row, -1, w);
    hand(d, row, 1, w);
    limb(d, 72, row, 72, w);
    limb(d, 80, row, 80, w);
    for (const j of [92, 96]) {
      const influence = w * row[j + 3];
      if (influence > 0) {
        d[j + 3] += influence;
        for (let m = 0; m < 3; m++) d[j + m] += row[j + m] * influence;
      }
    }
  }
  if (shoulder > 1e-6) for (let j = 36; j < 48; j++) d[j] /= shoulder;
  d[43] = shoulder;
  if (k >= 17) {
    align(d, 52, 0.32, 0.357);
    align(d, 60, 0.32, 0.357);
    align(d, 72, 0.428, 0.439);
    align(d, 80, 0.428, 0.439);
    for (const j of [92, 96]) if (d[j + 3] && !normalize(d, j, 1)) d[j + 3] = 0;
  } else {
    angles.setFromQuaternion(q.normalize());
    gear.pitch = angles.x;
    gear.yaw = angles.y;
    gear.roll = angles.z;
  }
  root.quaternion.normalize();
  root.position.sub(offset.set(0, centre, 0).applyQuaternion(root.quaternion));
  root.updateMatrix();
  state.death = Math.max(0, t - r.deaths[i]);
  out.flight = state.flight;
  out.gear = gear;
  out.pair = state.pair;
  out.dead = state.dead;
  out.finish = state.finish;
  state.floor = out.floor = ground(r, t, root.position.x, root.position.z);
}
const previous = new T.Quaternion();
// Motion during a fall is expressed in the frozen victim frame. Transform
// the last live skin into that same frame before the shader crossfade.
function fall(a: BodyPose, state: State, r: Replay, t: number) {
  const { i, root, data: d, k } = a;
  const f =
      r.frames[Math.min(r.frames.length - 1, Math.round(r.deaths[i] * hz))],
    j = i * stride;
  tmp.setFromAxisAngle(T.Object3D.DEFAULT_UP, -f[j + 2]);
  offset.set(f[j], ground(r, t, f[j], f[j + 1]), f[j + 1]);
  tmp.clone().multiply(root.quaternion).toArray(d, 108);
  v.copy(root.position)
    .sub(offset)
    .applyQuaternion(tmp)
    .divideScalar(stature(k))
    .toArray(d, 112);
  root.position.copy(offset);
  root.quaternion.copy(tmp).invert();
  root.updateMatrix();
  state.alt = 0;
}
export function player(units: Fighter[]) {
  let last: Replay | undefined;
  const ring: Frame[] = [];
  const window: Frame[] = [],
    coarse: number[] = [],
    fine: number[] = [];
  function raw(r: Replay, tick: number): Frame {
    tick = Math.max(0, Math.min(tick, (r.frames.length - 1) * 2));
    const index = tick % 24;
    const f =
      ring[index] ??
      (ring[index] = {
        tick: -1,
        b: skeletons(units),
        s: [],
        ready: false,
        centres: new Float64Array(3 * units.length),
      });
    if (f.tick !== tick) {
      samplePoses(units, f.b, f.s, tick / rate, r);
      f.start = startEdges(f.b);
      f.tick = tick;
      f.ready = false;
      for (const a of f.b)
        v.set(0, 0.53 * stature(a.k), 0)
          .applyMatrix4(a.root.matrix)
          .toArray(f.centres, 3 * a.i);
    }
    return f;
  }
  function get(r: Replay, index: number) {
    const f = raw(r, index),
      tick = f.tick;
    if (!f.ready) {
      // After letting go, the thrower continues along its release tangent.
      // Reconstruct from the last two held samples, never a previous draw.
      // Older anchors cannot evict the 8 active spline keys in the ring.
      for (const a of f.b) {
        const e = a.pair;
        if (
          !e ||
          a.dead ||
          e.from !== a.i ||
          !["hurl", "slam", "sweep", "dive", "rush"].includes(e.kind)
        )
          continue;
        const at = Math.floor(
          (e.start + (e.end - e.start) * releaseAt(e.kind)) * rate + 1e-7,
        );
        const age = (tick - at) / rate;
        const duration = Math.min(0.33, e.end - at / rate);
        if (age <= 0 || age >= duration) continue;
        const prev = raw(r, at - 1),
          last = raw(r, at);
        const h = stature(a.k),
          centre = new T.Vector3(0, 0.53 * h, 0);
        const start = new T.Vector3().fromArray(last.centres, 3 * a.i);
        const velocity = start
          .clone()
          .sub(v.fromArray(prev.centres, 3 * a.i))
          .multiplyScalar(rate);
        velocity.clampLength(0, Math.min(9, 3 * h));
        const path = start.addScaledVector(
          velocity,
          0.102 * (1 - Math.exp(-age / 0.102)),
        );
        const shift = path.sub(centre.applyMatrix4(a.root.matrix));
        a.root.position.addScaledVector(shift, 1 - ease(0, duration, age));
        a.root.updateMatrix();
      }
      // Resolve before filtering. An overlap can change the nearest body
      // region mid-slam, so a projection after the blend would pop sideways.
      const shells = separate(f.b, 1, f.s);
      deflect(
        shells,
        f.s,
        false,
        tick > 0 ? raw(r, tick - 1).start : undefined,
      );
      f.ready = true;
    }
    return f;
  }
  function prepare(r: Replay, t: number) {
    if (last !== r) {
      last = r;
      for (const f of ring) if (f) f.tick = -1;
    }
    const frame = t * rate,
      n = Math.floor(frame + 1e-9),
      u = frame - n;
    for (let j = 0; j < 8; j++) {
      window[j] = get(r, n + j - 3);
      const x = j - 3 - u,
        centre = basis(x),
        adjacent = basis(x - 1) + basis(x + 1);
      fine[j] = 0.82 * centre + 0.09 * adjacent;
      coarse[j] =
        0.48 * centre +
        0.205 * adjacent +
        0.055 * (basis(x - 2) + basis(x + 2));
    }
  }
  function sample(a: BodyPose, t: number, r: Replay) {
    const source = window[3].s[a.i];
    const state = {
      ...source,
      grip: { ...source.grip },
      paired: source.paired.slice(),
    };
    mix(a, state, window, coarse, fine, t, r);
    if (state.dead && state.ragdoll) fall(a, state, r, t);
    else plant(a, state, t, r);
    return state;
  }
  // Use the corrected grip for the leading edge. Historical samples draw
  // the pre-filtered deflection path, without solving every army per ribbon.
  let drawn:
    { t: number; r: Replay; bodies: BodyPose[]; states: State[] } | undefined;
  // Sample only the requested fighter for historical blade trail points.
  // The draw-time body and its texture row remain untouched.
  let trail: BodyPose | undefined;
  function weapon(root: T.Object3D, i: number, t: number, r: Replay) {
    if (drawn?.r === r && drawn.t === t) {
      const a = drawn.bodies[i];
      root.position.copy(a.root.position);
      root.quaternion.copy(a.root.quaternion);
      root.updateMatrix();
      return drawn.states[i].grip;
    }
    prepare(r, t);
    trail ??= skeletons([units[i]])[0];
    trail.i = i;
    trail.k = units[i].kind;
    trail.root = root;
    return sample(trail, t, r).grip;
  }
  function evaluate(
    bodies: BodyPose[],
    states: State[],
    t: number,
    r?: Replay,
  ) {
    if (!r) {
      drawn = undefined;
      samplePoses(units, bodies, states, t);
      return;
    }
    prepare(r, t);
    const scars = injuries(r, units);
    for (const a of bodies) {
      record(scars[a.i], t, a.data, 0);
      states[a.i] = sample(a, t, r);
    }
    // Curved motion can close the gap again between cached poses.
    // Limit the final correction before locking a grip to moving armor.
    const shells = separate(bodies, 1, states, true);
    retarget(bodies, score(r, units), t, r);
    foldLimbs(shells);
    deflect(shells, states, true);
    drawn = { t, r, bodies, states };
  }
  return Object.assign(evaluate, { weapon });
}

// Match the live-to-ragdoll skin blend in both vertex shaders. A camera
// anchored to the death marker would lose the body on the first free frame.
export function trackingPoint(a: BodyPose, s: State, head: boolean) {
  const p = surface(a, head ? 0 : 1, false).point;
  const rag = s.ragdoll;
  if (!s.dead || !rag) return p;
  const h = stature(a.k),
    { root, data } = a;
  const frame = Math.min(rag.length / poseSize - 1, s.death * physicsHz);
  const i = Math.floor(frame) * poseSize;
  const j = Math.min(i + poseSize, rag.length - poseSize);
  const bone = (index: number) =>
    new T.Vector3()
      .fromArray(rag, i + index * 4)
      .lerp(v.fromArray(rag, j + index * 4), frame % 1);
  const landing = head ? bone(2) : bone(0).lerp(bone(1), 0.63);
  return p
    .sub(root.position)
    .applyQuaternion(tmp.copy(root.quaternion).invert())
    .divideScalar(h)
    .applyQuaternion(q.fromArray(data, 108))
    .add(offset.fromArray(data, 112))
    .lerp(landing, ease(0, 0.13, s.death))
    .multiplyScalar(h)
    .applyMatrix4(root.matrix);
}
