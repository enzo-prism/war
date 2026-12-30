import { stature } from "./dimensions";
import { killcam } from "./killcam";
import type { Strike } from "./motion";
import { combination, grounds } from "./sequence";
import { airborne, footwork } from "./clash.ts";
import { hero } from "./cast";
import * as T from "three";
import { type Replay, type Fighter, types, stride, hz } from "./battle";
import { score, ease } from "./motion";

// Frame the charge, then find clusters of contacts and move through them
// on a smooth rail. Build once per replay, never integrate wall-clock time.
export function direct(
  replay: Replay,
  units: Fighter[],
  eye: T.Vector3,
  look: T.Vector3,
  aspect: number,
  selected?: Replay["exchanges"][number],
  finisher?: Strike,
) {
  const keys: T.Vector3[] = [],
    eyes: T.Vector3[] = [];
  const { events, executions } = score(replay, units);
  // Do not cut away from a manually selected combo. In a crowd, show
  // occasional finishes without rapid cuts between simultaneous kills.
  const featured: Strike[] = [];
  if (!selected && !finisher) {
    for (let i = executions.length - 1; i >= 0; i--) {
      const a = executions[i];
      if (
        !featured.length ||
        (a.primary && featured.at(-1)!.contact - a.contact > 5.2)
      )
        featured.push(a);
    }
  } else if (finisher) featured.push(finisher);
  const cameras = featured.map((a) => ({
    a,
    shot: killcam(replay, units, a, aspect),
  }));
  const period = 2.92;
  const wide = aspect < 0.85;
  const crowd = Math.min(1, Math.sqrt(units.length / 45));
  const impulse = events.filter(
    (e) => e.landed && e.primary && e.strength > 0.64,
  );
  let first = 1e6;
  for (const e of events) if (e.landed) first = Math.min(first, e.contact);
  const opening = Math.max(1.25, Math.min(first + 0.73, 3.45));
  const initialEye = eye.clone(),
    initialLook = look.clone();
  let last = new T.Vector3();
  for (let n = 0; n * period < replay.duration + period; n++) {
    const t = opening + n * period;
    const frame =
      replay.frames[Math.min(Math.round(t * hz), replay.frames.length - 1)];
    let sum = 0,
      center = new T.Vector3(),
      radius = 0,
      dragon = false,
      tall = 0;
    for (const e of events) {
      if (e.hit.launch > t + 2.2) break;
      if (!e.primary || !e.landed || Math.abs(t - e.contact) > 2.2) continue;
      const w =
        (0.45 + e.strength ** 2 * 4) * (1 - Math.abs(t - e.contact) / 2.3) ** 2;
      sum += w;
      center.x += w * e.x;
      center.z += w * e.z;
      dragon ||= e.kind === 10 || units[e.hit.to].kind === 10;
    }
    if (sum) center.multiplyScalar(1 / sum);
    else center.copy(last);
    for (let i = 0; i < units.length; i++) {
      if (replay.deaths[i] < t) continue;
      tall = Math.max(tall, hero(units[i].kind)?.height ?? 0);
      const x = frame[i * stride],
        z = frame[i * stride + 1];
      radius = Math.max(
        radius,
        Math.hypot(center.x - x, center.z - z) + types[units[i].kind].r,
      );
    }
    if (n) center.lerp(last, 0.32);
    center.y = Math.max(tall * 0.44, dragon ? 1.91 : 1.11);
    if (n === 0) center.lerp(new T.Vector3(0, 1.89, 0), 0.66);
    const pullBack = n === 0 || n % 3 === 2;
    const d = Math.max(
      tall * 2.25,
      wide
        ? Math.max(12, Math.min(46, radius * 2.13))
        : pullBack
          ? Math.max(8, Math.min(37, radius * 1.64))
          : 6.15 + crowd * 4.57 + (dragon ? 1.9 : 0),
    );
    const theta = wide ? 1.18 + n * 0.39 : 0.76 * Math.sin(n * 1.47 - 0.27);
    const lift = pullBack ? 0.42 : wide ? 0.51 : 0.204;
    keys.push(center);
    eyes.push(
      new T.Vector3(Math.sin(theta) * d, d * lift, Math.cos(theta) * d).add(
        center,
      ),
    );
    last = center;
  }
  const target = new T.CatmullRomCurve3(keys),
    position = new T.CatmullRomCurve3(eyes);
  const dueling = units.length <= 4;
  const shots: typeof replay.exchanges = [];
  for (const e of replay.exchanges) {
    if (
      (e.abort && e.abort - e.start < 0.43) ||
      (!dueling && e.kind === "riposte")
    )
      continue;
    if (e.start < (shots.at(-1)?.end ?? -10) + (dueling ? 0.78 : 1.45))
      continue;
    shots.push(e);
  }
  function body(i: number, t: number) {
    const k = i * stride,
      n = Math.min(replay.frames.length - 1, Math.floor(t * hz)),
      f = replay.frames[n],
      next = replay.frames[n + 1] ?? f;
    const read = (j: number) =>
      f[k + j] + (next[k + j] - f[k + j]) * (t * hz - n);
    const h = hero(units[i].kind);
    return new T.Vector3(
      read(0),
      stature(units[i].kind) * 0.57 + (h?.flight ?? 0) * read(8) + read(9),
      read(1),
    );
  }
  // Sample sightlines at three phases before the shot begins. Prefer
  // the broadside with the fewest foreground bodies; keep that choice
  // throughout the exchange so a passing bystander cannot flip the view.
  const angles = new Map<(typeof shots)[number], number>();
  for (const e of selected ? [...shots, selected] : shots) {
    const cast = e.partner ? [e.from, e.to, e.partner.i] : [e.from, e.to];
    const candidates = [
      0,
      0.44,
      -0.44,
      Math.PI,
      Math.PI + 0.44,
      Math.PI - 0.44,
    ].map((shift) => ({
      angle: ((Math.sin(e.angle) > 0 ? -1 : 1) * Math.PI) / 2 + shift,
      penalty: (shift > 2 ? 0.53 : 0) + Math.abs(Math.sin(shift)) * 0.47,
    }));
    for (const f of [0.22, 0.5, 0.76]) {
      const time = e.start + ((e.abort ?? e.end) - e.start) * f;
      const subjects = cast.map((i) => body(i, time));
      for (const c of candidates) {
        const yaw = e.angle + c.angle;
        for (let j = 0; j < subjects.length; j++)
          for (let k = 0; k < j; k++) {
            const v = subjects[j],
              p = subjects[k];
            const gap = Math.abs(
              (v.x - p.x) * Math.cos(yaw) - (v.z - p.z) * Math.sin(yaw),
            );
            c.penalty +=
              1.35 *
              Math.max(0, 1 - gap / 0.82) *
              Math.max(0, 1 - Math.abs(v.y - p.y) / 1.45);
          }
      }
      for (let i = 0; i < units.length; i++) {
        if (cast.includes(i) || replay.deaths[i] <= time) continue;
        const p = body(i, time);
        for (const a of subjects) {
          if (a.distanceToSquared(p) > 64) continue;
          const dx = p.x - a.x,
            dz = p.z - a.z;
          for (const c of candidates) {
            const yaw = e.angle + c.angle;
            const depth = dx * Math.sin(yaw) + dz * Math.cos(yaw);
            if (depth < 0 || depth > 6.1) continue;
            const lateral = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
            const r = types[units[i].kind].r + 0.39;
            const dy = Math.abs(p.y - a.y - depth * 0.33);
            c.penalty +=
              Math.max(0, 1 - lateral / r) * Math.max(0, 1 - dy / 1.68);
          }
        }
      }
    }
    angles.set(e, candidates.sort((a, b) => a.penalty - b.penalty)[0].angle);
  }
  return (t: number, camera: T.Camera, aim: T.Vector3) => {
    const f = Math.max(
      0,
      Math.min(1, (t - opening) / period / (keys.length - 1)),
    );
    target.getPoint(f, aim);
    position.getPoint(f, camera.position);
    if (t < opening) {
      const a = ease(0, opening, t);
      camera.position.lerp(initialEye, 1 - a);
      aim.lerp(initialLook, 1 - a);
    }
    // Keep both fighters in frame during liftoff and lead a wall impact.
    // All camera paths are sampled from replay time, including hard seeks.
    if (units.length === 2) {
      const a = body(0, t),
        b = body(1, t);
      const mid = a.clone().lerp(b, 0.5);
      const f = ease(0, 1.04, t);
      const side = camera.position.clone().sub(aim).normalize();
      const dist = Math.max(
        6.85,
        a.distanceTo(b) * (wide ? 3.3 : 1.28) + 3.6,
        ...units.map((u) => (hero(u.kind)?.height ?? 2) * 2.24),
      );
      aim.lerp(mid, f);
      camera.position.lerp(mid.clone().addScaledVector(side, dist), f);
    }
    const shot =
      selected &&
      t >= selected.start - 0.42 &&
      t < (selected.abort ?? selected.end) + 0.83
        ? selected
        : shots.find(
            (e) => e.start - 0.42 < t && t < (e.abort ?? e.end) + 0.83,
          );
    if (shot) {
      const e = shot,
        stop = e.abort ?? e.end;
      const u = (t - e.start) / (e.end - e.start),
        r =
          ease(e.start - 0.42, e.start + 0.18, t) *
          (1 - ease(stop + 0.22, stop + 0.83, t));
      const a = body(e.from, t),
        b = body(e.to, t);
      const released = grounds(e.kind)
        ? ease(0.6, 1, u)
        : airborne(e.kind)
          ? ease(0.57, 1, u)
          : ["hurl", "sweep", "check", "rebound"].includes(e.kind)
            ? ease(0.34, 0.96, u)
            : 0;
      const mid = a.clone().lerp(b, 0.5 + 0.24 * released);
      const partner = e.partner && body(e.partner.i, t);
      if (partner) mid.lerp(partner, 0.28);
      const side = Math.atan2(
        camera.position.x - aim.x,
        camera.position.z - aim.z,
      );
      const line =
        e.angle +
        Math.atan2(Math.sin(e.yaw - e.angle), Math.cos(e.yaw - e.angle)) *
          ease(0.36, 0.81, u);
      const ha = stature(units[e.from].kind),
        hb = stature(units[e.to].kind);
      const large = Math.max(ha, hb),
        small = Math.min(ha, hb);
      const mismatch = ease(1.33, 2.63, large / small);
      const broadside = angles.get(e)!;
      let theta = line + broadside;
      if (e.kind === "hurl" || e.kind === "slam" || e.kind === "dive") {
        // The wind-up can turn through more than a right angle. Follow
        // the moving line between the subjects instead of the landing ray.
        const actual = Math.atan2(b.x - a.x, b.z - a.z);
        theta +=
          Math.atan2(Math.sin(actual - line), Math.cos(actual - line)) *
          ease(-0.06, 0.15, u) *
          (1 - ease(0.48, 0.77, u));
      }
      theta +=
        Math.sign(Math.sin(broadside)) * (ha > hb ? -0.41 : 0.41) * mismatch;

      theta += (combination(e.kind) ? 0.56 : 0.31) * (u - 0.5);
      const shortest = Math.atan2(
        Math.sin(theta - side),
        Math.cos(theta - side),
      );
      const h = large;
      const intimate = (1 - ease(0.39, 0.72, u)) * ease(-0.1, 0.14, u);
      let focus =
        (footwork(e.kind) ? (e.kind === "vault" ? 1.37 : 0.73) : 0) +
        Math.max(
          h * (2.27 - 0.52 * intimate),
          4.9 - 1.21 * intimate,
          a.distanceTo(b) * (wide ? 2.31 : 1.08) + 1.9,
        ) +
        released * (wide ? 3.2 : 1.3) +
        (wide ? 2 : 0);
      // A vertical release needs extra clearance above the score and
      // below the playback bar, especially for an inverted silhouette.
      focus = Math.max(focus, (Math.abs(a.y - b.y) + h) * 1.91);
      if (!partner && !wide && mismatch) {
        const close = mismatch * intimate;
        const near = ha < hb ? a : b;
        mid.lerp(near, 0.46 * close);
        if (ha < hb && hero(units[e.from].kind)?.flight)
          mid.y += (b.y + 0.1 * hb - mid.y) * close;
        focus += close * (Math.max(4.45, small * 3.12, large * 1.04) - focus);
      }
      if (e.kind === "bridge" || e.kind === "flip" || e.kind === "comet")
        focus += 0.49;
      if (partner) {
        const extent = Math.max(
          ...[a, b, partner].map((pt) => mid.distanceTo(pt)),
        );
        focus = Math.max(focus, extent * (wide ? 3.35 : 1.6) + 2.43);
      }
      if (wide) {
        const actors = partner ? [a, b, partner] : [a, b];
        const width = Math.max(
          ...actors.map((v) => Math.hypot(v.x - mid.x, v.z - mid.z)),
        );
        focus = Math.max(focus, (width + 0.55) / (0.324 * aspect));
      }
      mid.y += h * (0.093 - 0.068 * mismatch) * intimate;

      // See over the thrower's shoulder as the grip circles behind
      // the body. Avoid spinning the camera a full revolution.
      const sweep =
        e.kind === "sweep"
          ? ease(0.06, 0.23, u) * (1 - ease(0.56, 0.73, u))
          : 0;
      const v = camera.position.clone().sub(aim);
      const ang = side + r * shortest;
      const d = Math.hypot(v.x, v.z) * (1 - r) + focus * r;
      aim.lerp(mid, r);
      camera.position.set(
        aim.x + Math.sin(ang) * d,
        aim.y +
          v.y * (1 - r) +
          r *
            ((partner ? 1.32 : 0.65) +
              (units.length > 6 ? 1.91 : 0) +
              focus * (0.087 + 0.72 * sweep) +
              released * 2.65 -
              intimate * 0.81),
        aim.z + Math.cos(ang) * d,
      );
    }
    const focus = cameras.find(
      ({ a }) =>
        t >= a.contact - (finisher ? 1.14 : 0.71) && t <= a.contact + 1.52,
    );
    if (focus) focus.shot(t, camera, aim);
    let force = 0;
    for (const b of replay.failures) {
      const age = t - b.time;
      if (b.kind === "fuel" && age >= 0 && age < 0.47)
        force = Math.max(force, 1.37 * (1 - age / 0.47) ** 2);
    }
    for (const w of replay.wrecks) {
      const age = t - w.time;
      if (age >= 0 && age < 0.5)
        force = Math.max(force, 1.78 * (1 - age / 0.5) ** 2);
    }
    for (const e of impulse) {
      const age = t - e.contact;
      if (age < 0 || age > 0.36) continue;
      const distance = Math.hypot(
        camera.position.x - e.x,
        camera.position.z - e.z,
      );
      force = Math.max(
        force,
        (1 - age / 0.36) ** 2 *
          e.strength *
          Math.min(1, 9 / Math.max(distance, 1)),
      );
    }
    camera.position.y += force * Math.sin(t * 61) * 0.079;
    camera.position.x += force * Math.cos(t * 48) * 0.062;
  };
}
