// A small position-based dynamics solver run only for the first seconds
// following a fatal impact. Points are in the victim's local facing frame.
export const physicsHz = 30;
export const bones = [
  [0, 0.462, 0],
  [0, 0.798, 0],
  [0, 0.93, 0],
  [-0.164, 0.453, 0.061],
  [0.164, 0.453, 0.061],
  [-0.087, 0.063, 0],
  [0.087, 0.063, 0],
];
const constraints = [
  [0, 1],
  [1, 2],
  [1, 3],
  [1, 4],
  [0, 5],
  [0, 6],
  [0, 2],
  [0, 3],
  [0, 4],
  [5, 6],
  [3, 4],
];
export const humanoid = (k: number) =>
  ![3, 5, 8, 9, 10, 11, 16, 17].includes(k);
export function tumble(
  height: number,
  force: number,
  bearing: number,
  random: () => number,
) {
  const dt = 1 / physicsHz,
    frames = 66;
  const velocity = force / height;
  const points = bones.map(([x, y, z], j) => {
    const speed = velocity * (0.54 + y * 0.91 + random() * 0.3);
    const torn = j > 2 && force > 4.3 && random() < 0.34;
    const impulse = torn ? 2 : 1;
    const r = (random() - 0.5) * (torn ? 6 : 1.2);
    return {
      x,
      y,
      z,
      torn,
      px: x - (Math.sin(bearing) * speed + r) * dt * impulse,
      py: y - (random() * 0.67 + speed * (torn ? 1.24 : 0.6)) * dt,
      pz: z - (Math.cos(bearing) * speed + 0.32) * dt * impulse,
    };
  });
  const links = constraints
    .map(([a, b], i) => {
      const p = points[a],
        q = points[b];
      return {
        p,
        q,
        length: Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z),
        stiffness: i < 6 ? 1 : i === 6 ? 0.54 : 0.105,
      };
    })
    .filter((l) => !l.p.torn && !l.q.torn);
  const data = new Float32Array(frames * 28);
  for (let f = 0; f < frames; f++) {
    for (const [i, p] of points.entries()) {
      const offset = f * 28 + 4 * i;
      data[offset] = p.x;
      data[offset + 1] = p.y;
      data[offset + 2] = p.z;
      data[offset + 3] = Number(p.torn);
      const { x, y, z, px, py, pz } = p;
      const drag = y <= 0.084 ? 0.71 : 0.994;
      p.px = x;
      p.py = y;
      p.pz = z;
      p.x += (x - px) * drag;
      p.y += (y - py) * 0.99 - (9.81 * dt * dt) / height;
      p.z += (z - pz) * drag;
    }
    for (let iteration = 0; iteration < 7; iteration++) {
      for (const { p, q, length, stiffness } of links) {
        const x = q.x - p.x,
          y = q.y - p.y,
          z = q.z - p.z;
        const scale =
          0.5 * stiffness * (1 - length / (Math.hypot(x, y, z) || 0.001));
        p.x += scale * x;
        p.y += scale * y;
        p.z += scale * z;
        q.x -= scale * x;
        q.y -= scale * y;
        q.z -= scale * z;
      }
      for (const p of points)
        if (p.y < 0.073) {
          if (p.py > p.y) p.py = 0.073 + (p.y - p.py) * 0.21;
          p.y = 0.073;
        }
    }
  }
  return data;
}
