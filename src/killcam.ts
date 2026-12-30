import * as T from "three";
import { hero } from "./cast";
import { type Fighter, type Replay, hz, stride, types } from "./battle";
import { type Strike, ease } from "./motion";
import { finishes } from "./finish";
import { physicsHz, poseSize } from "./physics";

// Keep a stable side of the line of action through contact. After release,
// track the simulated chest rather than the stationary death marker.
export function killcam(
  r: Replay,
  units: Fighter[],
  a: Strike,
  aspect: number,
) {
  const { from, to, finish } = a.hit,
    at = a.contact;
  const info = finishes[finish!],
    impact = info.impact;
  const frame = r.frames[Math.round(at * hz)];
  const size = (i: number) =>
    hero(units[i].kind)?.height ??
    ([4, 10].includes(units[i].kind) ? 3.7 : units[i].kind === 9 ? 1.2 : 1.92);
  const height = Math.max(size(from), size(to));
  const dx = frame[to * stride] - frame[from * stride],
    dz = frame[to * stride + 1] - frame[from * stride + 1];
  const axis = Math.atan2(dx, dz);
  const ranged = types[a.kind].range >= 5 || Math.hypot(dx, dz) > 5.8;
  const sides = [1, -1].map((sign) => {
    const angle = axis + sign * (ranged ? 2.14 : 1.57);
    let penalty = 0;
    for (let j = 0; j < units.length; j++) {
      if (j === to || j === from || r.deaths[j] <= at) continue;
      const x = frame[j * stride] - frame[to * stride],
        z = frame[j * stride + 1] - frame[to * stride + 1];
      const depth = x * Math.sin(angle) + z * Math.cos(angle);
      if (depth > 0 && depth < 7)
        penalty += Math.max(
          0,
          1.56 +
            types[units[j].kind].r -
            Math.abs(x * Math.cos(angle) - z * Math.sin(angle)),
        );
    }
    return { sign, penalty };
  });
  const side = sides[0].penalty <= sides[1].penalty ? 1 : -1;
  function body(i: number, t: number) {
    const n = Math.min(r.frames.length - 1, Math.floor(t * hz));
    const f = r.frames[n],
      g = r.frames[n + 1] ?? f;
    const j = i * stride,
      h = hero(units[i].kind);
    const read = (c: number) => f[j + c] + (g[j + c] - f[j + c]) * (t * hz - n);
    const v = new T.Vector3(
      read(0),
      read(9) + (h?.flight ?? 0) * read(8) + size(i) * 0.57,
      read(1),
    );
    if (units[i].kind === 10) v.y = 4.64 - 2.19 * read(8);
    const rag = r.ragdolls[i],
      dt = t - r.deaths[i];
    if (i === to) v.y += (a.hit.liftAtDeath ?? 0) * ease(-0.46, -0.07, t - at);
    if (rag && dt >= 0) {
      const q = Math.min(dt * physicsHz, rag.length / poseSize - 1);
      const p = Math.floor(q) * poseSize + 4,
        b = Math.min(p + poseSize, rag.length - poseSize + 4);
      const joint = (n: number) =>
        rag[p + n] + (rag[b + n] - rag[p + n]) * (q % 1);
      const pt = new T.Vector3(joint(0), joint(1), joint(2)).multiplyScalar(
        size(i),
      );
      pt.applyAxisAngle(T.Object3D.DEFAULT_UP, read(2));
      pt.x += v.x;
      pt.z += v.z;
      v.lerp(pt, ease(0, 0.22, dt));
    } else if (dt >= 0) v.y *= 1 - 0.75 * ease(0, 0.65, dt);
    return v;
  }
  return (t: number, camera: T.Camera, aim: T.Vector3) => {
    const age = t - at;
    const hit = ease(-0.38, 0.01, age),
      out = ease(0.04, 1.03, age);
    const attacker = body(from, t),
      victim = body(to, t);
    const gap = attacker.distanceTo(victim);
    const angle =
      axis + side * ((ranged ? 2.15 : 1.36) + 0.31 * hit + 0.4 * out);
    const big = units.length > 8;
    // Leave headroom for the arc above the simulated centre. The apex
    // often precedes impact by several frames, especially for a vault.
    const elevated =
      ["rise", "leap", "spike"].includes(info.path) || info.cue === "knee";
    const headroom = ranged ? 0 : (elevated ? 0.6 : 0.16) * (1 - out);

    const scale = ranged ? size(to) : height;
    const wide = aspect < 0.86;
    const dist = Math.max(4, scale * 2.32, types[units[to].kind].r * 3.5);
    const turnAway = info.path === "behind" || info.path === "orbit";
    const extra = turnAway ? 0.57 : 0;
    const goal = victim
      .clone()
      .lerp(
        attacker,
        ranged ? Math.min(0.29, 1.03 / Math.max(0.1, gap)) : 0.5 - 0.34 * out,
      );
    goal.y = Math.max(0.61, goal.y + 0.14 * (1 - out) + headroom * 0.51);
    const needed = ranged
      ? dist + 0.25
      : Math.max(
          dist,
          (gap + extra + 1.77) / (0.603 * aspect),
          Math.abs(attacker.y - victim.y) * 1.83 + 2.74,
        );
    const range =
      Math.max(needed, wide ? dist * 1.44 : dist) +
      headroom +
      1.03 * (1 - hit) +
      out * 0.81 -
      0.22 * ease(-0.16, 0.015, age) * (1 - ease(0.025, 0.28, age));
    const pitch =
      (big ? 0.46 : 0.18) +
      (impact === "slam" ? 0.16 : impact === "launch" ? -0.08 : 0) +
      0.14 * out;
    aim.copy(goal);
    camera.position.set(
      goal.x + Math.sin(angle) * range,
      goal.y + range * pitch,
      goal.z + Math.cos(angle) * range,
    );
  };
}
