import { watchEntry, activation, dna, motionTag } from "./omnitrix.ts";
import { sampleForm, timing } from "./formPose.ts";
import { finishAt, finishMotion, writeFinish } from "./finishPose.ts";
import { locomotion } from "./footwork.ts";
import { alignBody, articulate } from "./articulation.ts";
import { contacts, type BodyPose } from "./contact.ts";
import { thrown } from "./throw.ts";
import { stature } from "./dimensions.ts";
import { reach } from "./reach.ts";
import { balance, combination } from "./sequence.ts";
import { weaponState } from "./weaponState.ts";
import { sampleFight } from "./choreography.ts";
import { injuries, record, width } from "./damage.ts";
import { ground } from "./ground.ts";
import { stage, airborne, beats, footwork } from "./clash.ts";
import { hero } from "./cast.ts";
import * as T from "three";
import {
  actionAt,
  reactionAt,
  movement,
  weaponPose,
  score,
  ease,
} from "./motion.ts";
import { type Fighter, type Replay, hz, stride, types } from "./battle.ts";
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function exchangeAt(
  sheet: ReturnType<typeof score>,
  i: number,
  time: number,
  fin: ReturnType<typeof finishAt>,
) {
  const list = sheet.pairs[i];
  for (let j = list.length - 1; j >= 0; j--) {
    const e = list[j];
    if (time < e.start) continue;
    if (e.abort !== undefined && time >= e.abort) return;
    if (time <= e.end) return e;
    if (time < e.end + 0.29 && !fin) return e;
    return;
  }
}
export function stance(
  base: T.Object3D,
  u: Fighter,
  i: number,
  time: number,
  replay: Replay | undefined,
  sheet: ReturnType<typeof score> | null,
) {
  const { kind: k, side } = u;
  const spec = hero(k);
  const altitude = spec ? (replay ? 0 : 0.27) : 0;
  const index = Math.floor(time * hz),
    alpha = time * hz - index;
  const frame = replay?.frames[index],
    next = replay?.frames[index + 1] || frame;
  const read = (j: number, fallback: number) => {
    const key = i * stride + j;
    return frame && next
      ? frame[key] + (next[key] - frame[key]) * alpha
      : fallback;
  };
  const x = read(0, u.x),
    z = read(1, u.z);
  const yaw = read(2, side ? -Math.PI / 2 : Math.PI / 2);
  const death = Math.max(0, time - (replay?.deaths[i] ?? Infinity));
  const dead = time >= (replay?.deaths[i] ?? Infinity);

  const active = sheet ? actionAt(sheet, i, time) : undefined;
  const incoming = sheet ? reactionAt(sheet, i, time) : undefined;
  const m = movement(active, time),
    { strike: attack, wind, follow, variant, recoil } = m;
  const facing = variant === 1 ? -1 : 1;
  const low = [37, 43, 44, 50, 51, 56, 58, 68, 70].includes(k);
  // Open on the charge. Grimlock alternates bites with upright slams.
  const first = sheet?.out[i][0];
  const alt =
    !dead && replay && (k === 57 || k === 62 || k === 60)
      ? k === 60
        ? Math.max(
            1 - ease(1.36, 1.96, time),
            active && active.hit.attack! % 2 === 1
              ? ease(active.start, active.release, time) *
                  (1 - ease(active.release, active.end, time))
              : 0,
          )
        : 1 -
          ease(
            Math.max(0.32, (first?.release ?? 1) - 0.26),
            Math.max(0.78, first?.release ?? 1),
            time,
          )
      : 0;
  const special =
    spec && active && !active.move ? ((active.hit.attack ?? 1) + i) % 5 : 0;
  const elapsed = incoming ? time - incoming.contact : 10;
  const dodge = incoming?.hit.evade ?? false;
  const guard = dodge || incoming?.guarded || !!incoming?.hit.ward;
  const reaction =
    ease(0, 0.052, elapsed) * (1 - ease(0.054, 0.36, elapsed)) * (dead ? 0 : 1);
  const inertia = Math.min(
    1.25,
    Math.max(0.32, Math.pow(1.9 / stature(k), 0.72)),
  );
  const hit =
    reaction * (incoming?.strength || 0) * (guard ? 0.49 : 1) * inertia;
  const sideHit = incoming
    ? incoming.dx * Math.cos(yaw) - incoming.dz * Math.sin(yaw)
    : 0;
  const grip = weaponPose(k, m);
  const walk = read(3, 0) * (k === 3 || k === 16 ? 2.91 : 4.35) + i;
  const moving =
    frame && next
      ? clamp((next[i * stride + 3] - frame[i * stride + 3]) * 22)
      : 0;
  const phase = i * 2.39 + time * (2.3 + (i % 7) * 0.09);
  const idle = Math.sin(phase * (k === 10 ? 2.46 : 1));
  const ragdoll = replay?.ragdolls[i];
  const machine = [5, 11, 16].includes(k),
    dragon = k === 10;
  const collapse = clamp(death * 1.93),
    lift = dead ? Math.max(0, 3.73 * death - 4.905 * death ** 2) : 0;
  const slash = k === 0 || k === 13 || k === 14;
  const stridePhase = Math.sin(walk);
  const lungeSize =
    [
      0.137, 0.234, 0.047, 0.164, 0.16, 0, 0.018, 0.015, 0.156, 0.253, 0.73,
      0.02, 0.02, 0.181, 0.19, 0.172, 0.163,
    ][k] ?? (spec && spec.range < 5 ? 0.41 : 0.035);
  // Preserve space for the opposing fighter as the torso leans in.
  let extension = 1;
  if (frame && active && types[k].range < 5) {
    const to = active.hit.to * stride;
    const dist = Math.hypot(frame[to] - x, frame[to + 1] - z);
    extension = ease(0.04, 0.78, dist - types[k].r - active.targetRadius);
  }
  const alive = 1 - collapse;
  const flight = read(8, altitude);
  const dive = [17, 21, 27, 41, 67, 76].includes(k);
  const jump = spec
    ? (spec.flight || spec.id === "beast" ? 0.142 * wind + 0.091 * attack : 0) +
      spec.flight * flight * (1 + 0.092 * idle) +
      (k === 22 || k === 30
        ? 0.46 * wind
        : k === 32 || k === 21 || k === 24
          ? 0.29 * attack
          : 0)
    : k === 9
      ? 0.62 * attack
      : k === 8 && variant === 2
        ? 0.39 * wind
        : k === 14 && variant === 2
          ? 0.29 * attack
          : k === 3
            ? 0.124 * wind
            : 0;
  const jolt = machine ? 0 : Math.max(0, hit - 0.35) * 0.59;
  const landing = active && [8, 9, 14, 3].includes(k) ? follow * 0.095 : 0;
  const bob = machine
    ? 0
    : dragon
      ? 2.85 + 0.29 * idle - 0.79 * attack + 0.46 * wind - read(8, 0) * 1.94
      : moving * (k === 3 ? 0.094 : 0.042) * Math.abs(stridePhase) +
        jump +
        (low
          ? (0.13 + special * 0.082) * attack - 0.14 * wind
          : k === 39 || k === 72
            ? 0.34 * wind
            : 0) +
        jolt -
        landing -
        (slash ? 0.051 * wind : 0);
  const lunge =
    (attack * lungeSize * extension -
      wind * lungeSize * 0.84 -
      (k === 5 ? 0.19 * recoil : 0)) *
      alive -
    collapse * (machine ? 0.22 : 1.09);
  const lateral =
    (dodge ? reaction * (i % 2 ? 0.36 : -0.36) : 0) +
    ([32, 24, 43, 51, 56, 58, 68, 70, 78, 79, 86, 87].includes(k)
      ? 0.31
      : k === 14
        ? 0.36
        : k === 13
          ? 0.174
          : k === 9
            ? 0.16
            : 0) *
      facing *
      (attack - wind * 0.71) *
      alive;
  const give = hit * (machine ? 0.04 : 0.281);
  const sideFall = k === 3 || k === 9 || k === 8;
  const tilt = collapse * (machine ? -0.16 : sideFall ? -0.06 : -1.519);
  const lean = spec?.flight
    ? (dive ? 0.91 : 0.45) * flight * moving + 0.089 * attack - 0.096 * wind
    : dragon
      ? 0.38 * attack - 0.16 * wind
      : k === 8
        ? 0.122 * attack - 0.19 * wind
        : k === 9
          ? -0.196 * wind + 0.28 * follow
          : k === 3
            ? -0.151 * wind + 0.091 * attack
            : k === 4
              ? 0.133 * attack - 0.082 * wind
              : machine
                ? -0.057 * recoil
                : 0.063 * moving +
                  (0.048 + 0.071 * extension) * attack -
                  0.071 * wind;
  const twist =
    (k === 13
      ? 0.37
      : k === 14
        ? 0.415
        : k === 8
          ? 0.29
          : k === 4
            ? 0.29
            : k === 0
              ? 0.155
              : 0.039) *
    facing *
    (wind - attack * 0.36 - follow);
  const pivotHeight = machine ? 0 : dragon ? 0.62 : k === 4 ? 0.51 : 0.244;
  base.position.set(
    x +
      lunge * Math.sin(yaw) +
      lateral * Math.cos(yaw) +
      give * (incoming?.dx || 0),
    bob * (1 - collapse) -
      (dodge ? reaction * 0.14 : 0) +
      collapse * (sideFall ? 0.302 : pivotHeight) +
      lift * (machine ? 0.22 : 1),
    z +
      lunge * Math.cos(yaw) -
      lateral * Math.sin(yaw) +
      give * (incoming?.dz || 0),
  );
  base.rotation.set(
    tilt +
      lean * alive * (1 - alt) -
      hit * 0.43 +
      (low ? 0.19 * wind + 0.17 * moving : 0),
    yaw +
      twist * alive +
      (low && special === 3
        ? Math.PI * 2 * facing * ease(active!.start, active!.release, time)
        : 0) +
      collapse * Math.sin(i) * 0.6 +
      sideHit * hit * 0.35,
    (sideFall ? (i % 2 ? 1.52 : -1.52) : Math.sin(i * 16) * 0.36) * collapse +
      (dragon ? idle * 0.124 + wind * 0.28 * facing : 0) -
      sideHit * hit * 0.31 +
      (dodge ? 0.36 * reaction * facing : 0) +
      (slash ? 0.096 * attack * facing : 0),
    "YXZ",
  );
  // Rotate about the body centre while airborne. Keeping the pivot at
  // the feet would swing a thrown victim in a second, much larger arc.
  let gripWeight = 0,
    hoist = 0,
    flail = 0,
    brace = 0;
  const height = stature(k);
  const extra = read(9, 0);
  base.position.y += extra;
  const nextFinish = sheet ? finishAt(sheet, i, time) : undefined;
  // A new action takes priority over the tail of a previous recovery.
  const pair = sheet ? exchangeAt(sheet, i, time, nextFinish) : undefined;
  const finish = !pair ? nextFinish : undefined;
  if (!dead && !pair && !finish && active?.move) {
    const { form, tactic } = active.move;
    const { snap, load, weight, pass, pre } = timing(active, time);
    const side = facing,
      cock = load * (1 - snap),
      push = (snap - pass * 0.6) * weight;
    const jumpArc = Math.sin(Math.PI * clamp((pre + 0.02) * 0.87));
    const reach = Math.min(1.5, height / 1.8);
    let rise = 0,
      pitch = 0,
      roll = 0,
      turn = 0,
      advance = 0,
      slide = 0;
    switch (form) {
      case "wheel":
        turn = Math.PI * 2 * ease(0.04, 0.97, pre);
        rise = 0.18 * jumpArc;
        roll = 0.16 * cock;
        break;
      case "vault":
        pitch = Math.PI * 2 * ease(0.04, 0.96, pre);
        rise = jumpArc * (k === 85 ? 1.31 : 1.04);
        advance = 0.16 * push;
        break;
      case "dive":
        rise = 0.64 * cock + 0.22 * jumpArc;
        pitch = 0.24 * push - 0.14 * cock;
        roll = 0.19 * cock;
        break;
      case "leap":
        rise = 0.62 * jumpArc;
        pitch = 0.15 * push;
        advance = 0.19 * push;
        break;
      case "rear":
        pitch = -0.32 * cock - 0.15 * push;
        rise = 0.18 * cock;
        break;
      case "bank":
        roll = 0.38 * cock - 0.22 * push;
        slide = 0.26 * weight;
        turn = 0.17 * push;
        break;
      case "swoop":
        roll = 0.45 * cock - 0.24 * push;
        rise = 0.45 * cock;
        slide = 0.56 * weight;
        break;
      case "sweep":
        rise = -0.09 * weight;
        turn = 0.41 * cock - 0.39 * push;
        roll = 0.17 * push;
        break;
      case "duck":
        roll = -0.32 * cock + 0.18 * push;
        slide = -0.24 * cock;
        rise = -0.12 * cock;
        break;
      case "strafe":
        slide = 0.25 * weight;
        roll = -0.18 * cock;
        break;
      case "glide":
        rise = 0.33 * weight;
        pitch = 0.32 * push;
        advance = 0.17 * push;
        break;
      case "pounce":
        rise = 0.25 * jumpArc;
        advance = 0.24 * push;
        pitch = -0.22 * cock + 0.15 * push;
        break;
      case "bite":
        turn = 0.21 * cock - 0.17 * push;
        pitch = 0.13 * push;
        advance = 0.12 * push;
        break;
      case "ram":
        pitch = 0.19 * push;
        advance = 0.22 * push - 0.09 * cock;
        break;
      case "knee":
      case "rise":
        rise = 0.21 * push;
        pitch = -0.1 * push;
        advance = 0.12 * push;
        break;
      case "trample":
        rise = 0.17 * jumpArc;
        pitch = -0.1 * cock + 0.12 * push;
        advance = 0.26 * push;
        break;
      case "lob":
      case "high":
        pitch = -0.14 * cock - 0.065 * push;
        break;
      case "salvo":
        pitch = -0.045 * recoil;
        turn = 0.05 * weight * Math.sin(15 * pass);
        break;
      case "siege":
        pitch = 0.032 * cock - 0.055 * recoil;
        advance = -0.13 * recoil;
        break;
      case "broadside":
        turn = 0.25 * cock - 0.09 * push;
        slide = 0.11 * weight;
        break;
      case "brace":
      case "guard":
        pitch = 0.11 * cock;
        rise = -0.06 * weight;
        break;
      case "pull":
      case "grasp":
        pitch = 0.19 * cock - 0.15 * push;
        turn = -0.18 * cock + 0.25 * push;
        break;
      case "backhand":
      case "hook":
        turn = 0.29 * cock - 0.22 * push;
        roll = 0.11 * push;
        break;
      case "hammer":
        rise = 0.21 * cock;
        pitch = -0.11 * cock + 0.13 * push;
        break;
      case "nova":
        rise = 0.28 * push;
        roll = 0.12 * cock;
        break;
      default:
        advance = 0.09 * push - 0.06 * cock;
        break;
    }
    if (tactic === "retreat") advance -= 0.11 * pass * weight;
    if (machine) {
      pitch *= 0.32;
      roll *= 0.2;
      turn *= 0.56;
      rise = 0;
    }
    const center = height * (machine ? 0.23 : 0.49);
    // Keep the rotation pivot at the hips, including through a full vault.
    const local = new T.Vector3(0, center, 0);
    base.position.add(local.clone().applyQuaternion(base.quaternion));
    base.rotation.x += pitch;
    base.rotation.y += side * turn;
    base.rotation.z += side * roll;
    base.position.sub(local.applyQuaternion(base.quaternion));
    base.position.x +=
      reach *
      (Math.sin(yaw) * advance * extension + Math.cos(yaw) * slide * side);
    base.position.z +=
      reach *
      (Math.cos(yaw) * advance * extension - Math.sin(yaw) * slide * side);
    base.position.y += rise * reach;
    if (k < 17) {
      if (form === "high" || form === "lob")
        grip.pitch -= 0.38 * cock + 0.19 * push;
      if (form === "strafe" || form === "bank") {
        grip.roll += 0.37 * cock;
        grip.x += 0.1 * side * weight;
      }
      if (form === "brace" || form === "aim") {
        grip.y += 0.075 * weight;
        grip.z -= 0.082 * cock;
      }
      if (form === "salvo")
        grip.z -= 0.09 * weight * Math.sin(pass * 2 * Math.PI) ** 2;
      if (form === "point") {
        grip.z += 0.12 * push;
        grip.y += 0.09 * cock;
      }
      if (form === "sweep" || form === "duck") {
        grip.pitch += 0.42 * push;
        grip.y -= 0.29 * weight;
      }
      if (form === "guard" || form === "backhand") {
        grip.roll -= 0.52 * cock;
        grip.yaw += 0.71 * weight - 0.81 * push;
      }
      if (form === "draw" && k === 13) {
        grip.y -= 0.23 * cock;
        grip.yaw += 0.49 * cock;
      }
    }
  }
  if (!dead && !pair && incoming?.move && !machine) {
    const s =
      incoming.dx * Math.cos(yaw) - incoming.dz * Math.sin(yaw) >= 0 ? 1 : -1;
    const recoil = reaction * (guard ? 0.34 : 1) * inertia;
    if (incoming.region === 3) {
      base.rotation.z += s * 0.22 * recoil;
      base.position.y -= 0.14 * recoil;
    } else if (incoming.move.tactic === "turn")
      base.rotation.y += s * 0.68 * recoil;
    else if (incoming.move.tactic === "hook") base.rotation.x += 0.22 * recoil;
    else if (incoming.region === 0) base.rotation.x -= 0.17 * recoil;
  }
  if (!dead && !pair && !finish && k >= 77 && k < 89) {
    const cast = active?.hit.signature ? attack : 0;
    if (k === 85) base.position.y += 0.83 * attack + 0.22 * wind;
    if (k === 80 || k === 82)
      base.position.y += cast * (k === 80 ? 0.61 : 0.87);
    if (k === 81)
      base.position.addScaledVector(
        new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
        -0.32 * wind,
      );
    if (k === 87) base.rotation.z += 0.29 * wind - 0.37 * attack;
    if (k === 79 || k === 78)
      base.rotation.y += facing * (0.53 * wind - 0.54 * attack);
    if (k === 77) base.rotation.x += 0.07 * Math.max(0, 1 - read(6, 541) / 541);
  }
  if (pair && !dead) {
    const { p, lock, letGo } = stage(pair, time);
    const fade = 1 - ease(pair.end + 0.035, pair.end + 0.29, time);
    const carrier = pair.from === i,
      reverse = pair.kind === "reversal",
      slip = pair.kind === "riposte";
    const tossed = carrier === reverse,
      air = airborne(pair.kind);
    const hold = lock * (1 - ease(0.0, 0.52, letGo));
    const swing = Math.sin(p * Math.PI);
    const drop = ease(0, 0.31, letGo) * (1 - ease(0.69, 1, letGo));
    const punch = air ? ease(0.36, 0.52, p) * (1 - ease(0.54, 0.65, p)) : 0;
    if (combination(pair.kind)) {
      const body = balance(pair, (time - pair.start) * hz, i);
      const a = lock * fade;
      base.rotation.set(
        base.rotation.x * (1 - a) + body.spin + body.pitch * a,
        yaw,
        body.roll * a,
        "YXZ",
      );
      const centre = new T.Vector3(0, height * 0.52, 0);
      const offset = centre
        .clone()
        .sub(centre.applyQuaternion(base.quaternion));
      base.position.lerp(
        new T.Vector3(x, extra - body.dip * height, z).add(offset),
        a,
      );
      if (!spec) {
        gripWeight = carrier ? hold : 0;
        flail = tossed ? letGo * fade : 0;
      }
    } else if (footwork(pair.kind)) {
      const duck =
        (pair.kind === "draw" && carrier) || (pair.kind === "bind" && k === 87)
          ? 0.245 * ease(0.26, 0.59, p) * (1 - ease(0.74, 1, p))
          : 0;
      const spin =
        carrier && pair.kind === "vault" ? Math.PI * 2 * ease(0.19, 0.8, p) : 0;
      base.rotation.set(
        base.rotation.x * (1 - lock * fade) + spin,
        yaw,
        pair.hand * (carrier ? -0.16 : 0.21) * swing,
        "YXZ",
      );
      const centre = new T.Vector3(0, height * 0.52, 0);
      const offset = centre
        .clone()
        .sub(centre.applyQuaternion(base.quaternion));
      base.position.lerp(
        new T.Vector3(x, extra - 0.07 * swing - duck, z).add(offset),
        lock * fade,
      );
    } else if (slip) {
      brace = carrier ? ease(0, 0.28, p) * (1 - ease(0.55, 0.88, p)) : 0;
      base.rotation.z += pair.hand * (carrier ? -0.59 : 0.24) * swing;
      base.rotation.x += (carrier ? 0.39 : 0.27) * swing;
      base.position.y -= carrier ? 0.165 * swing : 0;
    } else {
      const a = lock * fade;
      gripWeight = carrier
        ? hold * (1 - (reverse ? ease(0.37, 0.52, p) : 0))
        : 0;
      if (!carrier && reverse) gripWeight = ease(0.47, 0.59, p) * hold;
      hoist =
        (pair.kind === "slam" ? 1 : air ? 0.13 : 0.38) *
        ease(0.05, 0.34, p) *
        (1 - ease(0, 0.24, letGo));
      flail = tossed
        ? Math.max((carrier ? 0 : 0.54) * hold, ease(0, 0.15, letGo)) * fade
        : 0;
      brace = !carrier && air ? (1 - ease(0.36, 0.55, p)) * lock : 0;
      const thrownBody = tossed ? thrown(pair, time, height) : undefined;
      const hook = air ? ease(0.21, 0.33, p) * (1 - ease(0.34, 0.44, p)) : 0;
      const turn = thrownBody
        ? Math.round(thrownBody.pitch / (2 * Math.PI)) *
          2 *
          Math.PI *
          (1 - fade)
        : 0;
      const pitch =
        thrownBody?.pitch ??
        (pair.kind === "check"
          ? 0
          : (beats[pair.kind] ? 0.36 : 1) *
            (0.24 * hold +
              0.52 * drop -
              0.56 * hoist +
              0.39 * punch -
              0.45 * hook));
      const roll = thrownBody?.roll ?? pair.hand * 0.26 * swing;
      const dip = thrownBody ? height * thrownBody.dip : 0.012;
      const weight = 1 - Math.min(1, a);
      base.rotation.set(
        base.rotation.x * weight + pitch * fade + turn,
        yaw,
        base.rotation.z * weight + roll * fade,
        "YXZ",
      );
      const centre = new T.Vector3(0, height * 0.53, 0);
      const offset = centre
        .clone()
        .sub(centre.applyQuaternion(base.quaternion));
      base.position.lerp(
        new T.Vector3(x, extra - dip * fade, z).add(offset),
        a,
      );
    }
  }
  if (!pair && extra > 0.03 && !dead && !spec?.flight) {
    const f = ease(0.03, 1.26, extra);
    flail = f;
    base.rotation.z += 0.49 * f * Math.sin(3.1 * time + i);
    base.rotation.x -= 0.69 * f;
  }
  const thrownDeath = dead && sheet?.fallen[i]?.hit.thrown;
  if (dead && ragdoll) {
    base.position.set(
      x,
      thrownDeath
        ? 0
        : (extra + (spec?.flight ?? 0) * flight) * (1 - ease(0, 0.13, death)),
      z,
    );
    base.rotation.set(0, yaw, 0);
  }
  if (finish && !thrownDeath && (!dead || ragdoll)) {
    const {
      a,
      w,
      info,
      hand,
      victim,
      hit: snap,
      wind: cock,
      catchBeat,
      exit,
      p,
    } = finish;
    const local = finishMotion(finish);
    const fwd = local.z * (victim ? 1 : extension);
    const stiff = machine ? 0.23 : 1;
    base.position.x += Math.sin(yaw) * fwd + Math.cos(yaw) * local.x * stiff;
    base.position.z += Math.cos(yaw) * fwd - Math.sin(yaw) * local.x * stiff;
    base.position.y += local.y * stiff;
    base.rotation.x += local.pitch * stiff;
    base.rotation.z += local.roll * stiff;
    base.rotation.y += local.yaw;
    if (
      victim &&
      !dead &&
      (spec || [0, 1, 2, 4, 6, 7, 12, 13, 14, 15].includes(k))
    ) {
      // Converge on the simulated point at contact. Don't carry a running
      // bob, sideways dodge or outgoing lunge through the opponent's hand.
      const lock = ease(0.61, 0.989, p) * w;
      base.position.lerp(
        new T.Vector3(
          x,
          extra + (spec?.flight ?? 0) * flight + (a.hit.liftAtDeath ?? 0),
          z,
        ),
        lock,
      );
      base.rotation.x *= 1 - 0.85 * lock;
      base.rotation.z *= 1 - 0.91 * lock;
      if (slash || k === 1) {
        // The guard opens away from the incoming hand.
        grip.x -= 0.23 * lock;
        grip.z -= 0.21 * lock;
        grip.roll += 1.08 * lock;
        grip.pitch -= 0.46 * lock;
      }
    }
    if (!victim) {
      // The pounce already has a leap in its attack cycle. Let the front
      // paws drop through the chest as the jaws close.
      if (k === 9) base.position.y -= jump * w * 0.65;
      // Circle to the blind side, strike from behind and clear the lane.
      if (info.path === "behind" && frame && next) {
        const j = a.hit.to * stride;
        const tx = frame[j] + (next[j] - frame[j]) * alpha,
          tz = frame[j + 1] + (next[j + 1] - frame[j + 1]) * alpha;
        const angle = Math.atan2(tx - x, tz - z);
        const orbit =
          Math.PI * hand * (ease(0.06, 0.69, p) + ease(0.073, 0.52, finish.dt));
        const distance = Math.hypot(x - tx, z - tz);
        const radius = Math.min(
          distance,
          Math.max(0.86, a.targetRadius + 0.55),
        );
        const weight = ease(0, 0.23, p) * (1 - ease(0.37, 0.54, finish.dt));
        const aim = angle + orbit;
        base.position.x +=
          (tx - radius * Math.sin(aim) - base.position.x) * weight;
        base.position.z +=
          (tz - radius * Math.cos(aim) - base.position.z) * weight;
        base.rotation.y +=
          Math.atan2(
            Math.sin(aim - base.rotation.y),
            Math.cos(aim - base.rotation.y),
          ) * weight;
      }
      // Close only the unfought gap. Use the current positions so a
      // charging victim does not get pulled back to the launch marker.
      if (
        frame &&
        next &&
        a.kind !== 10 &&
        types[k].range < 5 &&
        info.path !== "behind"
      ) {
        const j = a.hit.to * stride;
        const dx = frame[j] + (next[j] - frame[j]) * alpha - base.position.x;
        const dz =
          frame[j + 1] + (next[j + 1] - frame[j + 1]) * alpha - base.position.z;
        const reach =
          types[k].r +
          a.targetRadius +
          (slash ? 0.52 : k === 1 || k === 15 ? 0.83 : k === 9 ? -0.19 : 0.28);
        const len = Math.hypot(dx, dz);
        if (len > 0.04) {
          const pull =
            Math.min(1.39, Math.max(-0.23, len - reach)) *
            w *
            (0.48 * catchBeat * (1 - cock) + ease(0.66, 0.97, p) * (1 - exit));
          base.position.x += (dx * pull) / len;
          base.position.z += (dz * pull) / len;
          if (k === 9 && info.cue === "bite") {
            // Use the muzzle, not the bounding circle, as the anchor. The
            // low bite folds the neck before the body turns to drag away.
            const lowBite = info.region === 3;
            const bite =
              ease(0.59, 0.94, p) * (1 - ease(0.027, 0.214, finish.dt)) * w;
            const lunge = bite * (lowBite ? 0.185 : 0.31);
            base.position.x += (lunge * dx) / len;
            base.position.z += (lunge * dz) / len;
            const angle = Math.atan2(dx, dz) - base.rotation.y;
            base.rotation.y +=
              Math.atan2(Math.sin(angle), Math.cos(angle)) * bite;
            base.rotation.x +=
              ((lowBite ? 0.25 : 0.02) - base.rotation.x) * bite;
            base.position.y +=
              (Math.max(0.018, Math.min(0.86, a.y - 0.89)) - base.position.y) *
              bite;
          }
        }
      }
      if (spec && frame && next && types[k].range < 5) {
        const j = a.hit.to * stride;
        alignBody(
          base,
          finish,
          height,
          frame[j] + (next[j] - frame[j]) * alpha,
          frame[j + 1] + (next[j + 1] - frame[j + 1]) * alpha,
        );
      }
      if (slash || k === 1) {
        const load = cock * (1 - snap),
          sweep = (snap + exit) * w;
        grip.y += w * ((info.region === 0 ? 0.27 : 0) * snap + 0.22 * load);
        grip.z += w * (0.19 * snap - 0.17 * load);
        if (info.impact === "skewer") {
          grip.pitch += (1.54 - grip.pitch) * snap * w;
          grip.yaw *= 1 - snap * w;
          grip.roll *= 1 - snap * w;
        } else {
          grip.pitch += w * (-0.41 * load + 0.21 * snap);
          grip.yaw += hand * (0.79 * load - 0.48 * sweep);
          grip.roll -= 0.44 * hand * catchBeat * w;
        }
        // Align local +Y (the blade axis) with the exact contact region.
        // Keep the authored anticipation and recovery outside the stroke.
        if (frame && next) {
          const j = a.hit.to * stride;
          const point = new T.Vector3(
            frame[j] + (next[j] - frame[j]) * alpha,
            a.y,
            frame[j + 1] + (next[j + 1] - frame[j + 1]) * alpha,
          )
            .sub(base.position)
            .applyQuaternion(base.quaternion.clone().invert());
          const strength =
            ease(0.73, 0.989, p) * (1 - ease(0.02, 0.24, finish.dt));
          const sharp = info.impact === "edge";
          const py = sharp && info.region === 0 ? 1.43 : 1.19;
          grip.y += (py - grip.y) * strength;
          grip.x += (-0.17 - grip.x) * strength;
          grip.z += (0.52 - grip.z) * strength;
          point.sub(new T.Vector3(grip.x, grip.y, grip.z)).normalize();
          const blade = new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            point,
          );
          const pose = new T.Quaternion().setFromEuler(
            new T.Euler(grip.pitch, grip.yaw, grip.roll, "YXZ"),
          );
          const euler = new T.Euler().setFromQuaternion(
            pose.slerp(blade, strength),
            "YXZ",
          );
          grip.pitch = euler.x;
          grip.yaw = euler.y;
          grip.roll = euler.z;
        }
      }
    }
  }
  if (finish?.victim && !dead && (k === 9 || k === 8 || k === 3)) {
    // Cut a pounce short if it is caught on the way in.
    base.position.y -= finish.w * (jump * 0.85);
  }
  if (dead && !ragdoll && sheet?.fallen[i]?.hit.finish) {
    const a = sheet.fallen[i]!,
      f = ease(0, 0.68, death),
      weight = machine ? 0.53 : 1;
    base.position.x += a.dx * weight * 1.28 * f;
    base.position.z += a.dz * weight * 1.28 * f;
    base.rotation.y += a.hit.hand! * (dragon ? 1.47 : 0.68) * f;
    base.rotation.z += a.hit.hand! * 0.48 * Math.sin(Math.PI * f);
  }
  const floor = ground(replay, time, x, z);
  base.position.y += floor * (1 - ease(0.16, 1.1, extra));
  base.updateMatrix();

  return {
    x,
    z,
    dead,
    death,
    floor,
    finish,
    inExchange: !!pair,
    pair,
    paired: [gripWeight, hoist, flail, brace],
    walk,
    moving: pair ? 0 : moving,
    flight: Math.max(flight, clamp(extra)),
    idle,
    wind,
    follow,
    facing,
    guard,
    reaction,
    alt: pair ? 0 : alt,
    special,
    variant,
    attack,
    grip,
    recoil,
    ragdoll,
    collapse,
    lift,
  };
}

export type State = ReturnType<typeof stance>;
export function skeletons(units: Fighter[]): BodyPose[] {
  return units.map(({ kind }, i) => ({
    i,
    k: kind,
    root: new T.Object3D(),
    floor: 0,
    data: new Float32Array(width * 4),
    dead: false,
    flight: 0,
  }));
}
// Evaluate the authored poses independently of the renderer and draw order.
// Sample both participants before solving any contact.
export function samplePoses(
  units: Fighter[],
  bodies: BodyPose[],
  sampled: State[],
  clock: number,
  replay?: Replay,
) {
  const sheet = replay ? score(replay, units) : null;
  const scars = replay ? injuries(replay, units) : undefined;
  for (const card of bodies) {
    const { k, i, data, root: base } = card;
    // Keep the live skeleton at its last authored pose while the two
    // skins overlap. Never feed upright dead poses into a pre-impact filter.
    const death = replay?.deaths[i] ?? Infinity;
    const hold =
      clock >= death && clock - death < 0.28 && !!replay?.ragdolls[i];
    const time = hold ? Math.max(0, death - 0.000001) : clock;
    const state = (sampled[i] = stance(base, units[i], i, time, replay, sheet));
    if (scars && sheet && replay) {
      record(scars[i], time, data, 0);
      if (k >= 77 && k < 89)
        weaponState(
          k,
          i,
          time,
          replay,
          sheet,
          replay.frames[Math.floor(time * hz)][i * stride + 6] / types[k].hp,
          data,
          48,
        );
      const e = state.pair,
        fin = state.finish;
      if (fin) writeFinish(fin, data, 36);
      else if (!e && time < replay.deaths[i])
        sampleForm(
          actionAt(sheet, i, time),
          reactionAt(sheet, i, time),
          time,
          data,
          36,
        );
      if (e) {
        if (k === 37 && i === e.from && e.kind === "rake") {
          // One braced fist, one delayed blade. Both hands open
          // before the crosscut, then keep the normal extended pose.
          const tick = (time - e.start) * hz;
          data[48] = ease(0, 2, tick) * (1 - ease(6, 9, tick));
          data[49] = e.hand;
        }
        const other = units[e.to].kind;
        sampleFight(
          e,
          time,
          i,
          data,
          36,
          !!hero(other)?.flight && types[other].range < 5,
        );
      }
    } else {
      data.fill(0);
      if (k >= 77 && k < 89) data[48] = data[49] = 1;
    }

    const alien = dna(k);
    if (alien) {
      const opening = replay && watchEntry(k),
        age = time - activation(i);
      data[48] = opening ? ease(-0.056, 0.056, age) : 1;
      data[49] = motionTag(alien);
      data[50] = opening
        ? ease(-0.17, -0.008, age) * (1 - ease(0, 0.21, age))
        : 0;
      data[51] = alien.base;
    }
    const {
      dead,
      floor,
      finish,
      inExchange,
      walk,
      moving,
      flight,
      reaction,
      wind,
      attack,
      follow,
    } = state;
    card.gear = state.grip;
    card.dead = state.dead = dead || hold;
    card.floor = floor;
    card.pair = state.pair;
    card.finish = finish;
    card.flight = flight;

    const spec = hero(k);
    if (!dead && replay && !inExchange) {
      const row = data;
      const shift = locomotion(
        replay,
        i,
        k,
        time,
        walk,
        base.rotation.y,
        Math.max(finish?.w ?? 0, attack, wind, follow, row[43]),
        row,
        0,
      );
      if (spec) {
        base.position.y -= spec.height * 0.113 * shift.tuck;
        base.rotation.z -= shift.bank * (0.072 + 0.19 * shift.air);
        base.updateMatrix();
      }
    }
    if (spec && !dead && replay && !inExchange) {
      articulate(
        base,
        k,
        finish,
        time,
        replay,
        data,
        0,
        floor,
        moving,
        flight,
        walk,
        reaction,
        wind,
        attack,
        follow,
      );
    }
    if (spec && !finish && !dead && sheet && (k < 77 || k >= 89)) {
      const hit = actionAt(sheet, i, time);
      if (hit && !hit.hit.finish)
        reach(base, spec.height, spec.build, hit, time, data, 0);
    }
  }
  if (replay && sheet) contacts(bodies, sheet, clock, replay);
}
