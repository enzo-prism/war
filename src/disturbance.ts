import * as T from "three";
import { type Replay, hz, stride, seeded } from "./battle.ts";

// One replay-local pressure map drives both surface shading and vegetation.
// R records pressure, G and B lateral momentum. A carries fresh disturbances.
export const grid = 512,
  span = 44;
export function pressure(data: Uint8Array, r: Replay, tick: number) {
  data.fill(0);
  const scale = grid / span;
  function press(
    x: number,
    z: number,
    radius: number,
    w: number,
    vx: number,
    vz: number,
    fresh: number,
  ) {
    const cx = x * scale + grid * 0.5,
      cz = z * scale + grid * 0.5,
      d = radius * scale;
    const upperX = Math.min(grid - 1, Math.ceil(cx + d)),
      upperY = Math.min(grid - 1, Math.ceil(cz + d));
    for (let y = Math.max(0, Math.floor(cz - d)); y <= upperY; y++)
      for (let j = Math.max(0, Math.floor(cx - d)); j <= upperX; j++) {
        const dx = (j - cx) / d,
          dz = (y - cz) / d;
        const intensity = Math.floor(255 * w * (1 - dx * dx - dz * dz));
        const pixel = (y * grid + j) * 4;
        if (intensity <= data[pixel]) continue;
        data[pixel] = intensity;
        data[pixel + 1] =
          128 + Math.max(-124, Math.min(124, 94 * dx + vx * 72));
        data[pixel + 2] =
          128 + Math.max(-124, Math.min(124, 94 * dz + vz * 72));
        data[pixel + 3] = fresh * 255;
      }
  }
  // Fixed tick window gives the same recovery and footprints on rewind.
  for (let k = Math.max(1, tick - 48); k <= tick; k++) {
    const f = r.frames[k],
      prev = r.frames[k - 1],
      weight = 1 - (tick - k) / 49;
    for (let j = 0; j < f.length; j += stride) {
      if (f[j + 6] <= 0 || f[j + 9] > 0.81 || f[j + 8] > 0.62) continue;
      const vx = f[j] - prev[j],
        vz = f[j + 1] - prev[j + 1],
        v = Math.hypot(vx, vz);
      if (v < 0.035 && k !== tick) continue;
      const foot = Math.sin(f[j + 3] * 4.35 + j) * 0.146;
      if (v > 0.06 && k < tick - 4 && Math.abs(foot) < 0.091) continue;
      press(
        f[j] + foot * Math.cos(f[j + 2]),
        f[j + 1] - foot * Math.sin(f[j + 2]),
        k === tick ? 0.51 : 0.21 + Math.min(0.23, v * 0.48),
        weight * 0.87,
        vx,
        vz,
        weight ** 3,
      );
    }
  }
  for (const dent of r.dents) {
    const age = tick / hz - dent.time;
    if (age < 0) break;
    if (age < 5)
      press(
        dent.x,
        dent.z,
        dent.r * 1.42,
        1 - age / 5,
        0,
        0,
        Math.max(0, 1 - age),
      );
  }
  for (const w of r.wrecks) {
    const age = tick / hz - w.time;
    if (age >= 0 && age < 5)
      press(w.x, w.z, 2.95, 1 - age / 5, w.dx, w.dz, Math.max(0, 1 - age));
  }
}
export function disturbance() {
  const data = new Uint8Array(grid * grid * 4);
  const texture = new T.DataTexture(data, grid, grid);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  let last: Replay | undefined,
    step = -1;
  return {
    texture,
    update(time: number, r?: Replay) {
      const tick = r
        ? Math.min(r.frames.length - 1, Math.max(0, Math.floor(time * hz)))
        : -1;
      if (r === last && tick === step) return;
      if (r) pressure(data, r, tick);
      else data.fill(0);
      last = r;
      step = tick;
      texture.needsUpdate = true;
    },
  };
}

// Curved leaf blades with a folded midrib, darker root and thin sunlit tip.
// Place clumps inside the playable area, leaving irregular paths between them.
export function understory(
  map: number,
  field: T.Texture,
  time: { value: number },
) {
  const r = seeded(401 + map),
    jungle = map === 2;
  const shape = new T.BufferGeometry(),
    vertices: number[] = [],
    colors: number[] = [],
    faces: number[] = [];
  const tip = new T.Color([0xf6c063, 0xc3d1bf, 0xa5de4f][map]);
  const root = new T.Color([0x66351c, 0x372b2a, 0x112417][map]);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      x = Math.cos(a),
      z = Math.sin(a),
      reach = 0.17 + 0.41 * r(),
      height = 0.19 + 0.38 * r();
    const width = jungle ? 0.016 + 0.039 * r() : 0.008 + 0.011 * r();
    const hue = r() * 0.4 + 0.53;
    for (let j = 0; j < 5; j++) {
      const u = j * 0.25,
        b = vertices.length / 3,
        w = width * (0.48 + Math.sin(u * 2.98)) * Math.sqrt(1 - u);
      const d = 0.037 + reach * u ** 1.73,
        y = height * u * (1.4 - u * 0.63);
      for (const side of [-1, 0, 1]) {
        vertices.push(
          x * d + z * side * w,
          y + (side ? 0 : w * 0.42),
          z * d - x * side * w,
        );
        const c = root
          .clone()
          .lerp(tip, hue * u ** 1.48)
          .multiplyScalar(side === 1 ? 0.68 : 1);
        colors.push(c.r, c.g, c.b);
      }
      if (j)
        for (let k = b - 3; k < b - 1; k++)
          faces.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
    }
  }
  shape.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  shape.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.customProgramCacheKey = () => "understory" + map;
  mat.onBeforeCompile = (s) => {
    s.uniforms.fieldMap = { value: field };
    s.uniforms.time = time;
    s.vertexShader =
      "uniform sampler2D fieldMap;uniform float time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
   vec2 anchor=instanceMatrix[3].xz;
   vec4 field=texture2D(fieldMap,.5+anchor/${span.toFixed(1)});
   float q=position.y;
   float gust=sin(dot(anchor,vec2(.8,.46))+1.7*time)+.48*sin(3.4*time+anchor.x*2.);
   vec2 wind=vec2(.14,.05)*gust;
   vec3 transformed=position;
   transformed.y*=1.-field.r*.94;
   vec2 force=q*(wind+field.r*(field.gb-.5)*2.4);
   transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),force),dot(normalize(instanceMatrix[2].xz),force));
  `,
      );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    outgoingLight+=diffuseColor.rgb*vec3(.37,.35,.16);
    #include <opaque_fragment>
  `,
    );
  };
  const total = [1080, 490, 4650][map],
    mesh = new T.InstancedMesh(shape, mat, total);
  mesh.receiveShadow = true;
  const obj = new T.Object3D();
  let cx = 0,
    cz = 0;
  for (let i = 0; i < total; i++) {
    if (i % 13 === 0) {
      const a = r() * 6.283,
        dist = 1.6 + 13 * r() ** 0.73;
      cx = Math.cos(a) * dist;
      cz = Math.sin(a) * dist;
    }
    const x = cx + (r() - 0.5) * 1.98,
      z = cz + (r() - 0.5) * 1.98;
    const h =
      (0.24 + r() ** 2) *
      [0.62, 0.43, 1.04][map] *
      T.MathUtils.clamp(Math.hypot(x, z) / 6, 0.23, 1.12);
    obj.position.set(x, -0.046, z);
    obj.rotation.y = r() * 6.28;
    obj.scale.set(h, h, h);
    obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix);
    mesh.setColorAt(i, new T.Color().setScalar(0.44 + 0.78 * r()));
  }
  return mesh;
}
