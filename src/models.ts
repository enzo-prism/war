import * as T from "three";
import { bindHands } from "./weights";

const cube = new T.BoxGeometry().toNonIndexed();
const rock = new T.DodecahedronGeometry(0.5);
const shapes = new Map<string, T.BufferGeometry>();
export class Sculpt {
  p: number[] = [];
  c: number[] = [];
  add(
    g: T.BufferGeometry,
    color: string,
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
    const matrix = new T.Matrix4().makeRotationFromEuler(
      new T.Euler(rx, ry, rz),
    );
    matrix.scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    const v = new T.Vector3(),
      col = new T.Color(color),
      pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      this.p.push(v.x, v.y, v.z);
      this.c.push(col.r, col.g, col.b);
    }
    return this;
  }
  box(
    color: string,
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
    return this.add(cube, color, x, y, z, w, h, d, rx, ry, rz);
  }
  gem(
    color: string,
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
    return this.add(rock, color, x, y, z, w, h, d, rx, ry, rz);
  }
  tube(
    color: string,
    x: number,
    y: number,
    z: number,
    top: number,
    base: number,
    h: number,
    n = 8,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const key = [top / base, n].join("/");
    if (!shapes.has(key))
      shapes.set(
        key,
        new T.CylinderGeometry(top / base, 1, 1, n).toNonIndexed(),
      );
    return this.add(
      shapes.get(key)!,
      color,
      x,
      y,
      z,
      base,
      h,
      base,
      rx,
      ry,
      rz,
    );
  }
  translate(x: number, y: number, z: number) {
    for (let i = 0; i < this.p.length; i += 3) {
      this.p[i] += x;
      this.p[i + 1] += y;
      this.p[i + 2] += z;
    }
    return this;
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
}
export const colors = ["#1460dc", "#d11f2e"];
export const assets =
  "medieval-knight-character roman-legionary-soldier medieval-archer-character knight-on-horseback fantasy-giant-with-club vintage-world-war-tank special-forces-soldier world-war-i-soldier silverback-gorilla african-lion flying-dragon medieval-trebuchet soldier-in-camouflage-uniform samurai-warrior-character black-ninja-character spartan-hoplite-warrior roman-war-chariot brown-horse granite-cliff-rock agave-plant desert-saguaro-cactus brown-karoo-boulder snow-covered-pine-tree mossy-boulder coconut-palm-tree fern-bush granite-cliff-rock".split(
    " ",
  );
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const loader = new GLTFLoader();
export const heights = [
  1.87, 2.04, 1.84, 3.09, 3.58, 2.94, 1.84, 1.81, 1.68, 1.29, 4.92, 3.94, 1.83,
  1.99, 1.79, 2.06, 1.45, 2.26,
];
export type Asset = {
  geometry: T.BufferGeometry;
  material: T.MeshStandardMaterial;
};
const cache = new Map<number, Promise<Asset>>();
export function model(k: number) {
  if (!cache.has(k))
    cache.set(
      k,
      loader.loadAsync("/assets/" + assets[k] + ".glb").then(({ scene }) => {
        scene.updateWorldMatrix(true, true);
        let m!: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
        scene.traverse((o) => {
          if (o instanceof T.Mesh) m = o;
        });
        const g = m.geometry.applyMatrix4(m.matrixWorld);
        g.computeBoundingBox();
        const b = g.boundingBox!,
          d = b.getSize(new T.Vector3()),
          center = b.getCenter(new T.Vector3());
        g.translate(-center.x, -b.min.y, -center.z);
        const factor = (heights[k] || 1) / d.y;
        g.scale(factor, factor, factor);
        if (k === 5) g.scale(1.19, 1, 1.22);
        if (k === 3) {
          // Trim the display stand underneath the horse's hooves.
          const idx = g.index!,
            pos = g.attributes.position,
            faces = [];
          for (let j = 0; j < idx.count; j += 3) {
            const tri = [idx.getX(j), idx.getX(j + 1), idx.getX(j + 2)];
            if (tri.some((v) => pos.getY(v) > 0.076)) faces.push(...tri);
          }
          g.setIndex(faces);
          g.translate(0, -0.066, 0);
        }
        if (k < 18) bindHands(g, k, heights[k]);
        m.material.envMapIntensity = 0.84;
        return { geometry: g, material: m.material };
      }),
    );
  return cache.get(k)!;
}
export function equipment(k: number) {
  const m = new Sculpt(),
    steel = "#b7bdc7",
    iron = "#292725",
    wood = "#5c3620",
    brass = "#b79242";
  if (k === 0 || k === 13 || k === 14) {
    m.tube(wood, 0, 0, 0, 0.018, 0.018, 0.238);
    m.box(brass, 0, 0.113, 0, 0.183, 0.036, 0.039);
    m.tube(steel, 0, 0.514, 0, 0.022, 0.036, 0.797, 4);
    m.tube(steel, 0, 0.956, 0, 0, 0.022, 0.089, 4);
  } else if (k === 2) {
    const point = (a: number) =>
      new T.Vector3(0, Math.sin(a) * 0.87, (Math.cos(a) - 1) * 0.49);
    for (const sign of [-1, 1]) {
      const curve = new T.CatmullRomCurve3(
        Array.from({ length: 9 }, (_, i) => point(i * sign * 0.136)),
      );
      m.add(
        new T.TubeGeometry(curve, 16, 0.021, 7).toNonIndexed(),
        wood,
        0,
        0,
        0,
        1,
        1,
        1,
      );
      const tip = point(1.088);
      m.tube("#d6b587", 0, sign * tip.y * 0.5, tip.z, 0.003, 0.003, tip.y);
      for (const t of [0.17, 0.24, 0.31]) {
        const a = point(t * sign);
        m.tube(brass, 0, a.y, a.z, 0.024, 0.024, 0.023, -t * sign * 0.6);
      }
    }
    m.tube("#302319", 0, 0, 0, 0.024, 0.024, 0.23);
  } else if (k === 1) {
    m.tube(wood, 0, 0.06, 0, 0.02, 0.02, 2.045);
    m.tube(steel, 0, 1.266, 0, 0, 0.061, 0.391, 5);
  } else if ([6, 7, 12].includes(k)) {
    const len = k === 6 ? 0.41 : 0.861;
    m.box(k === 7 ? wood : iron, 0, 0, 0.06, 0.061, 0.091, 0.591);
    m.tube(
      iron,
      0,
      0.036,
      0.32 + len * 0.5,
      0.024,
      0.029,
      len,
      10,
      Math.PI / 2,
    );
    m.box(wood, 0, -0.026, -0.272, 0.054, 0.112, 0.255, 0.16);
    if (k !== 7) {
      m.box(iron, 0, -0.122, 0.12, 0.042, 0.195, 0.094, -0.19);
      m.tube(
        "#1b1b19",
        0,
        0.104,
        0.012,
        0.04,
        0.042,
        k === 12 ? 0.304 : 0.089,
        10,
        Math.PI / 2,
      );
      for (let i = 0; i < 8; i++)
        m.box("#46423c", 0, 0.003, 0.185 + i * 0.023, 0.082, 0.126, 0.016);
    } else m.tube(steel, 0, 0.065, 1.326, 0, 0.018, 0.283, 4, Math.PI / 2);
  } else return;
  return m.build();
}
