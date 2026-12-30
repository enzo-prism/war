import * as T from "three";
import type { Form, Point } from "./sculpt";

// The portrait file contains only the face and scalp of six CC0 MakeHuman
// shapes, registered to the same eye centres. All share one quad topology.
let data: Int16Array | undefined;
let pending: Promise<void> | undefined;
export let complexion: T.Texture | undefined;
export function preparePortraits() {
  return (pending ??= Promise.all([
    fetch("/head.bin").then(async (r) => {
      if (!r.ok) throw Error("head");
      return new Int16Array(await r.arrayBuffer());
    }),
    new T.TextureLoader().loadAsync("/complexion.webp"),
  ])
    .then(([mesh, tex]) => {
      if (mesh.length !== 2 + mesh[0] * 22 + mesh[1] * 4)
        throw Error("Invalid head mesh");
      data = mesh;
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      complexion = tex;
    })
    .catch(() => {
      console.warn("Using lightweight head meshes");
    }));
}
function shade(c: string, mul: number) {
  const col = new T.Color("#" + c.slice(-6)).multiplyScalar(mul);
  return "~" + col.getHexString();
}
// Tapered locks on a curved guide, with strand coordinates for highlights.
function lock(
  g: Form,
  c: string,
  a: Point,
  b: Point,
  d: Point,
  r: number,
  tip: number,
  seed: number,
  n = 8,
) {
  const start = g.pos.length / 3;
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    C = new T.Vector3(...d);
  const curve = new T.QuadraticBezierCurve3(A, B, C);
  const t = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3(),
    p = new T.Vector3();
  const ring = 5,
    axis = new T.Vector3(
      ...(Math.abs(d[0] - a[0]) > 0.12
        ? ([0, 1, 0] as Point)
        : ([1, 0, 0] as Point)),
    );
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    curve.getPoint(f, p);
    curve.getTangent(f, t);
    u.crossVectors(t, axis).normalize();
    v.crossVectors(u, t).normalize();
    const w =
      r * (0.78 + 0.44 * Math.sin(Math.PI * f)) * (1 - f * f) + tip * f * f;
    const hue = shade(
      c,
      (0.73 + 0.35 * Math.sin(3 * f)) * (0.97 + 0.24 * Math.sin(seed * 215)),
    );
    for (let j = 0; j < ring; j++) {
      const angle = (j * 2 * Math.PI) / ring;
      const x = w * Math.cos(angle),
        y = w * Math.sin(angle);
      g.vertex(
        hue,
        p.x + x * u.x + y * v.x,
        p.y + x * u.y + y * v.y,
        p.z + x * u.z + y * v.z,
      );
      g.surface(j / ring + seed, f, 0, 0);
    }
    if (i) g.strip(start + (i - 1) * ring, ring);
  }
}
function groom(g: Form, id: string, hair: string, width: number) {
  const is = (ids: string) => ids.split(" ").includes(id);
  const long = is("eve rogue wanda jean thor arthur kara diana widow shayera");
  const high = is("mark immortal gambit hank");
  const bald = is("lucan conquest cecil jonn maul ahsoka ventress");
  const crew = is("kregg thragg john");
  const w = width * 0.098;
  if (!bald && !is("masked dark magneto vision ollie")) {
    const height = high ? 0.074 : crew ? 0.014 : 0.043;
    // A continuous hairline from the widow's peak to the nape.
    const k = g.pos.length / 3;
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      for (let j = 0; j < 48; j++) {
        const a = (Math.PI * j) / 24,
          s = Math.sin(a),
          c = Math.cos(a);
        const low =
          (long || id === "mark" || id === "dark"
            ? 1.84 + 0.094 * c
            : 1.862 + 0.072 * c) +
          0.006 * Math.cos(a * 7) +
          0.003 * Math.sin(a * 21);
        const nape =
          Math.max(0, -c) *
          (1 - f) ** 3 *
          (id === "mark" || id === "dark" ? 0.53 : 1);
        const y = low + (2.006 + height * 0.35 - low) * f;
        const t = Math.sqrt(
          Math.max(
            0.0001,
            1 - Math.max(0, (y - 1.88) / (0.126 + height * 0.35)) ** 2,
          ),
        );
        g.vertex(
          shade(hair, 0.85),
          w * (1.044 - 0.21 * nape) * s * t,
          y,
          -0.013 + (0.143 - 0.047 * nape) * c * t,
        );
        g.surface(j / 48, f, 0, 0);
      }
      if (i) g.strip(k + (i - 1) * 48, 48);
    }
    // Thin flyaways and a scalloped edge break up the outline of the main locks.
    for (let j = 0; j < 86; j++) {
      const a = j * 2.39996,
        x = Math.cos(a),
        h = Math.sin(j * 13.6),
        v = Math.sin(j * 33.45);
      const y = 1.944 - Math.abs(x) * 0.032 + 0.009 * v;
      const sweep = is("kal nolan anissa eve kara") ? -0.038 : 0.012 * x;
      lock(
        g,
        shade(hair, 1.19 + 0.39 * h),
        [x * w, y, 0.113 - 0.053 * x * x],
        [
          x * w * 1.09 + sweep,
          2.037 + height * 1.39 - 0.056 * x * x + 0.015 * h,
          0.122 + 0.025 * v,
        ],
        [
          x * w * 0.71 + sweep * 0.44,
          1.958 + (high ? 0.056 : 0) - 0.052 * x * x + 0.014 * h,
          -0.141 - 0.012 * v,
        ],
        0.0016 + 0.00072 * h,
        0.00014,
        j * 0.324,
        9,
      );
    }
    for (let j = -22; j <= 22; j++) {
      const x = j / 22,
        l = Math.abs(x),
        salt = Math.sin(j * 32.15);
      const y =
        1.941 -
        l * l * 0.038 +
        (id === "nolan" ? 0.013 * Math.sin(l * 4) : 0.004 * salt);
      const sweep = is("kal nolan anissa eve kara") ? -0.043 : 0.015 * x;
      lock(
        g,
        hair,
        [w * x, y, 0.112 - 0.055 * l * l],
        [
          w * x + sweep,
          2.022 + height * 1.47 - 0.07 * l * l + salt * 0.007,
          0.124 - 0.017 * salt,
        ],
        [
          w * x * 0.88 + sweep * 0.4,
          1.912 + (high ? 0.058 : 0.013) - l * 0.064 + salt * 0.008,
          -0.137 - 0.012 * salt + 0.043 * l * l,
        ],
        0.014 + 0.003 * salt,
        0.00065,
        j * 0.171,
      );
    }
  }
  for (const s of [-1, 1]) {
    if (
      !is("lucan jonn masked dark magneto vision ollie ventress maul ahsoka")
    ) {
      const silver = is("nolan conquest cecil") ? "babac3" : hair;
      for (let j = 0; j < 18; j++) {
        const f = j / 17;
        lock(
          g,
          silver,
          [s * w * (0.95 - 0.21 * f), 1.856 + 0.048 * f, 0.046 + 0.033 * f],
          [s * w * 1.19, 1.923 + 0.047 * f, -0.004],
          [s * w * 0.66, 1.807 + 0.12 * f, -0.127],
          0.011,
          0.003,
          j * 0.17,
        );
      }
      for (let j = 0; j < 7; j++)
        lock(
          g,
          silver,
          [s * w, 1.91, 0.027 + j * 0.004],
          [s * w * 1.02, 1.868, 0.031 + j * 0.003],
          [s * w * 0.97, 1.843 + 0.025 * (j / 7), 0.057],
          0.007,
          0.001,
          j,
        );
    }
    if (long)
      for (let j = 0; j < 55; j++) {
        const t = (j % 18) / 17;
        const loose = j >= 18,
          phase = Math.sin(j * 12.33),
          curl = Math.cos(j * 5.81);
        lock(
          g,
          hair,
          [s * w * t, 1.976 - 0.076 * t, -0.064 + 0.05 * t],
          [
            s * (0.11 + 0.057 * t + 0.023 * phase),
            1.92 + 0.05 * curl,
            -0.27 + 0.29 * t + 0.045 * phase,
          ],
          [
            s * (0.135 + 0.042 * t + 0.024 * curl),
            1.46 + 0.095 * Math.sin(j * 41) + 0.13 * Number(id === "widow"),
            -0.21 + 0.25 * t + 0.046 * phase,
          ],
          loose ? 0.0031 : 0.023,
          loose ? 0.00034 : 0.0016,
          j * 0.234,
          10,
        );
      }
    if (is("nolan thragg kregg vidor conquest lucan argall thaedus kenobi")) {
      const pale = is("conquest argall thaedus"),
        len = id === "conquest" ? 0.087 : id === "kregg" ? 0.015 : 0.038;
      for (let j = 0; j < 23; j++) {
        const f = j / 22;
        lock(
          g,
          pale ? "c9c7c0" : hair,
          [s * (0.001 + 0.034 * f), 1.793 - 0.006 * f, 0.145 - 0.009 * f],
          [s * (0.028 + 0.029 * f), 1.782 + 0.006 * f, 0.15 - 0.024 * f],
          [
            s * (0.014 + 0.054 * f),
            1.778 - len * f * f - 0.007 * Math.sin(j * 67),
            0.141 - 0.037 * f * f,
          ],
          id === "kregg" ? 0.004 : 0.0074,
          0.0004,
          j * 0.147,
          5,
        );
      }
    }
    if (
      is("immortal dark thaedus argall vidor hank ollie arthur logan kenobi")
    ) {
      for (let j = 0; j < 24; j++) {
        const f = j / 23;
        lock(
          g,
          hair,
          [s * 0.092 * f, 1.756 + 0.082 * f * f, 0.13 - 0.085 * f * f],
          [s * 0.088 * f, 1.7 + 0.042 * f, 0.128 - 0.049 * f * f],
          [
            s * 0.069 * f,
            1.672 +
              0.04 * f -
              (is("thaedus argall") ? 0.091 : 0) +
              0.007 * Math.sin(j * 45),
            0.103 - 0.04 * f,
          ],
          0.013,
          0.002,
          j * 0.18,
        );
      }
    }
  }
}
export function portrait(
  g: Form,
  id: string,
  skin: string,
  hair: string,
  alias: string,
) {
  const m = data;
  if (!m || g.distant) return false;
  const is = (ids: string) => ids.split(" ").includes(id);
  const female = is(
    "eve thula anissa rogue wanda jean storm widow shayera diana kara ahsoka ventress",
  );
  const old = is("conquest cecil argall thaedus");
  const dark = is("lucan john dark storm");
  const giant = is("hulk hank"),
    square = giant || is("nolan kal thragg conquest bruce");
  const width = giant
    ? 1.19
    : female
      ? 0.94
      : is("mark cecil scott")
        ? 0.96
        : 1.04;
  const morph = dark
    ? female
      ? 4
      : 3
    : female
      ? 2
      : old
        ? 1
        : id === "mark"
          ? 5
          : 0;
  const tile = dark ? 2 : old ? 3 : female ? 1 : 0;
  const pigment = dark
    ? "ffefe7"
    : is("hulk hank kurt jonn vision peter maul ahsoka ventress")
      ? skin
      : female
        ? "ffe2e4"
        : is("thragg kregg")
          ? "d3b7a9"
          : "f0dbd1";
  const n = m[0],
    base = g.pos.length / 3;
  const sy = female ? 0.121 : 0.115,
    sx = width * 0.132,
    sz = female ? 0.138 : 0.132;
  const offset = 2 + n * 18;
  for (let i = 0; i < n; i++) {
    const idx = 2 + (n * morph + i) * 3;
    const a = m[idx] / 1e4,
      b = m[idx + 1] / 1e4,
      c = m[idx + 2] / 1e4;
    const chin = Math.max(0, Math.min(1, (-b - 0.43) * 1.63));
    const neck =
      Math.min(1, Math.max(0, (-b - 0.79) * 2.55)) *
      Math.min(1, Math.max(0, (-c - 0.27) * 3.7));
    const x =
      a *
      sx *
      (1 - 0.32 * neck) *
      (1 + chin * (square ? 0.245 : female ? -0.034 : 0.072));
    const y = 1.858 + b * sy - (square ? 0.007 : 0) * chin;
    const z =
      (0.098 + c * sz + (giant ? 0.013 : 0.004) * chin) * (1 - neck * 0.65);
    const j = offset + 2 * i,
      u = m[j] / 20000,
      v = m[j + 1] / 20000;
    g.vertex(u < 0 ? (c > -0.67 ? "471c1b" : skin) : "^" + pigment, x, y, z);
    g.surface(
      (u + (tile % 2)) * 0.5,
      (v + 1 - Math.floor(tile / 2)) * 0.5,
      (m[j + 2 * n] * sy) / 50000,
      (m[j + 2 * n + 1] * sy) / 50000,
    );
  }
  for (let j = offset + 4 * n; j < m.length; j += 4) {
    const a = m[j] + base,
      b = m[j + 1] + base,
      c = m[j + 2] + base,
      d = m[j + 3] + base;
    g.faces.push(a, b, d, b, c, d);
  }
  const mask = is("mark dark");
  if (mask) {
    const cloth = id === "dark" ? "211d31" : "e9b91c";
    g.shell(
      cloth,
      [
        [1.807, 0.102, 0.118, 0, 0.004],
        [1.824, 0.115, 0.145],
        [1.91, 0.122, 0.139],
        [1.974, 0.098, 0.108],
      ],
      32,
    );
    for (const s of [-1, 1]) {
      g.rod(
        cloth,
        [s * 0.092, 1.848, 0.076],
        [s * 0.066, 1.727, 0.094],
        0.023,
        0.01,
      );
      g.egg(
        "131726",
        s * 0.054,
        1.859,
        0.133,
        0.061,
        0.047,
        0.021,
        0,
        s * 0.37,
        s * 0.19,
      );
      g.egg(
        "*bddce8",
        s * 0.054,
        1.859,
        0.14,
        0.057,
        0.043,
        0.021,
        0,
        s * 0.37,
        s * 0.19,
      );
    }
  }
  for (const s of [-1, 1]) {
    const cx = s * 0.293 * sx;
    if (id === "vidor" || (id === "kregg" && s < 0)) {
      g.egg("*473537", cx, 1.858, 0.119, 0.054, 0.034, 0.022, 0, s * 0.34);
      g.egg("+e44013", cx, 1.858, 0.135, 0.042, 0.023, 0.012, 0, s * 0.34);
    } else if (!mask && alias !== "masked") {
      if (is("storm jonn kurt")) {
        g.egg(
          id === "jonn" ? "+ec271c" : id === "kurt" ? "+ffc229" : "+d9f3ff",
          cx,
          1.858,
          0.102,
          0.023,
          0.019,
          0.019,
        );
      } else {
        g.egg("@e4dcd0", cx, 1.858, 0.098, 0.164 * sx, 0.0197, 0.021);
        const iris = g.pos.length / 3;
        g.egg("@13131b", cx, 1.858, 0.118, 0.0083, 0.0083, 0.002);
        g.egg(
          "@" + (is("kal eve diana kara") ? "377a88" : "70452c"),
          cx,
          1.858,
          0.119,
          0.0068,
          0.0068,
          0.0015,
        );
        g.egg("@0d0a0b", cx, 1.858, 0.12, 0.0038, 0.0038, 0.001);
        for (let i = iris; i < g.pos.length / 3; i++) {
          g.detail[4 * i] = (g.pos[3 * i] - cx) / 0.0083;
          g.detail[4 * i + 1] = (g.pos[3 * i + 1] - 1.858) / 0.0083;
          g.detail[4 * i + 2] = 2;
        }
        // Slightly raised limbal rim and eyelid margin.
        for (let n = 0; n < 7; n++) {
          const edge = (j: number): Point => {
            const u = j / 7;
            return [
              cx + (u - 0.5) * 0.035,
              1.858 + 0.0068 * Math.sin(u * Math.PI),
              0.119 - 0.009 * (2 * u - 1) ** 2,
            ];
          };
          g.rod("~352322", edge(n), edge(n + 1), 0.00076, 0.00064, 5);
        }
      }
      if (!is("vision jonn"))
        for (let j = 0; j < 7; j++) {
          const h = 1.876 + j * 0.00081;
          lock(
            g,
            old ? "917368" : hair,
            [s * 0.013, h - 0.006, 0.135],
            [s * 0.042, h + 0.011, 0.14],
            [s * 0.071, h + 0.003, 0.114],
            female ? 0.0016 : 0.0023,
            0.0006,
            j * 0.23,
            6,
          );
        }
    }
  }
  if (id === "cecil" || id === "conquest")
    g.rod(
      "8e4d45",
      [-0.057, 1.823, 0.122],
      [-0.026, 1.948, 0.126],
      0.003,
      0.001,
    );
  groom(g, alias === "masked" ? "masked" : id, hair, width);
  return true;
}
