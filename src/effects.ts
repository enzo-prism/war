import { score, clamp, ease, melee, type Strike } from "./motion";
import { ribbons } from "./ribbons";
const fract = (v: number) => v - Math.floor(v);
import * as T from "three";
import { type Replay, type Fighter, hz, stride } from "./battle.ts";
const Y = new T.Vector3(0, 1, 0);
export function effects(scene: T.Scene) {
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
    2500,
  );
  const p = new T.Object3D(),
    color = new T.Color(),
    dir = new T.Vector3();
  for (const m of [debris, trails, plume, mark]) {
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
  ) {
    const l = lights.reduce((a, b) => (a.intensity < b.intensity ? a : b));
    if (l.intensity >= power) return;
    l.color.set(warm ? 0xff9c39 : 0xffdeaa);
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
    plume.count = mark.count = trails.count = debris.count = 0;
    if (!replay) return;
    const frame = replay.frames[Math.floor(t * hz)];
    const sheet = score(replay, units);
    for (const a of sheet.events) {
      const { hit: h, kind: k, x, y, z, dx, dz, primary, guarded, fatal } = a;
      if (h.launch > t + 0.95) break;
      const age = t - a.contact,
        dt = t - a.release;
      if (age > 1.93) continue;
      if (primary) blades.sweep(sheet, a, t, units, replay);
      const bomb = k === 5 || k === 11,
        fire = k === 10,
        gun = k === 6 || k === 7 || k === 12;
      if (k === 14 && dt > -0.14 && dt < 0.38)
        burst(h.x, 0.53, h.z, dt + 0.14, 6, "#485060", 0.57, true);
      if (primary && !melee(k) && dt >= 0 && age < 0.63) {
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
      const armor = [0, 1, 3, 5, 15].includes(units[h.to].kind);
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
      if (!guarded && ![5, 11, 16].includes(units[h.to].kind) && age < 0.55) {
        const r = fatal ? 0.87 : 0.48;
        burst(
          x + dx * age * 1.57,
          y,
          z + dz * age * 1.57,
          age,
          fatal ? 9 : 5,
          "#740904",
          r,
        );
        puff(
          x + 0.52 * dx,
          y + 0.17,
          z + 0.52 * dz,
          age * 2.4,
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
      const machine = [5, 11].includes(units[i].kind);
      for (let j = 0; j < 12; j++) {
        const a = i * 34.89 + j * 36.018,
          r = j * 0.067;
        p.position.set(x + r * Math.sin(a), 0.008, z + r * Math.cos(a));
        const r0 =
          (machine ? 1.91 : 1) *
          (0.036 + 0.357 * Math.exp(-j * 0.31)) *
          Math.min(1, age * 3);
        p.scale.set(r0 * (0.81 + Math.abs(Math.sin(a))), r0, r0 * 0.72);
        p.rotation.set(0, a, 0);
        draw(mark, machine ? "#312520" : "#5f1712");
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
    for (const m of [debris, trails, plume, mark]) {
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
