import * as T from "three";
// All parts are merged into a single indexed surface. Positions are in
// a two-metre bind pose, scaled at the skeleton root when rendering.
export type Point = [number, number, number];
export type Ring = [number, number, number, number?, number?];
const unit = new T.SphereGeometry(1, 12, 8),
  small = new T.SphereGeometry(1, 8, 5);
const v = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0),
  color = new T.Color();
const q = new T.Quaternion(),
  e = new T.Euler();
export class Form {
  pos: number[] = [];
  faces: number[] = [];
  paint: number[] = [];
  parts: number[] = [];
  part = 0;
  vertex(c: string, x: number, y: number, z: number) {
    this.pos.push(x, y, z);
    color.set("#" + c.slice(-6));
    this.paint.push(color.r, color.g, color.b);
    this.parts.push(this.part, c[0] === "*" ? 1 : c[0] === "+" ? 2 : 0);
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
      Math.max(w, h, d) > 0.092 ? unit : small,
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
    for (let i = 0; i < 20; i++)
      this.rod(
        c,
        point((i * Math.PI) / 10),
        point(((i + 1) * Math.PI) / 10),
        r,
        r,
        5,
      );
  }
  fabric(c: string, h: number, wide: number, points: boolean) {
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
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.paint, 3));
    g.setAttribute("section", new T.Float32BufferAttribute(this.parts, 2));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}
