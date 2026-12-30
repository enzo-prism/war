import * as T from "three";
import { Sculpt, model } from "./models";
import { outposts } from "./destruction";
import { district } from "./clash";
import { ground } from "./ground";
import { ease } from "./motion";
import { types, type Fighter, type Replay } from "./battle";

// Battlefield objects use the same placement and failure indices as the worker.
// Far scenery stays in terrain.ts. These objects have moving collision events.
export function scatter(scene: T.Scene, units: Fighter[], biome: number) {
  const sites = district(units, (k) => types[k].r);
  const props = outposts(units, (k) => types[k].r, sites);
  const root = new T.Group(),
    obj = new T.Object3D(),
    axis = new T.Vector3();
  const fuel = new Sculpt();
  for (const s of [-1, 1]) {
    const x = s * 0.291;
    fuel.tube("#a73c23", x, 0.46, 0, 0.276, 0.28, 0.92, 18);
    for (const y of [0.04, 0.27, 0.69, 0.91])
      fuel.tube("#392e29", x, y, 0, 0.29, 0.29, 0.043, 18);
    fuel.tube("#dd933f", x, 0.47, 0, 0.283, 0.283, 0.16, 18);
    fuel.tube("#15181a", x + 0.098, 0.947, 0, 0.055, 0.06, 0.067, 12);
    for (const z of [-1, 1]) {
      fuel.box("#332822", x, 0.47, z * 0.282, 0.14, 0.14, 0.012, 0, 0, 0.785);
      fuel.gem("#f3bf52", x, 0.47, z * 0.29, 0.074, 0.11, 0.033);
    }
  }
  const drums = new T.InstancedMesh(
    fuel.build(),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.44,
      metalness: 0.48,
    }),
    props.length,
  );
  const shards = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.53),
    new T.MeshStandardMaterial({ roughness: 0.81 }),
    props.length * 18,
  );
  const stump = new T.InstancedMesh(
    new T.CylinderGeometry(0.084, 0.143, 0.41, 8),
    new T.MeshStandardMaterial({ color: biome === 0 ? "#485528" : "#59412a" }),
    props.length,
  );
  let trees: T.InstancedMesh | undefined, rocks: T.InstancedMesh | undefined;
  const setup = (m: T.InstancedMesh) => {
    m.count = 0;
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };
  setup(drums);
  setup(shards);
  setup(stump);
  let disposed = false;
  const ready = Promise.all([
    model([20, 22, 24][biome]),
    model(biome === 2 ? 23 : 21),
  ]).then(([plant, stone]) => {
    if (disposed) return;
    trees = setup(
      new T.InstancedMesh(plant.geometry, plant.material.clone(), props.length),
    );
    const mat = stone.material.clone();
    mat.color.set(["#dc9d72", "#d4e4ef", "#a0b18a"][biome]);
    rocks = setup(new T.InstancedMesh(stone.geometry, mat, props.length));
  });
  scene.add(root);
  const tint = new T.Color();
  function put(m: T.InstancedMesh | undefined) {
    if (!m) return;
    obj.updateMatrix();
    m.setMatrixAt(m.count++, obj.matrix);
  }
  function update(
    t: number,
    r: Replay | undefined,
    camera: T.Camera,
    aim: T.Vector3,
  ) {
    const meshes = [drums, trees, rocks, stump, shards];
    for (const m of meshes) if (m) m.count = 0;
    const eye = camera.position,
      ray = axis.subVectors(aim, eye).normalize();
    props.forEach((p, index) => {
      const b = r?.failures.find((e) => e.index === index),
        age = b ? t - b.time : -1;
      const { x, z, kind } = p;
      const y = ground(r, t, x, z);
      const tree = kind === "tree",
        rock = kind === "rock";
      const h = p.h * (tree && biome === 0 ? 0.63 : 1);
      const v =
        (x - eye.x) * ray.x +
        (z - eye.z) * ray.z +
        (y + h * 0.5 - eye.y) * ray.y;
      // A canopy can envelop the lens even when its trunk is behind the
      // camera. Also test the near end of the sightline during an orbit.
      const block =
        tree &&
        ((eye.y < y + h + 0.6 &&
          Math.hypot(x - eye.x, z - eye.z) < h * 0.36 + 0.52) ||
          (v > 0 &&
            v < eye.distanceTo(aim) - 0.42 &&
            Math.hypot(eye.x + ray.x * v - x, eye.z + ray.z * v - z) <
              h * 0.26 + 0.4 &&
            eye.y + ray.y * v < y + h + 1));
      obj.position.set(x, y - (tree ? 0.045 : rock ? 0.13 : 0), z);
      obj.rotation.set(0, p.angle, 0);
      obj.scale.setScalar(h);
      if (age < 0 || !b) {
        if (!block) put(tree ? trees : rock ? rocks : drums);
        return;
      }
      if (tree) {
        const u = Math.min(1, age / 0.67);
        const fall =
          u < 1
            ? Math.pow(u, 1.55) * 1.49
            : 1.49 -
              0.18 *
                Math.exp(-(age - 0.67) * 5) *
                Math.abs(Math.sin((age - 0.67) * 13));
        obj.quaternion.premultiply(
          new T.Quaternion().setFromAxisAngle(
            new T.Vector3(b.dz, 0, -b.dx),
            fall,
          ),
        );
        obj.position.y += 0.18 * u;
        obj.scale.multiplyScalar(1 - 0.22 * u);
        if (!block) put(trees);
        obj.position.set(x, y + 0.15, z);
        obj.rotation.set(0, 0, 0);
        obj.scale.setScalar(1);
        put(stump);
      }
      const n = rock ? 17 : tree ? 8 : 13;
      for (let j = 0; j < n; j++) {
        const seed = Math.abs(Math.sin(index * 13.292 + 123.42 * j)),
          theta = j * 2.399 + index;
        const speed =
          (rock ? 3.2 : tree ? 2.4 : 5.26) * b.strength * (0.47 + 0.77 * seed);
        const vy = speed * 0.81 + 0.63;
        const land = (vy + Math.sqrt(vy * vy + 9.81 * h * 0.61)) / 9.81;
        const u = Math.min(land, age),
          bounce = Math.min(1, Math.max(0, (age - land) * 2.61));
        const d = speed * (u + 0.16 * bounce),
          size = (0.051 + 0.19 * seed) * (rock ? 1.73 : tree ? 0.53 : 0.95);
        const px = x + d * (0.69 * Math.cos(theta) + 0.45 * b.dx),
          pz = z + d * (0.69 * Math.sin(theta) + 0.45 * b.dz);
        const py =
          Math.max(0, h * 0.305 + vy * u - 4.905 * u * u) +
          bounce * (1 - bounce) * 0.21 * speed;
        obj.position.set(px, ground(r, t, px, pz) + size * 0.31 + py, pz);
        obj.rotation.set(
          theta + u * 7,
          age < land ? age * 6 : land * 6,
          u * 7 + bounce * 2,
        );
        obj.scale.set(
          size,
          rock ? size * 0.9 : size * 0.36,
          tree ? size * 4 : size * 1.68,
        );
        shards.setColorAt(
          shards.count,
          tint
            .set(
              rock
                ? ["#ba835d", "#8399a6", "#6c7158"][biome]
                : tree
                  ? "#71441f"
                  : j % 2
                    ? "#6a3220"
                    : "#262627",
            )
            .multiplyScalar(0.62 + 0.75 * seed),
        );
        put(shards);
      }
    });
    for (const m of meshes) if (m) m.instanceMatrix.needsUpdate = true;
    if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
  }
  return {
    ready,
    update,
    dispose() {
      disposed = true;
      scene.remove(root);
      for (const m of [drums, shards, trees, stump, rocks])
        if (m) {
          if (m !== trees && m !== rocks) m.geometry.dispose();
          (m.material as T.Material).dispose();
          m.dispose();
        }
    },
  };
}
