import { profiles } from "./affinity";
import { hero } from "./cast";
import { score, clamp, ease, melee, type Strike } from "./motion";
import { ribbons } from "./ribbons";
const fract = (v: number) => v - Math.floor(v);
import * as T from "three";
import { type Replay, type Fighter, hz, stride } from "./battle.ts";
const Y = new T.Vector3(0, 1, 0);
export function effects(scene: T.Scene) {
  const rings = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.021, 5, 36),
    new T.MeshBasicMaterial(),
    560,
  );
  const crystals = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    200,
  );
  const debris = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.5),
    new T.MeshBasicMaterial(),
    5800,
  );
  const trails = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 5),
    new T.MeshBasicMaterial(),
    3600,
  );
  // Camera-facing translucent plumes. Particle positions depend only on
  // the playhead, so slow motion, pause and reverse seeking all agree.
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 coord;varying vec3 tint;varying float opacity;
  void main(){
   coord=uv*2.-1.;tint=instanceColor;opacity=instanceMatrix[1][1];
   vec4 center=modelViewMatrix*instanceMatrix[3];
   center.xy+=position.xy*instanceMatrix[0][0];
   gl_Position=projectionMatrix*center;
  }`,
    fragmentShader: `
    float hash(vec2 p){ vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z); }
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    varying vec2 coord; varying vec3 tint; varying float opacity;
  void main(){
   float wave=.36*noise(coord*3.2)+.22*noise(coord*8.)+.133*noise(coord*19.)-.32;
   float d=max(0.,length(coord)+wave);
   gl_FragColor=vec4(tint*(1.4-.69*d),opacity*(1.-smoothstep(.09,1.,d)));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
  });
  const plume = new T.InstancedMesh(new T.PlaneGeometry(), material, 3100);
  const mark = new T.InstancedMesh(
    new T.CircleGeometry(1, 11).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
    }),
    8200,
  );
  const p = new T.Object3D(),
    color = new T.Color(),
    dir = new T.Vector3();
  for (const m of [debris, trails, plume, mark, rings, crystals]) {
    m.setColorAt(0, new T.Color());
    m.frustumCulled = false;
    scene.add(m);
  }
  function draw(mesh: T.InstancedMesh, c: string, heat = 1) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    p.updateMatrix();
    mesh.setMatrixAt(mesh.count, p.matrix);
    mesh.setColorAt(mesh.count++, color.set(c).multiplyScalar(heat));
  }
  function puff(
    x: number,
    y: number,
    z: number,
    size: number,
    opacity: number,
    c: string,
    heat = 1,
  ) {
    p.rotation.set(0, 0, 0);
    p.position.set(x, y, z);
    p.scale.set(size, opacity, 1);
    draw(plume, c, heat);
  }
  function burst(
    x: number,
    y: number,
    z: number,
    age: number,
    n: number,
    c: string,
    force: number,
    smoke = false,
  ) {
    for (let j = 0; j < n; j++) {
      const a = j * 96.38 + x,
        r = 0.35 + 0.65 * Math.abs(Math.sin(a * 113));
      const progress = Math.min(1, age / (smoke ? 1.55 : 0.73));
      const d = force * r * progress;
      const s = smoke
        ? (0.14 + progress * 0.66) * r * force
        : force * 0.063 * r * (1 - progress);
      if (progress >= 1) continue;
      const h =
        y +
        (smoke ? age * 1.67 : age * (r * force * 3.9 + 1.34) - age * age * 6);
      p.position.set(
        x + Math.cos(a) * d,
        Math.max(0.065, h),
        z + Math.sin(a) * d,
      );
      if (smoke) {
        puff(
          p.position.x,
          p.position.y,
          p.position.z,
          s * 3,
          0.63 * (1 - progress),
          c,
        );
        continue;
      }
      p.rotation.set(a, age * 7, age * 8);
      p.scale.set(s, s * 1.91, s);
      draw(debris, c);
    }
  }
  const blades = ribbons(scene);
  const lights = Array.from(
    { length: 3 },
    () => new T.PointLight(0xffa243, 0, 8, 1.64),
  );
  scene.add(...lights);
  function flash(
    x: number,
    y: number,
    z: number,
    power: number,
    scale: number,
    warm = true,
    tint?: string,
  ) {
    const l = lights.reduce((a, b) => (a.intensity < b.intensity ? a : b));
    if (l.intensity >= power) return;
    l.color.set(tint ?? (warm ? 0xff9c39 : 0xffdeaa));
    l.intensity = power;
    l.position.set(x, y, z);
    l.distance = scale;
  }
  function streak(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    length: number,
    width: number,
    c: string,
    heat = 1,
  ) {
    dir.set(vx, vy, vz);
    if (dir.lengthSq() < 0.0001) return;
    p.position.set(x, y, z);
    p.scale.set(width, length, width);
    p.quaternion.setFromUnitVectors(Y, dir.normalize());
    draw(trails, c, heat);
  }
  function sparks(a: Strike, age: number, n: number, power: number) {
    const { x, y, z, dx, dz } = a;
    for (let i = 0; i < n; i++) {
      const r = fract(Math.sin(i * 83.714 + x) * 1256),
        life = 0.112 + 0.391 * r;
      if (age >= life) continue;
      const theta = i * 2.39 + z,
        h = 1 - age / life;
      const travel = power * (0.4 + r) * 4.52;
      const sx = travel * (Math.cos(theta) - dx * 0.21),
        sy = travel * Math.sin(i * 41 + x) * 0.8,
        sz = travel * (Math.sin(theta) - dz * 0.21);
      const yy = y + sy * age - 6.8 * age * age;
      if (yy < 0) continue;
      streak(
        x + sx * age,
        yy,
        z + sz * age,
        sx,
        sy - 13.6 * age,
        sz,
        h * (0.071 + r * 0.276) * power,
        0.008 + h * 0.017,
        i % 3 ? "#ff9b32" : "#ffe69b",
        2 + 6 * h,
      );
    }
  }
  function wave(x: number, z: number, age: number, radius: number) {
    if (age > 0.89) return;
    for (let j = 0; j < 24; j++) {
      const f = age / 0.89,
        theta = j * 2.399,
        xz = radius * (0.82 + 0.18 * Math.sin(theta * 16)) * Math.sqrt(f);
      puff(
        x + Math.sin(theta) * xz,
        0.08 + age * 0.43,
        z + Math.cos(theta) * xz,
        (0.29 + f) * radius * 0.67,
        (1 - f) * 0.41,
        soil,
      );
    }
  }
  // Effects share the recorded launch and impact coordinates. Even a mid-flight
  // seek reconstructs the same projectile, including shots fired before death.
  function halo(
    x: number,
    y: number,
    z: number,
    r: number,
    c: string,
    energy: number,
    axis?: number,
  ) {
    if (energy <= 0) return;
    p.position.set(x, y, z);
    if (axis === undefined) p.rotation.set(Math.PI / 2, 0, 0);
    else p.rotation.set(0, axis, 0);
    p.scale.setScalar(r);
    draw(rings, c, energy);
  }
  function bolt(
    x: number,
    y: number,
    z: number,
    tx: number,
    ty: number,
    tz: number,
    age: number,
    c: string,
    width: number,
  ) {
    let px = x,
      py = y,
      pz = z;
    const seed = Math.floor(age * 32) * 19 + x;
    for (let n = 1; n <= 13; n++) {
      const f = n / 13,
        spread = Math.sin(Math.PI * f) * 0.42;
      const nx = x + (tx - x) * f + spread * Math.sin(n * 41 + seed),
        ny = y + (ty - y) * f + spread * Math.cos(n * 31 + seed),
        nz = z + (tz - z) * f + spread * Math.sin(n * 57 - seed);
      const d = Math.hypot(nx - px, ny - py, nz - pz);
      streak(
        (nx + px) * 0.5,
        (ny + py) * 0.5,
        (nz + pz) * 0.5,
        nx - px,
        ny - py,
        nz - pz,
        d + 0.025,
        width,
        c,
        5.8,
      );
      px = nx;
      py = ny;
      pz = nz;
    }
  }
  // Reconstruct flight, then place an elongated stain exactly at the ground intercept.
  function spray(a: Strike, t: number) {
    const { x, y, z, dx, dz, fatal } = a;
    const power = fatal ? 1.33 : 0.66 + a.strength * 0.37;
    const seed = x * 981 + z * 31 + a.hit.launch;
    for (let i = 0; i < (fatal ? 26 : 10); i++) {
      const rnd = fract(Math.sin(seed + i * 48.34) * 7823);
      const theta = i * 2.4 + seed;
      const sx = power * (dx * (1.18 + 2.41 * rnd) + Math.sin(theta) * 1.41),
        sz = power * (dz * (1.18 + 2.41 * rnd) + Math.cos(theta) * 1.41);
      const speed = power * (0.45 + 2.94 * rnd);
      const land = (speed + Math.sqrt(speed * speed + 19.62 * y)) / 9.81;
      const size = (0.012 + 0.036 * rnd) * power;
      if (t < land) {
        streak(
          x + sx * t,
          y + t * (speed - 4.905 * t),
          z + sz * t,
          sx,
          speed - 9.81 * t,
          sz,
          size * 3,
          size,
          "#870606",
        );
      } else {
        p.position.set(x + sx * land, 0.009 + 0.002 * rnd, z + sz * land);
        p.rotation.set(0, Math.atan2(sx, sz), 0);
        p.scale.set(size, 0.01, size * (2 + rnd * 3));
        draw(mark, i % 3 ? "#720d08" : "#4a0906");
      }
    }
  }
  function powers(a: Strike, age: number, dt: number, replay: Replay) {
    const { hit: h, kind: k, x, y, z, dx, dz, primary } = a;
    const spec = hero(k)!;
    const { id, tint: c } = spec;
    if (primary && h.combo === "Heat vision" && age > -0.14 && age < 0.14) {
      const f =
        replay.frames[
          Math.min(replay.frames.length - 1, Math.round(h.launch * hz))
        ];
      const head = spec.height * 0.89 + spec.flight * f[h.from * stride + 8];
      for (const side of [-0.054, 0.054]) {
        const ox = h.x + dz * side,
          oz = h.z - dx * side;
        streak(
          (ox + x) * 0.5,
          (head + y) * 0.5,
          (oz + z) * 0.5,
          x - ox,
          y - head,
          z - oz,
          Math.hypot(x - ox, y - head, z - oz),
          0.038,
          "#ff1911",
          5,
        );
      }
      flash(x, y, z, 21, 3, true, "#ff2e17");
    }
    if (primary && h.combo === "Kinetic discharge" && age >= 0 && age < 0.42) {
      halo(x, y, z, age * 4.8, c, 4 - 8 * age);
      puff(x, y, z, 0.7 + age * 4, 1 - age / 0.42, c, 2.4);
    }
    if (
      primary &&
      age > -0.12 &&
      age < 0.32 &&
      (id === "storm" || id === "thor" || h.combo === "Lightning overcharge")
    ) {
      const f = 1 - ease(0.02, 0.32, age);
      bolt(x + 0.66, y + 13, z - 0.43, x, y, z, age, "#80bfff", 0.079 * f);
      flash(x, y + 0.47, z, 74 * f, 7, true, "#8bdcff");
      if (age >= 0) wave(x, z, age, 2.14);
    }
    if (
      primary &&
      age >= 0 &&
      age < 0.65 &&
      [
        "hulk",
        "prime",
        "grim",
        "kal",
        "mega",
        "peter",
        "kara",
        "ironhide",
      ].includes(id)
    ) {
      const r = spec.height > 4 ? 4.8 : 2.84;
      wave(x, z, age, r);
      burst(x, 0.23, z, age, 14, soil, r * 0.67);
      halo(x, 0.07, z, 0.23 + Math.sqrt(age) * r, c, 2.4 * (1 - age / 0.65));
      if (id === "grim") puff(x, y, z, 2.6, 1 - age / 0.65, "#ff6c0b", 4);
    }
    if (
      primary &&
      age > -0.23 &&
      age < 0.38 &&
      (id === "diana" || id === "arthur" || id === "thor" || id === "shayera")
    ) {
      const len = Math.hypot(x - h.x, z - h.z);
      const f = age < 0 ? ease(-0.23, 0, age) : 1 - ease(0.02, 0.38, age);
      const ox = h.x + (x - h.x) * f,
        oz = h.z + (z - h.z) * f;
      if (id === "diana" || id === "arthur") {
        streak(
          (h.x + ox) * 0.5,
          (1.21 + y) * 0.5,
          (h.z + oz) * 0.5,
          dx * len,
          y - 1.21,
          dz * len,
          f * len,
          0.027,
          c,
          3.7,
        );
        if (id === "diana") halo(ox, y, oz, 0.48, c, f * 3);
      } else if (len > 1.65) {
        streak(
          ox,
          y + 0.42 * Math.sin(f * 3.14),
          oz,
          dx,
          0.26,
          dz,
          0.38,
          0.19,
          "#aeb7c1",
          1.2,
        );
        if (id === "thor") bolt(ox, y, oz, h.x, 1.4, h.z, age, c, 0.023 * f);
      }
    }
    if (
      age >= 0 &&
      age < 0.56 &&
      ["magneto", "john", "jean", "wanda", "sound", "jazz", "jonn"].includes(id)
    ) {
      const f = 1 - age / 0.56;
      for (let j = 0; j < 3; j++)
        halo(
          x,
          y + 0.32 * (j - 1),
          z,
          id === "jazz" || id === "sound" ? 0.39 + age * 2.7 : 0.53 + f * 0.28,
          c,
          f * 3.5,
          j === 1 ? age * 4 : undefined,
        );
      if (id === "john" || id === "magneto") {
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3 + age * 2.5;
          streak(
            x + 0.71 * Math.cos(a),
            y,
            z + 0.71 * Math.sin(a),
            0,
            1,
            0,
            1.7 * f,
            0.045,
            c,
            2,
          );
        }
      }
    }
    if (
      primary &&
      age >= 0 &&
      age < 0.35 &&
      ["flash", "kurt", "hank", "rogue", "panther"].includes(id)
    ) {
      for (const side of [-1, 1])
        bolt(
          x,
          y,
          z,
          h.x + side * dz,
          1.14 + side * 0.25,
          h.z - side * dx,
          age,
          c,
          0.026 * (1 - age / 0.35),
        );
    }
    if (primary && id === "cecil" && dt >= 0 && age < 0.28) {
      const f = 1 - ease(0.01, 0.28, age);
      halo(x, 0.09, z, 1.87, c, 2 * f);
      halo(x, 0.08, z, 0.15 + Math.abs(age) * 2.3, c, 3 * f);
      for (const v of [-1, 1]) {
        streak(x + v * 1.84, 0.09, z, 1, 0, 0, 0.74, 0.038, c, 3 * f);
        streak(x, 0.09, z + v * 1.84, 0, 0, 1, 0.74, 0.038, c, 3 * f);
      }
      if (age > -0.12) {
        streak(
          x,
          14,
          z,
          0,
          1,
          0,
          28,
          0.026 + f * ease(-0.12, 0.05, age) * 0.63,
          c,
          5,
        );
        puff(x, 0.43, z, 4.1 * f, f, c, 6);
      }
    } else if (melee(k)) {
      if (
        primary &&
        age > -0.23 &&
        age < 0.17 &&
        ["thula", "beast", "logan", "kurt", "panther"].includes(id)
      ) {
        const u = clamp((age + 0.23) / 0.4);
        const reach = Math.hypot(x - h.x, z - h.z);
        for (
          let j = 0;
          j < (id === "beast" || id === "logan" || id === "panther" ? 3 : 1);
          j++
        ) {
          for (let i = 0; i < 11; i++) {
            const q = u - i * 0.022;
            if (q < 0) continue;
            const angle = (q - 0.55) * 2.6;
            const vx = dx * Math.cos(angle) + dz * Math.sin(angle),
              vz = dz * Math.cos(angle) - dx * Math.sin(angle);
            streak(
              h.x + reach * vx,
              y + 0.7 - q * 1.2 + j * 0.112,
              h.z + reach * vz,
              vz,
              -0.46 / reach,
              -vx,
              reach * 0.065,
              0.047 * (1 - i / 11) * (1 - u),
              c,
              3,
            );
          }
        }
      }
    } else if (primary && dt >= 0 && age < 0.15) {
      const f =
        replay.frames[
          Math.min(replay.frames.length - 1, Math.round(h.launch * hz))
        ];
      const sy =
        spec.height * (["scott", "vision"].includes(id) ? 0.89 : 0.71) +
        spec.flight * f[h.from * stride + 8];
      const u = clamp(dt / Math.max(0.01, a.contact - a.release));
      const fade = 1 - ease(0.002, 0.15, age);
      const reach = Math.min(
        0.41 * spec.height,
        0.52 * Math.hypot(x - h.x, z - h.z),
      );
      for (const side of ["robot", "ironhide", "arcee"].includes(id)
        ? [-1, 1]
        : [0]) {
        const ox = h.x + dx * reach + dz * spec.height * 0.15 * side,
          oz = h.z + dz * reach - dx * spec.height * 0.15 * side;
        const vx = x - ox,
          vy = y - sy,
          vz = z - oz;
        const len = Math.hypot(vx, vy, vz);
        const tx = ox + vx * u,
          ty = sy + vy * u,
          tz = oz + vz * u;
        if (id === "storm") {
          if (u > 0.53) bolt(ox, sy, oz, tx, ty, tz, dt, c, 0.025 * fade);
          continue;
        }
        if (id === "steve") {
          for (let i = 0; i < 4; i++)
            halo(
              tx,
              ty + 0.35 * Math.sin(u * 3.14),
              tz,
              0.324 - i * 0.056,
              ["#e32834", "#ffffff", "#e32834", "#2559bc"][i],
              1.36,
              dt * 9,
            );
          continue;
        }
        if (id === "gambit") {
          p.position.set(tx, ty + 0.46 * Math.sin(u * 3.14), tz);
          p.scale.set(0.18, 0.026, 0.29);
          p.rotation.set(dt * 3, dt * 18, dt * 6);
          draw(crystals, c, 3.6);
        }
        if (id === "clint" || id === "ollie" || id === "bruce") {
          streak(tx, ty, tz, vx, vy, vz, 0.79, 0.029, "#32232c");
          streak(tx, ty, tz, vx, vy, vz, 0.19, 0.061, c, 3.3);
          continue;
        }
        if (id === "spidey") {
          streak(
            (tx + ox) / 2,
            (ty + sy) / 2,
            (tz + oz) / 2,
            vx,
            vy,
            vz,
            len * u,
            0.024,
            c,
            1.35,
          );
          if (age > 0)
            for (let j = 0; j < 6; j++)
              halo(x, y, z, 0.39 + j * 0.037, c, fade * 1.7, j * 1.04);
          continue;
        }
        if (id === "widow" || id === "scream")
          bolt(ox, sy, oz, tx, ty, tz, dt, c, 0.046 * fade);
        const tail = Math.min(
          u,
          ["tech", "scott", "vision", "shock", "mega", "tony"].includes(id)
            ? 1
            : id === "robot"
              ? 0.38
              : 0.23,
        );
        const m = u - tail * 0.5;
        streak(
          ox + vx * m,
          sy + vy * m,
          oz + vz * m,
          vx,
          vy,
          vz,
          tail * len,
          (id === "mega"
            ? 0.25
            : id === "tony" && h.attack! % 3 === 0
              ? 0.153
              : id === "tech" || id === "scott" || spec.height > 4
                ? 0.118
                : 0.054) * fade,
          c,
          3,
        );
        puff(ox, sy, oz, 0.67, fade * 0.8, c, 4);
        puff(tx, ty, tz, id === "eve" ? 1.5 : 0.74, fade * 0.82, c, 4);
        flash(tx, ty, tz, 10 * fade, 3, true, c);
        if (id === "eve") {
          p.position.set(tx, ty, tz);
          p.rotation.set(0, Math.atan2(dx, dz), dt * 6);
          p.scale.set(0.37 * fade, 0.37 * fade, 0.61 * fade);
          draw(crystals, c, 1.68);
          halo(tx, ty, tz, 0.49 * fade, c, 3, Math.atan2(dx, dz));
        }
      }
    }
    if (age < 0 || !a.landed || !primary) return;
    if (
      id === "cecil" ||
      id === "lucan" ||
      id === "conquest" ||
      (id === "nolan" && h.launch < 1.8)
    ) {
      const radius = id === "cecil" ? 3.75 : id === "lucan" ? 2.76 : 1.76;
      wave(x, z, age, radius);
      burst(x, 0.12, z, age, 12, soil, radius * 0.62);
      if (id === "cecil") {
        sparks(a, age, 31, 2);
        burst(x, 0.63, z, age, 12, "#58473d", 2.15, true);
        flash(x, 0.92, z, 132 * (1 - ease(0.09, 0.55, age)), 9, true, c);
      }
    }
    if (age < 0.3) {
      const f = 1 - ease(0.014, 0.3, age);
      if (!melee(k) || a.fatal || spec.impulse >= 1) {
        halo(x, y, z, 0.21 + age * 3.48, c, 2.8 * f, Math.atan2(dx, dz));
        sparks(a, age, 9, 1.2);
      }
      puff(x, y, z, (0.79 + a.strength) * f, 0.64, c, 3.1);
      flash(x, y, z, 12 * f, 2.9, true, c);
    }
  }
  let soil = "#eac195";
  function update(
    t: number,
    replay: Replay | undefined,
    units: Fighter[],
    biome: number,
  ) {
    soil = ["#dfa875", "#e9f3ff", "#a19263"][biome];
    blades.clear();
    for (const light of lights) light.intensity = 0;
    rings.count =
      crystals.count =
      plume.count =
      mark.count =
      trails.count =
      debris.count =
        0;
    if (!replay) return;
    const frame = replay.frames[Math.floor(t * hz)];
    const sheet = score(replay, units);
    for (const a of sheet.events) {
      const { hit: h, kind: k, x, y, z, dx, dz, primary, guarded, fatal } = a;
      if (h.launch > t + 0.95) break;
      const age = t - a.contact,
        dt = t - a.release;
      const victim = units[h.to].kind;
      const armor =
        profiles[victim].armor || [1, 3, 29, 33, 55].includes(victim);
      const mechanical =
        profiles[victim].machine || [33, 46, 47].includes(victim);
      if (age > 1.93 && !fatal) {
        if (
          a.landed &&
          !mechanical &&
          !guarded &&
          !h.ward &&
          a.strength > 0.5
        ) {
          const n = 0.065 + a.strength * 0.048;
          p.position.set(x + dx, 0.006, z + dz);
          p.rotation.set(0, Math.atan2(dx, dz), 0);
          p.scale.set(n, 0.01, n * 1.9);
          draw(mark, "#630c0a");
        }
        continue;
      }
      if (
        age >= 0 &&
        a.landed &&
        !guarded &&
        !h.ward &&
        !mechanical &&
        (fatal || age < 1.52) &&
        victim !== 16
      )
        spray(a, age);
      if (age > 1.93) continue;
      if (h.evade && age >= 0 && age < 0.32) {
        puff(
          x,
          y,
          z,
          1.7,
          0.51 * (1 - age / 0.32),
          hero(victim)?.tint ?? "#e6efff",
        );
        continue;
      }
      if (mechanical && a.landed && age >= 0 && age < 0.54) {
        sparks(a, age, 18, 1.4);
        burst(x, y, z, age, 9, "#474442", 1.33);
      }
      if (
        h.pin &&
        age >= 0 &&
        age < h.pin &&
        t < replay.deaths[h.to] &&
        !h.fatal
      ) {
        const j = h.to * stride,
          px = frame[j],
          pz = frame[j + 1],
          r = a.targetRadius + 0.11;
        const f = 1 - ease(h.pin * 0.59, h.pin, age);
        const c = hero(k)?.tint ?? "#ffcd55";
        for (let n = 0; n < 2; n++)
          halo(px, 0.21 + n * 0.16, pz, r * (1.04 + n * 0.065), c, f * 2.24);
        if (h.grounded) puff(px, 0.05, pz, 1.91, f * 0.41, soil);
      }
      if (primary) blades.sweep(sheet, a, t, units, replay);
      if (h.revived && age >= 0 && age < 1.08) {
        for (let j = 0; j < 3; j++)
          halo(
            x,
            0.12 + 2.34 * age + j * 0.23,
            z,
            0.84 - 0.46 * age,
            "#ffd852",
            4 * (1 - age / 1.08),
          );
        flash(x, y, z, 49 * (1 - age / 1.08), 4);
      } else if (h.ward && age >= 0 && age < 0.21) {
        const color =
          hero(units[h.to].kind)?.id === "eve" ? "#ff59c5" : "#ffcf66";
        halo(
          x,
          y,
          z,
          0.17 + age * 2.6,
          color,
          3 * (1 - age / 0.21),
          Math.atan2(dx, dz),
        );
      }
      if (hero(k)) powers(a, age, dt, replay);
      const bomb = k === 5 || k === 11,
        fire = k === 10,
        gun = k === 6 || k === 7 || k === 12;
      if (k === 14 && dt > -0.14 && dt < 0.38)
        burst(h.x, 0.53, h.z, dt + 0.14, 6, "#485060", 0.57, true);
      if (!hero(k) && primary && !melee(k) && dt >= 0 && age < 0.63) {
        const duration = Math.max(0.01, a.contact - a.release),
          u = clamp(dt / duration);
        const dist = Math.hypot(x - h.x, z - h.z);
        const reach = Math.min(
          dist * 0.79,
          k === 10
            ? 2.18
            : k === 5
              ? 2.47
              : k === 6
                ? 1.13
                : gun
                  ? 1.49
                  : k === 2
                    ? 0.62
                    : 0,
        );
        const ox = h.x + dx * reach,
          oz = h.z + dz * reach;
        const sy = fire
          ? 4.56 - 1.93 * frame[h.from * stride + 8]
          : k === 5
            ? 2.39
            : k === 11
              ? 3.13
              : 1.38;
        if ((gun || k === 5) && dt < 0.36) {
          const f = 1 - ease(0.019, k === 5 ? 0.18 : 0.091, dt),
            r = k === 5 ? 1.04 : 0.34;
          if (f > 0) {
            flash(ox, sy, oz, 55 * r * f, 4 + r);
            puff(ox, sy, oz, r * 2.91, f * 0.68, "#ff8308", 4);
            for (let i = 0; i < 6; i++) {
              const a = i * 2.39;
              streak(
                ox + 0.19 * dx,
                sy,
                oz + 0.19 * dz,
                dx + 0.6 * dz * Math.cos(a),
                Math.sin(a) * 0.5,
                dz - 0.6 * dx * Math.cos(a),
                r * f * 1.95,
                r * 0.083,
                "#ffd06b",
                6,
              );
            }
          }
          puff(
            ox + dx * dt,
            sy + dt,
            oz + dz * dt,
            r + dt * 2.4,
            0.45 * (1 - dt / 0.36),
            "#ccb69f",
          );
        }
        if (fire && age < 0.38) {
          const fade = 1 - ease(0, 0.38, age),
            start = clamp(age / 0.334);
          for (let i = 0; i < 38; i++) {
            const phase = fract(i * 0.618 + t * 1.86),
              q = start + phase * (u - start),
              angle = i * 2.4 + t * 11;
            const r = q * (0.12 + 0.24 * Math.sin(i * 35.1 + t * 8)),
              a = ox + (x - ox) * q,
              b = sy + (y - sy) * q,
              c = oz + (z - oz) * q;
            puff(
              a + dz * r * Math.sin(angle),
              b + r * Math.cos(angle),
              c - dx * r * Math.sin(angle),
              (0.41 + q * 1.31) * fade,
              0.81,
              i % 3 ? "#ff5103" : "#ffac16",
              2.7,
            );
            if (i % 2 === 0)
              puff(a, b, c, (0.24 + q * 0.52) * fade, 0.97, "#ffe887", 4.2);
            if (i % 3 === 0)
              streak(
                a + dz * r * 2,
                b + r * 2,
                c - dx * r * 2,
                dx,
                y - sy,
                dz,
                0.15,
                0.024,
                "#ffb52a",
                3,
              );
          }
          const q = (start + u) * 0.5;
          flash(
            ox + (x - ox) * q,
            sy + (y - sy) * q,
            oz + (z - oz) * q,
            59 * fade,
            7,
          );
        } else if (age < 0) {
          const arc = k === 11 ? 5.7 : k === 2 ? Math.min(2.5, dist * 0.13) : 0;
          const height = sy + (y - sy) * u + 4 * arc * u * (1 - u);
          const px = ox + u * (x - ox),
            pz = oz + u * (z - oz);
          if (k === 11) {
            p.position.set(px, height, pz);
            p.rotation.set(u * 8, u * 6, u * 7);
            p.scale.set(0.84, 0.72, 0.84);
            draw(debris, "#493e32");
            puff(px, 0.012, pz, 0.95, 0.48, "#342515");
          } else {
            const arrow = k === 2;
            streak(
              px,
              height,
              pz,
              x - ox,
              y - sy + 4 * arc * (1 - 2 * u),
              z - oz,
              arrow ? 0.88 : Math.min(2.9, dist * 0.49),
              arrow ? 0.032 : k === 5 ? 0.115 : 0.027,
              arrow ? "#703923" : "#ffb83c",
              arrow ? 1 : 6,
            );
            if (!arrow)
              puff(px, height, pz, k === 5 ? 0.53 : 0.19, 0.87, "#ffad26", 3);
          }
        }
      }
      if (age < 0 || !a.landed) continue;

      if ((bomb || fire) && primary) {
        const scale = fire ? 0.79 : k === 11 ? 1.18 : 1;
        if (age < 0.68) {
          const glow = 1 - ease(0.033, 0.67, age);
          flash(x, y + 0.38, z, scale * glow * 129, 8);
          for (let i = 0; i < 12; i++) {
            const theta = i * 5.88,
              r = (0.18 + 0.77 * age) * scale;
            puff(
              x + r * Math.sin(theta),
              y + age * (1.3 + i * 0.16) + r * Math.sin(i * 14),
              z + r * Math.cos(theta),
              scale * (1.05 + age * 2.81),
              glow,
              i % 3 ? "#ff5511" : "#ffb506",
              1 + glow * 2.1,
            );
          }
          puff(
            x,
            y,
            z,
            2.85 * scale,
            1 - ease(0.036, 0.248, age),
            "#fff09b",
            7,
          );
        }
        sparks(a, age, 34, 1.91);
        wave(x, z, age, scale * 3.37);
        burst(x, y, z, age, 14, "#4f3626", 1.85);
        if (age > 0.18)
          burst(x, y + 0.44, z, age - 0.18, 11, "#514843", 1.78, true);
      } else if (!fire && !bomb) {
        if (
          age < 0.42 &&
          (armor || guarded || [0, 1, 13, 14, 15].includes(k))
        ) {
          sparks(a, age, guarded ? 21 : armor ? 11 : 5, guarded ? 1.14 : 0.83);
          const flashStrength = 1 - ease(0.012, 0.129, age);
          puff(
            x,
            y,
            z,
            (guarded ? 1.4 : 0.76) * flashStrength,
            0.72,
            "#ffd071",
            3.7,
          );
          flash(x, y, z, flashStrength * (guarded ? 11 : 5), 2.1, false);
        }
        if (primary && [4, 3, 8, 16].includes(k)) {
          wave(x, z, age, k === 4 ? 2.54 : 1.16);
          if (k === 4) burst(x, 0.06, z, age, 14, "#846349", 1.055);
        }
      }
      if (
        !guarded &&
        !h.ward &&
        !mechanical &&
        ![5, 11, 16, 29, 33].includes(units[h.to].kind) &&
        age < 0.55
      ) {
        const r = fatal ? 1.32 : 0.72;
        burst(
          x + dx * age * 1.57,
          y,
          z + dz * age * 1.57,
          age,
          fatal ? 15 : 8,
          "#740904",
          r,
        );
        puff(
          x + 0.52 * dx,
          y + 0.17,
          z + 0.52 * dz,
          age * 3.2,
          0.43 * (1 - age / 0.55),
          "#7a150d",
        );
      }
    }
    blades.commit();
    replay.deaths.forEach((death, i) => {
      const age = t - death;
      if (age < 0) {
        const walk = frame[i * stride + 3];
        const spec = hero(units[i].kind);
        if (spec && walk > 0) {
          const j = i * stride;
          const prev = replay.frames[Math.max(0, Math.floor((t - 0.16) * hz))];
          const x = frame[j],
            z = frame[j + 1],
            vx = x - prev[j],
            vz = z - prev[j + 1];
          const d = Math.hypot(vx, vz);
          if (
            (spec.id === "cecil" || spec.id === "dark" || spec.id === "kurt") &&
            d > 2
          ) {
            for (const s of [0, 1]) {
              const px = x - vx * s,
                pz = z - vz * s;
              puff(px, 1, pz, 2.76, 0.8, s ? "#201934" : spec.tint);
              halo(px, 1, pz, 0.99, spec.tint, 2, Math.atan2(vx, vz));
            }
          }
          if (spec.id === "flash" && d > 0.37) {
            for (let n = 0; n < 3; n++)
              bolt(
                x,
                0.47 + n * 0.33,
                z,
                prev[j],
                0.37 + n * 0.36,
                prev[j + 1],
                t + n,
                spec.tint,
                0.031,
              );
          }
          if (spec.flight && frame[j + 8] > 0.29 && d > 0.52) {
            const y = spec.height * 0.66 + spec.flight * frame[j + 8],
              vy = spec.flight * (frame[j + 8] - prev[j + 8]);
            for (const side of [-0.22, 0.22]) {
              streak(
                x - vx * 0.71 + (side * vz) / d,
                y - vy * 0.71,
                z - vz * 0.71 - (side * vx) / d,
                vx,
                vy,
                vz,
                d * 0.91,
                0.022,
                spec.tint,
                1.94,
              );
            }
            return;
          }
        }
        if (walk > 0 && frame[i * stride + 4] < t - 0.28) {
          const k = units[i].kind,
            prev = replay.frames[Math.max(0, Math.floor((t - 0.19) * hz))];
          if (k !== 10 && walk > prev[i * stride + 3] + 0.018)
            puff(
              prev[i * stride],
              0.16,
              prev[i * stride + 1],
              k === 5 || k === 3 ? 1.37 : 0.64,
              0.27,
              soil,
            );
        }
        return;
      }
      const x = frame[i * stride],
        z = frame[i * stride + 1];
      const machine =
        profiles[units[i].kind].machine || [33, 46, 47].includes(units[i].kind);
      for (let j = 0; j < 12; j++) {
        const a = i * 34.89 + j * 36.018,
          r = j * 0.067;
        p.position.set(x + r * Math.sin(a), 0.008, z + r * Math.cos(a));
        const r0 =
          (machine ? 1.91 : 1.48) *
          (0.036 + 0.357 * Math.exp(-j * 0.31)) *
          Math.min(1, age * 3);
        p.scale.set(r0 * (0.81 + Math.abs(Math.sin(a))), r0, r0 * 0.72);
        p.rotation.set(0, a, 0);
        draw(mark, machine ? "#312520" : "#5f1712");
      }
      // Pooling at the actual ragdoll endpoints, including broken parts.
      const rag = replay.ragdolls[i];
      if (rag && age > 0.18) {
        const offset = 28 * Math.min(Math.floor(age * 30), rag.length / 28 - 1);
        const a = frame[i * stride + 2],
          h =
            hero(units[i].kind)?.height ?? (units[i].kind === 4 ? 3.58 : 1.85);
        for (let n = 0; n < 7; n++) {
          const j = offset + n * 4;
          if ((n > 1 && !rag[j + 3]) || rag[j + 1] > 0.126) continue;
          const xx = x + h * (rag[j] * Math.cos(a) + rag[j + 2] * Math.sin(a)),
            zz = z + h * (rag[j + 2] * Math.cos(a) - rag[j] * Math.sin(a));
          const size =
            Math.min(1.32, h * 0.44) *
            (0.29 + n * 0.025) *
            ease(0.18, 1.87, age);
          p.position.set(xx, 0.013, zz);
          p.rotation.set(0, a + n, 0);
          p.scale.set(size, 1, size * 1.46);
          draw(mark, machine ? "#1f2227" : "#540504");
        }
      }
      if (machine && age < 6)
        flash(x, 1, z, (1 - age / 6) * (17 + 7 * Math.sin(age * 12)), 5);
      if (machine && age < 6)
        for (let j = 0; j < 8; j++) {
          const y = (age * 2 + j * 0.45) % 3.6;
          puff(
            x + Math.sin(j * 19 + y) * 0.49,
            y + 0.59,
            z + Math.cos(j * 13 + y) * 0.56,
            1.15 + y * 0.47,
            (1 - y / 3.6) * 0.76,
            y < 1 ? "#ff7311" : "#373436",
            y < 1 ? 2.3 : 1,
          );
        }
      if (age > 2.1) return;
      burst(
        x,
        1,
        z,
        age,
        machine ? 28 : 14,
        machine ? "#ff8c14" : "#981e17",
        machine ? 3.56 : 1.85,
      );
      if (machine) burst(x, 1, z, age, 18, "#454240", 2.62, true);
      burst(x, 0.09, z, age, 7, soil, 0.92, true);
    });
    for (const m of [debris, trails, plume, mark, rings, crystals]) {
      if (m.count > 0)
        for (const a of [m.instanceMatrix, m.instanceColor!]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, m.count * a.itemSize);
          a.needsUpdate = true;
        }
    }
  }
  return update;
}
