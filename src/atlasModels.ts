import { torso, fist as drawFist } from "./anatomy";
import { Form, type Point } from "./sculpt";
import { face } from "./faces";
import { hero } from "./cast";
import { uniforms, cyborg, costume } from "./duelists";
import { mech } from "./mech";
const K = "101221",
  B = "1d356d",
  Y = "ffbc16",
  R = "bc182b",
  W = "eff5ff",
  S = "*bbc8df",
  G = "*d59933",
  D = "*323845",
  P = "5d2683",
  A = "207244",
  L = "be7752",
  F = "f0b38a",
  T = "2a1a18",
  H = "f2c257",
  C = "+88f7ff";
// Faceted armor with cut corners, or a decal inset in the surface of the suit.
export class Gear extends Form {
  panel(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    const start = this.pos.length / 3;
    for (const face of [-1, 1])
      for (const [a, b] of [
        [-0.78, -1],
        [0.78, -1],
        [1, -0.78],
        [1, 0.78],
        [0.78, 1],
        [-0.78, 1],
        [-1, 0.78],
        [-1, -0.78],
      ]) {
        const u = w * a,
          v = h * b;
        this.vertex(
          c,
          x + Math.cos(r) * u - Math.sin(r) * v,
          y + Math.sin(r) * u + Math.cos(r) * v,
          z + d * face,
        );
      }
    for (let i = 0; i < 8; i++) {
      const l = start + i,
        m = start + ((i + 1) % 8);
      this.faces.push(l, m, m + 8, l, m + 8, l + 8);
      if (i > 0 && i < 7) this.faces.push(start + 8, l + 8, m + 8, start, m, l);
    }
  }
  line(c: string, r: number, ...points: Point[]) {
    for (let i = 1; i < points.length; i++)
      this.rod(c, points[i - 1], points[i], r);
  }
  star(c: string, x: number, y: number, z: number, r: number) {
    const k = this.pos.length / 3;
    this.vertex(c, x, y, z + 0.005);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        d = r * (i % 2 ? 0.45 : 1);
      this.vertex(c, x - d * Math.sin(a), y + d * Math.cos(a), z);
      this.faces.push(k, k + 1 + i, k + 1 + ((i + 1) % 10));
    }
  }
}
// Torso, shorts, boots, gloves, belt, skin, hair and mantle.
const kit: Record<string, string[]> = {
  ...uniforms,
  logan: [Y, B, B, B, R, F, K],
  scott: [B, Y, Y, Y, Y, F, "864632"],
  storm: [W, W, W, W, G, "75422e", W, W],
  jean: ["eca045", "eca045", B, B, B, F, "af3517"],
  rogue: [Y, A, Y, Y, "75361f", F, "7b301a"],
  gambit: ["da3761", K, B, B, K, F, "8c3119", "73482f"],
  kurt: [K, K, W, W, R, "2255a1", K],
  hank: ["265aaa", K, "255397", "255397", R, "2356a2", "12254c"],
  magneto: [R, P, P, P, P, F, W, P],
  peter: [R, S, R, S, K, S, K],
  tony: ["*a41419", "*b51d26", "*ac1c1b", "*af1922", G, G, R],
  steve: ["203e70", "253566", "793632", "753124", "553427", F, B],
  thor: [D, "1b2235", K, S, G, F, H, R],
  hulk: ["568840", "45234f", "598945", "508035", "402441", "5c9348", "172519"],
  panther: [K, K, K, K, D, K, K],
  widow: ["191f2c", K, K, K, D, F, "972719"],
  clint: ["2f1e32", K, K, K, "582550", F, "734b35"],
  wanda: ["8c1029", "46172e", "4f1a29", R, K, F, "80251a", "9e1430"],
  vision: ["235243", "1b4a42", G, R, G, "b1264c", R, "d6af43"],
  spidey: [R, B, R, R, R, R, R],
  kal: ["1855a8", R, R, F, Y, F, K, R],
  bruce: ["4a5062", K, K, K, G, F, K, K],
  diana: [R, B, R, S, G, F, K],
  flash: [R, R, Y, R, Y, F, R],
  john: ["088b43", K, K, W, K, "713d29", K],
  shayera: [Y, "28503b", R, Y, K, F, "b74721"],
  jonn: ["41794a", B, B, "458253", R, "4b9251", "4b9251", B],
  arthur: ["cc8b5f", "204131", K, "c3855b", G, "c78c62", H],
  ollie: [A, "1c382c", "6c4026", "673620", "6a3f1e", F, H],
  kara: [W, B, R, F, Y, F, H, R],
};
export function atlasModel(k: number, distant = false) {
  const g = new Gear(distant);
  const { id, build: b } = hero(k)!;
  if (id === "grievous") return cyborg(g, b);
  if (k >= 57 && k <= 66) return mech(g, id, b);
  const [body, short, boot, glove, belt, skin, hair, cape] = kit[id];
  const is = (s: string) => s.split(" ").includes(id);
  const slim = is(
    "rogue wanda jean storm widow shayera diana kara ahsoka ventress",
  );
  const giant = is("hank hulk"),
    bare = is("logan thor diana clint hulk arthur shayera kara"),
    bow = is("clint ollie");
  const w = (slim ? 0.235 : giant ? 0.305 : 0.285) * b,
    d = slim ? 0.15 : 0.18,
    m = (slim ? 0.154 : 0.18) * b;
  const legs = is("scott kal bruce flash magneto")
    ? body
    : is("rogue")
      ? Y
      : is("kara diana")
        ? skin
        : id === "tony"
          ? G
          : short;
  const arm = bare
    ? skin
    : id === "rogue"
      ? A
      : id === "gambit"
        ? "774a31"
        : id === "tony"
          ? G
          : id === "spidey"
            ? B
            : id === "john"
              ? K
              : id === "peter"
                ? S
                : body;
  torso(g, body, body, b, w, d, m, slim);
  g.egg(short, 0, 0.964, 0, 0.198 * b, 0.134, 0.14);
  g.shell(belt, [
    [0.99, m + 0.028, 0.147],
    [1.057, m + 0.021, 0.15],
  ]);
  const collar = is(
    "spidey panther flash tony bruce steve scott vader maul luke ventress ahsoka kenobi wade slade",
  );
  const throat = collar ? body : "!" + skin;
  const neck = slim ? 0.068 : 0.083;
  g.shell(
    throat,
    [
      [1.591, 0.139 * b, 0.096, 0, -0.007],
      [1.633, 0.097 * b, 0.086, 0, -0.009],
      [1.671, neck * b, 0.077, 0, -0.014],
      [1.704, neck * b, 0.078, 0, -0.005],
      [1.748, neck * 1.05 * b, 0.088, 0, 0.003],
      [1.79, neck * 0.76 * b, 0.071, 0, 0.009],
    ],
    24,
  );
  if (!collar)
    for (const s of [-1, 1]) {
      g.rod(
        throat,
        [s * 0.023, 1.63, 0.065],
        [s * neck * 0.91 * b, 1.753, -0.002],
        0.012,
        0.018,
        9,
      );
    }
  if (cape)
    g.fabric(
      cape,
      id === "kara" ? 0.78 : 1.34,
      id === "bruce" ? 0.59 : 0.36,
      id === "bruce",
    );
  g.part = 0;
  const badge = is("scott hank logan jean rogue gambit peter");
  if (badge) {
    g.egg(R, 0, 1.025, 0.155, 0.053, 0.052, 0.014);
    for (const s of [-1, 1])
      g.rod(K, [s * 0.031, 1.056, 0.171], [-s * 0.031, 0.994, 0.171], 0.008);
  }
  if (is("kara diana"))
    g.shell(short, [
      [0.843, 0.284, 0.213],
      [1.015, m + 0.031, 0.146],
    ]);
  for (const s of [-1, 1]) {
    g.part = 0;
    const x = 0.304 * b * s,
      l = 0.108 * b * s,
      bulk = b * (slim ? 0.82 : 1);
    g.part = s < 0 ? 2 : 3;
    g.arm(
      arm === skin ? "!" + arm : arm,
      is("logan jean")
        ? B
        : id === "tony"
          ? body
          : arm === skin
            ? "!" + skin
            : arm,
      x,
      bulk,
    );
    if (is("scott widow steve jean"))
      g.rod(belt, [x, 1.362, 0], [x, 1.402, 0], 0.106 * bulk, 0.108 * bulk);
    if (id === "peter")
      for (let i = 0; i < 5; i++)
        g.rod(
          D,
          [x, 1.237 + i * 0.052, 0.021],
          [x, 1.242 + i * 0.052, 0.021],
          0.102 * bulk,
        );
    g.part = s < 0 ? 4 : 5;
    g.egg(arm, x, 1.193, 0, 0.083 * bulk, 0.092, 0.084 * bulk);
    const cuff = is("panther widow thor jonn")
      ? D
      : is("storm diana shayera")
        ? G
        : glove;
    g.shell(is("hulk hank arthur kara diana") ? skin : glove, [
      [0.868, 0.057 * bulk, 0.059 * bulk, x],
      [1.05, 0.087 * bulk, 0.098 * bulk, x],
      [1.135, 0.093 * bulk, 0.091 * bulk, x],
      [1.207, 0.056 * bulk, 0.06 * bulk, x],
    ]);
    if (!giant)
      g.rod(
        cuff,
        [x, 0.906, 0],
        [x, is("diana widow thor") ? 1.094 : 0.959, 0],
        0.075 * bulk,
        0.084 * bulk,
        14,
      );
    const hand = id === "diana" ? skin : glove;
    const fist = (giant ? 1.35 : 1) * bulk;
    drawFist(g, hand, x, fist);
    if (is("logan panther")) {
      const first = g.detail.length;
      for (let j = -1; j <= 1; j++)
        g.rod(
          S,
          [x, 0.829, 0.032 + j * 0.037],
          [
            x + s * 0.043,
            0.83 - (id === "logan" ? 0.466 : 0.172),
            0.185 + j * 0.08,
          ],
          id === "logan" ? 0.014 : 0.008,
          0.0005,
        );
      if (id === "logan")
        for (let j = first; j < g.detail.length; j += 4) g.detail[j] = 15;
    }
    if (id === "steve" && s > 0) {
      for (const [i, c] of [R, W, R, B].entries())
        g.egg(
          c,
          x,
          0.998,
          0.129 + i * 0.025,
          0.365 - i * 0.071,
          0.365 - i * 0.071,
          0.067,
        );
      g.star(W, x, 0.998, 0.276, 0.139);
    }
    if (id === "gambit" && s < 0)
      g.rod(S, [x, 0.02, -0.58], [x, 1.74, 0.62], 0.021);
    if (id === "gambit" && s > 0)
      for (let j = -1; j <= 1; j++)
        g.panel(
          "+ff39ae",
          x + j * 0.047,
          0.81,
          0.115,
          0.036,
          0.062,
          0.004,
          -j * 0.36,
        );
    if (id === "kurt") {
      g.rod(G, [x, 0.834, -0.066], [x, 0.834, 0.116], 0.022);
      g.rod(S, [x, 0.834, 0.116], [x + s * 0.11, 0.951, 0.851], 0.038, 0.002);
      g.rod(G, [x, 0.748, 0.105], [x, 0.916, 0.105], 0.018);
    }
    if (id === "arthur" && s > 0) {
      g.line(
        G,
        0.029,
        [x, 0.898, 0.068],
        [x, 0.664, 0.081],
        [x, 0.622, 0.181],
        [x, 0.731, 0.247],
      );
      g.rod(G, [x, 0.731, 0.247], [x, 0.774, 0.235], 0.03, 0.001);
    }
    if (is("thor shayera") && s < 0) {
      g.rod("572c15", [x, 0.83, -0.18], [x, 0.83, 0.436], 0.031);
      if (id === "thor") {
        g.panel(S, x, 0.83, 0.385, 0.093, 0.161, 0.103);
        for (const t of [-1, 1])
          g.panel(D, x, 0.83 + t * 0.132, 0.385, 0.098, 0.012, 0.109);
      } else {
        g.egg(G, x, 0.83, 0.433, 0.131, 0.129, 0.12);
        for (let j = 0; j < 9; j++)
          g.rod(
            G,
            [x, 0.83, 0.43],
            [
              x + Math.sin(j * 0.7) * 0.21,
              0.83 + Math.cos(j * 0.7) * 0.21,
              0.531,
            ],
            0.041,
            0.002,
          );
      }
    }
    if (id === "john" && s < 0)
      g.egg("+22ff65", x, 0.844, 0.107, 0.031, 0.032, 0.024);
    if (id === "tony") g.egg(C, x, 0.781, 0.04, 0.037, 0.021, 0.04);
    if (bow && s > 0) {
      const limb = id === "clint" ? "632974" : "406730";
      for (const t of [-1, 1]) {
        g.line(
          limb,
          0.021,
          [x, 0.856, 0.04],
          [x, 0.856 + t * 0.291, 0.014],
          [x, 0.856 + t * 0.518, -0.076],
          [x, 0.856 + t * 0.731, -0.264],
        );
        g.rod(S, [x, 0.856 + t * 0.731, -0.264], [x, 0.856, -0.325], 0.004);
      }
    }
    if (id === "diana" && s > 0)
      for (let j = 0; j < 4; j++)
        g.loop(G, x, 0.685, 0.081, 0.117 + j * 0.008, 0.189, 0.006, 0);
    g.part = s < 0 ? 6 : 7;
    g.shell(legs, [
      [0.487, 0.077 * b, 0.083, l],
      [0.621, 0.101 * b, 0.114, l],
      [0.798, 0.114 * b, 0.134, l],
      [0.91, 0.11 * b, 0.121, l],
      [0.965, 0.082 * b, 0.093, l],
    ]);
    if (id === "rogue" || id === "hulk")
      g.rod(short, [l, 0.65, 0], [l, 0.905, 0], 0.111 * b, 0.121 * b, 14);
    if (is("widow steve scott bruce ollie clint"))
      g.rod(belt, [l, 0.698, 0], [l, 0.744, 0], 0.117 * b, 0.119 * b, 14);
    g.part = s < 0 ? 8 : 9;
    g.egg(legs, l, 0.508, 0, 0.079 * b, 0.079, 0.084);
    g.shell(boot, [
      [0.051, 0.072 * b, 0.065, l],
      [0.15, 0.068 * b, 0.067, l],
      [0.342, 0.09 * b, 0.11, l, -0.019],
      [0.468, 0.086 * b, 0.093, l],
      [0.512, 0.072 * b, 0.078, l],
    ]);
    if (!giant) g.bootDetails(boot, l, b);
    g.egg(boot, l, 0.073, 0.065, 0.083 * b, 0.074, giant ? 0.189 : 0.149);
    if (!giant)
      g.rod(boot, [l, 0.425, 0], [l, 0.481, 0], 0.09 * b, 0.095 * b, 14);
  }
  if (uniforms[id]) {
    costume(g, id, b);
    return g.finish();
  }
  insignia(g, id, b, w, body);
  head(g, id, skin, hair, slim);
  return g.finish();
}
function insignia(g: Gear, id: string, b: number, w: number, body: string) {
  const is = (s: string) => s.split(" ").includes(id);
  g.part = 0;
  if (is("kal kara")) {
    for (const [i, c] of [R, Y].entries()) {
      const r = (1 - 0.16 * i) * (id === "kara" ? 0.86 : 1);
      g.shell(c, [
        [1.45 - 0.111 * r, 0.007, 0.012, 0, 0.202 + i * 0.01],
        [1.45 + 0.052 * r, 0.176 * r, 0.017, 0, 0.201 + i * 0.01],
        [1.45 + 0.103 * r, 0.12 * r, 0.018, 0, 0.197 + i * 0.01],
      ]);
    }
    g.line(
      R,
      0.017,
      [0.091, 1.512, 0.234],
      [0.052, 1.534, 0.234],
      [-0.069, 1.525, 0.234],
      [-0.098, 1.492, 0.234],
      [0.069, 1.459, 0.234],
      [0.044, 1.421, 0.234],
      [-0.029, 1.417, 0.234],
    );
  }
  if (id === "steve") {
    g.star(W, 0, 1.466, 0.207, 0.108);
    for (let i = -3; i <= 3; i++)
      g.rod(
        i % 2 ? R : W,
        [i * 0.044, 1.06, 0.14 - i * i * 0.004],
        [i * 0.049, 1.302, 0.169 - i * i * 0.005],
        0.025,
      );
  }
  if (id === "tony") {
    g.egg(S, 0, 1.473, 0.185, 0.092, 0.092, 0.031);
    g.egg(C, 0, 1.473, 0.2, 0.071, 0.071, 0.023);
  }
  if (is("john flash")) {
    g.egg(W, 0, 1.453, 0.193, 0.105, 0.105, 0.024);
    if (id === "john") {
      g.loop(A, 0, 1.453, 0.22, 0.05, 0.05, 0.014, 0);
      for (const s of [-1, 1])
        g.rod(
          A,
          [-0.071, 1.45 + s * 0.06, 0.22],
          [0.071, 1.45 + s * 0.06, 0.22],
          0.014,
        );
    } else
      g.line(
        G,
        0.021,
        [0.072, 1.575, 0.224],
        [-0.04, 1.441, 0.224],
        [0.04, 1.465, 0.224],
        [-0.07, 1.33, 0.224],
      );
  }
  if (id === "spidey") {
    g.egg(K, 0, 1.447, 0.204, 0.027, 0.054, 0.009);
    for (let j = 0; j < 5; j++)
      g.loop(K, 0, 1.469, 0.198, 0.045 * j, 0.036 * j, 0.002, 0);
  }
  if (id === "kurt")
    for (let i = 0; i < 21; i++) {
      const path = (j: number): Point => [
        0.47 * Math.sin(j * 0.17),
        0.99 - j * 0.033,
        -0.11 - j * 0.048,
      ];
      g.rod(B, path(i), path(i + 1), 0.024, 0.023);
      if (i === 20) g.rod(B, path(i), path(23), 0.066, 0.001);
    }
  if (id === "scott")
    g.rod(Y, [0.11, 1.035, 0.132], [0.13, 1.578, 0.166], 0.033);
  if (is("clint ollie"))
    for (let j = 0; j < 5; j++) {
      g.rod(K, [0.09, 1.23, -0.154], [0.187 + j * 0.036, 1.784, -0.17], 0.009);
      g.rod(
        id === "clint" ? P : A,
        [0.187 + j * 0.036, 1.784, -0.17],
        [0.192 + j * 0.037, 1.842, -0.17],
        0.016,
      );
    }
  for (const s of [-1, 1]) {
    if (is("logan bruce"))
      g.rod(
        id === "logan" ? K : "252b38",
        [s * 0.114, 1.872, 0.074],
        [s * 0.084, 1.718, 0.064],
        0.042,
        0.025,
      );
    if (id === "logan")
      for (let j = 0; j < 3; j++)
        g.rod(
          K,
          [s * (0.251 - j * 0.022), 1.456 - j * 0.115, 0.116],
          [s * 0.117, 1.372 - j * 0.093, 0.18 - j * 0.019],
          0.039,
          0.001,
        );
    if (id === "thor")
      for (let j = 0; j < 3; j++)
        g.egg(
          S,
          s * 0.133,
          1.534 - j * 0.165,
          0.164 - j * 0.017,
          0.068,
          0.061,
          0.024,
        );
    if (id === "spidey")
      for (let j = 0; j < 4; j++)
        g.line(
          K,
          0.006,
          [0, 1.45, 0.211],
          [s * 0.066, 1.421 + j * 0.022, 0.21],
          [s * 0.106, 1.366 + j * 0.057, 0.201],
        );
    if (id === "bruce") {
      g.egg(K, s * 0.078, 1.48, 0.2, 0.107, 0.041, 0.011, 0, 0, s * 0.15);
      for (let j = 0; j < 3; j++)
        g.rod(
          K,
          [s * 0.058 * j, 1.49, 0.208],
          [s * 0.06 * j, 1.361 + j * 0.04, 0.208],
          0.033,
          0.002,
        );
    }
    if (id === "storm") {
      g.egg(G, s * 0.143, 1.551, 0.164, 0.043, 0.043, 0.014);
      g.egg(R, s * 0.143, 1.551, 0.178, 0.029, 0.029, 0.011);
      g.line(
        G,
        0.012,
        [s * 0.26, 1.55, 0.102],
        [s * 0.16, 1.54, 0.169],
        [0, 1.51, 0.201],
      );
    }
    if (is("peter hank rogue diana vision kurt jean")) {
      const c = id === "jean" ? B : id === "kurt" ? R : id === "rogue" ? A : Y;
      g.line(
        c,
        id === "diana" ? 0.023 : 0.045,
        [s * w * 0.89, 1.563, 0.109],
        [s * 0.102, 1.438, 0.185],
        [0, id === "diana" ? 1.508 : 1.366, 0.176],
      );
    }
    if (id === "panther")
      for (let i = 0; i < 5; i++)
        g.rod(
          S,
          [s * (i * 0.045 + 0.018), 1.499 + i * 0.023, 0.208 - 0.014 * i],
          [s * (i * 0.048 + 0.018), 1.422 + i * 0.026, 0.21 - 0.013 * i],
          0.017,
          0.001,
        );
    if (is("gambit wanda rogue")) {
      const c =
        id === "gambit" ? "864d29" : id === "wanda" ? "7b1226" : "513822";
      g.rod(
        c,
        [s * 0.14, 1.257, 0.115],
        [s * 0.212, 1.668, 0.038],
        0.052,
        0.086,
      );
      g.egg(c, s * 0.241, 1.5, -0.02, 0.081, 0.156, 0.152);
    }
    if (id === "jonn" || id === "scott" || id === "arthur")
      g.rod(
        id === "jonn" ? R : id === "arthur" ? G : Y,
        [s * 0.255, 1.578, 0.131],
        [
          -s * (id === "jonn" ? 0.149 : 0.04),
          id === "jonn" ? 1.188 : 1.45,
          0.2,
        ],
        0.022,
      );
    if (id === "shayera") {
      g.part = s < 0 ? 12 : 13;
      for (let j = 0; j < 15; j++) {
        const y = 2.12 - 0.068 * j,
          x = 0.313 + 0.037 * j;
        g.egg(
          j % 2 ? "b1b4c5" : "e4e6f0",
          s * x,
          y - 0.29,
          -0.229 - j * 0.009,
          0.084,
          0.492 - 0.011 * j,
          0.049,
          0.18,
          0,
          -s * (0.96 - 0.047 * j),
        );
        g.rod(
          D,
          [s * 0.14, 1.483, -0.136],
          [s * (x + 0.15), y - 0.19, -0.26],
          0.046,
          0.008,
        );
      }
      g.part = 0;
    }
    if (is("widow bruce clint steve ollie"))
      for (let j = 0; j < 3; j++)
        g.panel(
          id === "bruce" ? G : "493737",
          s * (0.056 + j * 0.055),
          1.027,
          0.145 - j * 0.017,
          0.025,
          0.044,
          0.027,
        );
  }
}
function head(g: Gear, id: string, skin: string, hair: string, slim: boolean) {
  const is = (s: string) => s.split(" ").includes(id);
  g.part = 1;
  const mask = is("bruce flash logan steve"),
    full = is("panther spidey tony"),
    c =
      id === "flash" || id === "spidey"
        ? R
        : id === "logan"
          ? Y
          : id === "steve"
            ? B
            : id === "tony"
              ? "*ae1729"
              : K;
  if (full) {
    g.shell(
      c,
      [
        [1.701, 0.061, 0.081, 0, 0.052],
        [1.776, 0.112, 0.121, 0, 0.024],
        [1.917, 0.142, 0.157],
        [1.984, 0.125, 0.139],
        [2.03, 0.066, 0.071],
        [2.04, 0.01, 0.01],
      ],
      18,
    );
    if (id === "tony") {
      g.shell(G, [
        [1.723, 0.054, 0.023, 0, 0.131],
        [1.794, 0.087, 0.028, 0, 0.135],
        [1.9, 0.116, 0.042, 0, 0.127],
        [1.999, 0.095, 0.019, 0, 0.114],
      ]);
      g.rod(K, [-0.062, 1.778, 0.164], [0.062, 1.778, 0.164], 0.007);
      g.panel(c, 0, 1.983, 0.134, 0.046, 0.038, 0.018);
    }
  } else {
    face(
      g,
      mask
        ? "masked"
        : slim
          ? "anissa"
          : id === "jonn"
            ? "lucan"
            : id === "ollie"
              ? "masked"
              : id,
      skin,
      hair,
      id,
    );
    g.part = 1;
    if (mask) g.egg(c, 0, 1.911, -0.013, 0.149, 0.145, 0.164);
  }
  if (id === "scott") {
    g.panel(Y, 0, 1.864, 0.133, 0.145, 0.04, 0.037);
    g.panel(K, 0, 1.863, 0.171, 0.131, 0.024, 0.006);
    g.panel("+fa0115", 0, 1.863, 0.18, 0.122, 0.013, 0.006);
  }
  if (id === "magneto") {
    g.egg(R, 0, 1.97, -0.048, 0.152, 0.116, 0.161);
    g.shell(R, [
      [1.905, 0.141, 0.141],
      [1.939, 0.149, 0.152],
      [2.028, 0.122, 0.119],
      [2.083, 0.04, 0.045],
    ]);
    for (const s of [-1, 1])
      g.rod(
        R,
        [s * 0.103, 1.765, -0.021],
        [s * 0.083, 1.984, -0.052],
        0.043,
        0.068,
      );
    g.rod(P, [0, 2.067, 0.107], [0, 1.892, 0.177], 0.047, 0.008);
  }
  if (id === "steve") {
    for (const s of [-1, 1])
      g.rod(W, [s * 0.026, 1.927, 0.164], [0, 1.997, 0.151], 0.007);
    g.rod(W, [-0.02, 1.954, 0.162], [0.02, 1.954, 0.162], 0.006);
  }
  if (id === "jean" && g.distant)
    g.egg(hair, 0, 1.798, -0.19, 0.106, 0.286, 0.085, 0.52);
  if (id === "ollie") {
    g.rod(H, [0, 1.742, 0.108], [0, 1.631, 0.169], 0.064, 0.001);
    g.egg(A, 0, 1.992, -0.024, 0.17, 0.118, 0.195, 0, 0, -0.13);
  }
  if (id === "kal")
    g.egg(K, 0.025, 1.935, 0.136, 0.018, 0.052, 0.015, 0.12, 0, -0.32);
  if (is("wanda diana shayera"))
    g.egg(id === "diana" ? R : G, 0, 1.914, 0.155, 0.019, 0.026, 0.009);
  if (id === "vision") g.egg("+ffe972", 0, 1.91, 0.145, 0.018, 0.032, 0.009);
  if (id === "rogue")
    for (let j = 0; j < 4; j++)
      g.egg(
        W,
        -0.033 + j * 0.025,
        1.994,
        0.112,
        0.034,
        0.102,
        0.043,
        -0.61,
        0,
        -0.49,
      );
  if (id === "storm")
    for (let j = -2; j <= 2; j++)
      g.rod(
        W,
        [0.032 * j, 1.959, 0.039],
        [0.07 + j * 0.02, 2.213 - 0.024 * Math.abs(j), -0.057],
        0.059,
        0.004,
      );
  for (const s of [-1, 1]) {
    if (g.distant && is("arthur kara rogue wanda diana shayera thor widow"))
      for (let j = 0; j < 4; j++)
        g.egg(
          hair,
          s * (0.114 + 0.013 * j),
          1.79,
          -0.124 + 0.031 * j,
          0.055,
          id === "widow" ? 0.177 : 0.257,
          0.073,
          0.21,
          0,
          s * 0.121,
        );
    if (id === "hulk" && g.distant) {
      g.egg(
        skin,
        s * 0.057,
        1.891,
        0.131,
        0.079,
        0.029,
        0.034,
        0,
        s * 0.41,
        s * 0.25,
      );
      g.egg(skin, s * 0.04, 1.744, 0.122, 0.076, 0.059, 0.042);
      g.rod("242019", [0, 1.768, 0.164], [s * 0.073, 1.754, 0.151], 0.008);
    }
    if (is("arthur hank logan"))
      g.rod(
        hair,
        [s * 0.105, 1.864, 0.069],
        [s * 0.064, 1.723, 0.119],
        0.027,
        0.04,
      );
    if (id === "arthur") g.egg(hair, 0, 1.709, 0.098, 0.098, 0.068, 0.056);
    if (is("kurt hank hulk gambit"))
      for (let j = 0; j < 4; j++)
        g.rod(
          hair,
          [s * 0.027 * j, 1.978, 0.053],
          [s * (0.082 + j * 0.038), 2.119 - j * 0.019, -0.034],
          0.05,
          0.001,
        );
    if (is("jean magneto"))
      g.rod(
        id === "jean" ? B : R,
        [s * 0.114, 1.949, 0.062],
        [s * 0.105, 1.731, 0.046],
        0.049,
        0.034,
      );
    if (id === "magneto")
      g.rod(P, [s * 0.113, 1.927, 0.122], [0, 1.905, 0.161], 0.016);
    if (is("wanda diana shayera"))
      g.line(
        id === "wanda" ? R : G,
        0.022,
        [0, 1.904, 0.163],
        [s * 0.092, 1.955, 0.133],
        [s * 0.136, id === "diana" ? 1.935 : 2.082, 0.09],
      );
    if (id === "bruce" || id === "panther")
      g.rod(
        K,
        [s * 0.104, 1.98, -0.023],
        [s * 0.129, id === "bruce" ? 2.205 : 2.09, -0.058],
        0.054,
        0.001,
      );
    if (id === "logan" || id === "shayera")
      g.rod(
        K,
        [s * 0.084, 1.878, 0.106],
        [s * 0.226, 2.133, 0.014],
        0.081,
        0.002,
      );
    if (is("flash steve"))
      g.rod(
        id === "flash" ? G : W,
        [s * 0.143, 1.856, 0.023],
        [s * 0.17, 1.928, -0.117],
        0.022,
        0.004,
      );
    if (
      mask ||
      full ||
      is("shayera ollie") ||
      (g.distant && is("storm kurt jonn"))
    ) {
      const lens = id === "spidey";
      g.egg(
        id === "ollie"
          ? A
          : id === "storm"
            ? skin
            : mask && id !== "logan"
              ? c
              : K,
        s * 0.061,
        1.864,
        0.14,
        lens ? 0.076 : 0.072,
        lens ? 0.065 : 0.04,
        0.029,
        0,
        s * 0.36,
        s * 0.32,
      );
      g.egg(
        id === "tony"
          ? C
          : id === "kurt"
            ? "+ffcf24"
            : id === "jonn"
              ? "+ff2222"
              : W,
        s * 0.061,
        1.864,
        0.164,
        lens ? 0.057 : 0.046,
        lens ? 0.046 : 0.014,
        0.012,
        0,
        s * 0.36,
        s * 0.32,
      );
    }
    if (id === "spidey")
      for (let i = 0; i < 4; i++)
        g.rod(
          K,
          [0, 1.861, 0.156],
          [s * 0.031 * i, 1.994, 0.143 - i * 0.009],
          0.003,
        );
  }
}
