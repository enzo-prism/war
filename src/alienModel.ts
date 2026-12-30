import { Form, type Point } from "./sculpt";
import { watchEntry, dna, plated, type DNA } from "./omnitrix.ts";
const ink = "111821",
  white = "edf2e9",
  steel = "*8c9da3",
  lime = "+8cfa25";
function dial(
  g: Form,
  x: number,
  y: number,
  z: number,
  r: number,
  light = lime,
) {
  g.egg(ink, x, y, z, r, r, 0.031);
  g.loop(steel, x, y, z + 0.015, r * 0.94, r * 0.94, 0.009);
  for (const s of [-1, 1])
    g.rod(
      light,
      [x, y, z + 0.04],
      [x, y + s * r * 0.58, z + 0.04],
      0.005,
      r * 0.42,
      3,
    );
}
function human(g: Form, base = 0, beard = false) {
  const skin = "df986e",
    hair = "452618",
    cloth = beard ? white : "1e7739";
  g.part = base;
  g.shell(cloth, [
    [0.82, 0.158, 0.12],
    [0.95, 0.161, 0.124],
    [1.17, 0.134, 0.105],
    [1.44, 0.201, 0.138],
    [1.54, 0.225, 0.127],
    [1.6, 0.081, 0.072],
  ]);
  g.rod(skin, [0, 1.48, 0], [0, 1.76, 0.015], 0.079);
  g.rod(ink, [0, 0.875, 0.129], [0, 1.571, 0.132], 0.046);
  g.rod(white, [-0.049, 0.886, 0.121], [-0.049, 1.56, 0.134], 0.019);
  g.loop(white, 0.106, 1.435, 0.125, 0.052, 0.052, 0.01);
  g.rod(white, [0.084, 1.411, 0.134], [0.084, 1.458, 0.134], 0.006);
  g.loop(white, 0.118, 1.435, 0.138, 0.012, 0.021, 0.005);
  g.part = base + 1;
  g.egg(skin, 0, 1.807, 0.025, 0.154, 0.192, 0.154);
  g.egg(hair, 0, 1.891, -0.013, 0.17, 0.142, 0.17);
  for (let j = -3; j <= 3; j++)
    g.rod(
      hair,
      [j * 0.038, 1.973, 0.055],
      [j * 0.056 - 0.049, 1.884 + 0.022 * Math.cos(j * 2), 0.182],
      0.067,
      0.003,
    );
  g.egg(skin, 0, 1.758, 0.172, 0.023, 0.03, 0.028);
  g.rod("793d36", [-0.044, 1.702, 0.153], [0.044, 1.704, 0.153], 0.006);
  if (beard) g.egg(hair, 0, 1.671, 0.066, 0.129, 0.107, 0.099);
  for (const s of [-1, 1]) {
    g.part = base + 1;
    g.egg(skin, s * 0.146, 1.771, 0.01, 0.028, 0.044, 0.035);
    g.egg(white, s * 0.062, 1.81, 0.165, 0.044, 0.025, 0.015);
    g.egg("35823a", s * 0.058, 1.81, 0.178, 0.017, 0.022, 0.008);
    g.egg(ink, s * 0.058, 1.81, 0.185, 0.009, 0.015, 0.005);
    g.rod(
      hair,
      [s * 0.022, 1.839, 0.17],
      [s * 0.107, 1.866, 0.135],
      0.014,
      0.009,
    );
    const side = s > 0 ? 1 : 0,
      x = 0.252 * s;
    g.part = base + 2 + side;
    g.rod(cloth, [s * 0.197, 1.518, 0], [x, 1.182, 0], 0.089, 0.056);
    g.egg(cloth, x, 1.505, 0, 0.087, 0.094, 0.099);
    g.part = base + 4 + side;
    g.rod(cloth, [x, 1.21, 0], [x, 0.919, 0], 0.07, 0.054);
    g.egg(skin, x, 0.85, 0.01, 0.064, 0.094, 0.069);
    if (s > 0) {
      g.rod(ink, [x, 0.891, 0], [x, 1.017, 0], 0.084);
      dial(g, x, 0.962, 0.063, 0.05);
    }
    g.part = base + 6 + side;
    g.rod("233042", [s * 0.084, 0.936, 0], [s * 0.095, 0.49, 0], 0.103, 0.076);
    g.part = base + 8 + side;
    g.rod("263747", [s * 0.095, 0.54, 0], [s * 0.095, 0.08, 0], 0.079, 0.058);
    g.egg(ink, s * 0.095, 0.071, 0.045, 0.079, 0.076, 0.147);
    g.egg(white, s * 0.095, 0.034, 0.051, 0.082, 0.027, 0.148);
  }
}
// Each shell and articulated limb is built in two-metre skin space. Reserve
// sections 30–36 for secondary motion, 40–49 for the watch activation.
export function alienModel(k: number, far: boolean) {
  const a = dna(k)!,
    g = new Form(far);
  if ([91, 111, 159, 203].includes(k)) hunter(g, a);
  else if (k === 89 || k === 198 || k === 222 || k === 226) {
    human(g, 0, k !== 89);
    if (k !== 89) {
      g.part = 0;
      g.egg(a.primary, 0, 1.363, 0.013, 0.25, 0.296, 0.156);
      g.rod(ink, [0.18, 1.48, 0.12], [-0.18, 1.064, 0.092], 0.036);
      if (k === 226) {
        g.part = 1;
        g.rod("bb2e34", [0, 1.964, 0], [0.194, 2.144, 0], 0.185, 0.024);
        g.egg(white, 0.194, 2.144, 0, 0.061, 0.061, 0.061);
        g.egg(white, 0, 1.679, 0.112, 0.136, 0.146, 0.117);
      }
      if (k === 222) {
        g.part = 1;
        g.egg(ink, 0, 1.825, 0.127, 0.169, 0.062, 0.102);
        g.rod("+8aff41", [-0.115, 1.82, 0.199], [0.115, 1.82, 0.199], 0.011);
      }
    }
  } else alien(g, a);
  if (watchEntry(k)) human(g, 40);
  return g.finish();
}
function alien(g: Form, a: DNA) {
  const {
    shape: s,
    detail: f,
    base: k,
    build: b,
    primary: c,
    accent: d,
    chapter,
  } = a;
  const glow = "+" + d,
    metal = plated(a),
    plating = chapter === 9 || chapter === 10;
  const cap = plating ? "*d2dadd" : metal ? "*" + c : c;
  const thick = s === "round" || s === "crab",
    small = s === "frog",
    beast = s === "beast",
    hulk = s === "brute",
    slim = s === "racer" || s === "vine" || s === "wraith";
  const breadth = (thick ? 0.328 : slim ? 0.196 : 0.246) * b,
    depth = thick ? 0.416 : hulk ? 0.219 : beast ? 0.231 : 0.168;
  const red = chapter === 13;
  const light = red ? "+ff263e" : lime;
  const tip = (p: Point, end: Point, r: number, color: string = d) =>
    g.rod(color, p, end, r, 0.002, 6);
  const core = k === 98 ? white : k === 95 || k === 191 ? white : cap;
  g.part = 0;
  if (thick) g.egg(cap, 0, 1.181, 0, breadth, 0.584, depth);
  else if (s === "star") {
    for (const h of [-1, 1])
      g.rod(
        c,
        [-0.47, 1.2 + h * 0.46, 0],
        [0.47, 1.2 - h * 0.46, 0],
        0.15,
        0.15,
        5,
      );
  } else {
    g.shell(
      core,
      [
        [0.81, 0.062, 0.058],
        [0.86, 0.132 * b, 0.102],
        [0.97, 0.176 * b, 0.128],
        [1.116, breadth * 0.69, depth * 0.75],
        [1.38, breadth * 0.97, depth],
        [1.51, breadth, depth * 0.86],
        [1.585, breadth * 0.65, depth * 0.68],
        [1.64, 0.085, 0.082],
      ],
      s === "crystal" ? 6 : 16,
    );
    if (hulk || beast || metal)
      for (const h of [-1, 1]) {
        g.egg(
          cap,
          h * breadth * 0.43,
          1.442,
          0.064,
          breadth * 0.59,
          0.145,
          depth * 0.76,
          0,
          0,
          -0.14 * h,
        );
        for (let j = 0; j < 3; j++)
          g.egg(
            core,
            h * breadth * 0.21,
            1.305 - 0.104 * j,
            depth * 0.58,
            breadth * 0.26,
            0.073,
            depth * 0.44,
          );
      }
  }
  if (f === "shell" || s === "shell" || chapter === 10)
    g.egg(cap, 0, 1.279, -depth * 0.63, breadth * 0.96, 0.49, depth * 0.76);
  if (s === "rock" || f === "plate" || s === "crystal" || f === "blocks") {
    for (let j = 0; j < 9; j++) {
      const x = ((j % 3) - 1) * breadth * 0.57,
        y = 1.1 + Math.floor(j / 3) * 0.159;
      g.rod(
        f === "blocks"
          ? [c, d, "224bbb"][(j + Math.floor(j / 3)) % 3]
          : j % 3 === 1
            ? d
            : c,
        [x, y, 0.08],
        [x, y + 0.094, depth + 0.029],
        0.112,
        0.081,
        5,
      );
    }
  }
  if (f === "eyes" || f === "stars" || f === "planet") {
    for (let j = 0; j < (g.distant ? 9 : 44); j++) {
      const y = 0.989 + 0.594 * ((j * 0.618) % 1),
        ang = j * 2.398;
      const x = Math.sin(ang) * breadth * 0.86,
        z = Math.cos(ang) * depth * 0.99;
      g.egg(
        f === "stars" ? "+ffffff" : light,
        x,
        y,
        z,
        f === "stars" ? 0.008 : 0.036,
        f === "stars" ? 0.009 : 0.024,
        0.022,
      );
    }
  }
  if (
    f === "circuit" ||
    f === "vent" ||
    f === "atom" ||
    f === "cloth" ||
    plating
  ) {
    for (let j = 0; j < 6; j++) {
      const y = 1.012 + j * 0.081;
      g.loop(
        f === "cloth" ? d : j % 3 ? ink : chapter === 9 ? lime : glow,
        0,
        y,
        0,
        breadth * (0.72 + 0.039 * j),
        0.031,
        0.022,
        0,
      );
      g.rod(
        f === "cloth" ? d : glow,
        [-breadth * 0.37, y, depth * 0.91],
        [breadth * 0.37, y + 0.02, depth * 0.91],
        0.014,
      );
    }
  }
  if (f === "coils" || f === "magnet") {
    for (const h of [-1, 1]) {
      const x = h * breadth * 0.85;
      g.rod(steel, [x, 1.39, -0.121], [x, 1.948, -0.175], 0.056, 0.067);
      for (let i = 0; i < 4; i++)
        g.rod(
          i % 2 ? ink : glow,
          [x, 1.679 + i * 0.069, -0.16],
          [x, 1.713 + i * 0.069, -0.16],
          0.085,
        );
    }
  }
  if (f === "shell" || s === "round" || s === "shell") {
    for (let j = 0; j < 10; j++) {
      const t = j * Math.PI * 0.2;
      const x = Math.sin(t) * breadth,
        z = Math.cos(t) * depth;
      if (Math.abs(x) < 0.13 && z > 0) continue;
      g.egg(j % 2 ? cap : d, x * 0.99, 1.2, z, 0.088, 0.29, 0.096, 0, t);
    }
  }
  if (s === "vine" || s === "fluid" || f === "circuit" || s === "racer") {
    for (const side of [-1, 1]) {
      const path: Point[] = [
        [side * 0.194, 1.536, 0.124],
        [side * 0.179, 1.355, 0.163],
        [side * 0.079, 1.243, 0.141],
        [side * 0.073, 0.98, 0.109],
      ];
      for (let j = 1; j < path.length; j++)
        g.rod(f === "circuit" ? glow : d, path[j - 1], path[j], 0.021);
    }
  }
  const tail =
    f === "tail" || f === "cat" || f === "wolf" || f === "fins" || beast;
  if (tail) {
    g.part = 32;
    let start: Point = [0, 0.987, -0.04];
    for (let j = 1; j <= 10; j++) {
      const end: Point = [
        Math.sin(j * 0.32) * 0.21,
        0.96 - 0.068 * j + 0.18 * Math.sin(j * 0.63),
        -0.1 - j * 0.137,
      ];
      g.rod(
        j % 3 || f !== "tail" ? c : d,
        start,
        end,
        0.142 - j * 0.012,
        0.13 - j * 0.012,
      );
      start = end;
    }
  }
  if (f === "four" || f === "spider" || k === 162)
    for (const h of [-1, 1]) {
      g.part = h < 0 ? 14 : 15;
      g.rod(c, [h * 0.12, 1.29, 0], [h * 0.304 * b, 1.49, 0], 0.085, 0.131);
    }
  const headY = thick ? 1.638 : beast ? 1.56 : 1.812,
    z = thick ? 0.22 : beast ? 0.261 : 0.021;
  const wide = small
    ? 0.253
    : thick
      ? 0.244
      : beast
        ? 0.223
        : f === "brain"
          ? 0.28
          : 0.159 * Math.sqrt(b);
  g.part = 1;
  if (!thick) g.rod(cap, [0, 1.456, 0], [0, headY, z], 0.128, 0.109);
  g.egg(
    k === 95 ? c : cap,
    0,
    headY,
    z,
    wide,
    small ? 0.24 : 0.203,
    wide * 0.93,
  );
  if (f === "hood" || f === "cage" || chapter === 10) {
    g.egg(
      chapter === 10 ? "*eef4ec" : ink,
      0,
      headY + 0.015,
      z - 0.034,
      wide * 1.28,
      0.24,
      wide * 1.1,
    );
    g.egg(ink, 0, headY, z + 0.052, wide * 1.039, 0.179, wide * 0.94);
  }
  if (f === "cage")
    for (let j = -2; j <= 2; j++)
      g.rod(
        steel,
        [j * 0.057, headY - 0.13, z + wide],
        [j * 0.057, headY + 0.14, z + wide],
        0.012,
      );
  const muzzle = beast || s === "fish" || f === "mouth" || f === "beak";
  if (muzzle) {
    g.egg(
      f === "beak" ? d : c,
      0,
      headY - 0.074,
      z + wide * 0.71,
      wide * 0.86,
      0.129,
      wide * 0.88,
    );
    g.egg(
      "301925",
      0,
      headY - 0.106,
      z + wide * 1.39,
      wide * 0.7,
      0.071,
      0.061,
    );
    for (let j = -3; j <= 3; j++) {
      const x = j * wide * 0.168;
      tip(
        [x, headY - 0.063, z + wide * 1.57],
        [x, headY - 0.131, z + wide * 1.62],
        0.019,
        white,
      );
    }
  }
  if (f === "flame" || f === "buds") {
    g.part = 33;
    for (let j = -3; j <= 3; j++) {
      const x = 0.043 * j;
      tip(
        [x, headY + 0.019, z + 0.041],
        [x + 0.038, headY + 0.445 - 0.056 * Math.abs(j), z - 0.12],
        0.093,
        glow,
      );
      tip(
        [x, headY + 0.092, z + 0.144],
        [x - 0.04, headY + 0.321 - 0.045 * Math.abs(j), z + 0.051],
        0.037,
        "+fff18b",
      );
    }
  }
  g.part = 1;
  if (f === "crest" || f === "horn" || s === "crystal" || s === "racer")
    tip(
      [0, headY + 0.082, z + 0.043],
      [0, headY + 0.326, z - (s === "racer" ? 0.49 : 0.159)],
      0.103,
      d,
    );
  if (f === "brain")
    for (let j = -3; j <= 3; j++)
      g.egg(d, 0.057 * j, headY + 0.145, z, 0.057, 0.092, 0.142);
  if (f === "key") g.loop(steel, 0, headY + 0.248, 0, 0.147, 0.089, 0.031);
  if (f === "whisker")
    for (const h of [-1, 1])
      g.egg(
        d,
        h * 0.19,
        headY - 0.118,
        z + 0.193,
        0.239,
        0.072,
        0.069,
        0,
        0,
        -h * 0.29,
      );
  if (f === "gate" || f === "disc" || f === "atom" || f === "planet") {
    g.part = 34;
    g.loop(glow, 0, 1.34, -0.253, breadth + 0.24, 0.723, 0.019);
    g.loop(steel, 0, 1.34, -0.253, breadth + 0.29, 0.786, 0.012);
  }
  for (const h of [-1, 1]) {
    g.part = 1;
    if (
      f === "ear" ||
      f === "cat" ||
      f === "wolf" ||
      f === "bat" ||
      f === "horn" ||
      f === "stars"
    )
      tip(
        [h * wide * 0.61, headY + 0.086, z],
        [h * wide * 1.42, headY + 0.291, z - 0.091],
        0.083,
        c,
      );
    if (f === "fins" || f === "bolt" || f === "plugs" || f === "insect")
      tip(
        [h * wide * 0.64, headY + 0.07, z],
        [h * 0.348, headY + 0.237, z - 0.186],
        0.055,
        d,
      );
    if (f === "petal")
      for (let j = -2; j <= 2; j++)
        g.egg(
          white,
          h * 0.233 * Math.cos(j * 0.58),
          headY + 0.241 * Math.sin(j * 0.58),
          z,
          0.135,
          0.072,
          0.029,
          0,
          0,
          j * 0.58,
        );
    if (s === "manta" || f === "insect" || f === "wings" || k === 191) {
      g.part = h < 0 ? 30 : 31;
      const span = k === 116 || k === 155 ? 1.47 : 1.03;
      const start = g.pos.length / 3;
      for (let j = 0; j < 16; j++) {
        const t = j / 15;
        const edgeY = 1.94 - 1.23 * t + 0.057 * Math.cos(t * 19);
        g.vertex(c, h * 0.131, 1.46 - 0.35 * t, -0.11);
        g.vertex(
          j % 4 === 0 ? d : c,
          h * (0.34 + span * (1 - 0.72 * t)),
          edgeY,
          -0.49 - t * 0.87,
        );
        if (j) {
          const n = start + 2 * j;
          g.faces.push(n - 2, n - 1, n, n - 1, n + 1, n);
        }
      }
      for (let j = 0; j < 8; j++) {
        const edge: Point = [
          h * (0.25 + span * (1 - j * 0.103)),
          1.456 + 0.47 * Math.cos(j * 0.369),
          -0.46 - 0.127 * j,
        ];
        g.rod(j % 3 ? c : d, [h * 0.116, 1.47, -0.099], edge, 0.116, 0.023, 6);
      }
    }
    if (s === "crab" || s === "bug") {
      g.part = h < 0 ? 35 : 36;
      for (let i = 0; i < (f === "spider" ? 3 : 2); i++) {
        const knee: Point = [
          h * (0.48 + 0.138 * i),
          0.89 + 0.2 * i,
          -0.339 * i,
        ];
        g.rod(c, [h * 0.137, 1.25, -0.041], knee, 0.079, 0.052);
        tip(knee, [h * (0.735 + i * 0.13), 0.093, -0.51 * i], 0.061, c);
      }
    }
    if (f === "tentacle" || s === "vine" || s === "wraith" || f === "plugs") {
      g.part = 32;
      for (let i = 0; i < 3; i++) {
        let last: Point = [0, 1.49, -0.14];
        for (let j = 1; j <= 8; j++) {
          const end: Point = [
            h * (0.107 * i + 0.064 * j),
            1.49 + 0.178 * Math.sin(j * 0.568 + i) - j * 0.104,
            -0.118 - j * 0.087 - i * 0.05,
          ];
          g.rod(i === 2 ? d : c, last, end, 0.056 - 0.004 * j);
          last = end;
        }
        g.egg(glow, ...last, 0.032, 0.048, 0.036);
      }
    }
    g.part = 0;
    if (
      f === "spike" ||
      f === "plate" ||
      f === "coils" ||
      f === "cannon" ||
      f === "buds" ||
      chapter === 8
    )
      for (let j = 0; j < 3; j++)
        tip(
          [h * breadth * 0.84, 1.425, -0.045],
          [h * (breadth + 0.108 + 0.121 * j), 1.905 - j * 0.104, -0.41],
          0.098,
          j === 1 ? glow : cap,
        );
    const i = h < 0 ? 0 : 1,
      x = h * 0.304 * b;
    const r = (hulk ? 0.118 : slim ? 0.061 : 0.083) * Math.sqrt(b);
    const extra = f === "four" || f === "spider";
    for (let arm = 0; arm <= (extra ? 1 : 0); arm++) {
      g.part = 2 + i + arm * 12;
      g.egg(plating ? steel : cap, x, 1.49, 0, r * 1.31, r * 1.22, r * 1.3);
      g.rod(c, [x, 1.495, 0], [x, 1.185, 0], r, r * 0.76);
      g.egg(c, x, 1.337, 0, r * 1.06, 0.155, r);
      g.rod(metal ? steel : ink, [x, 1.384, 0], [x, 1.417, 0], r * 1.1);
      if (hulk || s === "giant")
        for (let j = 0; j < 3; j++)
          g.rod(
            d,
            [x + h * r * 0.72, 1.472, 0.087 - j * 0.048],
            [x + h * r * 1.18, 1.381, 0.045 - j * 0.042],
            0.012,
            0.003,
          );
      g.part += 2;
      const fist =
        (f === "drill" || f === "cannon" || f === "claw" || chapter === 8
          ? 1.68
          : 1.04) * r;
      g.rod(cap, [x, 1.209, 0], [x, 0.904, 0], r * 0.76, fist);
      g.egg(cap, x, 0.86, 0.019, fist * 1.16, fist * 1.33, fist);
      if (f === "drill" || f === "horn")
        tip([x, 0.86, 0.016], [x, 0.492, 0.045], fist, steel);
      if (f === "cannon" || plating || f === "vent" || chapter === 8) {
        g.rod(steel, [x, 0.994, 0], [x, 0.923, 0], fist * 1.33);
        g.egg(glow, x, 0.97, fist, 0.067, 0.031, 0.023);
      }
      for (let j = -1; j <= 1; j++) {
        const finger: Point = [x + j * fist * 0.556, 0.814, 0.068];
        g.egg(c, ...finger, fist * 0.344, fist * 0.85, fist * 0.62);
        if (
          beast ||
          s === "crystal" ||
          f === "cat" ||
          f === "claw" ||
          f === "beak"
        )
          tip(finger, [finger[0] + 0.036 * j, 0.665, 0.122], 0.029, white);
      }
    }
    const hip = h * 0.109 * b;
    if (h < 0 && !thick && s !== "wraith" && s !== "star") {
      g.part = 0;
      g.egg(ink, 0, 0.918, 0, 0.192 * b, 0.154, 0.159);
      g.rod(
        f === "stars" ? ink : k === 95 ? white : cap,
        [0, 0.964, 0],
        [0, 1.018, 0],
        0.191 * b,
        0.184 * b,
        14,
      );
      g.egg(steel, 0, 0.984, 0.153 * b, 0.055, 0.037, 0.022);
    }
    if (s !== "wraith" && s !== "star") {
      g.part = 6 + i;
      g.rod(c, [hip, 0.959, 0], [hip, 0.507, 0.01], r * 1.36, r * 0.89);
      g.egg(c, hip, 0.727, 0.024, r * 1.34, 0.226, r * 1.34);
      g.part = 8 + i;
      g.rod(cap, [hip, 0.533, 0.009], [hip, 0.086, 0], r, r * 0.848);
      g.egg(
        metal ? steel : cap,
        hip,
        0.454,
        0.052,
        r * 1.04,
        r * 1.29,
        r * 0.88,
      );
      g.rod(
        metal ? steel : ink,
        [hip, 0.12, 0],
        [hip, 0.31, 0],
        r * 1.06,
        r * 1.15,
      );
      g.rod(d, [hip, 0.302, 0], [hip, 0.329, 0], r * 1.17);
      g.egg(cap, hip, 0.085, 0.066, r * 1.25, 0.093, 0.176);
      if (f === "legs" || s === "racer")
        g.egg(ink, hip, 0.066, 0.031, 0.088, 0.095, 0.11);
      if (beast || hulk)
        for (let j = -1; j <= 1; j++)
          tip(
            [hip + 0.065 * j, 0.079, 0.178],
            [hip + 0.085 * j, 0.035, 0.31],
            0.042,
            white,
          );
    }
  }
  g.part = 0;
  if (s === "wraith")
    g.shell(c, [
      [0.145, 0.003, 0.002, 0, -0.372],
      [0.48, 0.112, 0.101, 0, -0.125],
      [0.874, 0.179, 0.132],
      [1.21, 0.193, 0.16],
    ]);
  g.part = 1;
  skull(g, a, headY, z, wide);
  g.part = 0;
  if ([95, 191, 92, 98, 93, 106].includes(k)) {
    for (const side of [-1, 1]) {
      g.rod(
        ink,
        [side * 0.22 * b, 1.53, 0.135],
        [side * 0.112 * b, 0.942, 0.111],
        0.064,
        0.029,
      );
      if (k === 95 || k === 191)
        g.rod(
          ink,
          [side * 0.072, 1.57, 0.15],
          [side * 0.052, 1.142, 0.141],
          0.039,
          0.021,
        );
    }
  }
  if (s === "crystal") {
    for (const side of [-1, 1]) {
      g.rod(
        d,
        [side * 0.17, 1.41, -0.089],
        [side * 0.41, 2.24, -0.359],
        0.154,
        0.002,
        4,
      );
      g.rod(
        d,
        [side * 0.32, 1.38, -0.11],
        [side * 0.68, 1.91, -0.18],
        0.117,
        0.004,
        4,
      );
    }
  }
  if (chapter === 10) {
    for (const side of [-1, 1]) {
      g.rod(
        steel,
        [side * 0.21, 1.017, -0.223],
        [side * 0.21, 1.71, -0.19],
        0.138,
        0.104,
      );
      g.rod(
        glow,
        [side * 0.21, 0.874, -0.228],
        [side * 0.21, 1.036, -0.223],
        0.03,
        0.11,
      );
      g.rod(
        white,
        [side * 0.19, 1.53, -0.181],
        [side * 0.53, 1.838, -0.21],
        0.124,
        0.011,
        4,
      );
    }
  }
  if (chapter === 8 || chapter === 9) {
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const y = 1.17 + 0.119 * i;
        g.rod(
          chapter === 9 ? steel : glow,
          [side * breadth * 0.8, y + 0.057, 0.094],
          [side * 0.021, y, depth + 0.035],
          0.047,
          0.028,
          5,
        );
      }
  }
  dial(g, 0, 1.37, depth + (hulk || metal ? 0.044 : 0.013), 0.082, light);
}
// Bind the jaws, plates, masks and antennae to the skull. Keep appendages
// away from the gaze axis, including on the narrower alternate sculpts.
function skull(g: Form, a: DNA, y: number, z: number, w: number) {
  const { shape: s, detail: f, base: k, accent: d, primary: c } = a;
  const glow = a.chapter === 13 ? "+ff4741" : "a9fa54",
    dark = "101619";
  const h = y,
    tip = z + w;
  const face = (u: number, v: number, depth: number): Point => [
    w * u,
    h + v,
    z + depth * w,
  ];
  const line = (color: string, points: Point[], r: number) => {
    for (let i = 1; i < points.length; i++)
      g.rod(color, points[i - 1], points[i], r);
  };
  const jaw = (color: string) =>
    g.shell(
      color,
      [
        [y - 0.202, w * 0.28, 0.044, 0, z + 0.051],
        [y - 0.167, w * 0.69, w * 0.71, 0, z + 0.062],
        [y - 0.097, w * 0.88, w * 0.77, 0, z + 0.039],
        [y - 0.031, w * 0.97, w * 0.87, 0, z],
      ],
      9,
    );
  const angular =
    s === "crystal" ||
    s === "rock" ||
    f === "crest" ||
    f === "stars" ||
    f === "plate";
  const stalk = f === "insect" || k === 191;
  const visor = f === "visor" || s === "racer" || f === "gate";
  const mask =
    f === "vent" ||
    f === "circuit" ||
    f === "plugs" ||
    k === 134 ||
    f === "drill";
  const single = k === 99 || k === 209 || k === 139 || k === 205 || k === 165;
  const fierce = f === "cat" || s === "brute" || s === "beast" || s === "fish";
  const teeth =
    s === "beast" ||
    s === "fish" ||
    f === "teeth" ||
    f === "mouth" ||
    f === "beak";
  const frog = s === "frog";
  if (angular) {
    g.shell(
      c,
      [
        [y - 0.187, w * 0.29, 0.066, 0, z + 0.093],
        [y - 0.031, w * 0.95, w, 0, z + 0.027],
        [y + 0.116, w * 0.98, w * 0.92, 0, z],
        [y + 0.197, w * 0.38, w * 0.52, 0, z - 0.039],
        [y + 0.234, 0.016, 0.016, 0, z - 0.083],
      ],
      7,
    );
  }
  if (visor) {
    g.egg(dark, 0, y + 0.018, z + 0.041, w * 1.12, 0.129, w);
    for (const side of [-1, 1]) {
      const l = face(0.95 * side, 0.044, 0.731),
        r = face(0, 0.012, 1.31);
      g.rod("+" + d, l, r, 0.027, 0.014, 6);
      g.rod(
        c,
        face(1.08 * side, 0.18, 0.12),
        face(0.88 * side, -0.15, 0.68),
        0.042,
        0.014,
      );
      g.rod(
        d,
        face(0.18 * side, 0.127, 0.74),
        face(0.68 * side, 0.318, -1.88),
        0.093,
        0.004,
        5,
      );
    }
    g.rod(dark, face(0, 0, 1.19), face(0, -0.125, 1.27), 0.063, 0.019);
    return;
  }
  if (mask) {
    g.egg(dark, 0, y, z + 0.041, w * 0.93, 0.162, w * 0.835);
    if (k === 130) {
      for (let j = -1; j <= 1; j++)
        g.rod(
          "+ff502b",
          face(-0.61, j * 0.048, 1.01),
          face(0.61, j * 0.048, 1.01),
          0.014,
        );
    } else {
      g.loop(glow, 0, y, tip + 0.024, 0.067, 0.067, 0.014);
      g.egg("+83ff24", 0, y, tip + 0.024, 0.021, 0.021, 0.01);
      g.rod(
        glow,
        [0, y + 0.067, tip + 0.024],
        [0, y + 0.181, z + 0.092],
        0.014,
      );
    }
    return;
  }
  if (single) {
    const track: Point[] = [];
    for (let j = 0; j < 11; j++)
      track.push([
        w * 0.238 * Math.sin(j * 0.83),
        y + 0.187 - 0.04 * j,
        z + w * Math.sqrt(1.09 - ((j - 5) / 5) ** 2),
      ]);
    line(ink, track, 0.017);
    g.egg(dark, -w * 0.14, y + 0.013, tip, 0.071, 0.055, 0.038);
    g.egg(
      k === 99 || k === 209 ? "+a329ec" : glow,
      -w * 0.14,
      y + 0.013,
      tip + 0.031,
      0.041,
      0.034,
      0.016,
    );
    g.egg(ink, -w * 0.136, y + 0.012, tip + 0.049, 0.009, 0.031, 0.006);
    return;
  }
  if (stalk) {
    g.rod(white, face(0, 0.052, 0.67), face(0, -0.131, 2.43), 0.094, 0.013);
    for (const sign of [-1, 1])
      for (const j of [-1, 1]) {
        const end: Point = [
          sign * (0.276 + j * 0.048),
          y + j * 0.127,
          z + 0.199,
        ];
        g.rod(c, face(0.47 * sign, 0, 0.14), end, 0.034, 0.018);
        g.egg(ink, ...end, 0.06, 0.048, 0.052);
        g.egg("bfed4d", end[0], end[1], end[2] + 0.031, 0.047, 0.036, 0.029);
      }
    return;
  }
  if (!teeth && !frog) jaw(c);
  if (f === "blind") {
    g.egg(c, 0, y + 0.03, z + 0.056, w * 1.06, 0.166, w * 0.94);
    for (const sign of [-1, 1])
      for (let i = 0; i < 3; i++)
        g.rod(
          "693322",
          face(0.91 * sign, -0.048, 0.41 - 0.28 * i),
          face(1.06 * sign, 0.058, 0.27 - 0.28 * i),
          0.018,
          0.006,
        );
    return;
  }
  const pair = f === "four" || f === "spider";
  const eyelight =
    f === "flame"
      ? "fff298"
      : k === 94
        ? "f4b130"
        : f === "cat"
          ? "82d86e"
          : glow;
  for (const sign of [-1, 1]) {
    if (frog) {
      const x = w * 0.578 * sign;
      g.egg(c, x, y + 0.04, z + w * 0.68, 0.132, 0.14, 0.125);
      g.egg(ink, x, y + 0.051, z + w * 0.885, 0.124, 0.127, 0.092);
      g.egg(eyelight, x, y + 0.05, z + w * 0.962, 0.117, 0.113, 0.088);
      g.egg(ink, x, y + 0.051, z + w * 1.29, 0.016, 0.078, 0.016);
      g.egg(white, x + 0.023, y + 0.103, z + w * 1.31, 0.016, 0.019, 0.019);
    } else {
      const socket = f === "cat" ? white : dark;
      for (let j = 0; j < (pair ? 2 : 1); j++) {
        const x = w * (pair ? 0.434 : 0.402) * sign,
          yy = y + (pair ? 0.066 : 0.023) - j * 0.063;
        const rz = sign * (angular ? 0.42 : fierce ? 0.32 : 0.19);
        const eyeDepth = z + w * (angular ? 1.014 : 0.887);
        g.egg(
          socket,
          x,
          yy,
          eyeDepth,
          w * 0.453,
          pair ? 0.038 : 0.046,
          0.031,
          0,
          0.18 * sign,
          rz,
        );
        g.egg(
          eyelight,
          x,
          yy,
          eyeDepth + 0.021,
          w * 0.321,
          pair ? 0.017 : 0.023,
          0.017,
          0,
          0.23 * sign,
          rz,
        );
        if (fierce || pair)
          g.egg(dark, x, yy, eyeDepth + 0.036, 0.008, 0.019, 0.006);
        if (!j)
          g.rod(
            c,
            [x * 0.25, yy + 0.024, eyeDepth + 0.018],
            [x * 2.09, yy + 0.087, eyeDepth - 0.071],
            0.019,
            0.047,
            6,
          );
      }
      if (angular || f === "cat" || k === 95) {
        g.rod(
          k === 95 ? ink : c,
          face(0.927 * sign, -0.006, 0.69),
          face(0.53 * sign, -0.131, 1),
          0.027,
          0.014,
          5,
        );
      }
      if (f === "cat") {
        for (let j = 0; j < 3; j++)
          g.rod(
            dark,
            face(0.924 * sign, 0.042 + j * 0.048, 0.241),
            face((0.364 + j * 0.087) * sign, 0.058 + j * 0.047, 0.876),
            0.029,
            0.002,
          );
      }
    }
  }
  if (!teeth) {
    const mouth = z + w * (angular ? 1.064 : frog ? 0.847 : 0.983) + 0.014;
    line(
      dark,
      [
        [-0.071, y - 0.091, mouth - 0.007],
        [0, y - 0.102, mouth + 0.002],
        [0.072, y - 0.096, mouth - 0.008],
      ],
      0.009,
    );
    if (s === "brute") {
      g.egg(ink, 0, y - 0.107, mouth + 0.003, 0.098, 0.032, 0.02);
      for (let i = -3; i <= 3; i++)
        g.egg(
          "e8e1c6",
          i * 0.021,
          y - 0.101,
          mouth + 0.021,
          0.011,
          0.013,
          0.006,
        );
      g.rod(ink, [0, y + 0.114, tip], [0, y + 0.194, z + 0.046], 0.036, 0.054);
    }
  }
}
// Long-backed hunters use a second gait with independent forefeet, a
// jaw hinge and a flexible spine. Legs are authored around their own hips.
function hunter(g: Form, a: DNA) {
  const c = a.primary,
    d = a.accent,
    ice = a.art === "frost",
    large = a.chapter === 6 || a.chapter === 13;
  g.part = 28;
  g.egg(c, 0, 1.146, -0.08, 0.424, 0.493, 0.913, -0.18);
  g.egg(c, 0, 1.37, 0.399, 0.493, 0.474, 0.492);
  g.egg(d, 0, 0.944, 0.071, 0.32, 0.244, 0.593);
  g.part = 29;
  g.egg(c, 0, 1.32, 0.801, 0.397, 0.36, 0.427);
  g.egg(c, 0, 1.187, 1.032, 0.344, 0.255, 0.267);
  g.egg("3c2025", 0, 1.046, 1.102, 0.328, 0.146, 0.221);
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.054,
      z = 1.287 - 0.103 * (i / 5) ** 2;
    g.rod(
      "fef1bf",
      [x, 1.104, z],
      [x * 0.95, i % 4 ? 0.993 : 0.926, z + 0.039],
      0.035,
      0.001,
      6,
    );
  }
  g.part = 37;
  g.egg(c, 0, 0.929, 1.02, 0.318, 0.094, 0.292);
  for (let i = -4; i <= 4; i++)
    g.rod(
      white,
      [i * 0.061, 0.976, 1.191],
      [i * 0.06, 1.048, 1.24],
      0.032,
      0.001,
      5,
    );
  for (const side of [-1, 1]) {
    g.part = 29;
    if (ice)
      g.egg(
        lime,
        side * 0.235,
        1.407,
        1.118,
        0.093,
        0.038,
        0.036,
        0,
        0,
        side * 0.31,
      );
    for (let j = 0; j < 3; j++)
      g.rod(
        ink,
        [side * 0.368, 1.169, 0.869 - 0.116 * j],
        [side * 0.405, 1.411, 0.89 - 0.119 * j],
        0.026,
        0.009,
      );
    g.part = 28;
    for (let j = 0; j < 10; j++) {
      const z = 0.71 - j * 0.171,
        y = 1.53 + 0.178 * Math.cos(j * 0.33);
      g.rod(
        ice ? d : c,
        [side * 0.215, y - 0.106, z],
        [side * (0.33 + 0.085 * Math.sin(j * 1.55)), y + 0.227, z - 0.249],
        0.101,
        0.004,
        6,
      );
    }
    for (let j = 0; j < 2; j++) {
      g.part = 24 + Number(side > 0) + 2 * j;
      const x = side * (j ? 0.326 : 0.44),
        z = j ? -0.611 : 0.439;
      const upper: Point = [x * 0.81, j ? 1.07 : 1.31, z],
        mid: Point = [x, 0.682, z + (j ? 0.231 : -0.191)],
        low: Point = [x, 0.135, z + 0.006];
      g.rod(c, upper, mid, 0.214, 0.132);
      g.egg(c, ...upper, 0.236, 0.312, 0.268);
      g.egg(c, ...mid, 0.148, 0.165, 0.159);
      g.rod(c, mid, low, 0.141, j ? 0.098 : 0.171);
      g.egg(c, x, 0.131, z + 0.132, 0.187, 0.127, 0.239);
      for (let m = -1; m <= 1; m++)
        g.rod(
          white,
          [x + m * 0.102, 0.119, z + 0.268],
          [x + m * 0.103, 0.029, z + 0.452],
          0.059,
          0.003,
          6,
        );
      if (!j && side === 1) dial(g, x, 1.351, z + 0.253, 0.104);
    }
  }
  if (large || ice) {
    g.part = 32;
    let prev: Point = [0, 1, -0.46];
    for (let i = 1; i <= 11; i++) {
      const t: Point = [
        Math.sin(i * 0.34) * 0.36,
        0.946 + Math.cos(i * 0.47) * 0.295,
        -0.54 - i * 0.147,
      ];
      g.rod(c, prev, t, 0.169 - i * 0.012, 0.157 - i * 0.012);
      prev = t;
    }
    g.rod(d, prev, [prev[0], prev[1] + 0.26, prev[2] - 0.35], 0.132, 0.004);
  }
  if (a.base === 203) {
    g.part = 28;
    for (const side of [-1, 1]) {
      g.rod(
        "*4e3a56",
        [side * 0.43, 1.6, -0.57],
        [side * 0.43, 1.6, 0.66],
        0.144,
        0.128,
      );
      g.egg("+85daff", side * 0.43, 1.6, 0.671, 0.088, 0.088, 0.025);
    }
  }
}
