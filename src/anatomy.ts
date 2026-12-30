import type { Form } from "./sculpt";
const bell = (x: number, c: number, r: number) =>
  Math.exp(-(((x - c) / r) ** 2));
// Thorax and abdomen share one parametric surface. Muscle insertions
// adjust the silhouette and surface normals without overlapping spheres.
export function torso(
  g: Form,
  body: string,
  chest: string,
  b: number,
  w: number,
  d: number,
  m: number,
  slim: boolean,
) {
  const count = g.distant ? 16 : 60,
    divisions = g.distant ? 13 : 54;
  const profile = [
    [0.918, 0.136 * b, 0.099],
    [1.015, m, 0.129],
    [1.115, m * 0.966, 0.134],
    [1.22, m * 0.72 + w * 0.28, d * 0.805],
    [1.315, w * 0.84, d * 0.903],
    [1.394, w * 0.948, d * 0.96],
    [1.483, w, d],
    [1.532, w * 0.943, d * 0.914],
    [1.568, w * 0.84, 0.144],
    [1.607, w * 0.62, 0.115],
    [1.651, 0.091 * b, 0.087],
  ];
  const start = g.pos.length / 3;
  for (let j = 0; j <= divisions; j++) {
    const y = 0.918 + (0.733 * j) / divisions;
    let h = 1;
    while (h < profile.length - 1 && profile[h][0] < y) h++;
    const p = profile[h - 1],
      q = profile[h],
      u = (y - p[0]) / (q[0] - p[0]);
    // Cubic Hermite cross sections with limited slopes avoid sharp bands
    // at the clavicles, floating ribs, waist and iliac crest.
    const section = (k: number) => {
      const slope = (i: number) => {
        if (i === 0 || i === profile.length - 1) return 0;
        const v = profile[i],
          left = profile[i - 1],
          right = profile[i + 1];
        const a = (v[k] - left[k]) / (v[0] - left[0]),
          b = (right[k] - v[k]) / (right[0] - v[0]);
        return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
      };
      return (
        p[k] +
        (q[k] - p[k]) * u * u * (3 - 2 * u) +
        (q[0] - p[0]) * u * (1 - u) * ((1 - u) * slope(h - 1) - u * slope(h))
      );
    };
    const rx = section(1),
      rz = section(2);
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count,
        s = Math.sin(a),
        c = Math.cos(a);
      const x = rx * s,
        ax = Math.abs(x) / b;
      const pec =
        bell(ax, slim ? 0.088 : 0.122, slim ? 0.083 : 0.114) *
        bell(y, 1.452 + 0.04 * ax, slim ? 0.081 : 0.071);
      const central = bell(ax, 0, 0.014) * bell(y, 1.36, 0.235);
      const abs =
        bell(ax, 0.055, 0.054) *
        (bell(y, 1.292, 0.043) + bell(y, 1.209, 0.042) + bell(y, 1.129, 0.045));
      const flank = bell(ax, 0.149, 0.031) * bell(y - ax * 0.73, 1.15, 0.12);
      const collar = bell(y + ax * 0.24, 1.586, 0.017) * bell(ax, 0.111, 0.095);
      const serratus =
        bell(ax, 0.167, 0.044) *
        bell(y, 1.328, 0.101) *
        Math.cos((y + 0.52 * ax) * 106);
      const tendons =
        bell(ax, 0.083 + (y - 1.55) * 0.82, 0.021) * bell(y, 1.565, 0.054);
      const z =
        rz * c +
        (c > 0
          ? c *
            ((slim ? 0.046 : 0.032) * pec -
              0.009 * central +
              (slim ? 0.005 : 0.017) * abs +
              0.009 * flank +
              0.011 * collar +
              0.006 * serratus +
              0.007 * tendons)
          : c *
            (0.025 * bell(ax, 0.121, 0.081) * bell(y, 1.43, 0.13) -
              0.012 * central));
      g.vertex(y > 1.389 && c > 0.38 ? chest : body, x, y, z);
    }
    if (j) g.strip(start + (j - 1) * count, count);
  }
}
export function fist(g: Form, c: string, x: number, size: number) {
  const s = Math.sign(x);
  g.shell(c, [
    [0.795, 0.033 * size, 0.041 * size, x],
    [0.825, 0.054 * size, 0.067 * size, x, 0.008],
    [0.867, 0.061 * size, 0.065 * size, x, 0.007],
    [0.908, 0.05 * size, 0.05 * size, x],
  ]);
  for (let j = 0; j < 4; j++) {
    const fingerStart = g.detail.length;
    const z = (1.5 - j) * 0.032 * size + 0.011,
      y = 0.822 + 0.006 * j;
    const r = (0.022 - 0.001 * j) * size;
    g.egg(c, x + s * 0.039 * size, y + 0.013, z, r * 1.38, r * 1.63, r);
    g.rod(
      c,
      [x + s * 0.045 * size, y, z],
      [x + s * 0.027 * size, y - 0.042, z],
      r,
      r * 0.93,
    );
    g.egg(c, x + s * 0.025 * size, y - 0.041, z, r, r, r);
    g.rod(
      c,
      [x + s * 0.023 * size, y - 0.042, z],
      [x - s * 0.028 * size, y - 0.039, z],
      r,
      r * 0.93,
    );
    g.egg(c, x - s * 0.028 * size, y - 0.036, z, r, r, r);
    // Encode flexor pivots on the fingers only. The palm, wrist and weapon
    // remain rigid while the knuckles uncurl in a grab or a cast.
    for (let i = fingerStart; i < g.detail.length; i += 4) {
      g.detail[i] = -1 - j;
      g.detail[i + 1] = x + s * 0.041 * size;
      g.detail[i + 2] = y;
      g.detail[i + 3] = z;
    }
    if (!g.distant) {
      g.rod(
        c,
        [x + s * 0.04 * size, y + 0.024, z],
        [x + s * 0.035 * size, 0.914, z * 0.48],
        r * 0.37,
        r * 0.21,
      );
      g.rod(
        c,
        [x - s * 0.029 * size, y - 0.036, z],
        [x - s * 0.038 * size, y - 0.011, z],
        r,
        r * 0.83,
      );
    }
  }
  g.egg(
    c,
    x - s * 0.037 * size,
    0.858,
    0.051 * size,
    0.028 * size,
    0.056 * size,
    0.031 * size,
    0.39,
  );
  g.rod(
    c,
    [x - s * 0.053 * size, 0.831, 0.067 * size],
    [x - s * 0.055 * size, 0.807, 0.02 * size],
    0.024 * size,
    0.021 * size,
  );
  g.egg(
    c,
    x - s * 0.055 * size,
    0.807,
    0.02 * size,
    0.021 * size,
    0.021 * size,
    0.023 * size,
  );
}
