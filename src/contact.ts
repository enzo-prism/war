import * as T from "three";
import { hero } from "./cast.ts";
import { chain } from "./articulation.ts";
import {
  actionAt,
  reactionAt,
  ease,
  melee,
  type Score,
  type Strike,
} from "./motion.ts";
import { stature, zones, reachableRegion } from "./dimensions.ts";
import { type Exchange, footwork, stage } from "./clash.ts";
import { ground } from "./ground.ts";
import { profiles } from "./affinity.ts";
import type { Replay } from "./battle.ts";
import type { FinishPose } from "./finishPose.ts";

// All roots are sampled before any instance is submitted. Both hands then
// see the same posed opponent, including the throw's spin and terrain offset.
export type BodyPose = {
  i: number;
  k: number;
  root: T.Object3D;
  data: Float32Array;
  floor: number;
  dead: boolean;
  flight: number;
  gear?: {
    x: number;
    y: number;
    z: number;
    pitch: number;
    yaw: number;
    roll: number;
  };
  pair?: Exchange;
  finish?: FinishPose;
};
const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0);
const limit = T.MathUtils.clamp;
const holds = new Set([
  "hurl",
  "slam",
  "sweep",
  "dive",
  "rush",
  "reversal",
  "catch",
  "clinch",
  "tackle",
  "bridge",
  "rescue",
  "pincer",
  "rebound",
]);
const strikes = new Set([
  "cross",
  "jab",
  "rise",
  "hook",
  "grasp",
  "hammer",
  "double",
  "backhand",
  "elbow",
  "palm",
  "rake",
  "pull",
  "dive",
  "glide",
  "ram",
  "leap",
  "chop",
  "point",
  "wheel",
]);
type Constraint = {
  a: BodyPose;
  b: BodyPose;
  weight: number;
  grip: number;
  strike: number;
  side: number;
  region: number;
  wind: number;
  hook: boolean;
  blade: boolean;
  two: boolean;
  overhead: boolean;
};
function constraint(
  a: BodyPose,
  bodies: BodyPose[],
  sheet: Score,
  t: number,
): Constraint | undefined {
  const { k, i, pair: e, finish: f } = a;
  if (a.dead || (!hero(k) && ![0, 1, 13, 14].includes(k)) || (!melee(k) && !e))
    return;
  let grip = 0,
    hit: Strike | undefined,
    partner = -1,
    side = -1,
    overhead = false;
  if (
    hero(k) &&
    e &&
    !footwork(e.kind) &&
    holds.has(e.kind) &&
    t <= (e.abort ?? e.end)
  ) {
    const { p, letGo } = stage(e, t);
    const reverse = e.kind === "reversal";
    const first = e.from === i;
    if (first || (reverse && e.to === i)) {
      partner = first ? e.to : e.from;
      const take = reverse
        ? first
          ? 1 - ease(0.35, 0.51, p)
          : ease(0.38, 0.52, p)
        : 1;
      const open =
        e.kind === "rescue" || e.kind === "rebound"
          ? 1 - ease(0.27, 0.49, p)
          : 1;
      const connected =
        p < 0.2 &&
        first &&
        sheet.out[i].some(
          (q) =>
            q.landed &&
            !q.hit.technique &&
            q.hit.to === partner &&
            Math.abs(q.contact - e.start) < 0.034,
        );
      const closing = connected ? ease(0, 0.069, p) : ease(0.01, 0.19, p);
      grip = take * open * closing * (1 - ease(0, 0.12, letGo));
      overhead = e.kind === "bridge" || e.kind === "slam";
      side = first ? e.hand : -e.hand;
    }
  }
  if (f && !f.victim && hero(k)) {
    if (
      ["force", "web", "cyclone", "tether", "cage", "mind"].includes(
        f.info.cue ?? "",
      ) ||
      ["burn", "frost"].includes(f.info.impact) ||
      ["heel", "knee", "sweep", "ram", "bite"].includes(f.info.hit)
    )
      return;
    if (
      f.info.cue === "drain" ||
      f.info.cue === "clamp" ||
      f.info.path === "haul"
    ) {
      grip = ease(0.14, 0.5, f.p) * (1 - ease(0.012, 0.17, f.dt)) * f.w;
      partner = f.a.hit.to;
    }
    hit = f.a;
  } else {
    const current = actionAt(sheet, i, t);
    if (current?.landed && (!current.hit.finish || !hero(k))) hit = current;
    if (e) {
      // Several exchanges start a new pose before the previous hit has
      // recovered. Choose by contact time, including a partner's counter.
      // An ordinary blow can initiate a hold on its exact damage tick.
      // Continue that reach until the other hand takes up the load.
      hit = undefined;
      for (const q of sheet.out[i]) {
        if (q.contact > t + 0.2) break;
        if (
          ((q.hit.technique === "strike" && q.contact >= e.start) ||
            (!q.hit.technique &&
              q.contact <= e.start &&
              q.contact >= e.start - 0.14 &&
              q.hit.to === (e.from === i ? e.to : e.from))) &&
          q.landed &&
          q.contact <= e.end &&
          Math.abs(q.contact - t) < Math.abs((hit?.contact ?? Infinity) - t)
        )
          hit = q;
      }
    }
  }
  let strike = 0,
    region = 1,
    two = false,
    wind = 0,
    hook = false;
  if (
    hit &&
    hit.landed &&
    hit.hit.combo !== "Heat vision" &&
    hit.hit.combo !== "Returned bolt" &&
    !(hit.hit.technique && hit.hit.technique !== "strike") &&
    (!hit.move || f || strikes.has(hit.move.form)) &&
    !/knee|kick|heel|sweep|boot|trip|leg hook|ankle|shockwave|collar lift|hip throw|slingshot|shoulder catch|headbutt|body check|shoulder drive/i.test(
      hit.hit.combo ?? "",
    )
  ) {
    const dt = t - hit.contact;
    strike = ease(-0.152, -0.012, dt) * (1 - ease(0.014, 0.146, dt));
    if (strike > 0 && (grip < 0.01 || partner === hit.hit.to)) {
      partner = hit.hit.to;
      region = hit.region;
      side =
        k === 19 || k === 49 || k === 72
          ? -1
          : -(hit.hit.hand ?? (hit.variant % 2 ? -1 : 1));
      const form = f?.info.hit ?? hit.move?.form;
      hook =
        form === "hook" ||
        form === "backhand" ||
        /hook|backhand|crosscut/i.test(hit.hit.combo ?? "");
      wind = ease(-0.152, -0.095, dt) * (1 - ease(-0.095, -0.01, dt));
      two =
        form === "double" ||
        form === "hammer" ||
        f?.info.cue === "cross" ||
        f?.info.cue === "claw";
    } else strike = 0;
  }
  const b = bodies[partner],
    weight = 1 - (1 - strike) * (1 - grip);
  if (
    !b ||
    !weight ||
    b.i === i ||
    (b.dead &&
      (!hit || t - hit.contact > 0.115 || (b.pair && t > hit.contact + 0.01)))
  )
    return;
  const blade = k < 17 || profiles[k].saber || [43, 87, 88, 49, 72].includes(k);
  if (blade && ![78, 83, 86, 87, 43].includes(k)) side = -1;
  return {
    a,
    b,
    weight,
    grip,
    strike,
    side,
    region,
    blade,
    two,
    overhead,
    wind,
    hook,
  };
}

// Match the skinned spine's bind space (two metre body) in championRig.
// Return the moving centre and the half-width of the struck section.
export function surface(body: BodyPose, zone: number, hold: boolean) {
  const { root, k, data: d } = body,
    h = stature(k),
    spec = hero(k);
  const build = spec?.build ?? (k === 4 ? 1.26 : 1);
  const part = hold ? 1 : zone;
  let y = hold ? 0.69 : zones[part];
  let radius = h * (part === 0 ? 0.073 : part === 3 ? 0.062 : 0.101) * build;
  if ([3, 5, 8, 9, 10, 11, 16].includes(k)) {
    y = k === 10 ? 0.33 : k === 5 ? 0.5 : 0.58;
    radius = h * (k === 9 ? 0.27 : 0.19);
  }
  const point = new T.Vector3(0, y * 2, 0);
  if (spec && part !== 3) {
    point.y -= 1;
    const lean =
      d[101] * 0.25 +
      d[103] * 0.123 +
      0.07 * d[100] -
      0.105 * d[105] +
      d[43] * d[44];
    point.applyAxisAngle(X, lean);
    point.y += 1;
  }
  point
    .multiplyScalar(h * 0.5)
    .applyQuaternion(root.quaternion)
    .add(root.position);
  return { point, radius };
}

// A grounded thrower takes the lower flank of a giant instead of levitating
// to reach its sternum. Rotate that grip with the target throughout the throw.
export function gripPoint(a: BodyPose, b: BodyPose) {
  const ratio = stature(a.k) / stature(b.k);
  if (!profiles[a.k].flyer && ratio < 0.61) {
    const site = surface(b, 3, false);
    const hand = a.pair?.hand ?? 1;
    const build = hero(b.k)?.build ?? 1;
    // The lower grip wraps the outside of one thigh. Its local centre
    // follows the braced leg below rather than the gap between both knees.
    site.point.add(
      new T.Vector3(
        0.061 * hand * build,
        limit(0.82 * ratio - 0.348, -0.09, 0.093),
        0.029,
      )
        .multiplyScalar(stature(b.k))
        .applyQuaternion(b.root.quaternion),
    );
    site.radius *= 0.88;
    return site;
  }
  return surface(b, 1, true);
}
function arrest(c: Constraint, t: number) {
  const { a, b, grip } = c,
    e = a.pair;
  if (
    !e ||
    !grip ||
    !hero(b.k) ||
    !["sweep", "slam", "hurl", "rush", "dive"].includes(e.kind)
  )
    return;
  const { data: d } = b;
  const { p, letGo } = stage(e, t);
  const ratio = stature(a.k) / stature(b.k);
  const open = grip * ease(0.03, 0.27, p) * (1 - ease(0, 0.2, letGo));
  const wide = ease(1.05, 1.84, 1 / ratio);
  const low = !profiles[a.k].flyer && ratio < 0.61;
  for (const hand of [-1, 1]) {
    const j = hand < 0 ? 36 : 39;
    const wave = Math.sin(p * 8.1 + hand * 1.6) * e.hand;
    const force = wide * open;
    d[j] += (0.24 + 0.38 * wave - d[j]) * force;
    d[j + 1] += (-0.51 + 0.25 * wave - d[j + 1]) * force;
    d[j + 2] += (1.19 + 0.32 * wave - d[j + 2]) * force;
    // Let the opposite leg trail the swing instead of kicking the carrier.
    const leg = hand < 0 ? 72 : 80;
    const trapped = low && hand === e.hand;
    const kick = trapped ? 0 : 0.13 + 0.074 * wave;
    chain(
      d,
      leg,
      new T.Vector3(0.073 * hand, -0.84 + kick, -0.038 - 1.72 * kick),
      0.428,
      0.439,
      0.21 * hand,
      0,
      1,
      open * wide,
    );
    d[leg + 7] = 1;
  }
  d[42] *= 1 - 0.76 * wide * open;
}
function target(c: Constraint) {
  const { a, b, grip, strike, region } = c;
  const hit = surface(b, reachableRegion(a.k, b.k, region), false);
  const hold = gripPoint(a, b);
  const f = strike * (1 - 0.62 * grip);
  if (grip <= 0) return hit;
  // Don't drop the opposite wrist when a clinch converts to a short punch.
  return {
    point: hold.point.lerp(hit.point, 0.38 * f),
    radius: T.MathUtils.lerp(hold.radius, hit.radius, 0.38 * f),
  };
}
const angle = (r: number) => Math.atan2(Math.sin(r), Math.cos(r));
function place(c: Constraint, t: number) {
  const { a, b, weight: w, grip, side, blade, two, overhead } = c;
  const { root, data: d, k } = a,
    h = stature(k),
    other = stature(b.k);
  const { point, radius } = target(c);
  // Rotation about the waist displaces the foot origin by metres on
  // large bodies. Face the axis joining the two centres of mass.
  const e = a.pair;
  const axis = e ? stage(e, t) : null;
  const facing =
    axis &&
    e &&
    (e.from === a.i || e.to === a.i) &&
    [e.from, e.to].includes(b.i)
      ? Math.atan2(axis.bx - axis.ax, axis.bz - axis.az) +
        (e.from === a.i ? 0 : Math.PI)
      : Math.atan2(point.x - root.position.x, point.z - root.position.z);
  // A spinning strike turns in one direction through the contact.
  // Shortest-angle steering would reverse the spin at the half turn.
  const turnDelta = angle(facing - root.rotation.y);
  const yaw =
    root.rotation.y +
    turnDelta * w * (1 - ease(2.23, Math.PI, Math.abs(turnDelta)));
  const u = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const across = new T.Vector3(u.z, 0, -u.x);
  if (!hero(k)) {
    // The sword and spear meshes are drawn from the same handle as
    // the classic forearm rig. Keep the handle inside its reach envelope.
    const g = a.gear;
    if (!g) return;
    const blade = k === 1 ? 1.43 : 0.94;
    const dy = point.y - (root.position.y + 0.735 * h);
    const forward = Math.sqrt(
      Math.max(0.04, (blade + 0.265 * h) ** 2 - dy ** 2),
    );
    const anchor = point
      .clone()
      .addScaledVector(u, -forward - radius)
      .addScaledVector(across, 0.105 * h);
    anchor.y = root.position.y;
    const delta = anchor.sub(root.position);
    if (delta.length() > 0.53 * h) delta.setLength(0.53 * h);
    root.position.addScaledVector(delta, w);
    root.rotation.y = yaw;
    root.updateMatrix();
    const local = point
      .clone()
      .addScaledVector(u, -radius)
      .sub(root.position)
      .applyQuaternion(root.quaternion.clone().invert());
    const shoulder = new T.Vector3(-0.129 * h, 0.742 * h, -0.017 * h);
    const arm = local.clone().sub(shoulder);
    arm.setLength(limit(arm.length() - blade, 0.118 * h, 0.337 * h));
    shoulder.add(arm);
    g.x += (shoulder.x - g.x) * w;
    g.y += (shoulder.y - g.y) * w;
    g.z += (shoulder.z - g.z) * w;
    const aim = new T.Quaternion().setFromUnitVectors(
      Y,
      local.sub(shoulder).normalize(),
    );
    const rot = new T.Quaternion()
      .setFromEuler(new T.Euler(g.pitch, g.yaw, g.roll, "YXZ"))
      .slerp(aim, w);
    const pose = new T.Euler().setFromQuaternion(rot, "YXZ");
    g.pitch = pose.x;
    g.yaw = pose.y;
    g.roll = pose.z;
    return;
  }
  const heavy = profiles[k].cyber;
  const glide = profiles[k].flyer || a.flight > 0.28;
  const y0 = root.position.y;
  const low = limit((y0 + 0.68 * h - point.y) / h, 0, 0.74);
  const high = limit((point.y - y0 - 0.78 * h) / h, 0, 0.74);
  // Hinge about the belt. A large thrower squats before reaching down,
  // a small one plants at the hip or follows a high target into the air.
  const lean = limit(0.095 + low * 1.84 - high * 1.56, -0.78, 1.19);
  const turn = two ? 0 : side * 0.39 * (1 - grip);
  const extension = 0.074 + 0.045 * c.strike;
  const shoulderX = two ? 0 : side * 0.152 * hero(k)!.build * (1 - grip);
  const shoulder = new T.Vector3(shoulderX, 0.255, extension * 0.5)
    .applyAxisAngle(Y, -turn)
    .applyAxisAngle(X, lean);
  shoulder.y += 0.5;
  shoulder.multiplyScalar(h);
  const weapon = blade && grip < 0.5;
  const extra = weapon ? ([49, 72].includes(k) ? 0.195 : 0.31) : 0;
  const wrist = point
    .clone()
    .addScaledVector(u, -radius - (weapon ? extra : 0.03) * h);
  const reach = (weapon ? 0.28 : 0.284 - 0.019 * grip) * h;
  const rise = overhead ? 0.225 : 0.146;
  const minY = a.floor - (heavy ? 0.25 : 0.235) * h;
  const cap = glide
    ? Math.max(h * 1.6, other * 0.81)
    : Math.max(0.28 * h, Math.min(1.35, other * 0.27));
  const y = limit(
    wrist.y -
      shoulder.y -
      limit(wrist.y - y0 - shoulder.y, -0.165 * h, rise * h),
    minY,
    y0 + cap,
  );
  const dy = wrist.y - y - shoulder.y;
  const advance = Math.sqrt(Math.max((0.073 * h) ** 2, reach ** 2 - dy * dy));
  const origin = wrist
    .addScaledVector(u, -advance - shoulder.z)
    .addScaledVector(across, -0.61 * shoulder.x);
  origin.y = y;
  // Corrections never drag a remote fighter across a map. Preserve the
  // underlying scripted sweep during approaches and the ballistic release.
  const delta = origin.sub(root.position);
  const bound = Math.max(0.92 * h, other * 0.61, 1.26);
  if (delta.lengthSq() > bound * bound) delta.setLength(bound);
  root.position.addScaledVector(delta, w);
  root.rotation.y = yaw;
  root.rotation.x *= 1 - w;
  root.rotation.z *= 1 - w;
  d[42] += w * (turn - d[42]);
  d[44] += w * (lean - d[44]);
  d[43] += (1 - d[43]) * w;
  d[71] = Math.max(d[71], w);
  d[88] += w * (extension - d[88]);
  d[68] = Math.max(d[68], grip * (0.32 + 0.53 * (1 - grip)));
  for (const m of [100, 101, 103, 105]) d[m] *= 1 - w;
  root.updateMatrix();
}
const correction = new Float32Array(8);
export function retarget(
  bodies: BodyPose[],
  sheet: Score,
  t: number,
  r: Replay,
) {
  for (const a of bodies) {
    if (
      a.dead ||
      !hero(a.k) ||
      Math.max(Math.abs(a.data[55]), Math.abs(a.data[63])) < 0.23
    )
      continue;
    const c = constraint(a, bodies, sheet, t);
    if (c && !c.blade && c.weight > 0.58 && !c.b.dead) pin(c, r, t, true);
  }
}
function pin(c: Constraint, r: Replay, t: number, refine = false) {
  const { a, b, weight: w, grip, side, blade, two, strike } = c;
  const { data: d, k, root } = a,
    h = stature(k),
    build = hero(k)!.build;
  const yaw = root.rotation.y;
  const u = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
    across = new T.Vector3(u.z, 0, -u.x);
  const inv = root.quaternion.clone().invert();
  const hold = gripPoint(a, b),
    hit = surface(b, reachableRegion(k, b.k, c.region), false);
  const pulse = grip > 0 && strike > 0 && c.region !== 1;
  for (const hand of [-1, 1]) {
    const attacking = hand === side || two;
    const weight = attacking ? w : grip;
    if (weight < 0.001) continue;
    const goal = hold.point.clone();
    const shot = !grip ? 1 : attacking ? strike : 0;
    goal.lerp(hit.point, shot);
    const radius = T.MathUtils.lerp(hold.radius, hit.radius, shot);
    const span = Math.min(0.117 * h, radius * 0.87);
    const lateral = hand * (grip || two ? span : 0.023 * h);
    const depth = Math.sqrt(
      Math.max(0.12 * radius * radius, radius ** 2 - lateral ** 2),
    );
    goal.addScaledVector(across, lateral).addScaledVector(u, -depth);
    if (grip && !pulse) goal.y += hand * span * 0.21;
    // Cock just the attacking hand before a short strike. Preserve the
    // second hand on the target as the fist arcs back into contact.
    if (attacking && c.wind && !blade) {
      goal.addScaledVector(u, -c.wind * h * (grip ? 0.165 : 0.102));
      goal.addScaledVector(
        across,
        hand * c.wind * h * (c.hook ? 0.174 : 0.062),
      );
      goal.y += c.wind * h * (c.hook ? 0.058 : -0.033);
    }
    goal
      .sub(root.position)
      .applyQuaternion(inv)
      .multiplyScalar(2 / h);
    goal.y -= 1;
    goal.applyAxisAngle(X, -d[44]).applyAxisAngle(Y, d[42]);
    goal.y += 1;
    goal.sub(new T.Vector3(0.304 * build * hand, 1.51, d[88]));
    const weapon = blade && grip < 0.5;
    if (weapon) {
      const j = hand < 0 ? 92 : 96;
      const wrist = goal
        .clone()
        .setLength(
          limit(
            goal.length() - ([49, 72].includes(k) ? 0.395 : 0.62),
            0.145,
            0.655,
          ),
        );
      wrist.x += 0.091 * hand;
      if (wrist.length() > 0.667) wrist.setLength(0.667);
      goal.clone().sub(wrist).normalize().toArray(d, j);
      d[j + 3] = weight;
      goal.copy(wrist);
    } else {
      goal.setLength(
        Math.max(0.13, goal.length() - (k === 37 && !grip ? 0.24 : 0.064)),
      );
    }
    const slot = refine ? (hand < 0 ? 52 : 60) : hand === side ? 52 : 60;
    if (refine) {
      // Retarget at peak load after trajectory filtering. Keep the
      // filtered elbow on approach and when the wrist opens.
      const lock =
        ease(0.58, 0.995, weight) * ease(0.25, 0.83, Math.abs(d[slot + 3]));
      if (!lock) continue;
      chain(correction, 0, goal, 0.32, 0.357, 0.81 * hand, -0.84, -0.42, hand);
      for (const n of [0, 4]) {
        const v = new T.Vector3().fromArray(d, slot + n);
        v.lerp(new T.Vector3().fromArray(correction, n), lock)
          .setLength(n ? 0.357 : 0.32)
          .toArray(d, slot + n);
      }
      d[slot + 3] += lock * (hand - d[slot + 3]);
    } else
      chain(
        d,
        slot,
        goal,
        0.32,
        0.357,
        0.81 * hand,
        -0.84,
        -0.42,
        hand * weight,
      );
  }
  if (refine) return;
  // Do not let the previous move's elbow become the new off-hand.
  if (!grip && !two) d[63] *= 1 - w;
  const support = (1 - ease(0.04, 0.26, (root.position.y - a.floor) / h)) * w;
  if (support > 0.001)
    for (const hand of [-1, 1]) {
      const leg = hand < 0 ? 72 : 80;
      const stance = root.position
        .clone()
        .addScaledVector(across, hand * h * (0.095 + 0.04 * grip))
        .addScaledVector(u, h * (hand * side * 0.105 + 0.045));
      stance.y = ground(r, t, stance.x, stance.z) + 0.039 * h;
      stance
        .sub(root.position)
        .applyQuaternion(inv)
        .multiplyScalar(2 / h);
      stance.x -= hand * 0.109 * build;
      stance.y -= 0.943;
      chain(d, leg, stance, 0.428, 0.439, 0.22 * hand, 0.03, 1, support);
      d[leg + 7] = 0;
    }
}
// Let the struck segment respond first, then transmit the impulse to
// the neck and shoulders. A damped overshoot releases the brace. Evaluate
// analytically, so freezing at an impact or rewinding cannot add energy.
function recoil(a: BodyPose, sheet: Score, t: number) {
  if (a.dead || !hero(a.k)) return;
  const s = reactionAt(sheet, a.i, t);
  if (!s?.landed || s.hit.evade || s.hit.technique === "landing") return;
  const dt = t - s.contact;
  if (dt < 0 || dt > 0.41) return;
  const { data: d, root, k } = a;
  const scale = limit((1.91 / stature(k)) ** 0.72, 0.3, 1.34);
  const amp =
    limit(s.strength, 0.32, 1.26) *
    scale *
    (s.guarded || s.hit.ward ? 0.29 : 1) *
    (a.pair ? 0.65 : 1);
  const yaw = root.rotation.y;
  const across = s.dx * Math.cos(yaw) - s.dz * Math.sin(yaw);
  const ahead = s.dx * Math.sin(yaw) + s.dz * Math.cos(yaw);
  const side = limit(
    across + 0.42 * (s.hit.hand ?? (s.variant % 2 ? 1 : -1)),
    -1,
    1,
  );
  const impulse = (lag: number) => {
    const u = Math.max(0, dt - lag);
    return (
      amp *
      1.72 *
      Math.sin(22 * u) *
      Math.exp(-10 * u) *
      (1 - ease(0.29, 0.41, dt))
    );
  };
  const jaw = s.region === 0,
    low = s.region === 3;
  const ribs = impulse(jaw ? 0.026 : 0),
    head = impulse(jaw ? 0 : 0.036);
  d[69] += ahead * head * (jaw ? 0.46 : low ? 0.09 : 0.19);
  d[70] -= side * head * (jaw ? 0.42 : 0.19);
  d[91] += Math.max(0, ribs) * (jaw ? 0.25 : 1.14);
  d[101] += ribs * (low ? 0.34 : 0.09);
  d[103] += ribs * ahead * (jaw ? 0.36 : -0.52);
  d[90] -= ribs * side * 0.35;
}
export function contacts(
  bodies: BodyPose[],
  sheet: Score,
  t: number,
  r: Replay,
) {
  const pending: Constraint[] = [];
  for (const body of bodies) {
    recoil(body, sheet, t);
    const c = constraint(body, bodies, sheet, t);
    if (c) pending.push(c);
  }
  for (const c of pending) arrest(c, t);
  for (const c of pending) place(c, t);
  for (const c of pending) if (hero(c.a.k)) pin(c, r, t);
}
