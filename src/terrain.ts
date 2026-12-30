import { weatherParticles } from "./particles";
import { disturbance, understory } from "./disturbance";
import { excavate } from "./ground";
import type { Replay } from "./battle";
import * as T from "three";
import { cliff, surface, scrub } from "./surface";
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
export function landscape(
  idx: number,
  scene: T.Scene,
  dusk: { value: number },
  solar: { value: T.Vector3 },
) {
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
            dusk,
            solar,
            tint: { value: new T.Color(haze) },
            shift: { value: jungle ? 0.097 : snow ? 0.138 : 0.157 },
          },
          vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `varying vec3 d;uniform sampler2D sky;uniform vec3 tint,solar;uniform float shift,dusk;
    void main(){
      vec3 v=normalize(d);
      vec2 uv=vec2(.5+atan(v.z,v.x)/6.283185,.5+asin(min(.999,v.y+shift))/3.14159);
      vec3 col=texture2D(sky,uv).rgb;
      ${snow ? "col=mix(vec3(.59,.73,.91),col,.43);" : ""}
      float halo=max(0.,dot(v,solar));
      gl_FragColor=vec4(mix(tint,col*1.2,smoothstep(-.07,.072,v.y))+vec3(1.,.71,.39)*(pow(halo,22.)*.43+pow(halo,310.)*.87+smoothstep(.99979,.99989,halo)*6.),1.);
      if(dusk>.5){
        float mask=smoothstep(.18,.87,dot(col,vec3(.36,.54,.10)));
        vec3 horizon=mix(vec3(.91,.233,.092),vec3(.078,.107,.24),smoothstep(-.04,.35,v.y));
        vec3 base=mix(vec3(.075,.106,.16),col*vec3(.145,.19,.32),smoothstep(-.07,.09,v.y));
        vec3 evening=mix(base,horizon*(.47+.42*col),mask);
        evening+=vec3(1.,.35,.062)*(.9*pow(halo,13.)+1.78*pow(halo,103.)+12.*smoothstep(.99929,.99976,halo));
        gl_FragColor.rgb=evening;
      }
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

  const time = { value: 0 },
    detail = ["dry_ground_rocks", "snow_05", "forest_leaves_02"][idx],
    stone = ["rock_boulder_dry", "rock_face_04", "rock_pitted_mossy"][idx];
  const layers = [
    groundTexture(detail + "-Diffuse"),
    groundTexture(detail + "-nor_gl", true),
    groundTexture(stone + "-Diffuse"),
    groundTexture(stone + "-nor_gl", true),
  ];
  mat.normalScale.setScalar(snow ? 0.79 : 1.15);
  const wind = disturbance();
  surface(mat, idx, layers[0], layers[1], wind.texture, time);
  const leaves = understory(idx, wind.texture, time);
  world.add(leaves);

  const g = new T.PlaneGeometry(310, 310, 250, 250).rotateX(-Math.PI / 2);
  const p = g.attributes.position,
    c = [];
  const elev = (x: number, z: number) =>
    Math.max(0, Math.min(1, (Math.hypot(x, z) - 14) / 8)) *
    (1.2 +
      Math.sin(x * 0.39 + z * 0.12) * 0.42 +
      Math.sin(z * 0.42) * 0.22 +
      0.63 * Math.sin(x * 0.178 - z * 0.264) +
      0.052 * Math.sin(3 * x + z));
  // Spend resolution on the battlefield instead of the distant horizon.
  const refine = (v: number) =>
    Math.sign(v) *
    (Math.abs(v) < 105
      ? Math.abs(v) * 0.18
      : 18.9 + (Math.abs(v) - 105) * 2.722);
  for (let i = 0; i < p.count; i++) {
    p.setX(i, refine(p.getX(i)));
    p.setZ(i, refine(p.getZ(i)));
    g.attributes.uv.setXY(i, 0.5 + p.getX(i) / 310, 0.5 - p.getZ(i) / 310);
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
  const floor = new T.Mesh(g, mat),
    deform = excavate(g);
  floor.receiveShadow = true;
  world.add(floor, props);
  const groups = new Map<number, T.Matrix4[]>();
  function obj(k: number, x: number, z: number, h: number, w = 1, y = 0) {
    const piece = new T.Object3D();
    piece.position.set(x, elev(x, z) - h * (k === 25 ? 0.37 : 0.115) + y, z);
    piece.scale.set(w * h, h, h * w);
    piece.rotation.y = rand(6.28);
    piece.updateMatrix();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(piece.matrix);
  }
  for (let i = 0; i < 41; i++) {
    const a = i * 2.4,
      d = 31 + rand(31),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (z > 0 && Math.abs(x) < 23) continue;
    if (Math.abs(x) < 12 && z < 0 && !jungle) continue;
    obj(26, x, z, 4 + rand(19), 0.86 + rand(1.07), -2);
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
  const grass = scrub(idx, elev, time);
  props.add(grass);
  for (let i = 0; i < 1180; i++) {
    const a = rand(6.28),
      d = 5 + rand(25),
      x = d * Math.sin(a),
      z = d * Math.cos(a);
    obj(18, x, z, (0.014 + rand() ** 4 * 0.161) * Math.min(1, d / 15), 1.2);
  }
  const pebble = new T.IcosahedronGeometry(0.58, 0).translate(0, 0.36, 0);
  // Keep instancing, and restore the original transform when a tree
  // leaves the lens-to-subject segment (including on reverse seeks).
  const foliage: {
    item: T.InstancedMesh;
    poses: T.Matrix4[];
    hidden: Uint8Array;
    radius: number;
  }[] = [];
  const invisible = new T.Matrix4().makeScale(0, 0, 0);
  function clearView(eye: T.Vector3, aim: T.Vector3) {
    const dx = aim.x - eye.x,
      dz = aim.z - eye.z,
      den = dx * dx + dz * dz || 1;
    for (const { item, poses, hidden, radius } of foliage) {
      const s = props.scale.x;
      for (let i = 0; i < poses.length; i++) {
        const m = poses[i].elements,
          h = m[5];
        const x = m[12] * s - eye.x,
          z = m[14] * s - eye.z;
        const u = (x * dx + z * dz) / den,
          y = eye.y + (aim.y - eye.y) * u;
        const hide = Number(
          u > -0.08 &&
            u < 0.98 &&
            y < m[13] + h * 1.04 &&
            (x - u * dx) ** 2 + (z - u * dz) ** 2 <
              (radius * h * s + 0.47) ** 2,
        );
        if (hidden[i] === hide) continue;
        hidden[i] = hide;
        item.setMatrixAt(i, hide ? invisible : poses[i]);
        item.instanceMatrix.needsUpdate = true;
      }
    }
  }
  const tasks = [...groups].map(async ([k, poses]) => {
    const { geometry, material } = await model(k);
    if (disposed) return;
    const tinted = material.clone();
    if (k === 23) tinted.color.set("#425335");
    if (idx === 0 && k === 26) tinted.color.set("#bf6739");
    if (idx === 0 && k === 21) tinted.color.set("#d29e74");
    if (k === 20) tinted.color.set("#a7ae7d");
    if (k === 18) tinted.map = null;
    if (k === 18) tinted.color.set(["#9c826b", "#b9c6d0", "#696b4f"][idx]);
    if (k === 23 || k === 21 || k === 26)
      cliff(tinted, idx, layers[2], layers[3]);
    const item = new T.InstancedMesh(
      k === 18 ? pebble : geometry,
      tinted,
      poses.length,
    );
    poses.forEach((m, i) => item.setMatrixAt(i, m));
    if ([20, 22, 24].includes(k)) {
      item.computeBoundingSphere();
      foliage.push({
        item,
        poses,
        hidden: new Uint8Array(poses.length),
        radius: k === 22 ? 0.205 : 0.33,
      });
    }
    item.castShadow = k !== 18;
    item.receiveShadow = true;
    props.add(item);
  });
  const air = weatherParticles(idx, time, wind.texture);
  world.add(air.mesh);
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
    animate(
      t: number,
      replay: Replay | undefined,
      quality: number,
      eye: T.Vector3,
      aim: T.Vector3,
    ) {
      clearView(eye, aim);
      leaves.count = Math.floor(
        leaves.instanceMatrix.count * [0.13, 0.56, 0.9, 1][quality],
      );
      wind.update(t, replay);
      deform(replay, t, floor.scale.x);
      time.value = t;
      air.update(t, quality, replay);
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
      wind.texture.dispose();
      leaves.geometry.dispose();
      leaves.material.dispose();
      leaves.dispose();
      grass.geometry.dispose();
      pebble.dispose();
      layers.forEach((l) => l.dispose());
      sky.dispose();
      mat.dispose();
      g.dispose();
      air.dispose();
      props.children.forEach((o) => {
        const m = o as T.InstancedMesh;
        (m.material as T.Material).dispose();
        m.dispose();
      });
    },
  };
}
