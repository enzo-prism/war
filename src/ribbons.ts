import * as T from "three";
import type { Replay, Fighter } from "./battle";
import type { player } from "./continuity";
import { ease, type Strike } from "./motion";

// Reconstruct the moving blade from the same IK grip and body transforms
// as the model. No particle history or temporal smearing when reversing.
export function ribbons(scene: T.Scene) {
  const root = new T.Object3D(),
    weapon = new T.Object3D(),
    matrix = new T.Matrix4();
  const g = new T.BufferGeometry(),
    point = new T.Vector3();
  const points = new T.BufferAttribute(new Float32Array(200 * 12 * 3 * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(200 * 12 * 3 * 4), 4);
  const indices = [];
  for (let i = 0; i < 200; i++)
    for (let j = 1; j < 12; j++)
      for (let k = 0; k < 2; k++) {
        const a = i * 36 + j * 3 + k;
        indices.push(a - 3, a - 2, a, a - 2, a + 1, a);
      }
  g.setIndex(indices);
  g.setAttribute("position", points);
  g.setAttribute("color", colors);
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  let count = 0;
  return {
    clear() {
      count = 0;
      g.setDrawRange(0, 0);
    },
    sweep(
      sample: ReturnType<typeof player>["weapon"],
      a: Strike,
      t: number,
      units: Fighter[],
      replay: Replay,
    ) {
      const i = a.hit.from,
        k = a.kind,
        age = t - a.release;
      if (
        count >= 200 ||
        ![0, 1, 13, 14].includes(k) ||
        age < -0.15 ||
        age > 0.21 ||
        replay.deaths[i] < t
      )
        return;
      const u = units[i],
        length = k === 1 ? 1.456 : 1;
      const alpha = ease(-0.148, -0.057, age) * (1 - ease(0.054, 0.21, age));
      for (let j = 0; j < 12; j++) {
        const f = j / 11,
          tt = Math.max(a.start, t - (1 - f) * 0.123);
        const grip = sample(root, i, tt, replay);
        weapon.position.set(grip.x, grip.y, grip.z);
        weapon.rotation.set(grip.pitch, grip.yaw, grip.roll, "YXZ");
        weapon.updateMatrix();
        matrix.multiplyMatrices(root.matrix, weapon.matrix);
        for (let l = 0; l < 3; l++) {
          const n = count * 36 + j * 3 + l;
          point
            .set(
              0,
              length * (l === 2 ? 1 : l === 1 ? 0.958 : 0.89 - 0.52 * f),
              0,
            )
            .applyMatrix4(matrix);
          points.setXYZ(n, point.x, point.y, point.z);
          colors.setXYZW(
            n,
            u.side ? 2.43 : 0.79,
            u.side ? 1.21 : 1.78,
            u.side ? 0.51 : 2.75,
            (l === 2 ? 0.76 : l === 1 ? 0.183 : 0) * alpha * f,
          );
        }
      }
      count++;
    },
    commit() {
      g.setDrawRange(0, count * 132);
      if (count) {
        for (const a of [points, colors]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, count * 36 * a.itemSize);
          a.needsUpdate = true;
        }
      }
    },
  };
}
