import * as T from "three";
import { hero } from "./cast";
import { type Replay, type Fighter, hz, stride } from "./battle";
import { ease, score } from "./motion";

// Reconstruct short streams of displaced air from world-space replay
// samples. One transparent batch, no history buffer or per-unit draw.
export function wakes(scene: T.Scene, camera: T.Camera) {
  const steps = 12,
    max = 40,
    count = max * steps * 2;
  const geom = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(count * 3), 3),
    tint = new T.BufferAttribute(new Float32Array(count * 3), 3),
    uv = new T.BufferAttribute(new Float32Array(count * 2), 2);
  const index = [];
  for (let j = 0; j < count; j += 2) {
    const k = (j / 2) % steps;
    uv.setXY(j, k / (steps - 1), -1);
    uv.setXY(j + 1, k / (steps - 1), 1);
    if (k < steps - 1) index.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
  }
  geom.setIndex(index);
  geom.setAttribute("position", pos.setUsage(T.DynamicDrawUsage));
  geom.setAttribute("tint", tint.setUsage(T.DynamicDrawUsage));
  geom.setAttribute("uv", uv);
  const clock = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    uniforms: { clock },
    vertexShader: `attribute vec3 tint; varying vec3 col; varying vec2 along;
 void main(){col=tint;along=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 col;varying vec2 along;uniform float clock;
 void main(){
  float u=along.x,v=along.y;
  float wobble=.09*u*sin(u*21.-clock*17.);
  float edge=abs(v+wobble);
  float mask=smoothstep(0.,.26,u)*(1.-smoothstep(.27,1.,u));
  float line=exp(-edge*26.)+.31*exp(-abs(v-.49-wobble)*41.);
  float mist=(1.-smoothstep(.0,1.,edge))*(.12+.07*sin(v*29.+u*11.-clock*11.));
  gl_FragColor=vec4(col*(line+mist)*mask,1.);
 }`,
  });
  const mesh = new T.Mesh(geom, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
  const samples = Array.from({ length: steps }, () => new T.Vector3());
  const pale = new T.Color("#ffe8cf");
  const axis = new T.Vector3(),
    ray = new T.Vector3(),
    point = new T.Vector3(),
    tangent = new T.Vector3(),
    color = new T.Color();
  return (time: number, r: Replay | undefined, units: Fighter[]) => {
    mesh.visible = false;
    if (!r) return;
    clock.value = time;
    const sheet = score(r, units);
    let n = 0;
    for (let i = 0; i < units.length && n < max; i++) {
      if (r.deaths[i] <= time) continue;
      const k = units[i].kind,
        h = hero(k);
      const pair = sheet.pairs[i].find(
        (e) => e.start <= time && time < (e.abort ?? e.end) + 0.23,
      );
      if (!pair && k !== 70 && k !== 43) continue;
      const fast = k === 70 || k === 43,
        span = fast ? 0.265 : 0.206;
      const height = h?.height ?? 1.84;
      let speed = 0;
      for (let s = 0; s < steps; s++) {
        const t = Math.max(0, time - (span * s) / (steps - 1)) * hz,
          f = Math.min(Math.floor(t), r.frames.length - 1),
          a = r.frames[f],
          b = r.frames[f + 1] ?? a;
        const read = (j: number) =>
          a[i * stride + j] + (b[i * stride + j] - a[i * stride + j]) * (t - f);
        samples[s].set(
          read(0),
          read(9) + read(8) * (h?.flight ?? 0) + height * 0.59,
          read(1),
        );
        if (s) speed += samples[s].distanceTo(samples[s - 1]);
      }
      const intensity =
        ease(fast ? 0.59 : 0.95, 2.3, speed) *
        (1 - ease(17, 39, samples[0].distanceTo(camera.position)));
      if (!intensity) continue;
      color.set(
        k === 70 ? "#ffa121" : k === 43 ? "#ae58ff" : (h?.tint ?? "#ffe6cd"),
      );
      color
        .lerp(pale, fast ? 0.12 : 0.54)
        .multiplyScalar(intensity * (fast ? 4.7 : 1.54));
      for (const dir of [-1, 1]) {
        for (let s = 0; s < steps; s++) {
          const u = s / (steps - 1),
            pt = samples[s];
          tangent.subVectors(
            samples[Math.max(s - 1, 0)],
            samples[Math.min(steps - 1, s + 1)],
          );
          ray.subVectors(camera.position, pt);
          axis.crossVectors(tangent, ray).normalize();
          const spread =
            height *
            (0.15 + 0.075 * Math.sin(u * 4.6 + time * 8 + i) + u * 0.13);
          for (const side of [-1, 1]) {
            point
              .copy(pt)
              .addScaledVector(
                axis,
                spread * dir +
                  side * height * (fast ? 0.18 : 0.099) * (1 - u * 0.82),
              );
            const j = 2 * (n * steps + s) + (side > 0 ? 1 : 0);
            pos.setXYZ(j, point.x, point.y, point.z);
            tint.setXYZ(j, color.r, color.g, color.b);
          }
        }
        n++;
      }
    }
    if (n) {
      geom.setDrawRange(0, n * (steps - 1) * 6);
      for (const attr of [pos, tint]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, n * steps * 6);
        attr.needsUpdate = true;
      }
      mesh.visible = true;
    }
  };
}
