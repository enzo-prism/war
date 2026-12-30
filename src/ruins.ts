import { ground } from "./ground";
import { fracture, rubbleHz, last } from "./fracture";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { type Fighter, type Replay, seeded, types, hz, stride } from "./battle";
import { district } from "./clash";
import { ease } from "./motion";

// Each course is built from separate stones. One draw for the district, both
// before and after fracture. Store rest transforms so seeking is lossless.
export function ruins(scene: T.Scene, idx: number, units: Fighter[]) {
  const sites = district(units, (k) => types[k].r),
    random = seeded(1213);
  const stone = ["#cc8352", "#847367", "#797f5b"][idx],
    trim = ["#f3bf7d", "#d3d9df", "#bfc18b"][idx],
    wood = idx === 1 ? "#613b29" : "#634329";
  const snow = idx === 1,
    jungle = idx === 2;
  const dummy = new T.Object3D();
  const chunks: {
    site: number;
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    tilt: number;
    yaw: number;
    tint: T.Color;
    timber: boolean;
    spin: number;
    seed: number;
    rest: T.Matrix4;
  }[] = [];
  sites.forEach(({ x, z, h, r, twist }, site) => {
    const tower = h > 2,
      W = r * 0.82;
    function piece(
      a: number,
      b: number,
      c: number,
      w: number,
      height: number,
      d: number,
      col: string,
      angle = 0,
      tilt = 0,
    ) {
      // Pre-split long lintels and rafters at the joints.
      const n = Math.ceil(Math.max(w, height, d) / 1.54);
      if (n > 1) {
        const splitX = w >= height && w >= d,
          splitY = !splitX && height >= d;
        const dx = splitX ? w / n : 0,
          dy = splitY ? height / n : 0,
          dz = splitX || splitY ? 0 : d / n;
        for (let j = 0; j < n; j++) {
          const off = j - (n - 1) * 0.5;
          piece(
            a + off * (Math.cos(angle) * dx + Math.sin(angle) * dz),
            b + off * dy,
            c + off * (Math.cos(angle) * dz - Math.sin(angle) * dx),
            dx || w,
            dy || height,
            dz || d,
            col,
            angle,
            tilt,
          );
        }
        return;
      }
      const yaw = twist + angle;
      dummy.position.set(
        x + Math.cos(twist) * a + Math.sin(twist) * c,
        b,
        z + Math.cos(twist) * c - Math.sin(twist) * a,
      );
      dummy.rotation.set(0, yaw, tilt, "YXZ");
      dummy.scale.set(w, height, d);
      dummy.updateMatrix();
      chunks.push({
        site,
        x: dummy.position.x,
        y: b,
        z: dummy.position.z,
        w,
        h: height,
        d,
        yaw,
        tilt,
        timber: col === wood || col === "#322420",
        tint: new T.Color(col).multiplyScalar(0.7 + random() * 0.45),
        spin: random() * 2 - 1,
        seed: random(),
        rest: dummy.matrix.clone(),
      });
    }
    function face(
      j: number,
      u: number,
      y: number,
      v: number,
      w: number,
      dy: number,
      d: number,
      col: string,
      tilt = 0,
    ) {
      const a = (j * Math.PI) / 2;
      piece(
        u * Math.cos(a) + v * Math.sin(a),
        y,
        v * Math.cos(a) - u * Math.sin(a),
        w,
        dy,
        d,
        col,
        a,
        tilt,
      );
    }
    if (!tower) {
      for (let j = 0; j < 3; j++)
        for (let k = -1; k <= 1; k++)
          piece(
            k * W * 0.71 + (j % 2) * 0.13,
            ((j + 0.5) * h) / 3,
            0,
            W * 0.71,
            h / 3,
            0.62,
            j === 2 ? trim : stone,
          );
      for (const k of [-1, 1])
        piece(k * W * 0.91, h * 0.48, 0, 0.22, h * 0.97, 0.79, wood);
      return;
    }
    const rows = snow ? 10 : 8,
      step = h / rows;
    for (let j = 0; j < 4; j++) {
      for (let level = 0; level < rows; level++) {
        const inset = jungle ? level * 0.035 : 0;
        const extent = W - inset;
        const count = snow ? 1 : 3;
        const w = (extent * 2 - 0.3) / count;
        const gap =
          (level >= rows - 3 && level < rows - 1) ||
          (j % 2 === 0 && level < Math.ceil(2.17 / step));
        const col =
          level < 1 ? stone : snow ? wood : level === rows - 1 ? trim : stone;
        const y = (level + 0.5) * step;
        if (snow && gap) {
          for (const side of [-1, 1])
            face(
              j,
              side * extent * 0.693,
              y,
              extent - 0.15,
              extent * 0.6,
              step,
              0.32,
              col,
            );
        } else
          for (let k = 0; k < count; k++) {
            if (gap && k === 1) continue;
            face(
              j,
              (k - (count - 1) * 0.5) * w,
              y,
              extent - 0.15,
              w - 0.009,
              step - 0.005,
              0.32,
              col,
            );
          }
        if (level === rows - 4 || level === 0 || level === rows - 1)
          face(
            j,
            0,
            y + step * 0.4,
            extent - 0.09,
            extent * 2 + 0.21,
            0.147,
            0.49,
            level === rows - 4 ? wood : trim,
          );
      }
      for (const side of [-1, 1]) {
        face(
          j,
          W * side * 0.93,
          h * 0.49,
          W - 0.09,
          0.26,
          h * 0.99,
          0.29,
          snow ? "#322420" : stone,
        );
        if (!snow) {
          face(j, W * side * 0.69, h + 0.25, W - 0.22, 0.54, 0.54, 0.54, trim);
          face(
            j,
            W * side * 0.69,
            h + 0.54,
            W - 0.22,
            0.62,
            0.095,
            0.62,
            stone,
          );
        }
        if (jungle) {
          for (let k = 0; k < 9; k++)
            face(
              j,
              side * (W * 0.68 + 0.094 * Math.sin(k)),
              h - 0.24 * k,
              W + 0.12,
              0.17,
              0.37,
              0.18,
              k % 2 ? "#3f5520" : "#5d7428",
              Math.sin(k) * 0.56,
            );
        } else if (!snow) {
          face(j, W * side * 0.49, h * 0.6, W + 0.16, 0.21, 0.21, 0.91, wood);
          face(
            j,
            W * side * 0.66,
            h * 0.46,
            W + 0.059,
            0.27,
            h * 0.21,
            0.058,
            "#883e24",
          );
          face(
            j,
            W * side * 0.66,
            h * 0.43,
            W + 0.096,
            0.276,
            0.059,
            0.032,
            trim,
          );
        }
      }
      if (!snow) face(j, 0, h + 0.18, W - 0.22, 0.58, 0.39, 0.47, stone);
    }
    for (let n = -2; n <= 2; n++)
      piece(n * W * 0.4, h - 0.046, 0, W * 0.4, 0.17, 2 * W, wood);
    if (snow) {
      for (let n = -4; n <= 4; n++) {
        const dy = h + 1.09 - Math.abs(n) * 0.225;
        const a = -Math.sign(n) * 0.52;
        for (const k of [-1, 1]) {
          piece(
            n * W * 0.28,
            dy,
            k * W * 0.56,
            0.56,
            0.18,
            W * 1.17,
            wood,
            0,
            a,
          );
          piece(
            n * W * 0.28,
            dy + 0.164,
            k * W * 0.56,
            0.55,
            0.21,
            W * 1.18,
            "#ecfaff",
            0,
            a,
          );
        }
        if (Math.abs(n) < 4)
          for (const k of [-1, 1])
            piece(
              n * W * 0.28,
              (dy + h) * 0.5,
              k * (W - 0.1),
              W * 0.28,
              dy - h,
              0.17,
              wood,
            );
      }
      piece(W * 0.53, h + 0.9, -0.6, 0.48, 1.76, 0.52, stone);
      piece(W * 0.53, h + 1.8, -0.6, 0.58, 0.18, 0.65, trim);
    }
  });
  const mat = new T.MeshStandardMaterial({ roughness: 0.94 });
  // Attach the grain to each piece in its own rest frame. Fragment
  // normals come from screen derivatives of the same layered height field.
  mat.customProgramCacheKey = () => "masonry" + idx;
  mat.onBeforeCompile = (s) => {
    const varying = "varying vec3 jointPos,vEdge;varying float vWood;\n";
    s.vertexShader =
      varying +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        float seed=fract(.61803398*float(gl_InstanceID));
        jointPos=position*size+vec3(seed,seed*8.,seed*4.);
        vEdge=position;vWood=pieceType;`,
      );
    s.vertexShader = "attribute float pieceType;\n" + s.vertexShader;
    s.fragmentShader =
      varying +
      `
 float pore(vec2 p){
    vec3 t=fract(p.xyx*vec3(.1031,.1030,.0973));
    t+=dot(t,t.yzx+33.33);return fract((t.x+t.y)*t.z);
 }
 float weather(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(pore(i),pore(i+vec2(1,0)),f.x),
              mix(pore(i+vec2(0,1)),pore(i+vec2(1,1)),f.x),f.y);
 }
 ` +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
 vec2 stoneUV=vec2(jointPos.x+.63*jointPos.z,jointPos.y+.48*jointPos.z);
 float strata=weather(stoneUV*vec2(4.,10.));
 float chips=weather(stoneUV*29.+strata*.83);
 float fissure=abs(chips+.35*strata-.51);
 float striation=sin(stoneUV.y*121.+6.*strata+chips*2.);
 float fine=1.-smoothstep(.006,.047,length(fwidth(stoneUV)));
 float grit=(pore(floor(stoneUV*196.))-.5)*fine;
 vec3 span=abs(vEdge);
 float lip=smoothstep(.382,.484,max(min(span.x,span.y),min(max(span.x,span.y),span.z))+.04*(chips-.5));
 float wear=mix(.58*strata+.31*chips+.21*grit-.19*(1.-smoothstep(.01,.08,fissure))*fine,
                .63*strata+.23*chips+.19*striation*fine,vWood);
 float pits=weather(54.*stoneUV+chips);
 float split=abs(weather(stoneUV*3.7+.164*chips+.057*pits)-.49);
 float veins=(1.-smoothstep(.002,.026,split))*smoothstep(.34,.71,strata)*(1.-vWood);
 float notch=veins+.64*(1.-smoothstep(.06,.22,pits))*fine;
 float rings=sin(stoneUV.x*167.+4.*strata+chips);
 float relief=wear-.37*lip-.89*notch+vWood*.32*rings*fine;
 diffuseColor.rgb*=1.-.58*notch-.12*striation*striation*fine+vWood*.19*rings*fine;
 diffuseColor.rgb*=.6+.84*wear-.24*lip;
 diffuseColor.rgb+=.076*smoothstep(.68,.89,lip)*pits*(1.-vWood);
 ${jungle ? "diffuseColor.rgb*=mix(vec3(.47,.65,.29),vec3(1.),smoothstep(.19,.65,strata+.21*chips));" : ""}
 ${jungle ? "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.053,.083,.021),smoothstep(.59,.85,strata*.77+chips*.23)*.85);" : ""}
 `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
       vec3 dpX=dFdx(-vViewPosition),dpY=dFdy(-vViewPosition);
       vec3 r1=cross(dpY,normal),r2=cross(normal,dpX);
       float det=dot(dpX,r1);
       vec3 gradient=r1*dFdx(relief)+r2*dFdy(relief);
       normal=normalize(max(1e-10,abs(det))*normal-sign(det)*.009*gradient);
      `,
        );
  };
  const blocks = new T.InstancedMesh(
    new RoundedBoxGeometry(1, 1, 1, 1, 0.049),
    mat,
    chunks.length,
  );
  blocks.geometry.setAttribute(
    "pieceType",
    new T.InstancedBufferAttribute(
      Float32Array.from(chunks, (b) => Number(b.timber)),
      1,
    ),
  );
  blocks.frustumCulled = false;
  blocks.castShadow = blocks.receiveShadow = true;
  chunks.forEach((b, i) => blocks.setColorAt(i, b.tint));
  scene.add(blocks);
  const zero = new T.Matrix4().makeScale(0, 0, 0);
  const cracks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: idx === 1 ? "#384858" : "#241812",
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
    3000,
  );
  const chips = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.5),
    new T.MeshStandardMaterial({ color: stone, roughness: 1 }),
    1000,
  );
  for (const mesh of [cracks, chips]) {
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
  }
  let previous: Replay | undefined;
  let lastDents = -1,
    lastTime = -1;
  const intact = new Int8Array(sites.length).fill(-1);
  const clips = new Map<number, Float32Array>();
  const q = new T.Quaternion(),
    pos = new T.Vector3();
  return {
    update(
      t: number,
      replay: Replay | undefined,
      camera: T.Camera,
      target: T.Vector3,
    ) {
      if (previous !== replay) {
        previous = replay;
        lastDents = -1;
        clips.clear();
        if (replay)
          for (const w of replay.wrecks) {
            const ids = chunks.flatMap((b, i) =>
              b.site === w.site ? [i] : [],
            );
            fracture(
              ids.map((i) => chunks[i]),
              w,
            ).forEach((data, i) => clips.set(ids[i], data));
          }
      }
      const eye = camera.position,
        vx = eye.x - target.x,
        vz = eye.z - target.z;
      const actors =
        replay?.frames[Math.min(Math.floor(t * hz), replay.frames.length - 1)];
      const state = sites.map((s, i) => {
        const w = replay?.wrecks.find((q) => q.site === i && q.time <= t);
        const u =
          ((s.x - target.x) * vx + (s.z - target.z) * vz) /
          (vx * vx + vz * vz + 0.001);
        const blocked =
          !w &&
          // The dolly can start inside a corner even when the centre
          // of the ruin projects behind the eye.
          ((eye.y < s.h + 1.25 &&
            Math.hypot(s.x - eye.x, s.z - eye.z) < s.r + 1.36) ||
            (u > 0.02 &&
              u < 1.1 &&
              target.y + (eye.y - target.y) * u < s.h + 1.25 &&
              Math.hypot(target.x + vx * u - s.x, target.z + vz * u - s.z) <
                s.r + 1.13));
        const lines = [] as { x: number; y: number; z: number; mag: number }[];
        if (w && actors && w.victim !== undefined)
          for (const id of [w.from, w.victim]) {
            const k = id * stride,
              ax = actors[k] - eye.x,
              az = actors[k + 1] - eye.z,
              ay = actors[k + 9] + 1.1 - eye.y;
            lines.push({
              x: ax,
              y: ay,
              z: az,
              mag: ax * ax + ay * ay + az * az + 0.001,
            });
          }
        const flags = w ? 2 : Number(blocked);
        const dirty = flags !== intact[i] || !!w;
        intact[i] = flags;
        return { w, blocked, lines, dirty };
      });
      let lo = chunks.length,
        hi = -1;
      chunks.forEach((b, i) => {
        if (!state[b.site].dirty) return;
        lo = Math.min(lo, i);
        hi = i;
        const { w, blocked } = state[b.site];
        if (!w) {
          blocks.setMatrixAt(i, blocked ? zero : b.rest);
          return;
        }
        const data = clips.get(i)!;
        const key = Math.min(last, (t - w.time) * rubbleHz),
          n = Math.floor(key) * 7,
          next = Math.min(n + 7, last * 7);
        dummy.position
          .fromArray(data, n)
          .lerp(pos.fromArray(data, next), key % 1);
        dummy.position.y +=
          ground(replay, t, dummy.position.x, dummy.position.z) *
          ease(0.45, 1.28, t - w.time);
        dummy.quaternion
          .fromArray(data, n + 3)
          .slerp(q.fromArray(data, next + 3), key % 1);
        const v = dummy.position;
        const u =
          ((v.x - target.x) * vx + (v.z - target.z) * vz) /
          (vx * vx + vz * vz + 0.001);
        const off = Math.hypot(
          target.x + vx * u - v.x,
          target.z + vz * u - v.z,
          target.y + (eye.y - target.y) * u - v.y,
        );
        let cut = u > 0.04 && u < 1.2 ? ease(0.52, 2.1, off) : 1;
        for (const l of state[b.site].lines) {
          const dx = v.x - eye.x,
            dy = v.y - eye.y,
            dz = v.z - eye.z;
          const d = (dx * l.x + dy * l.y + dz * l.z) / l.mag;
          if (d > 0 && d < 1.07) {
            const dr = Math.hypot(dx - l.x * d, dy - l.y * d, dz - l.z * d);
            cut = Math.min(cut, ease(0.76, 1.82, dr));
          }
        }
        dummy.scale
          .set(b.w, b.h, b.d)
          .multiplyScalar(
            cut * (1 - ease(0, 0.17, t - w.time) * (0.13 + 0.22 * b.seed)),
          );
        dummy.updateMatrix();
        blocks.setMatrixAt(i, dummy.matrix);
      });
      if (hi >= lo) {
        blocks.instanceMatrix.clearUpdateRanges();
        blocks.instanceMatrix.addUpdateRange(lo * 16, (hi - lo + 1) * 16);
        blocks.instanceMatrix.needsUpdate = true;
      }
      const dates = replay?.dents;
      let count = dates?.length ?? 0;
      while (dates && count > 0 && dates[count - 1].time > t) count--;
      // Cracks and loose chips settle once the newest crater fully opens.
      if (
        lastDents === count &&
        (!count || Math.min(t, lastTime) >= dates![count - 1].time + 0.18)
      )
        return;
      lastTime = t;
      lastDents = count;
      cracks.count = chips.count = 0;
      if (replay)
        for (let i = count - 1; i >= 0 && chips.count < 985; i--) {
          const { x, z, time, r } = replay.dents[i],
            age = t - time;
          if (age < 0) continue;
          const grow = ease(0, 0.15, age);
          for (let j = 0; j < 12; j++) {
            const theta = j * 0.5236 + 0.18 * Math.sin(i + j * 71.17),
              s = Math.sin(theta),
              c = Math.cos(theta),
              R = r * (0.55 + 0.11 * Math.sin(i + 78 * j)) * grow;
            dummy.position.set(
              x + s * R,
              ground(replay, t, x + s * R, z + c * R) + 0.013,
              z + c * R,
            );
            dummy.scale.set(
              R * 0.61,
              R * (0.32 + 0.23 * Math.sin(j * 5.5)),
              R * 0.25,
            );
            dummy.rotation.set(0.45 * Math.sin(3 * j), theta, 0.36);
            dummy.updateMatrix();
            chips.setMatrixAt(chips.count++, dummy.matrix);
            let px = x,
              pz = z;
            for (let k = 0; k < 3; k++) {
              const a = theta + 0.38 * Math.cos(k * 28 + j),
                len = R * (0.59 + 0.23 * Math.sin(k * 19.6 + j * 16));
              const dx = len * Math.sin(a),
                dz = len * Math.cos(a);
              dummy.position.set(
                px + dx * 0.5,
                ground(replay, t, px + dx * 0.5, pz + dz * 0.5) +
                  0.026 +
                  0.001 * k,
                pz + dz * 0.5,
              );
              dummy.scale.set((0.07 - 0.026 * k) * R, 1, len + 0.01);
              dummy.rotation.set(0, a, 0);
              dummy.updateMatrix();
              cracks.setMatrixAt(cracks.count++, dummy.matrix);
              px += dx;
              pz += dz;
            }
          }
        }
      for (const m of [cracks, chips])
        if (m.count) {
          m.instanceMatrix.clearUpdateRanges();
          m.instanceMatrix.addUpdateRange(0, m.count * 16);
          m.instanceMatrix.needsUpdate = true;
        }
    },
    dispose() {
      for (const m of [blocks, cracks, chips]) {
        scene.remove(m);
        m.dispose();
        m.material.dispose();
        m.geometry.dispose();
      }
    },
  };
}
