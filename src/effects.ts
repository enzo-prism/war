import * as T from "three";
import { type Replay, type Fighter, hz, stride } from "./battle.ts";
const Y = new T.Vector3(0, 1, 0);
export function effects(scene: T.Scene) {
  const debris = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.5),
    new T.MeshBasicMaterial(),
    4800,
  );
  const trails = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 5),
    new T.MeshBasicMaterial(),
    800,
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
    fragmentShader: `varying vec2 coord; varying vec3 tint; varying float opacity;
  void main(){
   float wave=.04*sin(coord.x*21.+sin(coord.y*21.))+.04*cos(coord.y*35.);
   float d=max(0.,length(coord)+wave);
   gl_FragColor=vec4(tint*(1.4-.69*d),opacity*(1.-smoothstep(.09,1.,d)));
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
    1800,
  );
  const p = new T.Object3D(),
    color = new T.Color(),
    dir = new T.Vector3();
  for (const m of [debris, trails, plume, mark]) {
    m.setColorAt(0, new T.Color());
    m.frustumCulled = false;
    scene.add(m);
  }
  function draw(mesh: T.InstancedMesh, c: string) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    p.updateMatrix();
    mesh.setMatrixAt(mesh.count, p.matrix);
    mesh.setColorAt(mesh.count++, color.set(c));
  }
  function puff(
    x: number,
    y: number,
    z: number,
    size: number,
    opacity: number,
    c: string,
  ) {
    p.rotation.set(0, 0, 0);
    p.position.set(x, y, z);
    p.scale.set(size, opacity, 1);
    draw(plume, c);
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
        : force * 0.132 * r * (1 - progress);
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
      p.scale.set(s, s * (smoke ? 1 : 2.44), s);
      draw(debris, c);
    }
  }
  function update(t: number, replay: Replay | undefined, units: Fighter[]) {
    plume.count = mark.count = trails.count = debris.count = 0;
    if (!replay) return;
    const frame = replay.frames[Math.floor(t * hz)];
    for (const h of replay.hits) {
      if (h.launch > t) break;
      const kind = units[h.from].kind,
        age = t - h.time;
      if (age > 1.56 || h.time > replay.deaths[h.to] + 1 / hz) continue;
      const x = frame[h.to * stride],
        z = frame[h.to * stride + 1];
      const y =
        units[h.to].kind === 10
          ? 4.65 - 2.19 * frame[h.to * stride + 8]
          : units[h.to].kind === 9
            ? 0.71
            : 1.14;
      const bomb = kind === 5 || kind === 11,
        flame = kind === 10;
      if (age < 0) {
        const u = (t - h.launch) / (h.time - h.launch);
        if (kind === 14)
          burst(h.x, 0.4, h.z, t - h.launch, 7, "#404353", 0.71, true);
        if (![2, 5, 6, 7, 10, 11, 12].includes(kind)) continue;
        const arc = kind === 11 ? 6 : kind === 2 ? 2 : 0;
        const sy =
          kind === 10
            ? 5.01 - 2.19 * frame[h.from * stride + 8]
            : kind === 5
              ? 2.38
              : kind === 11
                ? 2.8
                : 1.39;
        const height = sy + (y - sy) * u + 4 * arc * u * (1 - u);
        p.position.set(h.x + u * (x - h.x), height, h.z + u * (z - h.z));
        if (flame) {
          for (let j = 0; j <= 14; j++) {
            const origin = Math.min(
              0.86,
              2.22 / Math.max(1, Math.hypot(x - h.x, z - h.z)),
            );
            const v = origin + ((1 - origin) * u * j) / 14;
            puff(
              h.x + v * (x - h.x),
              sy + ((u * j) / 14) * (y - sy) + 0.13 * Math.sin(j * 4 + t * 18),
              h.z + v * (z - h.z),
              0.54 + v,
              0.93,
              j % 3 ? "#ff5d03" : "#ffcf32",
            );
          }
        } else if (bomb) {
          p.rotation.set(u * 3, u * 5, u * 6);
          p.scale.setScalar(kind === 5 ? 0.269 : 0.82);
          draw(debris, kind === 5 ? "#ffbc39" : "#403c36");
        } else {
          dir.set(x - h.x, y - sy + 4 * arc * (1 - 2 * u), z - h.z);
          const s = kind === 2 ? 0.047 : 0.038;
          p.scale.set(
            s,
            kind === 2 ? 0.93 : Math.min(dir.length() * 0.48, 3.9),
            s,
          );
          p.quaternion.setFromUnitVectors(Y, dir.normalize());
          draw(trails, kind === 2 ? "#703522" : "#ffe269");
        }
      } else if (bomb || flame) {
        if (age < 0.42) {
          puff(x, y, z, 3.6 + age * 4, (1 - age / 0.42) * 0.9, "#ff6608");
          puff(x, y, z, 2 + age * 3, 1 - age / 0.42, "#fff093");
        }
        burst(x, y, z, age, 15, "#ff5517", 2.61);
        burst(x, y, z, age, 12, "#ffde4c", 1.78);
        if (age > 0.1) burst(x, y, z, age - 0.1, 6, "#675f5a", 1.34, true);
      } else {
        burst(x, y, z, age, 6, "#ffdc70", 0.893);
        if (![5, 11].includes(units[h.to].kind))
          burst(x, y, z, age, 6, "#8d110d", 1.12);
      }
    }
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
              "#c3a287",
            );
        }
        return;
      }
      const x = frame[i * stride],
        z = frame[i * stride + 1];
      const machine = [5, 11].includes(units[i].kind);
      for (let j = 0; j < 7; j++) {
        const a = i * 34.89 + j * 36.018,
          r = j * 0.117;
        p.position.set(x + r * Math.sin(a), 0.008, z + r * Math.cos(a));
        p.scale.setScalar(
          (machine ? 2 : 1) *
            (j === 0 ? 0.56 : 0.145 * Math.abs(Math.sin(a))) *
            Math.min(1, age * 2),
        );
        p.rotation.set(0, 0, 0);
        draw(mark, machine ? "#312520" : "#5f1712");
      }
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
      burst(x, 0.09, z, age, 7, "#bf986b", 0.92, true);
    });
    for (const m of [debris, trails, plume, mark]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  return update;
}
