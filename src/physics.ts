// A small position-based dynamics solver run only for the first seconds
// following a fatal impact. Points are in the victim's local facing frame.
import type { ReleasePose } from "./throw.ts";
import type { releasePhysics } from "./finish.ts";
export const physicsHz = 30;
export const bones = [
  [0, 0.462, 0],
  [0, 0.798, 0],
  [0, 0.93, 0],
  [-0.164, 0.453, 0.061],
  [0.164, 0.453, 0.061],
  [-0.087, 0.063, 0],
  [0.087, 0.063, 0],
  [-0.152, 0.611, -0.022],
  [0.152, 0.611, -0.022],
  [-0.073, 0.262, 0.046],
  [0.073, 0.262, 0.046],
];
export const poseSize = bones.length * 4;
// Stiff upper and lower bones, compliant cross-braces. A severed limb
// keeps its own joint constraint after the connection to the body breaks.
const constraints = [
  [0, 1, 1],
  [1, 2, 1],
  [0, 2, 0.74],
  [1, 7, 0.98],
  [1, 8, 0.98],
  [0, 9, 0.98],
  [0, 10, 0.98],
  [7, 3, 1],
  [8, 4, 1],
  [9, 5, 1],
  [10, 6, 1],
  [1, 3, 0.073],
  [1, 4, 0.073],
  [0, 5, 0.089],
  [0, 6, 0.089],
  [9, 10, 0.26],
  [7, 8, 0.18],
  [3, 4, 0.054],
  [5, 6, 0.081],
  [0, 7, 0.095],
  [0, 8, 0.095],
  [1, 9, 0.079],
  [1, 10, 0.079],
];
export const humanoid = (k: number) => ![3, 5, 8, 9, 10, 11, 16].includes(k);
export function tumble(
  height: number,
  force: number,
  bearing: number,
  random: () => number,
  carry = { height: 0, x: 0, y: 0, z: 0 },
  release?: ReturnType<typeof releasePhysics>,
  pose?: ReleasePose,
  terrain?: (x: number, z: number, age: number) => number,
) {
  const substeps = 2,
    dt = 1 / (physicsHz * substeps),
    frames = 66;
  const velocity = force / height;
  const points = bones.map(([x, y, z], j) => {
    const restY = y;
    if (pose) {
      // Rotate about the exact pivot used by the live throw. Keep the
      // thrown arms away from the chest so they can catch the ground.
      const { centre, pitch, roll, dip } = pose;
      if (j === 3 || j === 4) {
        x *= 1.56;
        y += 0.152;
        z += 0.096;
      }
      if (j === 7 || j === 8) {
        x *= 1.31;
        y += 0.023;
      }
      const local = y - centre;
      const rx = x * Math.cos(roll) - local * Math.sin(roll);
      const ry = x * Math.sin(roll) + local * Math.cos(roll);
      x = rx;
      y = centre - dip + ry * Math.cos(pitch) - z * Math.sin(pitch);
      z = ry * Math.sin(pitch) + z * Math.cos(pitch);
    } else if (release) {
      // Seed the solver with a bent, braced figure. Rotate around the pelvis
      // before applying velocity so the first frame retains the incoming lean.
      const bend =
        release.path === "crush"
          ? 0.29
          : release.path === "rise"
            ? -0.14
            : release.path === "low"
              ? 0.19
              : 0.06;
      const tilt =
        release.path === "wheel" || release.path === "orbit"
          ? release.yaw * 0.23
          : 0;
      const arm = j === 3 || j === 4,
        elbow = j === 7 || j === 8;
      if (arm) {
        y += 0.169;
        z += 0.136;
      }
      if (elbow) {
        y += 0.024;
        z += 0.054;
      }
      if (j === 9 || j === 10) z += 0.031;
      if (j >= 5 && j <= 6) z += x * 0.74;
      const d = Math.max(0, y - 0.462);
      z += Math.sin(bend) * d;
      x += Math.sin(tilt) * d;
      y += d * (Math.cos(bend) * Math.cos(tilt) - 1);
    }
    y += carry.height / height;
    const speed =
      velocity * (0.54 + (y - carry.height / height) * 0.91 + random() * 0.3);
    const torn = release
      ? j === release.sever
      : j > 2 && j < 7 && force > 4.3 && random() < 0.34;
    if (release) {
      const a = bearing + release.yaw;
      const spin = release.spin * (y - carry.height / height - 0.51);
      const focus =
        release.region === 0
          ? 0.93
          : release.region === 3
            ? 0.23
            : release.region === 2
              ? 0.74
              : 0.64;
      const local = Math.exp(-((restY - focus) ** 2) / 0.034);
      const outward = (torn ? 2.13 : 0.84 + 0.44 * local) * release.forward;
      const front = outward * (0.7 + 0.46 * restY) * (pose ? 0.29 : 1);
      const side =
        spin +
        release.spin * z +
        (release.region === 2 ? 0.52 * local * release.spin : 0);
      // Translation is already in the victim's frame. Only rotate the
      // local strike, or sideways throws can reverse on hitting the ground.
      const inertia = pose ? 0.76 : 0.31;
      const impulse = dt / height;
      return {
        x,
        y,
        z,
        torn,
        px:
          x -
          (Math.sin(a) * front + Math.cos(a) * side + inertia * carry.x) *
            impulse,
        py:
          y -
          (release.up * (pose ? 0.18 : 1) +
            inertia * carry.y +
            (torn ? 3.8 : 0.12) +
            release.spin * x) *
            impulse,
        pz:
          z -
          (Math.cos(a) * front - Math.sin(a) * side + inertia * carry.z) *
            impulse,
      };
    }
    const impulse = torn ? 2 : 1;
    const r = (random() - 0.5) * (torn ? 6 : 1.2);
    return {
      x,
      y,
      z,
      torn,
      px: x - (Math.sin(bearing) * speed + r + carry.x / height) * dt * impulse,
      py:
        y -
        (carry.y / height + random() * 0.67 + speed * (torn ? 1.24 : 0.6)) * dt,
      pz:
        z -
        (Math.cos(bearing) * speed + 0.32 + carry.z / height) * dt * impulse,
    };
  });
  const radii = [
    0.082, 0.103, 0.079, 0.046, 0.046, 0.052, 0.052, 0.049, 0.049, 0.057, 0.057,
  ];
  const inverseMass = [
    0.26, 0.21, 0.54, 1, 1, 0.89, 0.89, 0.74, 0.74, 0.58, 0.58,
  ];
  if (pose) {
    const lift = Math.max(0, ...points.map((p, i) => radii[i] - p.y));
    for (const p of points) {
      p.y += lift;
      p.py += lift;
    }
  }
  for (let i = 3; i < 7; i++)
    if (points[i].torn) {
      const p = points[i],
        q = points[i + 4];
      q.torn = true;
      q.px = q.x + (p.px - p.x) * 0.91;
      q.py = q.y + (p.py - p.y) * 0.91;
      q.pz = q.z + (p.pz - p.z) * 0.91;
    }
  // Use the same rest lengths even when different points leave at
  // different velocities. The link to a detached head is dropped.
  // Negative stiffness denotes unilateral constraints. Knees and elbows
  // can fold, but the skull and hands cannot pass through the torso.
  const stops = [
    [2, 3, -0.13],
    [2, 4, -0.13],
    [0, 3, -0.14],
    [0, 4, -0.14],
    [1, 3, -0.16],
    [1, 4, -0.16],
    [0, 5, -0.17],
    [0, 6, -0.17],
    [3, 4, -0.084],
    [5, 6, -0.096],
    [9, 10, -0.109],
    [1, 5, -0.24],
    [1, 6, -0.24],
  ];
  const links = constraints
    .concat(stops)
    .filter(
      ([a, b]) =>
        (!points[a].torn && !points[b].torn) || (a - b === 4 && a >= 7),
    )
    .map(([a, b, stiffness]) => {
      const p = points[a],
        q = points[b];
      const v = bones[a],
        w = bones[b];
      return {
        p,
        q,
        ratio: inverseMass[a] / (inverseMass[a] + inverseMass[b]),
        length:
          stiffness < 0
            ? -stiffness
            : Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2]),
        stiffness,
      };
    });
  const data = new Float32Array(frames * poseSize);
  const support = radii.slice();
  for (let f = 0; f < frames; f++) {
    for (const [i, p] of points.entries()) {
      const offset = f * poseSize + 4 * i;
      data[offset] = p.x;
      data[offset + 1] = p.y;
      data[offset + 2] = p.z;
      data[offset + 3] = Number(p.torn);
    }
    for (let step = 0; step < substeps; step++) {
      for (const p of points) {
        const { x, y, z, px, py, pz } = p;
        p.px = x;
        p.py = y;
        p.pz = z;
        p.x += (x - px) * 0.997;
        p.y += (y - py) * 0.997 - (9.81 * dt * dt) / height;
        p.z += (z - pz) * 0.997;
      }
      if (terrain) {
        const age = (f * substeps + step + 1) * dt;
        for (let j = 0; j < points.length; j++)
          support[j] = radii[j] + terrain(points[j].x, points[j].z, age);
      }
      for (let iteration = 0; iteration < 5; iteration++) {
        for (const { p, q, length, stiffness, ratio } of links) {
          const x = q.x - p.x,
            y = q.y - p.y,
            z = q.z - p.z;
          const sq = x * x + y * y + z * z;
          if (stiffness < 0 && sq >= length * length) continue;
          const corr =
            (stiffness < 0 ? 0.72 : stiffness) *
            (1 - length / (Math.sqrt(sq) || 0.001));
          const a = ratio * corr,
            b = corr - a;
          p.x += a * x;
          p.y += a * y;
          p.z += a * z;
          q.x -= b * x;
          q.y -= b * y;
          q.z -= b * z;
        }
        for (let j = 0; j < points.length; j++) {
          const p = points[j],
            floor = support[j];
          if (p.y >= floor) continue;
          const normal = Math.max(0, p.py - p.y);
          const vx = p.x - p.px,
            vz = p.z - p.pz;
          const friction = Math.min(
            1,
            (0.63 * normal) / (Math.hypot(vx, vz) || 1),
          );
          p.px += friction * vx;
          p.pz += friction * vz;
          p.y = floor;
          // Resting contacts dissipate small vibrations. Only the first
          // projection of a hard impact returns a fraction of its speed.
          p.py =
            floor -
            (iteration === 0
              ? 0.21 * Math.max(0, normal - (0.48 * dt) / height)
              : 0);
        }
      }
    }
  }
  return data;
}
