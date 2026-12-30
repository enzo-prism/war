import * as T from "three";
import { model, equipment, colors } from "./models";
import { physicsHz } from "./physics";
import { rig, seams } from "./rig";
import { type Fighter, type Replay, hz, stride, types } from "./battle.ts";
const base = new T.Object3D(),
  pivot = new T.Object3D(),
  matrix = new T.Matrix4();
const clamp = (x: number) => Math.max(0, Math.min(1, x));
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
  const circles = [0, 1].map((s) => {
    const m = new T.InstancedMesh(
      new T.RingGeometry(0.86, 1, 36).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: colors[s],
        transparent: true,
        depthWrite: false,
        opacity: 0.79,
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
      async function mesh(type: number) {
        const { geometry, material } = await model(type);
        if (disposed) return;
        const geo = seams(geometry, type),
          mat = material.clone();
        if (type === 7) mat.color.set("#859bc9");
        for (const name of ["movement", "action"])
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
    const index = Math.floor(time * hz),
      alpha = time * hz - index;
    const frame = replay?.frames[index],
      next = replay?.frames[index + 1] || frame;
    const total = [0, 0];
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
        const read = (j: number, fallback: number) => {
          const key = i * stride + j;
          return frame && next
            ? frame[key] + (next[key] - frame[key]) * alpha
            : fallback;
        };
        const u = units[i],
          x = read(0, u.x),
          z = read(1, u.z);
        const yaw = read(2, side ? -Math.PI / 2 : Math.PI / 2);
        const death = Math.max(0, time - (replay?.deaths[i] ?? Infinity));
        const dead = time >= (replay?.deaths[i] ?? Infinity);
        if (!dead) total[side]++;
        if (!body) continue;
        const age = time - (frame?.[i * stride + 4] ?? -10);
        const hit = clamp(
          1 - (time - (frame?.[i * stride + 5] ?? -10)) / 0.167,
        );
        const attack = Math.sin(
          Math.PI *
            clamp(
              age /
                ([4, 11].includes(k)
                  ? 1.16
                  : k === 14
                    ? 0.32
                    : k === 10
                      ? 0.85
                      : 0.577),
            ),
        );
        const walk = read(3, 0) * (k === 3 || k === 16 ? 2.91 : 4.35) + i;
        const moving =
          frame && next
            ? clamp((next[i * stride + 3] - frame[i * stride + 3]) * 22)
            : 0;
        const phase = i * 2.39 + time * (2.3 + (i % 7) * 0.09);
        const idle = Math.sin(phase * (k === 10 ? 2.46 : 1));
        const ragdoll = replay?.ragdolls[i];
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
        const machine = [5, 11, 16].includes(k),
          dragon = k === 10;
        const collapse = clamp(death * 1.93),
          lift = dead ? Math.max(0, 3.73 * death - 4.905 * death ** 2) : 0;
        const recoil = clamp(1 - age * 4);
        const bob = machine
          ? 0
          : dragon
            ? 2.85 + 0.29 * idle - attack * 0.53 - read(8, 0) * 2.19
            : moving * 0.055 * Math.abs(Math.sin(walk)) +
              (k === 9 ? attack * 0.41 : 0);
        const lunge =
          attack *
            (k === 9
              ? 0.49
              : k === 8
                ? 0.31
                : k === 14
                  ? 0.35
                  : k === 15
                    ? 0.28
                    : 0) -
          collapse * (machine ? 0.22 : 1.09);
        const sideFall = k === 3 || k === 9 || k === 8;
        const tilt = collapse * (machine ? -0.16 : sideFall ? -0.06 : -1.519);
        const lean = dragon
          ? 0.22 * attack
          : k === 8
            ? 0.31 * attack
            : machine
              ? 0
              : 0.064 * moving + 0.121 * attack;
        const pivotHeight = machine
          ? 0
          : dragon
            ? 0.62
            : k === 4
              ? 0.51
              : 0.244;
        base.position.set(
          x + lunge * Math.sin(yaw),
          bob * (1 - collapse) +
            collapse * (sideFall ? 0.302 : pivotHeight) +
            lift * (machine ? 0.22 : 1),
          z + lunge * Math.cos(yaw),
        );
        base.rotation.set(
          tilt + lean - hit * 0.139,
          yaw + collapse * Math.sin(i) * 0.6 + (k === 14 ? attack * 3.17 : 0),
          (sideFall ? (i % 2 ? 1.52 : -1.52) : Math.sin(i * 16) * 0.36) *
            collapse +
            (dragon ? idle * 0.125 : 0),
          "YXZ",
        );
        if (dead && ragdoll) {
          base.position.set(x, 0, z);
          base.rotation.set(0, yaw, 0);
        }
        base.updateMatrix();
        if (!dead && !portrait) {
          const circle = circles[side];
          pivot.position.set(x, 0.021, z);
          pivot.rotation.set(0, 0, 0);
          pivot.scale.setScalar(types[k].r * 1.07);
          pivot.updateMatrix();
          circle.setMatrixAt(circle.count++, pivot.matrix);
          pivot.scale.setScalar(1);
        }
        for (const part of parts) {
          if (!part) continue;
          pivot.position.set(0, 0, 0);
          pivot.rotation.set(0, 0, 0);
          if (part === horse) pivot.position.z = 1.17;
          if (part === driver) pivot.position.set(0, 0.449, -1.223);
          if (part === gear) {
            const rifle = [6, 7, 12].includes(k);
            pivot.position.set(
              rifle ? -0.094 : -0.315,
              rifle ? 1.327 : k === 1 ? 0.991 : 1.041,
              rifle ? 0.441 : 0.264 + attack * 0.332,
            );
            pivot.rotation.set(
              rifle
                ? 0.034 - recoil * 0.18
                : k === 1
                  ? 0.6 + attack * 0.72
                  : 0.664 + attack * 1.31,
              0,
              rifle ? 0 : -0.218,
            );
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
            part.geometry.attributes.action.setXYZW(
              slot,
              death,
              ragdoll ? -1 : i,
              recoil,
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
          }
        }
    }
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
