import { preparePortraits } from "./portrait";
import { drape } from "./cloth";
import { hero } from "./cast";
import { champion } from "./champions";
import { championRig } from "./championRig";
import * as T from "three";
import { model, equipment, colors } from "./models";
import { physicsHz, poseSize } from "./physics";
import { rig, seams } from "./rig";
import { type Fighter, type Replay, hz, stride, types } from "./battle.ts";
import { width } from "./damage";
import { player } from "./continuity";
import { surface } from "./contact";
import { skeletons, type State } from "./poses";
export { stance } from "./poses";
const pivot = new T.Object3D(),
  matrix = new T.Matrix4();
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
  const bodies = skeletons(units);
  const sampled: State[] = [];
  const evaluate = player(units);
  let prepared = -1,
    source: Replay | undefined;
  function prepare(time: number, replay?: Replay) {
    if (prepared === time && source === replay) return;
    evaluate(bodies, sampled, time, replay);
    prepared = time;
    source = replay;
  }
  function track(i: number, time: number, replay: Replay, head = false) {
    prepare(time, replay);
    return surface(bodies[i], head ? 0 : 1, false).point;
  }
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
    occlusion.count = 0;
    circles.forEach((m) => (m.count = 0));
    prepare(time, replay);
    for (const { ids, incidents } of groups.values()) {
      if (!incidents) continue;
      const target = incidents.image.data as unknown as Float32Array;
      for (const [j, i] of ids.entries())
        target.set(bodies[i].data, j * width * 4);
      incidents.needsUpdate = true;
    }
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
    track,
    weapon: evaluate.weapon,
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
