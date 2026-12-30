import * as T from "three";
import { model } from "./models";
import { seeded } from "./battle.ts";
export const maps = ["Desert", "Snow", "Jungle"];
const loader = new T.TextureLoader();
function groundTexture(id: string, normal = false) {
  const tex = loader.load("/" + id + ".webp");
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(37, 37);
  tex.anisotropy = 8;
  if (!normal) tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function landscape(idx: number, scene: T.Scene) {
  const random = seeded(82 + idx),
    rand = (n = 1) => random() * n;
  const world = new T.Group(),
    props = new T.Group();
  const snow = idx === 1,
    jungle = idx === 2;
  const haze = ["#edc49d", "#c9d5dc", "#b4be9e"][idx];
  scene.background = new T.Color(haze);
  scene.fog = new T.Fog(haze, 21, jungle ? 90 : 140);
  let disposed = false;
  const sky = loader.load(
    "/" +
      ["plains_sunset", "snowy_hillside", "rainforest_trail"][idx] +
      ".webp",
    (tex) => {
      if (disposed) return;
      tex.mapping = T.EquirectangularReflectionMapping;
      tex.colorSpace = T.SRGBColorSpace;
      scene.environment = tex;
      const dome = new T.Mesh(
        new T.SphereGeometry(440, 60, 32),
        new T.ShaderMaterial({
          side: T.BackSide,
          depthWrite: false,
          uniforms: {
            sky: { value: tex },
            tint: { value: new T.Color(haze) },
            shift: { value: jungle ? 0.02 : snow ? 0.04 : 0.157 },
          },
          vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `varying vec3 d;uniform sampler2D sky;uniform vec3 tint;uniform float shift;
    void main(){
      vec3 v=normalize(d);
      vec2 uv=vec2(.5+atan(v.z,v.x)/6.283185,.5+asin(min(.999,v.y+shift))/3.14159);
      vec3 col=texture2D(sky,uv).rgb;
      gl_FragColor=vec4(mix(tint,col*1.46,smoothstep(-.07,.072,v.y)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
        }),
      );
      dome.renderOrder = -1;
      world.add(dome);
    },
  );
  const id = ["red_sand", "snow_03", "forest_ground_04"][idx];
  const mat = new T.MeshStandardMaterial({
    map: groundTexture(id + "-Diffuse"),
    normalMap: groundTexture(id + "-nor_gl", true),
    roughness: 1,
    vertexColors: true,
  });
  mat.normalScale.setScalar(snow ? 0.67 : 0.94);
  const g = new T.PlaneGeometry(310, 310, 250, 250).rotateX(-Math.PI / 2);
  const p = g.attributes.position,
    c = [];
  const elev = (x: number, z: number) =>
    Math.max(0, Math.min(1, (Math.hypot(x, z) - 14) / 8)) *
    (1.2 +
      Math.sin(x * 0.39 + z * 0.12) * 0.42 +
      Math.sin(z * 0.42) * 0.22 +
      0.63 * Math.sin(x * 0.178 - z * 0.264) +
      rand(0.08));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, elev(x, z) - 0.018);
    const a =
      0.86 +
      0.074 * Math.sin(x * 0.48 + z * 0.74) +
      0.052 * Math.cos(z * 0.32) +
      rand(0.1);
    c.push(a, a, a);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  const floor = new T.Mesh(g, mat);
  floor.receiveShadow = true;
  world.add(floor, props);
  const groups = new Map<number, T.Matrix4[]>();
  function obj(k: number, x: number, z: number, h: number, w = 1, y = 0) {
    const piece = new T.Object3D();
    piece.position.set(x, elev(x, z) - h * (k === 25 ? 0.23 : 0.115) + y, z);
    piece.scale.set(w * h, h, h * w);
    piece.rotation.y = rand(6.28);
    piece.updateMatrix();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(piece.matrix);
  }
  for (let i = 0; i < 41; i++) {
    const a = i * 2.4,
      d = 35 + rand(21),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (z > 0 && Math.abs(x) < 23) continue;
    if (Math.abs(x) < 12 && z < 0 && !jungle) continue;
    obj(
      snow ? 26 : idx === 0 ? 26 : 23,
      x,
      z,
      5 + rand(14),
      1.08 + rand(0.92),
      -2,
    );
  }
  for (let i = 0; i < (jungle ? 39 : snow ? 81 : 22); i++) {
    const a = rand(6.28),
      d = 18 + rand(22),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (Math.abs(x) < 14 && z > 0) continue;
    obj(
      snow ? 22 : jungle ? 24 : 20,
      x,
      z,
      jungle ? 7 + rand(11) : snow ? 3 + rand(9) : 1.1 + rand(3),
    );
  }
  for (const [x, z, h] of [
    [-14, -10, 2.9],
    [11, -13, 3.2],
    [-9, -12, 1.7],
    [14, 7, 2.4],
    [17, -9, 1.7],
  ])
    obj(snow ? 22 : jungle ? 24 : 20, x, z, h * (snow ? 2 : jungle ? 3 : 1));
  for (let i = 0; i < 115; i++) {
    const a = rand(6.28),
      d = 15 + rand(20),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    const k =
      i % (jungle ? 2 : 3) === 0 && !snow
        ? jungle
          ? 25
          : 19
        : jungle
          ? 23
          : 21;
    obj(k, x, z, 0.16 + rand(k === 25 ? 3.2 : 0.92));
  }
  for (let i = 0; i < 60; i++) {
    const a = rand(6.28),
      d = 12 + rand(4);
    obj(jungle ? 23 : 21, d * Math.sin(a), d * Math.cos(a), rand(0.15) + 0.024);
  }
  const tasks = [...groups].map(async ([k, poses]) => {
    const { geometry, material } = await model(k);
    if (disposed) return;
    const tinted = material.clone();
    if (k === 23) tinted.color.set("#425335");
    if (idx === 0 && k === 26) tinted.color.set("#bf6739");
    if (idx === 0 && k === 21) tinted.color.set("#d29e74");
    const item = new T.InstancedMesh(geometry, tinted, poses.length);
    poses.forEach((m, i) => item.setMatrixAt(i, m));
    item.castShadow = item.receiveShadow = true;
    props.add(item);
  });
  const dust = new T.BufferGeometry(),
    v: number[] = [];
  for (let i = 0; i < (snow ? 1300 : 190); i++)
    v.push(rand(52) - 26, rand(19), rand(45) - 22);
  dust.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  const flecks = new T.Points(
    dust,
    new T.PointsMaterial({
      size: snow ? 0.052 : 0.031,
      color: snow ? "white" : "#ffdfa4",
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  world.add(flecks);
  scene.add(world);
  return {
    ready: Promise.all(tasks),
    fit(radius: number) {
      // Keep all decorative objects outside large formations.
      const n = Math.max(1, radius / 14);
      props.scale.set(n, 1, n);
      floor.scale.set(n, 1, n);
      mat.map!.repeat.setScalar(37 * n);
      mat.normalMap!.repeat.setScalar(37 * n);
      scene.fog = new T.Fog(haze, 31 * n, (jungle ? 90 : 140) * n);
    },
    animate(t: number) {
      flecks.position.x = Math.sin(t * 0.31) * 2;
      flecks.position.y = snow ? 0 : Math.sin(t * 0.57);
      if (snow) {
        for (let i = 0; i < v.length; i += 3)
          dust.attributes.position.setY(i / 3, (v[i + 1] - (t % 19) + 19) % 19);
        dust.attributes.position.needsUpdate = true;
      }
    },
    dispose() {
      disposed = true;
      for (const o of world.children)
        if (o instanceof T.Mesh && o.material instanceof T.ShaderMaterial) {
          o.geometry.dispose();
          o.material.dispose();
        }
      scene.remove(world);
      scene.environment = null;
      mat.map?.dispose();
      mat.normalMap?.dispose();
      sky.dispose();
      mat.dispose();
      g.dispose();
      dust.dispose();
      flecks.material.dispose();
      props.children.forEach((o) => {
        const m = o as T.InstancedMesh;
        (m.material as T.Material).dispose();
        m.dispose();
      });
    },
  };
}
