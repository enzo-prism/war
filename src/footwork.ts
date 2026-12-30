import { hz, stride, types, type Replay } from "./battle.ts";
import { hero } from "./cast.ts";
import { clamp, ease } from "./motion.ts";

// Causal samples keep the same posture after a seek. Blend banking, braking,
// touchdown compression and the push back to guard independently of attacks.
export function locomotion(
  replay: Replay,
  i: number,
  k: number,
  t: number,
  cycle: number,
  yaw: number,
  busy: number,
  data: Float32Array,
  off: number,
) {
  const n = Math.floor(t * hz),
    f = t * hz - n,
    j = i * stride;
  const read = (lag: number, index: number) => {
    const m = Math.max(0, n - lag),
      q = replay.frames[m],
      b = replay.frames[m + 1] ?? q;
    return q[j + index] + f * (b[j + index] - q[j + index]);
  };
  const h = hero(k),
    lift = (lag: number) => read(lag, 9) + read(lag, 8) * (h?.flight ?? 0);
  const sx = Math.sin(yaw),
    cz = Math.cos(yaw);
  const vx = (read(0, 0) - read(2, 0)) * hz * 0.5,
    vz = (read(0, 1) - read(2, 1)) * hz * 0.5;
  const speed = Math.hypot(vx, vz);
  const prev =
    (Math.hypot(read(2, 0) - read(5, 0), read(2, 1) - read(5, 1)) * hz) / 3;
  const pace = ease(0.27, types[k].speed, speed);
  const side = (cz * vx - sx * vz) / Math.max(1, speed);
  const reverse = clamp((-sx * vx - cz * vz) / Math.max(1, speed));
  const height = lift(0),
    air = ease(0.04, 0.69, height);
  const land = ease(0.07, 0.87, lift(4) - height) * (1 - air);
  const brake = ease(1, 6, prev - speed) * (1 - air);
  const injury = 1 - ease(0.11, 0.54, read(0, 6) / types[k].hp);
  const free = 1 - clamp(busy);
  const stagger = clamp(((read(3, 6) - read(0, 6)) / types[k].hp) * 3.4);
  const settle = free * (1 - air);
  const guard =
    settle *
    (1 - pace) *
    (0.47 + 0.21 * Math.sin(t * 3.7 + i)) *
    (1 - 0.44 * injury);
  const tuck =
    free * (0.62 * land + 0.29 * brake + 0.31 * stagger) +
    0.14 * guard +
    0.093 * injury * settle;
  const bank = free * pace * side;
  data[off + 100] = guard;
  data[off + 101] = tuck;
  data[off + 102] = bank;
  data[off + 103] = free * injury;
  data[off + 104] = air * free;
  data[off + 105] = pace * reverse * free;
  data[off + 106] = settle * pace * Math.sin(cycle);
  data[off + 107] = free * stagger;
  return { tuck, bank, guard, air, injury, reverse, pace, brake, land };
}
