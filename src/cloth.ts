import { hz, stride } from "./battle.ts";

// A short, causal motion history is enough for a delayed hem response.
// The root responds to the last two steps, the tip still remembers a
// dive after the shoulders have stopped. No hidden state when seeking.
export function drape(
  frames: Float32Array[],
  index: number,
  time: number,
  yaw: number,
  hover: number,
) {
  const tick = time * hz,
    base = Math.floor(tick),
    alpha = tick - base;
  const f = index * stride;
  function read(lag: number, key: number) {
    const a = frames[Math.max(0, base - lag)],
      b = frames[Math.max(0, base + 1 - lag)] || a;
    return a[f + key] + (b[f + key] - a[f + key]) * alpha;
  }
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  function wind(near: number, far: number) {
    const dx = read(near, 0) - read(far, 0),
      dz = read(near, 1) - read(far, 1);
    const rise =
      read(near, 9) - read(far, 9) + hover * (read(near, 8) - read(far, 8));
    const scale = hz / (far - near);
    const side = (dz * s - dx * c) * scale,
      speed = (dx * s + dz * c) * scale;
    const lift = Math.max(
      0,
      speed * 0.87 - rise * scale * 0.56 + Math.abs(side) * 0.43,
    );
    return [0.58 * Math.tanh(side * 0.12), 1.03 * Math.tanh(lift * 0.104)];
  }
  const root = wind(0, 2),
    tip = wind(2, 7);
  return [root[0], root[1], tip[0], tip[1]] as const;
}
