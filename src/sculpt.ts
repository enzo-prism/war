import * as T from "three";
// All parts are merged into a single indexed surface. Positions are in
// a two-metre bind pose, scaled at the skeleton root when rendering.
export type Point = [number, number, number];
export type Ring = [number, number, number, number?, number?];
const unit = new T.SphereGeometry(1, 16, 10),
  small = new T.SphereGeometry(1, 8, 5);
const far = new T.SphereGeometry(1, 7, 5),
  tiny = new T.SphereGeometry(1, 5, 3);
const v = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0),
  color = new T.Color();
const q = new T.Quaternion(),
  e = new T.Euler();
export class Form {
  constructor(readonly distant = false) {}
  pos: number[] = [];
  faces: number[] = [];
  paint: number[] = [];
  parts: number[] = [];
  detail: number[] = [];
  surface(u: number, v: number, blink: number, strain: number) {
    const j = this.detail.length - 4;
    this.detail[j] = u;
    this.detail[j + 1] = v;
    this.detail[j + 2] = blink;
    this.detail[j + 3] = strain;
  }
  part = 0;
  vertex(c: string, x: number, y: number, z: number) {
    this.pos.push(x, y, z);
    color.set("#" + c.slice(-6));
    this.paint.push(color.r, color.g, color.b);
    this.detail.push(0, 0, 0, 0);
    this.parts.push(this.part, Math.max(0, " *+^~@!".indexOf(c[0])));
  }
  solid(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rot: T.Quaternion,
  ) {
    const k = this.pos.length / 3,
      a = g.attributes.position,
      b = g.index!;
    for (let j = 0; j < a.count; j++) {
      v.fromBufferAttribute(a, j);
      v.set(v.x * w, v.y * h, v.z * d).applyQuaternion(rot);
      this.vertex(c, x + v.x, y + v.y, z + v.z);
    }
    for (let j = 0; j < b.count; j++) this.faces.push(k + b.getX(j));
  }
  egg(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.solid(
      (this.part === 1 && Math.max(w, h, d) > 0.03) || Math.max(w, h, d) > 0.092
        ? this.distant
          ? far
          : unit
        : this.distant
          ? tiny
          : small,
      c,
      x,
      y,
      z,
      w,
      h,
      d,
      q.setFromEuler(e.set(rx, ry, rz, "YXZ")),
    );
  }
  rod(c: string, a: Point, b: Point, r: number, end = r, n = 8) {
    if (this.distant) n = Math.min(n, 6);
    const delta = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = delta.length();
    q.setFromUnitVectors(axis, delta.normalize());
    const k = this.pos.length / 3;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const t = (i * 2 * Math.PI) / n,
          s = j ? end : r;
        v.set(s * Math.sin(t), j * len, s * Math.cos(t)).applyQuaternion(q);
        this.vertex(c, v.x + a[0], v.y + a[1], v.z + a[2]);
      }
    this.strip(k, n);
  }
  strip(k: number, n: number) {
    for (let i = 0; i < n; i++) {
      const l = k + i,
        r = k + ((i + 1) % n);
      this.faces.push(l, r, l + n, r, r + n, l + n);
    }
  }
  shell(c: string, rings: Ring[], n = 16) {
    if (this.distant) n = Math.min(9, n);
    const k = this.pos.length / 3;
    for (const [j, [y, xr, zr, x = 0, z = 0]] of rings.entries()) {
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n;
        this.vertex(c, x + xr * Math.sin(a), y, z + zr * Math.cos(a));
      }
      if (j) this.strip(k + (j - 1) * n, n);
    }
  }
  loop(
    c: string,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    r: number,
    angle = 0,
  ) {
    const point = (a: number): Point => [
      x +
        rx * Math.cos(a) * Math.cos(angle) -
        ry * Math.sin(a) * Math.sin(angle),
      y +
        rx * Math.cos(a) * Math.sin(angle) +
        ry * Math.sin(a) * Math.cos(angle),
      z,
    ];
    const count = this.distant ? 9 : 20;
    for (let i = 0; i < count; i++)
      this.rod(
        c,
        point((i * 2 * Math.PI) / count),
        point(((i + 1) * 2 * Math.PI) / count),
        r,
        r,
        5,
      );
  }
  // One tapered volume from the elbow to the acromion, with the
  // triceps shifted back relative to the biceps and deltoid.
  arm(c: string, cap: string, x: number, b: number) {
    const side = Math.sign(x);
    const row = (
      y: number,
      w: number,
      d: number,
      offset: number,
      z: number,
    ): Ring => [y, w * b, d * b, x + side * offset * b, z];
    const boundary = row(1.443, 0.108, 0.119, -0.003, -0.003);
    const base = this.pos.length / 3;
    this.shell(
      c,
      [
        row(1.148, 0.04, 0.05, 0, -0.009),
        row(1.182, 0.073, 0.076, 0.002, -0.009),
        row(1.228, 0.081, 0.087, 0.006, -0.007),
        row(1.279, 0.087, 0.103, 0.008, 0.005),
        row(1.341, 0.097, 0.116, 0.004, 0.009),
        row(1.389, 0.095, 0.112, -0.002, 0.006),
        boundary,
      ],
      24,
    );
    this.shell(
      cap,
      [
        boundary,
        row(1.49, 0.119, 0.124, -0.009, -0.004),
        row(1.538, 0.117, 0.114, -0.012, -0.005),
        row(1.58, 0.096, 0.093, -0.019, -0.006),
        row(1.609, 0.063, 0.068, -0.031, -0.006),
        row(1.626, 0.007, 0.013, -0.049, -0.006),
      ],
      24,
    );
    // Separate the triceps, biceps and deltoid insertions. Maintain the
    // cross section where the upper arm meets the elbow.
    for (let j = base * 3; j < this.pos.length; j += 3) {
      const y = this.pos[j + 1],
        dx = this.pos[j] - x,
        z = this.pos[j + 2];
      const peak = (center: number, width: number) =>
        Math.exp(-(((y - center) / width) ** 2));
      const split = Math.exp(-((z * z) / 0.00055));
      const flex = peak(1.335, 0.093);
      this.pos[j] =
        x +
        dx *
          (0.95 + (0.058 - 0.148 * split) * flex + 0.079 * peak(1.518, 0.072));
      this.pos[j + 2] *=
        0.945 +
        (z > 0 ? 0.14 : 0.06) * flex -
        0.094 * peak(1.428 + 0.058 * side * dx, 0.03);
    }
  }
  bootDetails(c: string, x: number, b: number) {
    this.shell(c, [
      [0.004, 0.076 * b, 0.135, x, 0.073],
      [0.021, 0.082 * b, 0.146, x, 0.078],
      [0.049, 0.077 * b, 0.137, x, 0.071],
    ]);
    for (let j = 0; j < 3; j++) {
      const y = 0.103 + j * 0.028;
      this.rod(
        c,
        [x, y, -0.002],
        [x, y + 0.012, -0.002],
        0.073 * b,
        0.07 * b,
        12,
      );
    }
    this.rod(c, [x, 0.477, 0], [x, 0.486, 0], 0.087 * b, 0.086 * b, 14);
  }
  hasCape = false;
  fabric(c: string, h: number, wide: number, points: boolean) {
    this.hasCape = true;
    this.part = 10;
    const start = this.pos.length / 3;
    for (let j = 0; j <= 16; j++)
      for (let i = 0; i <= 24; i++) {
        const u = i / 12 - 1,
          v = j / 16;
        this.vertex(
          c,
          u * (0.286 + wide * v),
          1.59 -
            h * v -
            (points ? 0.137 * Math.cos(u * Math.PI * 4) * v ** 6 : 0),
          -0.116 -
            v * 0.33 -
            0.058 * Math.cos(u * 11) * v -
            0.073 * (1 - u * u),
        );
        if (i * j) {
          const b = start + j * 25 + i;
          this.faces.push(b - 26, b - 1, b, b - 26, b, b - 25);
        }
      }
    this.part = 0;
  }
  finish() {
    const g = new T.BufferGeometry();
    g.userData.hasCape = this.hasCape;
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.paint, 3));
    g.setAttribute("section", new T.Float32BufferAttribute(this.parts, 2));
    g.setAttribute("detail", new T.Float32BufferAttribute(this.detail, 4));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    // Precompute local cavity shading once per shared mesh. A compact
    // voxel field preserves fine seams without any per-frame light probes.
    const p = g.attributes.position,
      n = g.attributes.normal,
      c = g.attributes.color;
    const field = new Set<number>();
    const key = (x: number, y: number, z: number) =>
      Math.round(x * 39) +
      Math.round(y * 39) * 256 +
      Math.round(z * 39) * 65536;
    for (let i = 0; i < p.count; i++)
      field.add(key(p.getX(i), p.getY(i), p.getZ(i)));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const nx = n.getX(i),
        ny = n.getY(i),
        nz = n.getZ(i);
      let occ = 0;
      for (let j = 0; j < 6; j++) {
        const dx = j === 0 ? 1 : j === 1 ? -1 : 0,
          dy = j === 2 ? 1 : j === 3 ? -1 : 0,
          dz = j === 4 ? 1 : j === 5 ? -1 : 0;
        const along = nx * dx + ny * dy + nz * dz;
        if (along < -0.4) continue;
        for (const d of [0.034, 0.064, 0.094]) {
          if (
            field.has(
              key(
                x + (nx + 0.78 * dx) * d,
                y + (ny + 0.78 * dy) * d,
                z + (nz + 0.78 * dz) * d,
              ),
            )
          ) {
            occ += 0.14 - d * 0.61;
            break;
          }
        }
      }
      const mul = Math.max(0.54, 1 - occ) * (0.94 + 0.067 * ny);
      c.setXYZ(i, c.getX(i) * mul, c.getY(i) * mul, c.getZ(i) * mul);
    }
    g.computeBoundingSphere();
    return g;
  }
}
