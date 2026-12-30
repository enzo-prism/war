import { type Replay, type Fighter, stride, hz, types } from "./battle.ts";
import { profiles } from "./affinity.ts";
import { hero } from "./cast.ts";
import { score } from "./motion.ts";

// Rows hold eight surface impacts, plus the four local injury weights.
// Rebuild from the event log on seek. A dead or evading target can't pick
// up marks from a canceled attack. A repaired fighter retains torn fabric.
export const wounds = 8,
  // The last two texels store live-to-ragdoll rotation and translation.
  width = wounds + 21;
type Scar = {
  x: number;
  y: number;
  z: number;
  time: number;
  size: number;
  kind: number;
  region: number;
};
const cache = new WeakMap<Replay, Scar[][]>();
export function injuries(replay: Replay, units: Fighter[]) {
  const cached = cache.get(replay);
  if (cached) return cached;
  const rows = units.map(() => [] as Scar[]);
  for (const a of score(replay, units).events) {
    const h = a.hit;
    if (!a.landed || !h.damage || h.damage <= 0) continue;
    const k = units[h.to].kind,
      src = profiles[a.kind],
      b = hero(k)?.build ?? 1;
    const frame = replay.frames[Math.round(a.contact * hz)];
    const yaw = frame[h.to * stride + 2];
    const lateral = -a.dx * Math.cos(yaw) + a.dz * Math.sin(yaw);
    const front = -a.dx * Math.sin(yaw) - a.dz * Math.cos(yaw);
    const n = rows[h.to].length;
    const hash = Math.sin(a.contact * 42.71 + h.from * 13.2 + n * 3.8);
    const sign = Math.sign(lateral + 0.45 * hash) || 1;
    const zone = a.region;
    const x = sign * [0.046, 0.103 * b, 0.289 * b, 0.12 * b][zone];
    const y =
      [1.833, 1.349, 1.485, 0.723][zone] +
      hash * [0.036, 0.133, 0.085, 0.146][zone];
    const z = (front < -0.18 ? -1 : 1) * [0.116, 0.145, 0.094, 0.091][zone];
    const kind =
      src.saber ||
      src.energy ||
      src.fire ||
      src.electric ||
      a.kind === 5 ||
      h.combo === "Fuel explosion"
        ? 2
        : /^(0|13|14|15|wade|slade|logan|panther|thula|kurt|diana|arcee)$/.test(
              src.id,
            )
          ? 1
          : src.ranged
            ? 3
            : 0;
    const size = Math.min(0.96, 0.24 + 1.2 * Math.sqrt(h.damage / types[k].hp));
    rows[h.to].push({ x, y, z, kind, size, region: zone, time: a.contact });
  }
  for (const row of rows) row.sort((a, b) => a.time - b.time);
  cache.set(replay, rows);
  return rows;
}
export function record(
  row: Scar[],
  time: number,
  data: Float32Array,
  offset: number,
) {
  let end = row.length;
  while (end && row[end - 1].time > time) end--;
  data.fill(0, offset, offset + width * 4);
  const weights = offset + wounds * 4;
  for (let i = 0; i < end; i++) {
    const q = row[i],
      j = weights + q.region;
    data[j] = Math.min(1, data[j] + q.size * 0.48);
  }
  for (let i = 0; i < Math.min(wounds, end); i++) {
    const q = row[end - 1 - i],
      j = offset + i * 4;
    data[j] = q.x;
    data[j + 1] = q.y;
    data[j + 2] = q.z;
    const settle = Math.min(1, (time - q.time) * 5.5);
    data[j + 3] = q.kind + q.size * (0.78 + 0.22 * settle);
  }
}
