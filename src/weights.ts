import * as T from "three";
// Rest-pose palm centres in normalized model space. Flood the triangle
// graph below the shoulder to keep sleeves separate from nearby skirts,
// scabbards and shields, even where their bounding boxes overlap.
const palms: Record<number, number[]> = {
  0: [0.157, 0.441, -0.011],
  1: [0.132, 0.467, 0.021],
  2: [0.151, 0.458, 0.077],
  6: [0.178, 0.452, 0.024],
  7: [0.232, 0.456, 0.052],
  12: [0.219, 0.451, 0.061],
  13: [0.214, 0.461, 0.036],
  14: [0.23, 0.481, 0.069],
};
export function bindHands(geo: T.BufferGeometry, k: number, h: number) {
  const a = geo.attributes.position;
  const weights = new T.Float32BufferAttribute(
    new Float32Array(a.count * 4),
    4,
  );
  geo.setAttribute("palm", weights);
  if (!palms[k]) return;
  const idx = geo.index!,
    faces: number[] = [],
    links: number[][] = [],
    seen = new Map<string, number>();
  const pts = Array.from({ length: a.count }, (_, i) => {
    const p = new T.Vector3().fromBufferAttribute(a, i).divideScalar(h);
    links.push([]);
    const key = p
      .toArray()
      .map((v) => Math.round(v * 1e5))
      .join(",");
    const other = seen.get(key);
    if (other !== undefined) {
      links[i].push(other);
      links[other].push(i);
    }
    seen.set(key, i);
    return p;
  });
  for (let j = 0; j < idx.count; j += 3) {
    const l = idx.getX(j),
      m = idx.getX(j + 1),
      n = idx.getX(j + 2);
    if (k === 0 || k === 2 || k === 1) {
      const p = pts[l].clone().add(pts[m]).add(pts[n]).divideScalar(3);
      // These two original sculpts have a downward sword and horizontal
      // bow baked into the hand. Replace them with moving equipment.
      if (k === 1 && p.x < -0.119 && p.y < 0.419 && p.z < -0.005) continue;
      if (k === 0 && p.x < -0.142 && p.y < 0.405) continue;
      if (
        k === 2 &&
        p.y < 0.61 &&
        (Math.abs(p.x) > 0.192 ||
          (p.y > 0.55 && p.z > 0.069 && Math.abs(p.x) > 0.075) ||
          (p.y > 0.392 && p.y < 0.47 && p.z > 0.077 && Math.abs(p.x) < 0.125))
      )
        continue;
    }
    faces.push(l, m, n);
    links[l].push(m, n);
    links[m].push(l, n);
    links[n].push(l, m);
  }

  for (const side of [-1, 1]) {
    if (side === 1 && ![2, 6, 7, 12].includes(k)) continue;
    const [x, y, z] = palms[k],
      center = new T.Vector3(side * x, y, z);
    const queue: number[] = [],
      visited = new Set<number>();
    const cutoff =
      k === 1
        ? 0.089
        : k === 0
          ? 0.117
          : k === 2
            ? 0.116
            : k === 6
              ? 0.136
              : 0.15;
    pts.forEach((p, i) => {
      if (p.distanceTo(center) < 0.046 && p.x * side > cutoff) queue.push(i);
    });
    for (let j = 0; j < queue.length; j++) {
      const i = queue[j],
        p = pts[i];
      if (visited.has(i)) continue;
      visited.add(i);
      if (p.y > 0.56 || p.y < 0.36 || p.x * side < 0.055) continue;
      if (k === 2 && (p.x * side < 0.111 || p.y < 0.401 || p.z < 0.003))
        continue;
      const weight = 1;
      weights.setXYZW(i, center.x, y, z, weight);
      queue.push(...links[i]);
    }
    pts.forEach((p, i) => {
      if (p.y < 0.555 || p.y > 0.79 || p.x * side < 0.07) return;
      const shoulder = T.MathUtils.smoothstep(
        p.x * side,
        cutoff - 0.043,
        cutoff + 0.005,
      );
      const w = shoulder * (1 - T.MathUtils.smoothstep(p.y, 0.603, 0.762));
      if (w > 0) weights.setXYZW(i, center.x, y, z, w);
    });
  }

  const trimmed: number[] = [];
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i],
      b = faces[i + 1],
      c = faces[i + 2];
    const x = weights.getW(a),
      y = weights.getW(b),
      z = weights.getW(c);
    if (Math.max(x, y, z) - Math.min(x, y, z) < 0.64) trimmed.push(a, b, c);
  }
  geo.setIndex(trimmed);
}
