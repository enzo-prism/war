import { sampleForm, timing } from "./formPose";
import { finishAt, finishMotion, writeFinish } from "./finishPose";
import { locomotion } from "./footwork";
import { alignBody, articulate } from "./articulation";
import { contacts, type BodyPose } from "./contact";
import { thrown } from "./throw";
import { stature } from "./dimensions";
import { reach } from "./reach";
import { balance, combination } from "./sequence";
import { weaponState } from "./weaponState";
import { sampleFight } from "./choreography";
import { injuries, record, width } from "./damage";
import { preparePortraits } from "./portrait";
import { drape } from "./cloth";
import { ground } from "./ground";
import { stage, airborne, beats, footwork } from "./clash";
import { hero } from "./cast";
import { champion } from "./champions";
import { championRig } from "./championRig";
import * as T from "three";
import { model, equipment, colors } from "./models";
import {
  actionAt,
  reactionAt,
  movement,
  weaponPose,
  score,
  ease,
} from "./motion";
import { physicsHz, poseSize } from "./physics";
import { rig, seams } from "./rig";
import { type Fighter, type Replay, hz, stride, types } from "./battle.ts";
const pivot = new T.Object3D(),
  matrix = new T.Matrix4();
const clamp = (x: number) => Math.max(0, Math.min(1, x));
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
  const pair = sheet?.pairs[i].find(
    (e) => e.start <= time && time < (e.abort ?? e.end + 0.29),
  );
  const finish = sheet && !pair ? finishAt(sheet, i, time) : undefined;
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
  if (!dead && !pair && !finish && k >= 77) {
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

type Group = {
  kind: number;
  side: number;
  ids: number[];
  incidents?: T.DataTexture;
  poses?: T.DataTexture;
  body?: T.InstancedMesh;
  far?: T.InstancedMesh;
  gear?: T.InstancedMesh;
  horse?: T.InstancedMesh;
  driver?: T.InstancedMesh;
};
export function armyMeshes(units: Fighter[], scene: T.Scene, portrait = false) {
  const groups = new Map<number, Group>();
  let disposed = false;
  const occlusion = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;
      void main(){
        st=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying vec2 st;
      void main(){float w=max(0.,1.-dot(st,st));gl_FragColor=vec4(.032,.024,.019,w*w*.49);}`,
    }),
    units.length,
  );
  occlusion.frustumCulled = false;
  occlusion.renderOrder = -1;
  if (!portrait) scene.add(occlusion);
  const circles = [0, 1].map((s) => {
    const m = new T.InstancedMesh(
      new T.RingGeometry(0.922, 1, 36).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: colors[s],
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
      }),
      units.length,
    );
    m.count = 0;
    m.frustumCulled = false;
    if (!portrait) scene.add(m);
    return m;
  });
  units.forEach(({ kind, side }, i) => {
    const id = kind * 2 + side;
    if (!groups.has(id)) groups.set(id, { kind, side, ids: [] });
    groups.get(id)!.ids.push(i);
  });
  const clock = { value: 0 };
  const ready = Promise.all(
    [...groups.values()].map(async (group) => {
      const { kind: k, side, ids } = group;
      const poses = (group.poses = new T.DataTexture(
        new Float32Array(poseSize * ids.length),
        poseSize / 4,
        ids.length,
        T.RGBAFormat,
        T.FloatType,
      ));
      poses.needsUpdate = true;
      const incidents = (group.incidents = new T.DataTexture(
        new Float32Array(ids.length * 4 * width),
        width,
        ids.length,
        T.RGBAFormat,
        T.FloatType,
      ));
      incidents.needsUpdate = true;
      const spec = hero(k);
      async function mesh(type: number, distant = false) {
        if (spec) {
          await preparePortraits();
          if (disposed) return;
          const geo = champion(k, distant);
          for (const name of [
            "movement",
            "action",
            "gesture",
            "grip",
            "paired",
            "drape",
          ])
            geo.setAttribute(
              name,
              new T.InstancedBufferAttribute(
                new Float32Array(ids.length * 4),
                4,
              ),
            );
          const mat = new T.MeshPhysicalMaterial({
            sheen: 0.26,
            sheenRoughness: 0.62,
            sheenColor: 0x9698aa,
            vertexColors: true,
            side: T.DoubleSide,
          });
          const depth = new T.MeshDepthMaterial({
            depthPacking: T.RGBADepthPacking,
            side: T.DoubleSide,
          });
          championRig(mat, poses, clock, incidents);
          championRig(depth, poses, clock, incidents);
          const mesh = new T.InstancedMesh(geo, mat, ids.length);
          mesh.customDepthMaterial = depth;
          mesh.frustumCulled = false;
          mesh.castShadow = mesh.receiveShadow = true;
          mesh.count = 0;
          scene.add(mesh);
          return mesh;
        }
        const { geometry, material } = await model(type);
        if (disposed) return;
        const geo = seams(geometry, type),
          mat = material.clone();
        if (type === 7) mat.color.set("#859bc9");
        for (const name of ["movement", "action", "gesture", "grip"])
          geo.setAttribute(
            name,
            new T.InstancedBufferAttribute(new Float32Array(ids.length * 4), 4),
          );
        const depth = new T.MeshDepthMaterial({
          depthPacking: T.RGBADepthPacking,
        });
        rig(mat, type, side, poses, incidents);
        rig(depth, type, side, poses, incidents);
        const m = new T.InstancedMesh(geo, mat, ids.length);
        m.customDepthMaterial = depth;
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        m.count = 0;
        scene.add(m);
        return m;
      }
      group.body = await mesh(k);
      if (spec && ids.length > 3 && !portrait && !disposed)
        group.far = await mesh(k, true);
      if (k === 16)
        [group.horse, group.driver] = await Promise.all([mesh(17), mesh(15)]);
      if (disposed) return;
      const gear = equipment(k);
      if (gear) {
        group.gear = new T.InstancedMesh(
          gear,
          new T.MeshStandardMaterial({
            vertexColors: true,
            metalness: 0.37,
            roughness: 0.46,
          }),
          ids.length,
        );
        group.gear.frustumCulled = false;
        group.gear.castShadow = true;
        group.gear.count = 0;
        scene.add(group.gear);
      }
    }),
  );
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    bound = new T.Sphere();
  const bodies: BodyPose[] = units.map((u, i) => ({
    i,
    k: u.kind,
    root: new T.Object3D(),
    floor: 0,
    data: new Float32Array(0),
    dead: false,
    flight: 0,
  }));
  const sampled: ReturnType<typeof stance>[] = [];
  function pose(time: number, replay?: Replay, camera?: T.PerspectiveCamera) {
    clock.value = time;
    if (camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    }
    const total = [0, 0];
    const sheet = replay ? score(replay, units) : null;
    const scars = replay ? injuries(replay, units) : undefined;
    occlusion.count = 0;
    circles.forEach((m) => (m.count = 0));
    for (const { kind: k, ids, incidents } of groups.values()) {
      if (incidents) {
        const data = incidents.image.data as unknown as Float32Array;
        if (scars && sheet)
          for (const [j, i] of ids.entries()) {
            const off = j * width * 4;
            record(scars[i], time, data, off);
            if (k >= 77 && replay)
              weaponState(
                k,
                i,
                time,
                replay,
                sheet,
                replay.frames[Math.floor(time * hz)][i * stride + 6] /
                  types[k].hp,
                data,
                off + 48,
              );
            const e = sheet.pairs[i].find(
              (p) => p.start <= time && time < (p.abort ?? p.end + 0.19),
            );
            const fin = e ? undefined : finishAt(sheet, i, time);
            if (fin) writeFinish(fin, data, off + 36);
            else if (!e && replay && time < replay.deaths[i])
              sampleForm(
                actionAt(sheet, i, time),
                reactionAt(sheet, i, time),
                time,
                data,
                off + 36,
              );
            if (e) {
              if (k === 37 && i === e.from && e.kind === "rake") {
                // One braced fist, one delayed blade. Both hands open
                // before the crosscut, then keep the normal extended pose.
                const tick = (time - e.start) * hz;
                data[off + 48] = ease(0, 2, tick) * (1 - ease(6, 9, tick));
                data[off + 49] = e.hand;
              }
              const other = units[e.to].kind;
              sampleFight(
                e,
                time,
                i,
                data,
                off + 36,
                !!hero(other)?.flight && types[other].range < 5,
              );
            }
          }
        else {
          data.fill(0);
          if (k >= 77)
            for (let q = 0; q < ids.length; q++) {
              data[q * width * 4 + 48] = 1;
              data[q * width * 4 + 49] = 1;
            }
        }
        incidents.needsUpdate = true;
      }
      for (const [slot, i] of ids.entries()) {
        const card = bodies[i],
          base = card.root;
        const state = (sampled[i] = stance(
          base,
          units[i],
          i,
          time,
          replay,
          sheet,
        ));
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
        card.dead = dead;
        card.floor = floor;
        card.pair = state.pair;
        card.finish = finish;
        card.flight = flight;
        if (incidents && !card.data.length) {
          const buffer = incidents.image.data as unknown as Float32Array;
          card.data = buffer.subarray(slot * width * 4, (slot + 1) * width * 4);
        }
        if (dead && sheet?.fallen[i]?.hit.thrown) card.data[107] = -1;
        const spec = hero(k);
        if (!dead && incidents && replay && !inExchange) {
          const row = incidents.image.data as unknown as Float32Array;
          const shift = locomotion(
            replay,
            i,
            k,
            time,
            walk,
            base.rotation.y,
            Math.max(
              finish?.w ?? 0,
              attack,
              wind,
              follow,
              row[slot * width * 4 + 43],
            ),
            row,
            slot * width * 4,
          );
          if (spec) {
            base.position.y -= spec.height * 0.113 * shift.tuck;
            base.rotation.z -= shift.bank * (0.072 + 0.19 * shift.air);
            base.updateMatrix();
          }
        }
        if (spec && !dead && incidents && replay && !inExchange) {
          articulate(
            base,
            k,
            finish,
            time,
            replay,
            incidents.image.data as unknown as Float32Array,
            slot * width * 4,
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
        if (spec && !finish && !dead && incidents && sheet && k < 77) {
          const hit = actionAt(sheet, i, time);
          if (hit && !hit.hit.finish)
            reach(
              base,
              spec.height,
              spec.build,
              hit,
              time,
              incidents.image.data as unknown as Float32Array,
              slot * width * 4,
            );
        }
      }
    }
    if (replay && sheet) contacts(bodies, sheet, time, replay);
    for (const {
      kind: k,
      ids,
      poses,
      incidents,
      body,
      far,
      gear,
      horse,
      driver,
      side,
    } of groups.values()) {
      const parts = [body, horse, driver, gear];
      const all = far ? [...parts, far] : parts;
      for (const m of all) if (m) m.count = 0;
      for (const [slot, i] of ids.entries()) {
        const base = bodies[i].root;
        const {
          floor,
          finish,
          inExchange,
          paired,
          x,
          z,
          dead,
          death,
          walk,
          moving,
          flight,
          idle,
          wind,
          follow,
          facing,
          guard,
          reaction,
          alt,
          special,
          variant,
          attack,
          grip,
          recoil,
          ragdoll,
          collapse,
          lift,
        } = sampled[i];
        if (!dead) total[side]++;
        if (!body) continue;
        const spec = hero(k);
        if (spec && camera) {
          bound.center.set(
            base.position.x,
            base.position.y + spec.height * 0.53,
            base.position.z,
          );
          bound.radius = spec.height * (dead ? 3.5 : 1.39) + 1.8;
          if (!frustum.intersectsSphere(bound)) continue;
        }
        const selected =
          far &&
          camera &&
          spec &&
          base.position.distanceToSquared(camera.position) >
            (spec.height * (units.length > 65 ? 3.35 : 8.15)) ** 2
            ? far
            : body;
        parts[0] = selected;
        const row = spec ? selected.count : slot;
        if (dead && ragdoll && poses) {
          const frame = Math.min(
            ragdoll.length / poseSize - 1,
            death * physicsHz,
          );
          const offset = Math.floor(frame) * poseSize,
            next = Math.min(offset + poseSize, ragdoll.length - poseSize);
          const data = poses.image.data as unknown as Float32Array;
          for (let j = 0; j < poseSize; j++)
            data[slot * poseSize + j] =
              ragdoll[offset + j] +
              (ragdoll[next + j] - ragdoll[offset + j]) * (frame % 1);
          poses.needsUpdate = true;
        }
        if (!portrait) {
          const radius = types[k].r;
          pivot.position.set(
            dead ? x : base.position.x,
            floor + 0.013,
            dead ? z : base.position.z,
          );
          pivot.rotation.set(0, base.rotation.y, 0);
          const size = (dead ? 2 : 1.47) * radius;
          pivot.scale.set(
            size,
            1,
            size * ([3, 5, 16].includes(k) ? 1.63 : 1.1),
          );
          pivot.updateMatrix();
          occlusion.setMatrixAt(occlusion.count++, pivot.matrix);
          pivot.scale.setScalar(1);
        }
        if (!dead && !portrait) {
          const circle = circles[side];
          pivot.position.set(base.position.x, floor + 0.06, base.position.z);
          pivot.rotation.set(0, 0, 0, "XYZ");
          pivot.scale.setScalar(types[k].r * (k === 10 ? 0.56 : 1.03));
          pivot.updateMatrix();
          circle.setMatrixAt(circle.count++, pivot.matrix);
          pivot.scale.setScalar(1);
        }
        for (const part of parts) {
          if (!part) continue;
          pivot.position.set(0, 0, 0);
          pivot.rotation.set(0, 0, 0, "XYZ");
          if (part === horse) pivot.position.z = 1.17;
          if (part === driver) pivot.position.set(0, 0.449, -1.223);
          if (part === gear) {
            pivot.position.set(grip.x, grip.y, grip.z);
            pivot.rotation.set(grip.pitch, grip.yaw, grip.roll, "YXZ");
            if (dead) {
              pivot.position.set(-collapse * 0.89, 0.065 + lift, 0.29);
              pivot.rotation.set(0, collapse * 4, Math.PI / 2);
            }
          } else {
            part.geometry.attributes.movement.setXYZW(
              row,
              walk,
              part === driver ? 0 : moving,
              attack,
              idle,
            );
            part.geometry.attributes.gesture.setXYZW(
              row,
              wind,
              follow,
              spec ? facing * (1 + special) : facing,
              guard ? reaction : -reaction,
            );
            if (spec && part.geometry.attributes.drape) {
              const cloth = part.geometry.attributes.drape;
              if (replay)
                cloth.setXYZW(
                  row,
                  ...drape(
                    replay.frames,
                    i,
                    time,
                    base.rotation.y,
                    spec.flight,
                  ),
                );
              else cloth.setXYZW(row, 0, 0, 0, 0);
            }
            if (spec)
              part.geometry.attributes.paired.setXYZW(
                row,
                paired[0],
                paired[1],
                paired[2],
                paired[3],
              );
            if (spec)
              part.geometry.attributes.grip.setXYZW(
                row,
                k,
                spec.height,
                spec.build,
                spec.flight ? flight : 0,
              );
            else
              part.geometry.attributes.grip.setXYZW(
                row,
                grip.x,
                grip.y,
                grip.z,
                variant,
              );
            part.geometry.attributes.action.setXYZW(
              row,
              alt > 0 ? -alt : death,
              dead && ragdoll ? -1 - slot : spec ? slot + 1 : i,
              spec
                ? replay
                  ? 1 -
                    replay.frames[Math.floor(time * hz)][i * stride + 6] /
                      spec.hp
                  : 0
                : recoil,
              collapse,
            );
          }
          pivot.updateMatrix();
          matrix.multiplyMatrices(base.matrix, pivot.matrix);
          part.setMatrixAt(row, matrix);
          part.count = row + 1;
        }
      }
      for (const part of all)
        if (part && part.count) {
          part.instanceMatrix.needsUpdate = true;
          if (part !== gear) {
            if (part.geometry.attributes.drape)
              part.geometry.attributes.drape.needsUpdate = true;
            if (part.geometry.attributes.paired)
              part.geometry.attributes.paired.needsUpdate = true;
            part.geometry.attributes.movement.needsUpdate = true;
            part.geometry.attributes.action.needsUpdate = true;
            part.geometry.attributes.gesture.needsUpdate = true;
            part.geometry.attributes.grip.needsUpdate = true;
          }
        }
    }
    occlusion.instanceMatrix.needsUpdate = true;
    circles.forEach((m) => (m.instanceMatrix.needsUpdate = true));
    return total;
  }
  return {
    ready,
    pose,
    dispose() {
      disposed = true;
      for (const g of groups.values()) {
        g.poses?.dispose();
        g.incidents?.dispose();
      }
      for (const m of [
        occlusion,
        ...circles,
        ...[...groups.values()].flatMap((g) => [
          g.body,
          g.far,
          g.horse,
          g.driver,
          g.gear,
        ]),
      ])
        if (m) {
          scene.remove(m);
          m.geometry.dispose();
          m.customDepthMaterial?.dispose();
          (m.material as T.Material).dispose();
          m.dispose();
        }
    },
  };
}
