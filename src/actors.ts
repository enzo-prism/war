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
import { physicsHz } from "./physics";
import { rig, seams } from "./rig";
import { type Fighter, type Replay, hz, stride, types } from "./battle.ts";
const base = new T.Object3D(),
  pivot = new T.Object3D(),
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
  const special = spec && active ? ((active.hit.attack ?? 1) + i) % 5 : 0;
  const elapsed = incoming ? time - incoming.contact : 10;
  const dodge = incoming?.hit.evade ?? false;
  const guard = dodge || incoming?.guarded || !!incoming?.hit.ward;
  const reaction =
    ease(0, 0.052, elapsed) * (1 - ease(0.054, 0.36, elapsed)) * (dead ? 0 : 1);
  const hit = reaction * (incoming?.strength || 0) * (guard ? 0.49 : 1);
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
    ([32, 24, 43, 51, 56, 58, 68, 70].includes(k)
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
  if (dead && ragdoll) {
    base.position.set(x, 0, z);
    base.rotation.set(0, yaw, 0);
  }
  base.updateMatrix();

  return {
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
  };
}

type Group = {
  kind: number;
  side: number;
  ids: number[];
  poses?: T.DataTexture;
  body?: T.InstancedMesh;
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
  const ready = Promise.all(
    [...groups.values()].map(async (group) => {
      const { kind: k, side, ids } = group;
      const poses = (group.poses = new T.DataTexture(
        new Float32Array(28 * ids.length),
        7,
        ids.length,
        T.RGBAFormat,
        T.FloatType,
      ));
      poses.needsUpdate = true;
      const spec = hero(k);
      async function mesh(type: number) {
        if (spec) {
          const geo = champion(k);
          for (const name of ["movement", "action", "gesture", "grip"])
            geo.setAttribute(
              name,
              new T.InstancedBufferAttribute(
                new Float32Array(ids.length * 4),
                4,
              ),
            );
          const mat = new T.MeshStandardMaterial({
            vertexColors: true,
            side: T.DoubleSide,
          });
          const depth = new T.MeshDepthMaterial({
            depthPacking: T.RGBADepthPacking,
            side: T.DoubleSide,
          });
          championRig(mat, poses);
          championRig(depth, poses);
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
        rig(mat, type, side, poses);
        rig(depth, type, side, poses);
        const m = new T.InstancedMesh(geo, mat, ids.length);
        m.customDepthMaterial = depth;
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        m.count = 0;
        scene.add(m);
        return m;
      }
      group.body = await mesh(k);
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
  function pose(time: number, replay?: Replay) {
    const total = [0, 0];
    const sheet = replay ? score(replay, units) : null;
    occlusion.count = 0;
    circles.forEach((m) => (m.count = 0));
    for (const {
      kind: k,
      ids,
      poses,
      body,
      gear,
      horse,
      driver,
      side,
    } of groups.values()) {
      const parts = [body, horse, driver, gear];
      for (const [slot, i] of ids.entries()) {
        const {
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
        } = stance(base, units[i], i, time, replay, sheet);
        if (!dead) total[side]++;
        if (!body) continue;
        const spec = hero(k);
        if (dead && ragdoll && poses) {
          const frame = Math.min(ragdoll.length / 28 - 1, death * physicsHz);
          const offset = Math.floor(frame) * 28,
            next = Math.min(offset + 28, ragdoll.length - 28);
          const data = poses.image.data as unknown as Float32Array;
          for (let j = 0; j < 28; j++)
            data[slot * 28 + j] =
              ragdoll[offset + j] +
              (ragdoll[next + j] - ragdoll[offset + j]) * (frame % 1);
          poses.needsUpdate = true;
        }
        if (!portrait) {
          const radius = types[k].r;
          pivot.position.set(x, 0.003, z);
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
          pivot.position.set(x, 0.021, z);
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
              slot,
              walk,
              part === driver ? 0 : moving,
              attack,
              idle,
            );
            part.geometry.attributes.gesture.setXYZW(
              slot,
              wind,
              follow,
              spec ? facing * (1 + special) : facing,
              guard ? reaction : -reaction,
            );
            if (spec)
              part.geometry.attributes.grip.setXYZW(
                slot,
                k,
                spec.height,
                spec.build,
                spec.flight ? flight : 0,
              );
            else
              part.geometry.attributes.grip.setXYZW(
                slot,
                grip.x,
                grip.y,
                grip.z,
                variant,
              );
            part.geometry.attributes.action.setXYZW(
              slot,
              alt > 0 ? -alt : death,
              ragdoll ? -1 : i,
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
          part.setMatrixAt(slot, matrix);
          part.count = slot + 1;
        }
      }
      for (const part of parts)
        if (part) {
          part.instanceMatrix.needsUpdate = true;
          if (part !== gear) {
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
      for (const g of groups.values()) g.poses?.dispose();
      for (const m of [
        occlusion,
        ...circles,
        ...[...groups.values()].flatMap((g) => [
          g.body,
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
