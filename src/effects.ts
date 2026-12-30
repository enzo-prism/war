import { watchEntry, activation } from "./omnitrix";
import { finishes } from "./finish";
import { finishTrails } from "./finishTrails";
import { poseSize, physicsHz } from "./physics";
import { ground } from "./ground";
import { signature } from "./powers";
import { profiles } from "./affinity";
import { hero } from "./cast";
import { score, clamp, ease, melee, type Strike } from "./motion";
import { ribbons } from "./ribbons";
import type { player } from "./continuity";
const fract = (v: number) => v - Math.floor(v);
import * as T from "three";
import { type Replay, type Fighter, hz, stride, types } from "./battle.ts";
const Y = new T.Vector3(0, 1, 0);
export function effects(scene: T.Scene, camera: T.Camera) {
  const arcs = finishTrails(scene);
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 6, 4),
    new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.04 }),
    4400,
  );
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
    vertexShader: `varying vec2 coord;varying vec3 tint;varying float opacity;varying float phase;
  void main(){
   coord=uv*2.-1.;tint=instanceColor;opacity=instanceMatrix[1][1];
   phase=instanceMatrix[2][2];
   vec4 center=modelViewMatrix*instanceMatrix[3];
   // Fade near-camera dust sheets that would cover a whole duel at once.
   float broad=smoothstep(1.2,3.2,instanceMatrix[0][0]);
   opacity*=mix(1.,smoothstep(.55,6.5,-center.z),broad);
   center.xy+=position.xy*instanceMatrix[0][0];
   gl_Position=projectionMatrix*center;
  }`,
    fragmentShader: `
    float hash(vec2 p){ vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z); }
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    varying vec2 coord; varying vec3 tint; varying float opacity; varying float phase;
  void main(){
   float radius=dot(coord,coord);
   if(radius>1.)discard;
   vec2 drift=vec2(.27,-.91)*phase;
   float roll=noise(coord*3.2+drift);
   vec2 curl=coord+vec2(-coord.y,coord.x)*(.09+.31*roll);
   float billow=noise(curl*7.+drift*1.31);
   float grit=noise(curl*19.+drift*2.17);
   float wave=.36*roll+.23*billow+.13*grit-.32;
   float d=max(0.,sqrt(radius)+wave);
   float rim=smoothstep(.41,.82,d)*(.56+.33*coord.y);
   float light=1.29-.71*d+.43*rim+.25*(billow-.5)+.18*coord.y;
   gl_FragColor=vec4(tint*light,opacity*(1.-smoothstep(.09,1.,d))*(1.-smoothstep(.69,1.,radius)));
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
  for (const m of [drops, debris, trails, plume, mark, rings, crystals]) {
    m.setColorAt(0, new T.Color());
    m.frustumCulled = false;
    scene.add(m);
  }
  let currentReplay: Replay | undefined,
    currentTime = 0;
  function draw(mesh: T.InstancedMesh, c: string, heat = 1) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    const baseY = p.position.y;
    if (mesh === mark)
      p.position.y +=
        ground(currentReplay, currentTime, p.position.x, p.position.z) + 0.016;
    p.updateMatrix();
    p.position.y = baseY;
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
    phase = 1,
  ) {
    p.rotation.set(0, 0, 0);
    p.position.set(x, y, z);
    p.scale.set(size, opacity, phase);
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
          1,
          r * 17.3 + progress * 1.56,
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
    // Keep the face readable when the camera sits inside a burst.
    const range = Math.hypot(
      camera.position.x - x,
      camera.position.y - y,
      camera.position.z - z,
    );
    power *= 0.17 + 0.83 * T.MathUtils.smoothstep(range, 1.5, 6);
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
      const thrust = a.hit.technique === "strike" ? 0.72 : -0.21;
      const sx = travel * (Math.cos(theta) + dx * thrust),
        sy = travel * Math.sin(i * 41 + x) * 0.8,
        sz = travel * (Math.sin(theta) + dz * thrust);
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
  // Shape each ability around the struck body and the actual line of fire.
  // Reuse the pooled meshes, including for the pre-impact beats.
  function accent(
    a: Strike,
    age: number,
    frame: Float32Array,
    tint: string,
    mechanical: boolean,
  ) {
    const { kind: k, hit: h, x, y, z, dx, dz } = a;
    const { cue, impact } = finishes[h.finish!];
    if (!cue || age < -0.45 || age > 0.63) return;
    const load = ease(-0.45, -0.035, age),
      release = ease(0.005, 0.39, age),
      span = load * (1 - release),
      flashBeat = ease(-0.095, 0, age) * (1 - ease(0.025, 0.21, age));
    const r = Math.min(1.65, a.targetRadius + 0.21),
      j = h.to * stride;
    const cx = frame[j],
      cz = frame[j + 1],
      cy = y - (h.liftAtDeath ?? 0) * (1 - load);
    const line = (
      u: number,
      v: number,
      w: number,
      U: number,
      V: number,
      W: number,
      d: number,
      c = tint,
      heat = 2.6,
    ) => {
      if (d > 0.001)
        streak(
          (u + U) * 0.5,
          (v + V) * 0.5,
          (w + W) * 0.5,
          U - u,
          V - v,
          W - w,
          Math.hypot(U - u, V - v, W - w),
          d,
          c,
          heat,
        );
    };
    const hand = h.hand ?? 1;
    const color = hero(k)?.tint ?? "#ffc774";
    switch (cue) {
      case "tether":
      case "web": {
        const web = cue === "web",
          gold = k === 69,
          hue = web
            ? "#e7eeff"
            : gold
              ? "#ffc03d"
              : k === 23
                ? "#c6a28e"
                : "#949eaa";
        const i = h.from * stride,
          source = hero(k);
        const sy =
          (source?.height ?? 1.85) * 0.69 +
          (source?.flight ?? 0) * frame[i + 8] +
          frame[i + 9];
        const angle = age * 3,
          radius = r * (1.19 - 0.54 * load + release * 0.6);
        const n = web ? 36 : 24;
        for (let b = 0; b < n; b++) {
          const q = b / n,
            theta = angle + q * Math.PI * (web ? 6 : 4),
            end = theta + Math.PI / 6;
          const hi = cy + (q - 0.5) * (web ? 1.12 : 0.52);
          line(
            cx + Math.cos(theta) * radius,
            hi,
            cz + Math.sin(theta) * radius,
            cx + Math.cos(end) * radius,
            hi + 0.028,
            cz + Math.sin(end) * radius,
            (web ? 0.019 : 0.032) * span,
            hue,
            gold ? 3.1 : 1.5,
          );
        }
        if (age < 0.04 && (currentReplay?.deaths[h.from] ?? 0) > currentTime) {
          const sx = frame[i],
            sz = frame[i + 1];
          line(
            sx,
            sy,
            sz,
            cx + radius * Math.cos(angle),
            cy,
            cz + radius * Math.sin(angle),
            0.029 * span,
            hue,
          );
          if (web)
            line(
              sx + 0.19 * dz,
              sy - 0.14,
              sz - 0.19 * dx,
              cx - radius * Math.cos(angle),
              cy + 0.41,
              cz - radius * Math.sin(angle),
              0.017 * span,
              hue,
            );
        }
        break;
      }
      case "prism":
      case "cage":
      case "metal":
      case "mind":
      case "force": {
        const cage = cue === "cage",
          m = cue === "metal";
        const c = m ? "#a29192" : tint,
          count = cage ? 6 : 9;
        for (let i = 0; i < count; i++) {
          const q = (i * Math.PI * 2) / count + age * (m ? 7 : 1.28),
            radius = r * (1.91 - 1.23 * load + release * 1.97),
            u = cx + Math.sin(q) * radius,
            w = cz + Math.cos(q) * radius;
          const len = (0.37 + load * 0.54) * (1 - release * 0.67);
          if (cage) {
            line(u, cy - len, w, u, cy + len, w, 0.034 * span, c);
            for (const s of [-1, 1])
              line(
                u,
                cy + len * s,
                w,
                cx + Math.sin(q + Math.PI / 3) * radius,
                cy + len * s,
                cz + Math.cos(q + Math.PI / 3) * radius,
                0.022 * span,
                c,
              );
          } else if (cue === "force") {
            p.position.set(u, 0.06 + span * (0.32 + 0.26 * Math.sin(q * 4)), w);
            p.rotation.set(q, q + age * 9, q * 0.71);
            p.scale.setScalar(0.125 * span);
            draw(debris, soil);
          } else if (cue === "mind") {
            if (i < 3)
              halo(
                x,
                y + 0.12 * i,
                z,
                (0.12 + i * 0.18 + release * 0.9) * load,
                c,
                span * 1.33,
                i === 1 ? Math.atan2(dx, dz) : undefined,
              );
          } else {
            p.position.set(u, cy + Math.sin(3 * q) * 0.54, w);
            p.rotation.set(q * 0.51 + age * 5, q, 1.07 + q);
            p.scale.set(0.069 * span, 0.43 * span, 0.092 * span);
            draw(m ? debris : crystals, c, m ? 1.13 : 2.2);
          }
        }
        break;
      }
      case "storm":
      case "arc":
      case "speed": {
        if (age < -0.19 || age > 0.26) break;
        for (let i = 0; i < 3; i++) {
          const q = i * 2.094 + age * 9;
          const high = cue === "storm";
          const d = cue === "speed" ? 2.61 : high ? 0.87 : 1.03;
          bolt(
            x + d * Math.cos(q),
            high ? y + 4 : y + Math.sin(q) * 0.61,
            z + d * Math.sin(q),
            x,
            y,
            z,
            age + i,
            tint,
            (high ? 0.054 : 0.024) * span,
          );
        }
        break;
      }
      case "frost":
      case "flame":
      case "cyclone": {
        for (let i = 0; i < 24; i++) {
          const u = i / 24,
            theta = u * 16 + age * 8;
          const rad = (0.22 + u) * r * (1.37 - 0.62 * span + release);
          const vx = cx + rad * Math.sin(theta),
            vy = Math.max(0.1, cy - 1.1 + u * 2.24),
            vz = cz + rad * Math.cos(theta);
          if (cue === "frost") {
            p.position.set(vx, vy * load, vz);
            p.rotation.set(
              0.39 * Math.sin(theta),
              theta,
              0.48 * Math.cos(theta),
            );
            p.scale.set(0.047 * span, 0.36 * span, 0.066 * span);
            draw(crystals, "#9bebff", 1.8);
          } else if (cue === "cyclone")
            streak(
              vx,
              vy,
              vz,
              Math.cos(theta),
              0.26,
              -Math.sin(theta),
              0.53 * span,
              0.018 * span,
              tint,
              1.77,
            );
          else
            puff(
              vx,
              vy + release * 0.78,
              vz,
              0.29 * span,
              0.47 * span,
              i % 3 ? "#ff7226" : "#ffcd62",
              2,
              theta,
            );
        }
        break;
      }
      case "smoke":
      case "blink": {
        const puffTime = age + 0.34;
        if (puffTime < 0) break;
        for (let i = 0; i < 11; i++) {
          const q = i * 2.4,
            spread = 0.37 + puffTime;
          puff(
            cx + Math.cos(q) * spread,
            0.23 + (0.46 + 0.24 * Math.sin(q)) * puffTime,
            cz + Math.sin(q) * spread,
            0.33 + spread,
            0.72 * (1 - release),
            cue === "blink" ? "#51206d" : "#39353e",
            1,
            q + age * 3,
          );
        }
        break;
      }
      case "cards":
      case "volley":
      case "twin":
      case "arrow":
      case "tracer":
      case "beam":
      case "powder":
      case "orbit":
      case "shell": {
        const count =
          cue === "cards" ? 5 : cue === "volley" ? 3 : cue === "twin" ? 2 : 1;
        const near = Math.min(2.78, Math.hypot(x - h.x, z - h.z));
        if (age < Math.max(-0.26, a.release - a.contact - 0.07) && !melee(k))
          break;
        for (let i = 0; i < count; i++) {
          const lane = i - (count - 1) / 2,
            q = age + 0.031 * (count - 1 - i);
          const u = clamp(-q / 0.23),
            v = clamp((q + 0.24) / 0.07) * (1 - ease(0, 0.106, q));
          if (!v) continue;
          const d = cue === "orbit" ? 0 : near * u;
          const sx = x - dx * d + dz * lane * (0.14 + u * 0.71),
            sz = z - dz * d - dx * lane * (0.14 + u * 0.71);
          const sy =
            y + (cue === "orbit" ? 6 * u : Math.sin(Math.PI * u) * 0.13 * lane);
          if (cue === "cards") {
            p.position.set(sx, sy, sz);
            p.rotation.set(1.17, q * 17 + i, q * 12);
            p.scale.set(0.18 * v, 0.27 * v, 0.025 * v);
            draw(debris, "#ff45aa", 2.63);
          }
          const length = cue === "arrow" ? 0.68 : 0.38;
          if (cue === "beam" || cue === "orbit")
            line(sx, sy, sz, x, y, z, 0.064 * v, color, 3.88);
          else
            line(
              sx,
              sy,
              sz,
              sx - dx * length,
              sy,
              sz - dz * length,
              0.025 * v,
              cue === "arrow" ? "#ccb899" : color,
              1.96,
            );
        }
        break;
      }
      case "drain": {
        for (let i = 0; i < 13; i++) {
          const u = fract(i * 0.137 + age * 2.6),
            theta = i * 2.4;
          const lift = Math.sin(theta) * 0.39 * (1 - u);
          streak(
            x - dx * u * 0.56 + dz * lift,
            y + lift,
            z - dz * u * 0.56 - dx * lift,
            -dx,
            -lift,
            -dz,
            0.14 * span,
            0.032 * span,
            tint,
            2.64,
          );
        }
        break;
      }
      case "sonic":
      case "disc": {
        for (let i = 0; i < 4; i++) {
          const q = age + 0.145 - 0.041 * i;
          if (q < 0 || q > 0.31) continue;
          halo(
            x + dx * (q * 3 - 0.49),
            y,
            z + dz * (q * 3 - 0.49),
            (0.06 + q * 3.7) * (cue === "disc" ? 0.54 : 1),
            color,
            1.37 * (1 - q / 0.31),
            Math.atan2(dx, dz),
          );
        }
        break;
      }
      case "quake":
      case "stone":
      case "drop": {
        if (age >= 0) {
          wave(cx, cz, age, 2.7);
          for (let i = 0; i < 9; i++) {
            const q = i * 2.4,
              out = 1.21 * ease(0, 0.19, age);
            line(
              cx + Math.sin(q) * 0.17,
              0.033,
              cz + Math.cos(q) * 0.17,
              cx + Math.sin(q) * out,
              0.034,
              cz + Math.cos(q) * out,
              0.045 * (1 - release),
              "#362825",
              0.8,
            );
          }
        }
        break;
      }
      case "check":
      case "flurry":
      case "clamp":
      case "ram":
      case "drive":
      case "knee":
      case "kick":
      case "bite":
      case "blade":
      case "cross":
      case "claw":
      case "spear":
      case "sweep": {
        if (cue === "flurry" || cue === "check") {
          for (const delay of [0.285, 0.162]) {
            const dt = age + delay;
            if (dt > 0 && dt < 0.09)
              halo(
                x,
                cy - 0.22,
                z,
                0.08 + dt * 1.98,
                "#ffdbac",
                1.18 * (1 - dt / 0.09),
                Math.atan2(dx, dz),
              );
          }
        }
        if (age < 0 || !flashBeat) break;
        // A narrow fan in the actual direction of the moving edge.
        const lean =
          impact === "launch" ? 1.4 : impact === "slam" ? -0.72 : 0.23;
        const sweep = cue === "blade" || cue === "cross" || cue === "claw";
        for (let i = 0; i < 9; i++) {
          const q = i * 2.4;
          const lateral = (sweep ? hand * 1.4 : 0) + Math.sin(q);
          const u = dx + dz * lateral,
            v = lean + 0.64 * Math.cos(q),
            w = dz - dx * lateral;
          const d = 0.08 + age * (1.7 + i * 0.27);
          streak(
            x + d * u,
            cy + d * v,
            z + d * w,
            u,
            v,
            w,
            0.14 * flashBeat,
            0.016 * flashBeat,
            mechanical ? "#ffb747" : "#811b21",
            mechanical ? 2.7 : 0.86,
          );
        }
      }
    }
  }

  function execute(
    a: Strike,
    age: number,
    mechanical: boolean,
    frame: Float32Array,
  ) {
    const { hit: h, kind: k, x, y, z, dx, dz } = a;
    const { impact, path } = finishes[h.finish!];
    const tint = hero(k)?.tint ?? (mechanical ? "#ffc473" : "#ffedc3");
    const side = h.hand ?? 1;
    const force =
      impact === "slam" || impact === "smash" || impact === "launch";
    const magic = impact === "void" || impact === "shock" || impact === "frost";
    const raw =
      !mechanical &&
      impact !== "burn" &&
      impact !== "frost" &&
      impact !== "void";
    const f = frame[h.to * stride],
      g = frame[h.to * stride + 1];
    arcs.emit(a, age);
    accent(a, age, frame, tint, mechanical);
    if (age < 0) {
      const pre = ease(-0.45, -0.055, age);
      if (
        impact === "void" ||
        impact === "shock" ||
        h.finish === "web" ||
        h.finish === "whip"
      ) {
        for (let i = 0; i < 3; i++) {
          const angle = age * 11 + 2.094 * i;
          const r = (0.73 + a.targetRadius) * (1 - 0.73 * pre);
          const px = f + Math.cos(angle) * r,
            pz = g + Math.sin(angle) * r,
            py = y + 0.46 * Math.sin(angle * 2);
          if (impact === "shock" && age > -0.19)
            bolt(px, py, pz, x, y, z, age + i, tint, 0.018);
          else
            streak(
              px,
              py,
              pz,
              -Math.sin(angle),
              0.39,
              Math.cos(angle),
              0.61 * pre,
              0.034 * pre,
              tint,
              3,
            );
        }
      }
      if (path === "behind" || path === "orbit") {
        for (let i = 0; i < 5; i++) {
          const q = side * (Math.PI * pre - i * 0.12);
          puff(
            f - 0.85 * Math.sin(q),
            0.14,
            g - 0.85 * Math.cos(q),
            0.48,
            0.17 * pre,
            soil,
          );
        }
      }
      return;
    }
    const heat = 1 - ease(0.01, 0.28, age);
    const r = a.targetRadius;
    if (
      age < 0.26 &&
      (mechanical ||
        impact === "pierce" ||
        impact === "skewer" ||
        impact === "edge")
    ) {
      sparks(a, age, mechanical ? 19 : 6, mechanical ? 1.67 : 0.87);
      if (mechanical) flash(x, y, z, 12 * heat, 2.7, true, "#ff8037");
    }
    if (impact === "shock" && age < 0.39) {
      for (let i = 0; i < 4; i++) {
        const q = i * 1.57 + age * 3;
        bolt(
          x,
          y,
          z,
          f + Math.sin(q) * (r + 0.88),
          i === 0 ? y + 1.48 : 0.14,
          g + Math.cos(q) * (r + 0.88),
          age + i,
          tint,
          0.037 * (1 - age / 0.39),
        );
      }
    }
    if (impact === "burn" || impact === "burst") {
      for (let i = 0; i < 9; i++) {
        const q = i * 2.4,
          t = age - i * 0.036;
        if (t < 0 || t > 0.61) continue;
        const u = 1 - t / 0.61;
        puff(
          x + t * 1.54 * Math.sin(q),
          y + t * 2.1,
          z + t * 1.54 * Math.cos(q),
          0.3 + 1.03 * t,
          0.76 * u,
          t > 0.25 ? "#5a3524" : "#ff6727",
          t > 0.25 ? 1 : 3,
          i + t,
        );
      }
    }
    if (magic && age < 0.58) {
      for (let i = 0; i < 14; i++) {
        const q = i * 2.399,
          u = 1 - age / 0.58;
        const d =
          impact === "void"
            ? u * (r + 0.62)
            : age * (2.6 + 1.17 * Math.sin(12 * i));
        p.position.set(
          x + Math.cos(q) * d,
          Math.max(0.05, y + d * Math.sin(q * 3) - age * age * 2.4),
          z + Math.sin(q) * d,
        );
        p.rotation.set(q + age * 6, q * 0.82, age * 8);
        p.scale.set(0.039 * u, 0.17 * u, 0.063 * u);
        draw(crystals, impact === "frost" ? "#a4e7ff" : tint, 2.38);
      }
    }
    if (force && age < 0.62) {
      const lift = impact === "launch";
      for (let i = 0; i < 12; i++) {
        const q = i * 2.4;
        const d = 0.13 + age * (2.44 + 0.72 * Math.cos(q * 9));
        const vx = Math.sin(q),
          vz = Math.cos(q);
        const c = 1 - age / 0.62;
        puff(
          f + d * vx,
          Math.max(0.09, (lift ? 0.92 : 0.26) * age),
          g + d * vz,
          0.12 + 0.72 * d,
          0.46 * c,
          soil,
          1,
          q + age,
        );
        if (age < 0.19) {
          const k = i * 0.521;
          const up = lift ? 1.41 + 0.45 * Math.sin(k) : Math.sin(k) * 0.84;
          streak(
            x + vx * d,
            y + up * d,
            z + vz * d,
            vx,
            up,
            vz,
            0.77 * heat,
            0.014 * heat,
            tint,
            2,
          );
        }
      }
      if (impact === "slam") burst(f, 0.1, g, age, 19, soil, 1.97);
    }
    if (
      raw &&
      (impact === "rend" ||
        impact === "edge" ||
        impact === "skewer" ||
        force) &&
      age < 0.43
    ) {
      for (let j = 0; j < 4; j++) {
        const q = j * 2.39;
        puff(
          x + age * (dx + Math.cos(q)),
          y + age * (0.84 + Math.sin(q)),
          z + age * (dz + Math.sin(q)),
          0.19 + age * 1.7,
          0.28 * (1 - age / 0.43),
          "#771018",
          0.72,
          j + age,
        );
      }
    }
  }

  function spray(a: Strike, t: number) {
    const { x, y, z, dx, dz, fatal } = a;
    const power = fatal ? 1.59 : 0.66 + a.strength * 0.37;
    const seed = x * 981 + z * 31 + a.hit.launch;
    for (let i = 0; i < (fatal ? 53 : 10); i++) {
      const rnd = fract(Math.sin(seed + i * 48.34) * 7823);
      const theta = i * 2.4 + seed;
      const sx = power * (dx * (1.18 + 2.41 * rnd) + Math.sin(theta) * 1.41),
        sz = power * (dz * (1.18 + 2.41 * rnd) + Math.cos(theta) * 1.41);
      const speed = power * (0.45 + 2.94 * rnd);
      const land = (speed + Math.sqrt(speed * speed + 19.62 * y)) / 9.81;
      const size = (0.006 + 0.026 * rnd) * power;
      if (t < land) {
        p.position.set(x + sx * t, y + t * (speed - 4.905 * t), z + sz * t);
        dir.set(sx, speed - 9.81 * t, sz);
        p.quaternion.setFromUnitVectors(Y, dir.normalize());
        p.scale.set(size, size * (1 + 4.5 * Math.exp(-5 * t)), size);
        draw(drops, i % 4 ? "#790511" : "#a50712");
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
      const head =
        spec.height * 0.89 +
        spec.flight * f[h.from * stride + 8] +
        f[h.from * stride + 9];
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
        spec.flight * f[h.from * stride + 8] +
        f[h.from * stride + 9];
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
        if ((id === "din" || id === "boba") && !h.signature) {
          streak(tx, ty, tz, vx, vy, vz, 0.71, 0.032, "#ff4d24", 5);
          streak(tx, ty, tz, vx, vy, vz, 0.56, 0.016, "#ffdfaa", 6);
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
  function signatureFx(a: Strike, age: number, t: number, f: Float32Array) {
    if (age < 0 || age > 1.26 || !a.landed || !a.hit.signature || !a.primary)
      return;
    const sig = signature(a.kind)!,
      spec = hero(a.kind)!,
      id = spec.id;
    const c = spec.tint,
      { dx, dz, x, y, z, hit: h } = a;
    const i = h.from * stride,
      j = h.to * stride;
    const tx = f[j],
      tz = f[j + 1],
      ty = 1.19 + f[j + 9];
    const sx = f[i],
      sz = f[i + 1],
      sy = spec.height * 0.69 + f[i + 8] * spec.flight + f[i + 9];
    const fade = 1 - ease(0.12, 0.81, age),
      fast = 1 - ease(0.026, 0.38, age),
      angle = Math.atan2(dx, dz);
    const r = Math.min(2, a.targetRadius + 0.32);
    const line = (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      width: number,
      col = c,
      heat = 2.7,
    ) => {
      const u = bx - ax,
        v = by - ay,
        w = bz - az;
      streak(
        ax + u / 2,
        ay + v / 2,
        az + w / 2,
        u,
        v,
        w,
        Math.hypot(u, v, w),
        width,
        col,
        heat,
      );
    };
    if (id === "din") {
      line(sx, sy, sz, tx, ty, tz, 0.014 * fade, "#b4b4b4", 0.81);
      halo(tx, ty, tz, r * 0.63, "#c4c4bf", 0.84 * fade);
      return;
    }
    if (id === "vader") {
      for (let n = 0; n < 9; n++) {
        const angle = n * 0.698 + age * 2.6;
        const px = tx + Math.cos(angle) * r,
          pz = tz + Math.sin(angle) * r;
        puff(px, 0.16 + 0.36 * fast, 0.16 + pz, 0.34 * fast, 0.36 * fast, soil);
        streak(
          px,
          ty - 1,
          pz,
          0,
          1,
          0,
          0.63 * fade,
          0.012,
          "#e6a88d",
          0.82 * fade,
        );
      }
      return;
    }
    switch (sig.art) {
      case "vortex": {
        const peak = 1 - ease(0.61, 1.18, age);
        for (let k = 0; k < 4; k++) {
          let px = tx,
            py = 0.11,
            pz = tz;
          for (let n = 1; n <= 19; n++) {
            const q = n / 19,
              b = t * 11 + q * 5.7 + k * 1.57,
              R = (0.39 + q * 1.27) * peak;
            const u = tx + Math.sin(b) * R,
              v = 0.12 + q * (2.14 + f[j + 9]),
              w = tz + Math.cos(b) * R;
            line(
              px,
              py,
              pz,
              u,
              v,
              w,
              0.018 * peak * (1 + q),
              k % 2 ? c : "#f3faff",
              1.65,
            );
            if (n % 5 === 0) puff(u, v, w, q * 1.56, peak * 0.24, c);
            px = u;
            py = v;
            pz = w;
          }
        }
        if (id === "storm")
          bolt(tx, ty + 9, tz, tx, ty, tz, t, c, 0.048 * peak);
        break;
      }
      case "frost":
      case "fire": {
        const ice = sig.art === "frost",
          tint = ice ? "#8ce4ff" : "#ff660e";
        for (let n = 0; n < 20; n++) {
          const u = fract(2.1 * age + n * 0.37),
            spread = Math.sin(n * 17) * u;
          const ox = sx + (tx - sx) * u + dz * spread,
            oz = sz + (tz - sz) * u - dx * spread;
          if (id !== "clint")
            puff(
              ox,
              sy + (ty - sy) * u + u * 0.62 * Math.cos(n * 8),
              oz,
              0.3 + u * 1.42,
              fast * 0.56,
              tint,
              ice ? 1.26 : 3.4,
            );
          const b = n * 2.399;
          if (ice) {
            const s =
              (0.23 + 0.67 * Math.abs(Math.sin(n * 45))) *
              Math.min(1, age * 7) *
              (1 - ease(0.42, 0.96, age));
            p.position.set(
              tx + Math.sin(b) * r,
              0.31 + f[j + 9],
              tz + Math.cos(b) * r,
            );
            p.rotation.set(0.52, b, 0.27);
            p.scale.set(0.21 * s, s, 0.23 * s);
            draw(crystals, tint, 1.86);
          } else
            puff(
              x + Math.sin(b) * age * 2,
              y + age * (2 + Math.cos(n)),
              z + Math.cos(b) * age * 2,
              1.5 * fade,
              0.48 * fade,
              n % 2 ? tint : "#ffbf37",
              2.37,
            );
        }
        flash(x, y, z, 38 * fade, 5, true, tint);
        break;
      }
      case "orbit": {
        if (id === "steve") {
          const u = ease(0, 0.53, age);
          for (let k = 0; k < 5; k++)
            halo(
              x + (sx - x) * u + dz * Math.sin(u * 3.14),
              y + (sy - y) * u + Math.sin(u * 3.14),
              z + (sz - z) * u - dx * Math.sin(u * 3.14),
              0.315 - 0.051 * k,
              ["#df1319", "white", "#e71d19", "#2161ab", "#163cea"][k],
              fade * 1.52,
              age * 11,
            );
        } else
          for (let n = 0; n < 13; n++) {
            const b = n * 2.399 + age * 5,
              rad = 1.27 * r + 0.19 * Math.sin(b * 2);
            p.position.set(
              tx + rad * Math.sin(b),
              ty + Math.cos(n * 18 + age * 6) * r,
              tz + rad * Math.cos(b),
            );
            p.rotation.set(b, t * 6, n);
            p.scale.set(0.098 * fade, 0.28 * fade, 0.061 * fade);
            draw(crystals, id === "magneto" ? "#aea6b6" : c, 1.68);
            if (n % 4 === 0)
              halo(
                tx,
                ty + (n * 0.11 - 0.66) * r,
                tz,
                r * 1.26,
                c,
                fade * 2.26,
                b,
              );
          }
        break;
      }
      case "scan":
      case "sight": {
        for (let k = 0; k < 4; k++) {
          const b = k * Math.PI * 0.5 + age;
          line(
            tx + dz * Math.sin(b) * r,
            ty + Math.cos(b) * r,
            tz - dx * Math.sin(b) * r,
            tx + dz * Math.sin(b) * r * 1.74,
            ty + Math.cos(b) * r * 1.74,
            tz - dx * Math.sin(b) * r * 1.74,
            0.035 * fade,
          );
        }
        halo(tx, ty, tz, r * 1.22, c, fade * 2.81, angle);
        if (id === "sound" || id === "bee")
          halo(tx, ty, tz, age * 4, c, fade * 2.34);
        break;
      }
      case "net":
      case "siphon": {
        for (let n = 0; n < 13; n++) {
          const b = n * 2.4 + age * 3;
          const ox = tx + r * Math.sin(b),
            oy = ty + r * Math.sin(b * 1.47),
            oz = tz + r * Math.cos(b);
          if (sig.art === "net") {
            line(
              ox,
              oy,
              oz,
              tx + r * Math.sin(b + 2.4),
              ty + r * Math.sin((b + 2.4) * 1.47),
              tz + r * Math.cos(b + 2.4),
              0.027 * fade,
            );
            if (n % 5 === 0 && id !== "ollie")
              line(sx, sy, sz, ox, oy, oz, 0.024 * fade);
          } else {
            const u = fract(n * 0.13 + t * 1.86);
            puff(
              ox + (sx - ox) * u,
              oy + (sy - oy) * u,
              oz + (sz - oz) * u,
              0.27,
              0.86 * fade,
              c,
              3.5,
            );
          }
        }
        break;
      }
      case "field":
      case "prism": {
        const shell = id === "eve" || id === "argall";
        const ox = shell ? sx : x,
          oy = shell ? sy : y,
          oz = shell ? sz : z;
        for (let n = 0; n < 10; n++) {
          const b = t * 2 + n * 0.628;
          const rad = shell ? 1.07 : age * 3.4;
          p.position.set(
            ox + Math.sin(b) * rad,
            oy + Math.sin(n * 7) * 0.28,
            oz + Math.cos(b) * rad,
          );
          p.rotation.set(0.23, b, t * 4);
          p.scale.set(0.14 * fade, 0.32 * fade, 0.076 * fade);
          draw(crystals, c, 2.64);
        }
        if (shell)
          for (let n = 0; n < 3; n++)
            halo(ox, oy - 0.32, oz, 1.21, c, 1.93 * fade, t + n * 1.05);
        if (id === "john") {
          const size = 1 - ease(0.08, 0.46, age);
          p.position.set(x, y + age * 3, z);
          p.rotation.set(0, angle, 0.29);
          p.scale.set(1.38 * size, 0.72 * size, 0.91 * size);
          draw(debris, c, 2.81);
          line(sx, sy, sz, x, y + age * 3, z, 0.19 * size);
        }
        break;
      }
      case "jolt":
      case "storm": {
        for (let k = 0; k < 4; k++) {
          const b = 1.57 * k + age;
          bolt(
            tx,
            ty,
            tz,
            tx + Math.sin(b) * (r + 1.16),
            sig.art === "storm" ? ty + 8 : 0.18,
            tz + Math.cos(b) * (r + 1.16),
            t + k,
            c,
            0.045 * fade,
          );
        }
        break;
      }
      case "missile": {
        for (const n of [-2, -1, 1, 2]) {
          const u = clamp(age * 3.4 + Math.abs(n) * 0.162);
          const spot = (v: number) => [
            sx + (x - sx) * v + dz * n * Math.sin(v * Math.PI),
            sy + (y - sy) * v + Math.abs(n) * Math.sin(v * Math.PI),
            sz + (z - sz) * v - dx * n * Math.sin(v * Math.PI),
          ];
          const [a, b, d] = spot(u),
            [e, g, h] = spot(Math.max(0, u - 0.09));
          line(a, b, d, e, g, h, 0.086 * fast);
          puff(a, b, d, 0.51, fast, "#ffbe55", 4.1);
        }
        if (age > 0.18) burst(x, y, z, age - 0.18, 9, "#e86816", 1.8);
        break;
      }
      case "cloak": {
        const smoke =
          id === "kurt" ? "#643698" : id === "bruce" ? "#37383c" : "#24192b";
        burst(sx, sy * 0.54, sz, age, 11, smoke, 1.81, true);
        burst(h.x, sy * 0.59, h.z, age, 9, smoke, 1.89, true);
        if (id === "kurt") flash(sx, sy, sz, fast * 27, 4, true, "#9753fd");
        break;
      }
      case "sun": {
        for (let k = 0; k < 9; k++) {
          const b = k * 0.698 + t * 3;
          line(
            x,
            y,
            z,
            x + Math.cos(b) * 2.1 * dz,
            y + Math.sin(b) * 2.1,
            z - Math.cos(b) * 2.1 * dx,
            0.036 * fast,
            c,
            4.4,
          );
        }
        flash(x, y, z, fast * 98, 7, true, c);
        puff(x, y, z, 3.6 * fast, 0.69, c, 5);
        break;
      }
      case "cut": {
        for (let k = 0; k < 3; k++)
          for (const sign of [-1, 1]) {
            const u = (0.33 + age * 2.6) * sign,
              v = k * 0.12;
            line(
              x + dz * u,
              y + v + 0.76,
              z - dx * u,
              x - dz * u,
              y + v - 0.74,
              z + dx * u,
              0.033 * fast,
              c,
              3.2,
            );
          }
        break;
      }
      case "wave":
      case "quake": {
        for (let n = 0; n < 4; n++) {
          const size = Math.sqrt(age) * (4.3 + n * 0.48);
          halo(
            x,
            0.18 + n * 0.16,
            z,
            size,
            id === "jazz" ? ["#f9df32", "#43cfff", "#fc298e", "#50f9a9"][n] : c,
            1.84 * fade,
          );
        }
        wave(x, z, age, 4.34);
        break;
      }
      case "wake":
      case "fist": {
        for (let n = 0; n < 14; n++) {
          const b = n * 2.399,
            R = 0.4 + age * 3;
          const u = x + dz * R * Math.cos(b),
            v = y + R * Math.sin(b),
            w = z - dx * R * Math.cos(b);
          line(
            u,
            v,
            w,
            u - dx * (1.15 + 0.52 * Math.cos(n)),
            v + 0.28 * Math.sin(n),
            w - dz * (1.15 + 0.52 * Math.cos(n)),
            0.021 * fast,
            c,
            2.2,
          );
        }
        if (a.strength > 0.8)
          halo(x, y, z, 0.13 + age * 3.4, "#ffeacb", fast * 0.71, angle);
      }
    }
  }
  let soil = "#eac195";
  function update(
    t: number,
    replay: Replay | undefined,
    units: Fighter[],
    biome: number,
    sampleWeapon: ReturnType<typeof player>["weapon"],
  ) {
    currentReplay = replay;
    currentTime = t;
    soil = ["#dfa875", "#e9f3ff", "#a19263"][biome];
    arcs.reset();
    drops.count = 0;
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
    if (t < 0.83)
      units.forEach(({ kind }, i) => {
        if (!watchEntry(kind)) return;
        const dt = t - activation(i),
          pulse = ease(-0.136, 0, dt) * (1 - ease(0, 0.34, dt));
        if (pulse <= 0) return;
        const j = i * stride,
          x = frame[j],
          z = frame[j + 1],
          y = ground(replay, t, x, z) + 1;
        const size = Math.min(5, Math.max(1.68, hero(kind)!.height));
        puff(x, y, z, size * pulse, 1, "#96ff48", 4.6);
        flash(x, y, z, 48 * pulse, 4.8, false, "#91ff39");
        for (let j = 0; j < 10; j++) {
          const phi = j * 2.4,
            dist = 0.27 + Math.max(0, dt) * 4;
          puff(
            x + Math.cos(phi) * dist,
            y + Math.sin(j * 6.7) * dist,
            z + Math.sin(phi) * dist,
            0.156,
            pulse,
            "#9eff4a",
            4,
          );
        }
      });
    for (const b of replay.failures) {
      const age = t - b.time;
      if (age < 0 || age > 6.6) continue;
      const { x, z, kind } = b,
        base = ground(replay, t, x, z);
      if (kind === "fuel") {
        const heat = 1 - ease(0.04, 0.65, age),
          life = 1 - ease(2.24, 6.6, age);
        flash(x, 0.89, z, heat * 162 + life * (10 + 5 * Math.sin(t * 19)), 6.8);
        if (age < 0.65) {
          puff(x, 0.78, z, 0.79 + age * 6, heat, "#ffefae", 7.6);
          wave(x, z, age, 4.54);
          for (let i = 0; i < 27; i++) {
            const theta = i * 2.399,
              a = 0.59 + 0.37 * Math.sin(i * 76),
              r = Math.sqrt(age) * 2.31 * a;
            const px = x + r * Math.sin(theta),
              pz = z + r * Math.cos(theta);
            puff(
              px,
              0.52 + age * (2.18 + a * 2.71),
              pz,
              0.88 + age * 1.44,
              heat * 0.78,
              i % 3 ? "#ff5311" : "#ffad21",
              2.91,
            );
            const v = age * 8 * a;
            streak(
              x + v * Math.sin(theta),
              0.46 + v - 4.9 * age * age,
              z + v * Math.cos(theta),
              Math.sin(theta),
              1 - age,
              Math.cos(theta),
              heat * 0.73,
              0.047,
              "#ffb751",
              5,
            );
          }
        }
        for (let n = 0; n < 15; n++) {
          const u = fract(age * (1.32 + n * 0.026) + n * 0.618),
            a = n * 2.4;
          const px = x + 0.58 * Math.sin(a) + 0.13 * u,
            pz = z + 0.58 * Math.cos(a);
          puff(
            px,
            base + 0.2 + u * 1.47,
            pz,
            (1.09 - u) * life,
            (1 - u) * 0.86,
            n % 3 ? "#ff5811" : "#ffe669",
            3.9,
          );
          const phase = fract(n * 0.618 + age * 0.38);
          if (age >= phase * 2.58)
            puff(
              x + phase * 1.6 + Math.sin(a) * 0.42,
              0.86 + phase * 5.39,
              z + phase * 0.39 + Math.cos(a) * 0.44,
              1.28 + phase * 2.94,
              life * (1 - phase) * 0.67,
              n % 2 ? "#302c2a" : "#504640",
            );
          if (age > u)
            streak(
              px + u * 0.78,
              u * 3.2,
              pz + Math.sin(u * 4) * 0.18,
              0.29,
              1,
              0.19,
              0.085,
              0.021,
              "#ff9737",
              5 * life,
            );
        }
      } else if (kind === "tree") {
        const dt = age - 0.67;
        if (age < 0.59) burst(x, 0.47, z, age, 11, "#805035", 1.45);
        if (dt >= 0 && dt < 1.51) {
          const px = x + b.h * 0.76 * b.dx,
            pz = z + b.h * 0.76 * b.dz;
          burst(
            px,
            0.32,
            pz,
            dt,
            14,
            biome === 1 ? "#e3f5ff" : "#7c8f37",
            2.39,
          );
          burst(px, 0.41, pz, dt, 8, soil, 1.74, true);
        }
      } else if (age < 1.49) {
        burst(x, 0.22, z, age, 26, soil, 2.31);
        burst(x, 0.49, z, age, 7, soil, 1.71, true);
      }
    }
    for (const w of replay.wrecks) {
      const age = t - w.time;
      if (age < 0 || age > 2.1) continue;
      const col = biome === 1 ? "#dedfe2" : biome === 2 ? "#948d6c" : "#c48555";
      burst(w.x, w.y, w.z, age, 37, col, 3.32);
      if (age > 0.12) burst(w.x, 0.52, w.z, age - 0.12, 16, col, 2.91, true);
      if (age > 0.53) wave(w.x, w.z, age - 0.53, 3.42);
      if (age < 0.29) flash(w.x, w.y, w.z, 34 * (1 - age / 0.29), 5);
    }
    for (const w of replay.dents) {
      const age = t - w.time;
      if (age < 0 || age > 0.89) continue;
      wave(w.x, w.z, age, w.r * 1.55);
      burst(w.x, 0.09, w.z, age, 18, soil, w.r * 0.81);
    }
    for (const e of replay.exchanges) {
      if (t < e.start || t > (e.abort ?? e.end)) continue;
      const age = t - e.start;
      if (age < 0.61 && ["dive", "comet", "crusher", "tackle"].includes(e.kind))
        wave(e.ax, e.az, age, 1.63);
      if (e.kind === "blink") {
        for (const offset of [6, 8, 11, 14]) {
          const elapsed = age - offset / hz;
          if (elapsed < 0 || elapsed > 0.39) continue;
          const j = e.from * stride;
          const f = replay.frames[Math.round(e.start * hz) + offset];
          const power = (1 - elapsed / 0.39) ** 2;
          burst(
            f[j],
            f[j + 9] + 0.93,
            f[j + 1],
            elapsed,
            12,
            "#633795",
            1.43,
            true,
          );
          flash(
            f[j],
            f[j + 9] + 1.05,
            f[j + 1],
            31 * power,
            3,
            true,
            "#9654ff",
          );
        }
      }
      for (const i of e.partner
        ? [e.from, e.to, e.partner.i]
        : [e.from, e.to]) {
        const j = i * stride;
        const prev = replay.frames[Math.max(0, Math.floor((t - 0.11) * hz))];
        const vx = frame[j] - prev[j],
          vz = frame[j + 1] - prev[j + 1],
          vy = frame[j + 9] - prev[j + 9];
        const v = Math.hypot(vx, vy, vz);
        if (v < 0.21) continue;
        const spec = hero(units[i].kind);
        for (const side of [-1, 1]) {
          const h = (spec?.height ?? 1.82) * 0.6;
          streak(
            frame[j] - vx * 0.57 + (vz / v) * 0.32 * side,
            frame[j + 9] + h - vy * 0.57 + side * 0.15,
            frame[j + 1] - vz * 0.57 - (vx / v) * 0.32 * side,
            vx,
            vy,
            vz,
            v * 0.86,
            0.018,
            spec?.tint ?? "#ffdfba",
            1.47,
          );
        }
      }
    }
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
      // One dropped saber at the first crossing of the damage threshold.
      if (victim === 83 && a.landed && h.damage && age >= 0 && age < 8) {
        const tick = Math.round(a.contact * hz),
          j = h.to * stride + 6;
        if (
          tick > 0 &&
          replay.frames[tick - 1][j] >= types[victim].hp * 0.38 &&
          replay.frames[tick][j] < types[victim].hp * 0.38 &&
          sheet.incoming[h.to].find(
            (e) => e.contact === a.contact && e.hit.damage,
          ) === a
        ) {
          const fall = Math.min(0.69, age),
            bounce = clamp((age - 0.69) / 0.38);
          const dist = 0.46 + fall * 1.7 + bounce * 0.41;
          const height =
            0.054 +
            Math.max(0, (y + 1.15 * fall) * (1 - (fall / 0.69) ** 2)) +
            0.17 * Math.sin(Math.PI * bounce);
          const spin = fall * 18 + bounce * 3;
          streak(
            x + dz * dist,
            height,
            z - dx * dist,
            Math.cos(spin),
            Math.sin(spin) * (1 - bounce),
            Math.sin(spin),
            0.32,
            0.042,
            "#525659",
          );
          if (age < 0.24) sparks(a, age, 14, 1.62);
        }
      }
      if (h.finish && age >= -0.46 && age <= 1)
        execute(a, age, mechanical, frame);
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
        (fatal || (!guarded && !h.ward)) &&
        !mechanical &&
        (fatal || age < 1.52) &&
        victim !== 16
      )
        spray(a, age);
      if (age > 1.93) continue;
      if (h.combo === "Returned bolt" && dt >= 0 && age < 0) {
        const u = clamp(dt / Math.max(0.01, a.contact - a.release));
        const sy = (hero(k)?.height ?? 2) * 0.67;
        const px = h.x + (x - h.x) * u,
          pz = h.z + (z - h.z) * u,
          py = sy + (y - sy) * u;
        streak(px, py, pz, x - h.x, y - sy, z - h.z, 0.77, 0.029, "#ff3e17", 5);
        streak(px, py, pz, x - h.x, y - sy, z - h.z, 0.63, 0.012, "#fff18d", 6);
        flash(px, py, pz, 9, 2.3);
      }
      if (h.event === "Deflected" && age >= 0 && age < 0.21) {
        sparks(a, age, 18, 1.07);
        flash(x, y, z, 13 * (1 - age / 0.21), 2.2);
      }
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
      if (a.move && primary && a.landed) {
        const { tactic, form } = a.move;
        const color =
          hero(k)?.tint ?? (units[h.from].side ? "#ff8463" : "#a2daff");
        // At impact, short streamers turn in the impulse direction. These
        // use recorded contact coordinates, including during reverse seeks.
        if (age >= 0 && age < 0.245) {
          const fade = 1 - age / 0.245;
          const axis =
            tactic === "turn" ? ((h.attack! + h.from) % 2 ? 1 : -1) : 0;
          const dir = tactic === "hook" ? -1 : axis ? 0 : 1;
          const tall =
            tactic === "lift" ? 0.94 : tactic === "trip" ? -0.5 : 0.1;
          if (["drive", "turn", "hook", "lift", "trip"].includes(tactic)) {
            for (let j = -2; j <= 2; j++) {
              const vx = dx * dir + dz * (axis + 0.16 * j),
                vz = dz * dir - dx * (axis + 0.16 * j),
                vy = tall + j * 0.065;
              const r = (0.12 + age * 4.7) * (1 - 0.11 * Math.abs(j));
              streak(
                x + r * vx,
                y + r * vy,
                z + r * vz,
                vx,
                vy,
                vz,
                0.51 * fade,
                0.022 * fade,
                color,
                1.9 * fade,
              );
            }
            if (
              (tactic === "trip" || form === "hammer") &&
              frame[h.to * stride + 9] < 0.2
            )
              puff(x, 0.09, z, 1.33 - 0.88 * fade, 0.42 * fade, soil);
          }
          if (tactic === "pierce" || h.converted) {
            sparks(a, age, 7, 1.36);
            flash(x, y, z, 9 * fade, 2.6, true, color);
          }
        }
        if (
          age >= 0 &&
          age < 0.62 &&
          (h.covered !== undefined || tactic === "brace")
        ) {
          const i = h.covered ?? h.from,
            j = i * stride,
            skin = hero(units[i].kind);
          const cy = frame[j + 9] + (skin?.flight ?? 0) * frame[j + 8] + 0.16;
          const r = types[units[i].kind].r + 0.18,
            fade = 1 - ease(0.13, 0.62, age);
          if (t < replay.deaths[i]) {
            for (let n = 0; n < 2; n++)
              halo(
                frame[j],
                cy + n * 0.16 + age * 0.44,
                frame[j + 1],
                r * (0.92 + age * 0.21),
                color,
                fade * 1.6,
              );
            if (i !== h.from && t < replay.deaths[h.from] && age < 0.32) {
              const f = age / 0.32,
                vx = frame[j] - frame[h.from * stride],
                vz = frame[j + 1] - frame[h.from * stride + 1];
              streak(
                frame[j] - vx * (1 - f),
                cy + 0.4 + Math.sin(f * Math.PI) * 0.4,
                frame[j + 1] - vz * (1 - f),
                vx,
                0.6 - f,
                vz,
                0.58,
                0.048,
                color,
                2.5,
              );
            }
          }
        }
      }
      if (primary) blades.sweep(sampleWeapon, a, t, units, replay);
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
      if (h.technique === "environment") {
        if (age >= 0 && age < 0.35) {
          sparks(a, age, 6, 0.76);
          puff(x, y, z, 0.72, 0.39, soil);
        }
        continue;
      }
      if (hero(k) && !h.technique) powers(a, age, dt, replay);
      if (h.signature) signatureFx(a, age, t, frame);
      if (
        h.technique &&
        (profiles[k].blade || h.combo === "Returned bolt") &&
        (k >= 77 || victim >= 77) &&
        age >= 0 &&
        age < 0.34 &&
        a.landed
      ) {
        const u = 1 - age / 0.34,
          c = hero(k)?.tint ?? "#ffe692";
        sparks(a, age, 21, 1.23);
        flash(x, y, z, 18 * u * u, 3, true, c);
        puff(x, y, z, 0.7 * u, 0.42, c, 2.3);
        if (h.combo === "Boot drive") burst(x, 0.08, z, age, 8, soil, 0.84);
        continue;
      }
      if (h.technique && age >= 0 && age < 0.34 && a.landed) {
        const u = 1 - age / 0.34;
        sparks(a, age, h.technique === "landing" ? 19 : 11, 1.13);
        if (h.technique === "landing") burst(x, 0.08, z, age, 15, soil, 1.28);
        else if (/sweep|leg hook/i.test(h.combo ?? ""))
          burst(x, 0.08, z, age, 9, soil, 0.78);
        // Let the shock ring expand in free space. The hottest part of a
        // close-range strike travels with the fighters as they climb.
        const j = h.to * stride;
        const lift = frame[j + 9];
        const drift = lift > 1.2 ? Math.min(0.73, age * 6) : 0;
        const cx = x + (frame[j] - dx * a.targetRadius * 0.58 - x) * drift;
        const cy =
          y + (lift + (hero(victim)?.height ?? 1.82) * 0.69 - y) * drift;
        const cz = z + (frame[j + 1] - dz * a.targetRadius * 0.58 - z) * drift;
        flash(cx, cy, cz, 6.8 * u ** 3, 3.1);
        puff(cx, cy, cz, 0.59 * u ** 2, 0.32, "#ffdeac", 1.95);
      }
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
          const arc =
            k === 11
              ? a.move?.form === "lob"
                ? 7.4
                : a.move?.form === "salvo"
                  ? 3.2
                  : 5.7
              : k === 2
                ? Math.min(4.2, dist * (a.move?.form === "high" ? 0.24 : 0.115))
                : 0;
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
            (spec.id === "din" || spec.id === "boba") &&
            frame[j + 8] > 0.16
          ) {
            const yaw = frame[j + 2],
              flame = frame[j + 8] * (0.4 + 0.09 * Math.sin(t * 57 + i));
            for (const s of [-1, 1]) {
              const tx = x - 0.23 * Math.sin(yaw) + s * 0.12 * Math.cos(yaw);
              const tz = z - 0.23 * Math.cos(yaw) - s * 0.12 * Math.sin(yaw);
              const y =
                frame[j + 9] + spec.height * 0.52 + frame[j + 8] * spec.flight;
              streak(
                tx,
                y - flame * 0.5,
                tz,
                0,
                -1,
                0,
                flame,
                0.035,
                "#42bafa",
                4,
              );
              puff(tx, y - 0.04, tz, 0.26, 0.62, "#74c4ff", 2);
            }
          }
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
      // Resolve the second impact at the first hard hip or shoulder
      // landing. Reconstruct from the replay so slowing or rewinding is safe.
      if (rag && age < 2.5 && sheet.fallen[i]?.hit.finish) {
        const last = Math.min(
          Math.floor(age * physicsHz),
          rag.length / poseSize - 1,
        );
        const h =
          hero(units[i].kind)?.height ?? (units[i].kind === 4 ? 3.58 : 1.85);
        const yaw = frame[i * stride + 2],
          c = Math.cos(yaw),
          s = Math.sin(yaw);
        landing: for (let step = 1; step <= last; step++) {
          for (let n = 0; n < 2; n++) {
            const j = step * poseSize + n * 4;
            const v = (rag[j + 1 - poseSize] - rag[j + 1]) * h * physicsHz;
            if (rag[j + 1] > (n === 0 ? 0.084 : 0.105) || v < 1.46) continue;
            const dt = age - step / physicsHz;
            if (dt < 0.41) {
              const px = x + h * (rag[j] * c + rag[j + 2] * s),
                pz = z + h * (rag[j + 2] * c - rag[j] * s);
              const py = ground(replay, t, px, pz);
              const force = Math.min(1.86, v * 0.19);
              for (let q = 0; q < 9; q++) {
                const a = q * 2.4,
                  dist = 0.13 + dt * (1.08 + force);
                puff(
                  px + dist * Math.sin(a),
                  py + 0.11 + dt * 0.32,
                  pz + dist * Math.cos(a),
                  (0.17 + dt * 1.08) * force,
                  0.49 * (1 - dt / 0.41),
                  soil,
                  1,
                  a + dt,
                );
              }
              burst(
                px,
                py + 0.07,
                pz,
                dt,
                machine ? 15 : 8,
                machine ? "#ff9533" : soil,
                force,
              );
            }
            break landing;
          }
        }
      }
      if (rag && age > 0.18) {
        const offset =
          poseSize *
          Math.min(Math.floor(age * physicsHz), rag.length / poseSize - 1);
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
        machine ? 28 : 5,
        machine ? "#ff8c14" : "#981e17",
        machine ? 3.56 : 0.91,
      );
      if (machine) burst(x, 1, z, age, 18, "#454240", 2.62, true);
      burst(x, 0.09, z, age, 7, soil, 0.92, true);
    });
    arcs.commit();
    for (const m of [drops, debris, trails, plume, mark, rings, crystals]) {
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
