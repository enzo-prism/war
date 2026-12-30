import type { Gear } from "./atlasModels";
import type { Point } from "./sculpt";
import { face } from "./faces";
const black = "11121a",
  carbon = "*252833",
  silver = "*b3bbc0",
  ice = "e6ebee",
  hide = "623b28",
  sable = "34231c",
  bone = "*d8cfb5",
  orange = "ef751e",
  navy = "172e51",
  blue = "*295793",
  crimson = "ae1525",
  rust = "*a13729",
  olive = "*637047",
  beige = "ddc9a6",
  wine = "48233f";
export const uniforms: Record<string, string[]> = {
  vader: [black, "1a191d", carbon, black, carbon, black, black, "121118"],
  ahsoka: ["414755", "373b48", "*555965", "353e4f", hide, "ff914a", "582825"],
  maul: ["1b1a1f", "292732", black, black, "40343a", "fd2123", black],
  din: ["3e3331", "463b39", "392a23", "473832", hide, black, black],
  kenobi: [beige, "926749", "5b362a", "f0b793", hide, "edbb95", "874525"],
  boba: ["909187", "898981", "59473e", "3b3028", hide, black, black],
  grievous: [carbon, carbon, carbon, carbon, carbon, carbon, black],
  luke: ["1e2029", black, carbon, black, "2d2323", "ecc09a", "ab7344"],
  yoda: ["877253", "7b5842", "809854", "89a163", sable, "93ad64", ice, beige],
  ventress: ["2b2136", wine, "201d28", "443645", "735264", "e4d9df", black],
  wade: [crimson, crimson, black, black, hide, crimson, black],
  slade: [navy, navy, orange, orange, hide, navy, black],
};
const sabers: Record<string, string> = {
  vader: "ff0616",
  ahsoka: "dcfaff",
  maul: "ff0519",
  kenobi: "0784ff",
  luke: "14ff36",
  yoda: "60ff19",
  ventress: "ff0721",
};
function mark(g: Gear, first: number, tag: number) {
  for (let j = first; j < g.detail.length; j += 4) g.detail[j] = tag;
}
function weapon(g: Gear, id: string, x: number, inner = false) {
  const left = x > 0;
  if (id === "din" || id === "boba") {
    if (left) {
      g.panel(rust, x, 1.012, 0.087, 0.052, 0.099, 0.031);
      g.rod(carbon, [x, 0.862, 0.103], [x, 1.124, 0.103], 0.022);
      return;
    }
    g.panel(carbon, x, 0.827, 0.117, 0.042, 0.062, 0.105);
    g.rod(silver, [x, 0.83, -0.095], [x, 0.83, 0.097], 0.022);
    g.rod(
      carbon,
      [x, 0.785, 0.164],
      [x, id === "boba" ? 0.286 : 0.548, 0.164],
      0.028,
    );
    g.rod(silver, [x, 0.699, 0.164], [x, 0.545, 0.164], 0.032);
    if (id === "boba") {
      g.rod(carbon, [x, 0.73, 0.244], [x, 0.46, 0.244], 0.026);
      g.panel(black, x, 0.854, 0.105, 0.032, 0.167, 0.047);
    }
    return;
  }
  if (left && !["ahsoka", "ventress", "grievous", "wade"].includes(id)) return;
  const first = g.detail.length;
  const length = id === "maul" ? 0.255 : id === "slade" ? 0.91 : 0.142;
  const curved = id === "ventress";
  g.rod(carbon, [x, 0.833, -length], [x, 0.833, length], 0.024, 0.024, 12);
  if (curved)
    g.line(
      silver,
      0.022,
      [x, 0.833, -0.08],
      [x, 0.812, -0.156],
      [x, 0.775, -0.194],
    );
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = side * (length - 0.016 * i);
      g.rod(
        i % 2 ? silver : carbon,
        [x, 0.833, z],
        [x, 0.833, z + side * 0.012],
        0.03,
        0.03,
        12,
      );
    }
  }
  if (id === "slade") {
    for (const s of [-1, 1])
      g.rod(
        "*ffa439",
        [x, 0.833, s * 0.85],
        [x, 0.833, s * 0.965],
        0.036,
        0.033,
      );
  } else if (id === "wade") {
    g.rod("*bb8b4a", [x, 0.833, 0.114], [x, 0.833, 0.134], 0.071, 0.072, 16);
    g.line(
      silver,
      0.023,
      [x, 0.833, 0.13],
      [x, 0.855, 0.684],
      [x, 0.89, 0.942],
    );
    g.rod(silver, [x, 0.89, 0.942], [x, 0.917, 1.025], 0.024, 0.001);
  } else
    for (const s of id === "maul" ? [-1, 1] : [1]) {
      const c =
        id === "grievous" ? (left !== inner ? "42ff56" : "1899ff") : sabers[id];
      const len =
        id === "yoda"
          ? 1.05
          : id === "ahsoka" && left
            ? 0.68
            : id === "grievous"
              ? 0.89
              : id === "maul"
                ? 0.94
                : 1.04;
      const a: Point = [x, 0.833, s * length],
        z: Point = [x, 0.833, s * (length + len)];
      const edge = g.detail.length;
      g.rod("+" + c, a, z, 0.023, 0.019, 12);
      g.egg("+" + c, ...z, 0.019, 0.019, 0.019);
      mark(g, edge, s < 0 ? 12 : 11);
    }
  for (let j = first; j < g.detail.length; j += 4)
    if (!g.detail[j]) g.detail[j] = 10;
}
// Folded tabards, pleated hems and split skirts hang from the belt.
function robe(g: Gear, id: string, b: number, c: string) {
  const hem =
    id === "ventress"
      ? 0.25
      : id === "yoda"
        ? 0.3
        : id === "vader"
          ? 0.44
          : 0.66;
  const n = g.distant ? 24 : 64;
  g.part = 18;
  const start = g.pos.length / 3;
  for (let j = 0; j <= 10; j++) {
    const f = j / 10;
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        v = Math.sin(11 * a + f) * 0.015;
      const flare = (1 - f) * (0.107 + v) + v;
      g.vertex(
        c,
        Math.sin(a) * (0.19 * b + flare),
        hem + (1.039 - hem) * f + 0.018 * Math.sin(a * 3) * (1 - f),
        Math.cos(a) * (0.151 + flare) - 0.036 * (1 - f),
      );
    }
    if (j) g.strip(start + n * (j - 1), n);
  }
  g.part = 0;
}
function band(g: Gear, c: string, s: number, z = 0.195) {
  for (let i = 0; i <= 13; i++) {
    const u = i / 13;
    const v = i === 0 ? 0 : (i - 1) / 13;
    const pt = (t: number): Point => [
      s * (0.21 - 0.35 * t),
      1.575 - 0.496 * t,
      z - 0.099 * (1 - t) ** 5 - 0.078 * t * t,
    ];
    if (i) g.rod(c, pt(v), pt(u), 0.036, 0.036, 12);
  }
}
function hunter(g: Gear, id: string, b: number) {
  const fett = id === "boba",
    plate = fett ? olive : silver,
    trim = fett ? rust : carbon;
  g.part = 0;
  for (const s of [-1, 1]) {
    g.panel(plate, 0.118 * s, 1.462, 0.164, 0.115, 0.104, 0.033, -s * 0.08);
    g.panel(plate, 0.109 * s, 1.337, 0.162, 0.095, 0.044, 0.016, s * 0.21);
    g.rod(
      plate,
      [s * 0.125, 1.12, -0.215],
      [s * 0.125, 1.545, -0.215],
      0.082,
      0.062,
      14,
    );
    g.rod(
      carbon,
      [s * 0.125, 1.03, -0.215],
      [s * 0.125, 1.12, -0.215],
      0.062,
      0.048,
    );
    g.part = s < 0 ? 2 : 3;
    g.egg(
      fett ? "*d79a32" : silver,
      s * 0.305 * b,
      1.512,
      0,
      0.132,
      0.126,
      0.143,
    );
    g.part = s < 0 ? 8 : 9;
    g.panel(
      fett ? "*ce8c21" : silver,
      s * 0.11 * b,
      0.48,
      0.088,
      0.081,
      0.076,
      0.035,
    );
    g.part = 0;
  }
  g.panel(plate, 0, 1.206, 0.156, 0.164, 0.071, 0.017);
  g.panel(black, 0, 1.461, 0.21, 0.018, 0.036, 0.009);
  g.panel(plate, 0, 1.36, -0.243, 0.117, 0.192, 0.074);
  if (!fett) band(g, hide, -1, 0.214);
  else g.rod(rust, [0, 1.45, -0.243], [0, 1.79, -0.243], 0.079, 0.004);
  g.part = 1;
  g.egg(plate, 0, 1.89, 0, 0.156, 0.16, 0.156);
  g.shell(
    plate,
    [
      [1.684, 0.155, 0.142],
      [1.771, 0.154, 0.152],
      [1.936, 0.151, 0.142],
    ],
    32,
  );
  for (const s of [-1, 1]) {
    g.panel(trim, s * 0.083, 1.869, 0.127, 0.069, 0.047, 0.027, -s * 0.065);
    g.panel("*06090e", s * 0.076, 1.87, 0.147, 0.071, 0.024, 0.013, -s * 0.074);
    g.panel(trim, s * 0.027, 1.783, 0.15, 0.019, 0.099, 0.012, -s * 0.051);
    g.panel(
      fett ? "*374038" : "*646976",
      s * 0.093,
      1.758,
      0.117,
      0.041,
      0.062,
      0.019,
      s * 0.42,
    );
    g.panel(plate, s * 0.156, 1.817, 0, 0.017, 0.079, 0.037);
  }
  g.panel("*080e13", 0, 1.79, 0.164, 0.019, 0.107, 0.007);
  if (fett) {
    const start = g.detail.length;
    g.rod(silver, [-0.168, 1.867, 0], [-0.168, 2.132, 0], 0.007);
    g.panel(black, -0.166, 2.132, 0, 0.031, 0.021, 0.043);
    g.egg("+ff4622", -0.168, 2.132, 0.041, 0.009, 0.008, 0.006);
    mark(g, start, 13);
    g.egg(carbon, -0.085, 1.984, 0.086, 0.018, 0.022, 0.015);
  }
}
function respirator(g: Gear, b: number) {
  g.part = 0;
  g.shell(
    carbon,
    [
      [1.51, 0.343 * b, 0.169],
      [1.566, 0.316 * b, 0.174],
      [1.645, 0.17, 0.13],
      [1.67, 0.115, 0.109],
    ],
    28,
  );
  for (const s of [-1, 1]) {
    g.rod(
      "*73747a",
      [s * 0.197, 1.523, 0.147],
      [s * 0.113, 1.639, 0.108],
      0.025,
    );
    g.panel(carbon, s * 0.138, 1.036, 0.137, 0.047, 0.055, 0.023);
    g.panel("+66fd69", s * 0.138, 1.036, 0.163, 0.022, 0.011, 0.003);
  }
  g.panel(black, 0, 1.37, 0.204, 0.111, 0.106, 0.023);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.044;
    g.panel(i === 0 ? "+ff3919" : silver, x, 1.343, 0.232, 0.013, 0.044, 0.006);
    g.panel(
      ["+4bdafe", "+ff2511", silver, silver][i],
      x,
      1.421,
      0.231,
      0.017,
      0.015,
      0.006,
    );
  }
  g.egg(silver, 0, 1.027, 0.15, 0.056, 0.052, 0.019);
  g.part = 1;
  g.egg(carbon, 0, 1.909, -0.021, 0.164, 0.158, 0.175);
  g.shell(
    "*11121a",
    [
      [1.669, 0.208, 0.158, 0, -0.042],
      [1.756, 0.182, 0.15, 0, -0.035],
      [1.918, 0.161, 0.154, 0, -0.02],
      [1.962, 0.145, 0.145, 0, -0.02],
    ],
    32,
  );
  g.egg("*161721", 0, 1.822, 0.05, 0.133, 0.157, 0.132);
  for (const s of [-1, 1]) {
    g.egg(
      "*08050a",
      s * 0.068,
      1.859,
      0.156,
      0.062,
      0.04,
      0.022,
      0,
      s * 0.34,
      s * 0.22,
    );
    g.rod(carbon, [0, 1.883, 0.184], [s * 0.155, 1.927, 0.091], 0.023, 0.013);
    g.rod(
      "*44454c",
      [s * 0.122, 1.811, 0.116],
      [s * 0.07, 1.716, 0.189],
      0.017,
      0.023,
    );
    g.rod("*777782", [0, 1.812, 0.209], [s * 0.074, 1.716, 0.197], 0.009);
    g.egg(silver, s * 0.078, 1.715, 0.19, 0.014, 0.014, 0.014);
  }
  g.panel(black, 0, 1.742, 0.191, 0.055, 0.034, 0.009);
  for (let i = -3; i <= 3; i++)
    g.rod(
      carbon,
      [i * 0.015, 1.711, 0.204],
      [i * 0.01, 1.812 - Math.abs(i) * 0.016, 0.207],
      0.005,
    );
  g.rod(carbon, [0, 1.809, 0.195], [0, 1.92, 0.155], 0.014);
}
function merc(g: Gear, id: string, b: number) {
  const w = id === "wade";
  g.part = 0;
  band(g, w ? black : hide, 1);
  for (const s of [-1, 1]) {
    if (w) {
      g.rod(
        black,
        [s * 0.345, 1.714, -0.184],
        [-s * 0.203, 0.941, -0.183],
        0.034,
        0.039,
      );
      if (s > 0) {
        const start = g.detail.length;
        g.rod("*bb8b4a", [0.332, 1.692, -0.184], [0.356, 1.73, -0.184], 0.057);
        g.rod(black, [0.356, 1.73, -0.184], [0.5, 1.932, -0.184], 0.022);
        mark(g, start, 14);
      }
    }
    g.egg(
      w ? black : blue,
      s * 0.191 * b,
      1.406,
      0.102,
      0.094,
      0.216,
      0.088,
      0,
      0,
      -s * 0.27,
    );
    g.part = s < 0 ? 2 : 3;
    g.egg(w ? black : blue, s * 0.311 * b, 1.51, 0, 0.118, 0.126, 0.134);
    if (!w && !g.distant)
      for (let j = 0; j < 8; j++)
        for (let k = -2; k <= 2; k++)
          g.egg(
            j % 2 ? blue : "*346899",
            s * 0.307 * b + (k + 0.4 * (j % 2)) * 0.032,
            1.247 + j * 0.028,
            0.101 - 0.008 * k * k,
            0.018,
            0.023,
            0.008,
          );
    g.part = s < 0 ? 6 : 7;
    g.rod(
      hide,
      [s * 0.108 * b, 0.735, 0],
      [s * 0.108 * b, 0.793, 0],
      0.127 * b,
    );
    g.panel(black, s * 0.211 * b, 0.713, 0.033, 0.046, 0.115, 0.073);
    g.part = 0;
    for (let j = 0; j < 3; j++)
      g.panel(
        hide,
        s * (0.074 + j * 0.049),
        1.034,
        0.149 - j * j * 0.016,
        0.027,
        0.067,
        0.028,
      );
  }
  if (w) {
    g.egg(crimson, 0, 1.032, 0.174, 0.067, 0.064, 0.017);
    for (const s of [-1, 1]) {
      g.egg(black, s * 0.026, 1.032, 0.186, 0.021, 0.045, 0.01);
      g.egg(ice, s * 0.027, 1.038, 0.197, 0.011, 0.006, 0.004, 0, 0, s * 0.36);
    }
  } else {
    for (let j = 0; j < 8; j++)
      g.rod(
        "*caa15b",
        [0.201 - j * 0.031, 1.506 - j * 0.044, 0.21],
        [0.257 - j * 0.031, 1.467 - j * 0.044, 0.21],
        0.018,
      );
    g.rod(hide, [0.346, 1.72, -0.187], [-0.208, 0.9, -0.187], 0.037);
    g.rod(silver, [0.345, 1.717, -0.187], [0.466, 1.896, -0.187], 0.022);
  }
  g.part = 1;
  const k = g.pos.length / 3;
  g.shell(
    w ? crimson : navy,
    [
      [1.688, 0.032, 0.041, 0, 0.066],
      [1.715, 0.07, 0.081, 0, 0.047],
      [1.786, 0.112, 0.122, 0, 0.016],
      [1.877, 0.129, 0.134],
      [1.946, 0.117, 0.123],
      [1.995, 0.085, 0.091],
      [2.022, 0.029, 0.026],
      [2.026, 0.001, 0.001],
    ],
    32,
  );
  if (!w)
    for (let j = k; j < g.pos.length / 3; j++)
      if (g.pos[3 * j] > -0.001) g.paint.splice(j * 3, 3, 0.93, 0.195, 0.014);
  if (w) g.rod(crimson, [0, 2, -0.045], [0, 1.981, -0.172], 0.036, 0.001);
  else
    for (const s of [-1, 1])
      g.rod(
        orange,
        [0, 1.872, -0.103],
        [s * 0.071, 1.666, -0.383],
        0.026,
        0.009,
      );
  for (const s of [-1, 1]) {
    if (w)
      g.egg(
        black,
        s * 0.062,
        1.862,
        0.111,
        0.047,
        0.083,
        0.017,
        0,
        s * 0.46,
        -s * 0.28,
      );
    if (w || s === 1) {
      g.egg(
        black,
        s * 0.052,
        1.866,
        0.127,
        0.046,
        0.024,
        0.012,
        0,
        s * 0.3,
        s * 0.31,
      );
      g.egg(
        "@f3f6fa",
        s * 0.054,
        1.866,
        0.138,
        0.033,
        0.013,
        0.007,
        0,
        s * 0.32,
        s * 0.29,
      );
    }
  }
}
function cyborg(g: Gear, b: number) {
  g.part = 0;
  g.rod(carbon, [0, 0.91, 0], [0, 1.6, -0.036], 0.086, 0.147);
  g.egg("*443933", 0, 1.39, 0.032, 0.164, 0.174, 0.124);
  for (let n = 0; n < 7; n++)
    g.rod("*666354", [0, 1 + n * 0.041, 0], [0, 1.025 + n * 0.041, 0], 0.095);
  g.rod(carbon, [0, 1.5, -0.095], [0, 1.761, 0.027], 0.07);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      g.rod(
        bone,
        [s * 0.034, 1.249 + j * 0.068, 0.154],
        [s * (0.132 + j * 0.039), 1.34 + j * 0.068, 0.015],
        0.034,
        0.051,
      );
    g.rod(bone, [0, 1.05, 0], [s * 0.151, 0.921, 0], 0.087, 0.096);
    for (let a = 0; a < 2; a++) {
      const x = 0.304 * b * s;
      g.part = (s < 0 ? 2 : 3) + a * 12;
      g.egg(bone, x, 1.51, 0, 0.103, 0.103, 0.119);
      for (let j of [-1, 1])
        g.rod(
          j === -1 ? carbon : bone,
          [x, 1.5, j * 0.047],
          [x, 1.205, j * 0.024],
          0.038,
          0.022,
        );
      g.part += 2;
      g.egg(carbon, x, 1.195, 0, 0.061, 0.072, 0.064);
      g.rod(bone, [x, 1.19, 0], [x, 0.9, 0], 0.067, 0.034);
      g.rod(carbon, [x, 0.92, 0], [x, 0.828, 0], 0.041);
      for (const j of [-1, 0, 1])
        g.rod(
          bone,
          [x + s * 0.017, 0.861, j * 0.025],
          [x - s * 0.038, 0.81, j * 0.025],
          0.018,
        );
      weapon(g, "grievous", x, !!a);
    }
    const l = 0.115 * s;
    g.part = s < 0 ? 6 : 7;
    g.rod(carbon, [l, 0.96, 0], [l, 0.512, 0.09], 0.079, 0.053);
    g.rod(
      bone,
      [l + s * 0.034, 0.918, 0.068],
      [l + s * 0.039, 0.58, 0.122],
      0.08,
      0.03,
    );
    g.part += 2;
    g.egg(carbon, l, 0.513, 0.066, 0.081, 0.091, 0.084);
    g.rod(bone, [l, 0.509, 0.083], [l, 0.19, -0.117], 0.068, 0.041);
    g.rod(carbon, [l, 0.205, -0.119], [l, 0.079, 0.016], 0.045);
    for (let j of [-1, 0, 1])
      g.rod(bone, [l, 0.105, 0], [l + j * 0.104, 0.008, 0.232], 0.039, 0.009);
    g.part = 0;
  }
  g.part = 1;
  g.egg(carbon, 0, 1.851, 0, 0.115, 0.165, 0.137);
  g.shell(
    bone,
    [
      [1.637, 0.053, 0.032, 0, 0.187],
      [1.77, 0.081, 0.063, 0, 0.146],
      [1.857, 0.115, 0.092, 0, 0.099],
      [1.941, 0.117, 0.132, 0, 0.051],
      [2.013, 0.088, 0.109, 0, 0.019],
      [2.058, 0.012, 0.019],
    ],
    24,
  );
  for (const s of [-1, 1]) {
    g.rod(
      bone,
      [s * 0.099, 1.952, 0.072],
      [s * 0.207, 1.704, 0.009],
      0.051,
      0.007,
    );
    g.egg(
      black,
      s * 0.061,
      1.864,
      0.181,
      0.058,
      0.035,
      0.016,
      0,
      s * 0.32,
      s * 0.39,
    );
    g.egg("+ffc233", s * 0.054, 1.862, 0.196, 0.021, 0.016, 0.007);
    g.egg(black, s * 0.054, 1.862, 0.202, 0.005, 0.015, 0.004);
    for (let j = 0; j < 3; j++)
      g.rod(
        black,
        [s * (0.018 + j * 0.014), 1.671, 0.222],
        [s * (0.021 + j * 0.016), 1.742, 0.213],
        0.004,
      );
  }
  return g.finish();
}
function littleMaster(g: Gear) {
  g.part = 1;
  const skin = "899e5c";
  g.egg(skin, 0, 1.703, 0, 0.299, 0.318, 0.26);
  g.egg(skin, 0, 1.544, 0.124, 0.191, 0.169, 0.171);
  g.egg(skin, 0, 1.648, 0.281, 0.051, 0.048, 0.055);
  for (let j = 0; j < 4; j++)
    g.egg(
      "70874c",
      0,
      1.822 + 0.029 * j,
      0.238 - 0.02 * j,
      0.13 - j * 0.015,
      0.008,
      0.013,
    );
  g.rod("3a4325", [-0.075, 1.51, 0.283], [0.075, 1.51, 0.283], 0.009);
  for (const s of [-1, 1]) {
    g.rod(
      skin,
      [s * 0.194, 1.735, 0],
      [s * 0.765, 1.932, -0.076],
      0.143,
      0.008,
      16,
    );
    g.rod(
      "5a6538",
      [s * 0.274, 1.739, 0.077],
      [s * 0.64, 1.885, -0.026],
      0.057,
      0.003,
    );
    g.egg("56643d", s * 0.117, 1.705, 0.224, 0.092, 0.061, 0.034);
    g.egg("@c4b881", s * 0.118, 1.7, 0.252, 0.064, 0.038, 0.03);
    g.egg("@281e17", s * 0.106, 1.699, 0.278, 0.031, 0.029, 0.008);
    g.egg(ice, s * 0.114, 1.711, 0.283, 0.009, 0.009, 0.004);
    g.egg(skin, s * 0.122, 1.757, 0.236, 0.103, 0.043, 0.047, 0, 0, s * 0.19);
    g.egg(skin, s * 0.164, 1.611, 0.178, 0.093, 0.075, 0.052);
    for (let j = 0; j < 11; j++)
      g.rod(
        "c5c1aa",
        [s * 0.23, 1.8, -0.081 + j * 0.012],
        [
          s * (0.289 + 0.042 * Math.sin(j)),
          1.948 + 0.03 * Math.sin(j * 3),
          -0.121 + j * 0.008,
        ],
        0.01,
        0.001,
      );
  }
}
export { cyborg };
export function costume(g: Gear, id: string, b: number) {
  const [body, , , , , skin, hair] = uniforms[id];
  const jedi = ["kenobi", "luke", "yoda"].includes(id);
  if (
    jedi ||
    id === "vader" ||
    id === "maul" ||
    id === "ventress" ||
    id === "ahsoka"
  )
    robe(g, id, b, id === "yoda" ? beige : body);
  if (jedi || id === "maul") {
    for (const s of [-1, 1]) {
      band(g, id === "kenobi" ? "b19774" : id === "yoda" ? beige : "2c2831", s);
      g.part = s < 0 ? 2 : 3;
      if (id !== "luke")
        g.rod(
          id === "yoda" ? beige : body,
          [s * 0.304 * b, 1.51, 0],
          [s * 0.304 * b, 1.204, 0],
          0.119 * b,
          0.146 * b,
        );
      g.part = 0;
      g.panel(hide, s * 0.108 * b, 1.022, 0.139, 0.05, 0.052, 0.022);
    }
  }
  for (const s of [-1, 1]) {
    g.part = s < 0 ? 4 : 5;
    weapon(g, id, s * 0.304 * b);
    if (id === "ahsoka")
      g.rod(
        "*9598a4",
        [s * 0.304 * b, 0.917, 0],
        [s * 0.304 * b, 1.132, 0],
        0.076,
        0.094,
      );
  }
  if (id === "vader") return respirator(g, b);
  if (id === "din" || id === "boba") return hunter(g, id, b);
  if (id === "wade" || id === "slade") return merc(g, id, b);
  if (id === "yoda") return littleMaster(g);
  g.part = 1;
  face(g, id, skin, hair);
  if (jedi) return;
  for (const s of [-1, 1]) {
    if (id === "ahsoka") {
      const stripe = "505981";
      for (let j = 0; j < 8; j++) {
        const pt = (n: number): Point => [
          s * (0.114 + 0.005 * n),
          1.976 - n * 0.084,
          0.005 + n * 0.023,
        ];
        g.rod(
          j % 2 ? stripe : ice,
          pt(j),
          pt(j + 1),
          0.078 - 0.005 * j,
          0.073 - 0.005 * j,
        );
      }
      for (let j = 0; j < 5; j++)
        g.rod(
          j % 2 ? stripe : ice,
          [s * (0.101 + j * 0.011), 1.936 + j * 0.052, -j * 0.021],
          [s * (0.112 + j * 0.011), 1.988 + j * 0.052, -(j + 1) * 0.021],
          0.089 - 0.017 * j,
          0.072 - 0.017 * j,
        );
      g.line(
        ice,
        0.007,
        [s * 0.084, 1.878, 0.108],
        [s * 0.032, 1.9, 0.134],
        [s * 0.016, 1.94, 0.128],
      );
      g.rod(
        ice,
        [s * 0.046, 1.813, 0.141],
        [s * 0.092, 1.848, 0.101],
        0.011,
        0.003,
      );
      g.rod("*ba9354", [0, 1.955, 0.133], [s * 0.117, 1.916, 0.095], 0.013);
    } else if (id === "maul") {
      for (let i = 0; i < 5; i++) {
        const a = i * 0.68 + 0.23;
        g.rod(
          "ccbb92",
          [s * 0.096 * Math.sin(a), 1.954, 0.087 * Math.cos(a)],
          [
            s * 0.146 * Math.sin(a),
            2.047 - 0.044 * Math.sin(a),
            0.135 * Math.cos(a),
          ],
          0.022,
          0.002,
        );
      }
      g.line(
        black,
        0.016,
        [s * 0.015, 1.845, 0.14],
        [s * 0.059, 1.892, 0.131],
        [s * 0.094, 1.965, 0.065],
      );
      g.rod(
        black,
        [s * 0.032, 1.779, 0.131],
        [s * 0.094, 1.851, 0.093],
        0.013,
        0.018,
      );
      g.rod(
        black,
        [s * 0.021, 1.925, 0.127],
        [s * 0.042, 1.979, 0.083],
        0.016,
        0.004,
      );
      g.egg("+ff9c06", s * 0.044, 1.859, 0.125, 0.013, 0.008, 0.006);
    } else {
      g.rod(
        "452540",
        [s * 0.031, 1.869, 0.133],
        [s * 0.089, 1.886, 0.101],
        0.011,
        0.006,
      );
      g.rod(
        "452540",
        [s * 0.06, 1.846, 0.124],
        [s * 0.084, 1.8, 0.099],
        0.007,
        0.001,
      );
      g.part = 0;
      g.rod(
        "836683",
        [s * 0.149, 1.545, 0.151],
        [-s * 0.16, 1.35, 0.174],
        0.016,
      );
      g.part = 1;
    }
  }
  if (id === "ahsoka") g.egg(ice, 0, 1.97, -0.036, 0.154, 0.073, 0.135);
}
