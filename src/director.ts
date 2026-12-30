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
) {
  const keys: T.Vector3[] = [],
    eyes: T.Vector3[] = [];
  const { events } = score(replay, units);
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
    let force = 0;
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
