import * as T from "three";
import { clamp, ease, type Strike } from "./motion";
import { finishes } from "./finish";
import { hero } from "./cast";

// Open strips, tapering at the tip and the tail. An impact is a short
// sweeping edge in the plane of the attack, never a screen-space sprite.
export function finishTrails(scene: T.Scene) {
  const max = 96,
    steps = 32,
    width = 2 * (steps + 1);
  const g = new T.BufferGeometry(),
    points = new T.BufferAttribute(new Float32Array(max * width * 3), 3);
  const tones = new T.BufferAttribute(new Float32Array(max * width * 4), 4);
  const index: number[] = [],
    uv: number[] = [];
  for (let n = 0; n < max; n++)
    for (let j = 0; j <= steps; j++) {
      const q = n * width + 2 * j;
      if (j) index.push(q - 2, q - 1, q, q, q - 1, q + 1);
      uv.push(j / steps, 0, j / steps, 1);
    }
  g.setIndex(index);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("position", points);
  g.setAttribute("shade", tones);
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      vertexShader: `attribute vec4 shade; varying vec4 tint;varying vec2 st;
   void main(){st=uv;tint=shade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec4 tint;varying vec2 st;
   void main(){
    float along=sin(st.x*3.14159);
    float d=1.-st.y;
    float ridge=exp(-d*35.)+.26*exp(-abs(d-.18)*65.);
    float mist=exp(-d*3.8)*(.56+.36*sin(st.x*10.+st.y*43.));
    gl_FragColor=vec4(tint.rgb*(1.+ridge*3.),tint.a*along*(mist*.63+ridge));}`,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.material.forceSinglePass = true;
  scene.add(mesh);
  const color = new T.Color();
  let count = 0;
  return {
    reset() {
      count = 0;
      g.setDrawRange(0, 0);
    },
    emit(a: Strike, t: number) {
      const { impact, path } = finishes[a.hit.finish!];
      const slash = impact === "edge" || impact === "rend",
        burst = impact === "shock" || impact === "void" || impact === "frost";
      const offset = slash ? 0.143 : 0.08;
      if (
        t < -offset ||
        t > 0.29 ||
        (!slash &&
          !burst &&
          path !== "wheel" &&
          path !== "rise" &&
          path !== "orbit")
      )
        return;
      const f = clamp((t + offset) / (offset + 0.16)),
        s = a.hit.hand ?? 1;
      const fade = ease(-offset, -0.01, t) * (1 - ease(0.015, 0.26, t));
      const angle =
        path === "low"
          ? 0.17
          : impact === "launch"
            ? 1.38
            : impact === "rend"
              ? 1.05
              : path === "wheel"
                ? 0.34
                : 0.68;
      const n = impact === "rend" ? 3 : burst ? 2 : 1;
      color.set(hero(a.kind)?.tint ?? (slash ? "#fff6cf" : "#c0e5ff"));
      for (let i = 0; i < n && count < max; i++) {
        const tilt = (i % 2 && !slash ? -1 : 1) * s * angle,
          rx = Math.cos(tilt),
          ry = Math.sin(tilt);
        const radius =
          (burst ? 0.36 + 1.14 * f : 0.88 + 0.14 * f) *
          Math.min(1.6, Math.max(0.91, a.targetRadius * 1.74));
        const centerY = a.y + (i - (n - 1) / 2) * 0.11;
        for (let j = 0; j <= steps; j++) {
          const u = j / steps,
            q = -1.91 + 3.03 * f - (1 - u) * (burst ? 3.13 : 2.08);
          const sweep = Math.sin(q),
            push = Math.cos(q) - 0.78;
          const thickness = (n > 1 ? 0.119 : 0.21) * Math.sin(Math.PI * u);
          for (let b = 0; b < 2; b++) {
            const r = radius * (1 - (1 - b) * thickness);
            const side = rx * sweep * r;
            const k = count * width + 2 * j + b;
            points.setXYZ(
              k,
              a.x + a.dz * side + a.dx * push * r,
              centerY + ry * sweep * r,
              a.z - a.dx * side + a.dz * push * r,
            );
            tones.setXYZW(
              k,
              color.r,
              color.g,
              color.b,
              fade * (burst ? 0.46 : 0.89),
            );
          }
        }
        count++;
      }
    },
    commit() {
      g.setDrawRange(0, count * steps * 6);
      if (count)
        for (const attr of [tones, points]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, count * width * attr.itemSize);
          attr.needsUpdate = true;
        }
    },
  };
}
