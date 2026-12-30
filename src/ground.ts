import type { Dent } from "./clash.ts";
import type { Replay } from "./battle.ts";
import type { BufferGeometry } from "three";

// Sparse terrain deformation. Record only the vertices touched by a crater,
// and replay the same radial profile for feet, unit indicators and decals.
function profile(d: Dent, x: number, z: number) {
  const u = Math.hypot(x - d.x, z - d.z) / d.r;
  if (u > 1.12) return 0;
  const lip = Math.max(0, 1 - Math.abs(u - 0.72) * 3.4);
  const basin = Math.max(0, 1 - (u / 0.72) ** 2);
  const noise =
    0.9 + 0.084 * Math.cos(17 * x + 3 * z) + 0.094 * Math.sin(7 * z - 4 * x);
  return Math.min(3, d.r) * noise * (0.102 * lip * lip - 0.19 * basin * basin);
}
const grow = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t * 5.6))) ** 3;
const limit = (y: number) => Math.max(-0.81, Math.min(0.35, y));
export function ground(
  replay: Pick<Replay, "dents"> | undefined,
  t: number,
  x: number,
  z: number,
) {
  if (!replay) return 0;
  let y = 0;
  for (const d of replay.dents) {
    if (d.time > t) break;
    if (Math.abs(x - d.x) < d.r * 1.12 && Math.abs(z - d.z) < d.r * 1.12)
      y += grow(t - d.time) * profile(d, x, z);
  }
  return limit(y);
}
// The render root descends with a new crater. A hand on its rim and a
// shoulder in the basin need different support heights in that local frame.
export function landingFloor(
  dents: Dent[],
  t: number,
  x: number,
  z: number,
  yaw: number,
  h: number,
) {
  const nearby = {
    dents: dents.filter(
      (d) => Math.abs(d.x - x) < d.r + 2 * h && Math.abs(d.z - z) < d.r + 2 * h,
    ),
  };
  if (!nearby.dents.length) return;
  const c = h * Math.cos(yaw),
    s = h * Math.sin(yaw);
  let at = -1,
    base = 0;
  return (u: number, v: number, age: number) => {
    if (at !== age) {
      at = age;
      base = ground(nearby, t + age, x, z);
    }
    return Math.max(
      0,
      (ground(nearby, t + age, x + c * u + s * v, z + c * v - s * u) - base) /
        h,
    );
  };
}

export function excavate(g: BufferGeometry) {
  const p = g.attributes.position,
    c = g.attributes.color;
  const y0 = Float32Array.from({ length: p.count }, (_, i) => p.getY(i)),
    c0 = c.array.slice();
  const offsets = new Float32Array(p.count),
    shade = new Float32Array(p.count);
  const changed = new Set<number>();
  const stamps: {
    time: number;
    verts: number[];
    depth: number[];
    weight: number;
  }[] = [];
  // Mesh rows are contiguous. Keep a dirty span for each row, including
  // one neighbour for slope reconstruction, instead of uploading everything
  // between simultaneous explosions at opposite ends of the map.
  const side = Math.round(Math.sqrt(p.count)),
    left = new Int32Array(side),
    right = new Int32Array(side);
  let cache: Replay | undefined,
    scale = 1;
  return (r: Replay | undefined, time: number, n: number) => {
    if (cache !== r || scale !== n) {
      stamps.length = 0;
      for (let i = 0; i < p.count; i++)
        if (offsets[i] || shade[i]) {
          changed.add(i);
          offsets[i] = shade[i] = 0;
        }
      cache = r;
      scale = n;
      if (r) {
        for (const d of r.dents) {
          const verts = [],
            depth = [];
          for (let row = 0; row < side; row++) {
            const z = p.getZ(row * side) * n;
            if (Math.abs(z - d.z) > d.r * 1.12) continue;
            for (let col = 0; col < side; col++) {
              const i = row * side + col,
                x = p.getX(i) * n;
              if (Math.abs(x - d.x) > d.r * 1.12) continue;
              const h = profile(d, x, z);
              if (h !== 0) {
                verts.push(i);
                depth.push(h);
              }
            }
          }
          stamps.push({ time: d.time, verts, depth, weight: 0 });
        }
      }
    }
    for (const d of stamps) {
      const next = grow(time - d.time),
        diff = next - d.weight;
      if (!diff) continue;
      d.weight = next;
      d.verts.forEach((i, j) => {
        changed.add(i);
        offsets[i] += diff * d.depth[j];
        shade[i] += diff * (0.28 + Math.abs(d.depth[j]));
      });
    }
    if (!changed.size) return;
    const normal = g.attributes.normal;
    left.fill(p.count);
    right.fill(-1);
    for (const i of changed) {
      const row = Math.floor(i / side);
      for (
        let r = Math.max(0, row - 1);
        r <= Math.min(row + 1, side - 1);
        r++
      ) {
        const center = i + (r - row) * side;
        left[r] = Math.min(left[r], Math.max(r * side, center - 1));
        right[r] = Math.max(right[r], Math.min((r + 1) * side, center + 2));
      }
      p.setY(i, y0[i] + limit(offsets[i]));
      const a = 1 - Math.min(0.84, shade[i]);
      c.setXYZ(i, c0[3 * i] * a, c0[3 * i + 1] * a, c0[3 * i + 2] * a);
    }
    // Central differences only on the dirty patch and its one-ring.
    for (const j of changed)
      for (const i of [j, j + 1, j - 1, j - side, j + side]) {
        if (
          i < side ||
          i >= p.count - side ||
          i % side === 0 ||
          i % side === side - 1
        )
          continue;
        const dx =
          (p.getY(i + 1) - p.getY(i - 1)) / (p.getX(i + 1) - p.getX(i - 1));
        const dz =
          (p.getY(i + side) - p.getY(i - side)) /
          (p.getZ(i + side) - p.getZ(i - side));
        const len = Math.hypot(dx, 1, dz);
        normal.setXYZ(i, -dx / len, 1 / len, -dz / len);
      }
    for (const attr of [p, c, normal]) {
      if ("addUpdateRange" in attr) {
        attr.clearUpdateRanges();
        for (let row = 0; row < side; row++)
          if (right[row] > 0) {
            attr.addUpdateRange(3 * left[row], 3 * (right[row] - left[row]));
          }
      }
      attr.needsUpdate = true;
    }
    changed.clear();
  };
}
