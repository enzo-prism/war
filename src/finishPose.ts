import { finishes } from "./finish.ts";
import { ease, melee, type Score, type Strike } from "./motion.ts";
import { hands } from "./choreography.ts";
import { tracks } from "./formPose.ts";
import type { Form } from "./techniques.ts";

// Work backwards from the *actual* release and death ticks. A falling
// victim can be paired with an earlier projectile without retiming it.
export function finishAt(sheet: Score, i: number, t: number) {
  const death = sheet.fallen[i];
  const incoming =
    death &&
    t >= death.contact - (melee(death.kind) ? 0.58 : 0.34) &&
    t < death.contact + 0.13;
  // On a rapid streak let the next wind-up interrupt recovery. Picking the
  // first overlapping window would suppress the second contact entirely.
  let a = incoming ? death : undefined;
  if (!incoming)
    for (const q of sheet.finishing[i]) {
      if (q.release - t > 0.66) break;
      const span = Math.min(0.66, Math.max(0.21, q.release - q.start + 0.18));
      if (t <= q.release - span || t >= q.release + 0.54) continue;
      if (!a || Math.abs(t - q.release) < Math.abs(t - a.release)) a = q;
    }
  if (!a || !a.hit.finish || a.hit.technique) return;
  const dt = t - (incoming ? a.contact : a.release);
  const span = incoming
    ? melee(a.kind)
      ? 0.58
      : 0.34
    : Math.min(0.66, Math.max(0.21, a.release - a.start + 0.18));
  const info = finishes[a.hit.finish];
  // Time the first beat independently of the killing stroke.
  const swift =
    info.cue === "speed" || info.cue === "blink" || info.cue === "flurry";
  const hold =
    info.cue === "clamp" || info.cue === "drain" || info.cue === "force";
  const p = 1 + dt / span;
  if (p <= 0) return;
  const w =
    ease(0, 0.26, p) *
    (1 - ease(incoming ? 0 : 0.19, incoming ? 0.13 : 0.54, dt));
  return {
    a,
    info,
    dt,
    p,
    w,
    hand: a.hit.hand ?? 1,
    victim: !!incoming,
    catchBeat: ease(0.1, hold ? 0.29 : swift ? 0.31 : 0.44, p),
    wind: ease(
      hold ? 0.59 : swift ? 0.37 : 0.5,
      hold ? 0.81 : swift ? 0.56 : 0.72,
      p,
    ),
    hit: ease(hold ? 0.84 : swift ? 0.72 : 0.76, 0.996, p),
    exit: ease(0.04, 0.29, dt),
  };
}
export type FinishPose = NonNullable<ReturnType<typeof finishAt>>;
const defend: Record<string, [Form, Form, Form]> = {
  behind: ["aim", "grasp", "fold"],
  rise: ["guard", "duck", "rear"],
  spike: ["guard", "high", "fold"],
  low: ["jab", "sweep", "duck"],
  haul: ["hook", "grasp", "rear"],
  crush: ["guard", "grasp", "duck"],
  leap: ["guard", "high", "duck"],
  fly: ["jab", "guard", "rear"],
  wheel: ["jab", "duck", "backhand"],
};
export function writeFinish(f: FinishPose, out: Float32Array, j: number) {
  const { w, victim, info, hand, p, catchBeat, wind, hit, exit } = f;
  const { path, impact } = info;
  const block =
    defend[path] ??
    (impact === "edge"
      ? ["guard", "brace", "backhand"]
      : ["guard", "fold", "rear"]);
  const a = tracks[victim ? block[0] : info.wind][0];
  const b = tracks[victim ? block[1] : info.catchPose][1];
  const c = tracks[victim ? block[1] : info.hit][0];
  const d = tracks[victim ? block[2] : info.hit][1];
  const e = tracks[info.recover][2];
  const s = victim ? -hand : hand;
  const mix = (a = 0, b = 0, c = 0, d = 0, e = 0) => {
    const v = a + (b - a) * catchBeat;
    const r = v + (c - v) * wind;
    const y = r + (d - r) * hit;
    return y + (e - y) * exit;
  };
  for (let arm = 0; arm < 2; arm++) {
    const k = (s < 0 ? 1 - arm : arm) as 0 | 1;
    for (let n = 0; n < 3; n++)
      out[j + arm * 3 + n] = mix(
        hands[a[k]][n],
        hands[b[k]][n],
        hands[c[k]][n],
        hands[d[k]][n],
        hands[e[k]][n],
      );
  }
  out[j + 6] = s * mix(a[2], b[2], c[2], d[2], e[2]);
  out[j + 7] = w;
  out[j + 8] = mix(a[3], b[3], c[3], d[3], e[3]);
  out[j + 9] = s * mix(a[4], b[4], c[4], d[4], e[4]);
  out[j + 10] = mix(a[5], b[5], c[5], d[5], e[5]);
  if (victim) {
    const lock = ease(0.72, 1, p);
    out[j + 8] *= 1 - 0.85 * lock;
    out[j + 6] *= 1 - 0.75 * lock;
  }
  if (!victim && info.cue === "flurry") {
    const tap = Math.sin(Math.PI * ease(0.33, 0.73, p));
    out[j + 6] += s * 0.64 * tap;
    out[j + 8] += 0.16 * tap;
  }
  out[j + 11] =
    -0.43 * out[j + 6] + (victim ? 0.42 * s * ease(0.42, 0.99, p) : 0);
}

// Root-space curves use metres. One secondary anticipation beat before
// the main stroke gives the victim time to lose their footing or be hoisted.
export function finishMotion(f: FinishPose) {
  const { info, hand: s, w, victim, p, wind, hit, catchBeat, exit, a } = f;
  const bind = catchBeat * (1 - wind),
    load = wind * (1 - hit),
    snap = hit * (1 - exit);
  const arc = Math.sin(Math.min(1, Math.max(0, (p - 0.23) / 0.85)) * Math.PI);
  let y = 0,
    x = 0,
    z = 0,
    yaw = 0,
    pitch = 0,
    roll = 0;
  if (victim) {
    y = (a.hit.liftAtDeath ?? 0) * ease(0.25, 0.84, p);
    const drop =
      info.path === "low" || info.path === "crush" || info.impact === "slam";
    if (!y && drop) y -= 0.17 * wind;
    roll = s * (0.19 * bind - 0.17 * hit);
    pitch = drop
      ? 0.26 * wind
      : info.impact === "skewer"
        ? 0.19 * hit
        : -0.12 * wind;
    yaw = s * (info.path === "behind" ? 0.36 : 0.19) * catchBeat;
    x = 0.09 * bind * s;
    if (a.hit.finish === "break") {
      roll -= s * 1.03 * ease(0.31, 0.84, p);
      pitch -= 0.27 * wind;
    }
    if (a.hit.finish === "drain" || a.hit.finish === "force") {
      roll += 0.09 * Math.sin(p * 24) * catchBeat;
      pitch -= 0.28 * wind;
    }
    if (info.impact === "shock") yaw += 0.14 * Math.sin(p * 41) * wind;
  } else
    switch (info.path) {
      case "behind":
        x = s * 0.51 * arc;
        z = 0.21 * bind + 0.26 * snap;
        yaw = s * (0.78 * bind - 0.48 * load + 0.44 * hit);
        pitch = 0.31 * bind - 0.09 * load;
        break;
      case "orbit":
        x = s * (0.59 * arc - 0.35 * exit);
        yaw = s * (0.74 * load - 0.38 * hit);
        roll = -s * 0.28 * arc;
        z = 0.38 * snap;
        break;
      case "rush":
        z = 0.24 * bind - 0.22 * load + 0.46 * snap;
        pitch = 0.17 * bind + 0.21 * snap;
        roll = 0.14 * s * load;
        break;
      case "leap":
        y = 0.98 * arc;
        pitch = -0.32 * load + 0.23 * hit;
        roll = 0.32 * s * arc;
        z = 0.29 * snap;
        break;
      case "rise":
        y = -0.12 * load + 0.46 * hit;
        pitch = 0.28 * load - 0.22 * hit;
        z = 0.19 * bind + 0.29 * snap;
        break;
      case "spike":
        y = 0.95 * arc - 0.06 * hit;
        pitch = -0.19 * load + 0.28 * hit;
        z = 0.29 * snap;
        yaw = s * 0.47 * load;
        break;
      case "haul":
        z = 0.38 * bind + 0.21 * load + 0.18 * snap;
        pitch = 0.24 * bind - 0.19 * wind;
        yaw = s * (0.21 * load - 0.61 * hit);
        break;
      case "wheel":
        yaw = s * 2 * Math.PI * ease(0.26, 0.98, p);
        y = 0.21 * arc;
        roll = 0.22 * s * load;
        z = 0.2 * snap;
        break;
      case "low":
        y = -0.12 * catchBeat;
        roll = -s * 0.21 * load;
        yaw = s * (0.62 * load - 0.39 * hit);
        z = 0.31 * snap;
        break;
      case "plant":
        yaw = s * (0.28 * load - 0.21 * hit);
        z = 0.18 * bind - 0.12 * load + 0.19 * snap;
        break;
      case "cast":
        pitch = 0.08 * bind - 0.14 * load + 0.084 * hit;
        yaw = s * 0.34 * arc;
        break;
      case "recoil":
        pitch = 0.08 * load - 0.12 * hit;
        z = -0.16 * exit;
        break;
      case "fly":
        y = 0.58 * arc;
        roll = s * 0.39 * arc;
        pitch = 0.32 * snap - 0.17 * load;
        z = 0.48 * snap;
        break;
      case "throw":
        yaw = s * (0.55 * load - 0.33 * hit);
        roll = 0.17 * s * load;
        break;
      case "crush":
        y = 0.17 * arc;
        pitch = -0.13 * load + 0.31 * hit;
        z = 0.27 * bind + 0.19 * snap;
        break;
    }
  // Overlay a move-specific action on the approach. These are in local
  // space so a reversed fight mirrors both the catch and the recoil.
  const beat = Math.sin(Math.PI * ease(0.17, 0.55, p));
  const beat2 = Math.sin(Math.PI * ease(0.49, 0.8, p));
  const cue = info.cue;
  if (victim) {
    const check = cue === "flurry" || cue === "check" || cue === "speed";
    if (check) {
      z -= 0.137 * beat + 0.09 * beat2;
      pitch -= 0.18 * beat;
      yaw += s * 0.34 * (beat - beat2);
    }
    if (cue === "clamp" || cue === "drain" || cue === "web") {
      pitch += 0.25 * bind - 0.23 * load;
      z += 0.15 * bind;
      roll += s * 0.17 * load;
    }
    if (cue === "cyclone") yaw += s * 2 * Math.PI * ease(0.19, 0.94, p);
    if (cue === "force" || cue === "mind" || cue === "cage") {
      yaw += s * 0.29 * load;
      pitch -= 0.19 * load;
      roll += 0.11 * Math.sin(p * 26) * (bind + load);
    }
    if (cue === "sweep") roll += s * 0.42 * load;
  } else {
    switch (cue) {
      case "clamp":
      case "drain":
        pitch += 0.19 * beat - 0.27 * load;
        z += 0.21 * beat;
        roll += s * 0.14 * beat2;
        break;
      case "flurry":
      case "check":
        yaw += s * (0.42 * beat - 0.58 * beat2);
        z += 0.29 * beat + 0.22 * beat2;
        x += s * 0.13 * (beat - beat2);
        break;
      case "speed":
      case "blink":
        x += s * 1.24 * (beat - beat2);
        z += 0.56 * beat - 0.46 * beat2;
        roll -= s * 0.48 * (beat - beat2);
        break;
      case "knee":
      case "kick":
        roll += s * 0.38 * load;
        y += 0.28 * load;
        pitch -= 0.26 * load;
        break;
      case "ram":
      case "drive":
        pitch += 0.34 * load;
        z -= 0.41 * beat2;
        y -= 0.09 * load;
        break;
      case "drop":
      case "quake":
        y += 0.48 * arc;
        pitch -= 0.2 * load;
        roll += s * 0.24 * bind;
        break;
      case "cross":
      case "claw":
      case "blade":
        yaw += s * (0.49 * beat - 0.31 * beat2 + 0.37 * exit);
        pitch += 0.11 * bind;
        break;
      case "bite":
      case "sweep":
      case "spear":
        y -= 0.13 * load;
        roll += s * 0.23 * beat;
        z -= 0.24 * load;
        break;
      case "disc":
      case "cards":
      case "tether":
      case "web":
        yaw += s * (0.55 * load - 0.65 * snap);
        x -= s * 0.23 * beat;
        break;
      case "shell":
      case "stone":
      case "powder":
      case "tracer":
        z -= 0.36 * snap;
        pitch -= 0.13 * snap;
        break;
      case "volley":
      case "twin":
        yaw += s * (0.22 * beat2 - 0.26 * snap);
        pitch -= 0.09 * (beat2 + snap);
        break;
      case "storm":
      case "force":
      case "cage":
      case "prism":
      case "metal":
        y += 0.31 * arc;
        pitch -= 0.21 * load;
        yaw += s * 0.28 * bind;
        break;
    }
  }
  return {
    x: x * w,
    y: y * w,
    z: z * w,
    yaw: info.path === "wheel" && !victim ? yaw : yaw * w,
    roll: roll * w,
    pitch: pitch * w,
  };
}
