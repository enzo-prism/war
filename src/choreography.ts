import { type Exchange, type Move } from "./clash.ts";
import { hz } from "./battle.ts";
import { ease } from "./motion.ts";

// Shoulder pitch, elbow flexion and abduction in radians. The lead side
// mirrors with the initiating hand. Tick numbers match the contact table.
const hands = {
  rest: [-0.29, -0.71, 0.13],
  guard: [-0.74, -1.96, -0.23],
  shield: [-1.14, -1.64, -0.44],
  hook: [-1.38, -0.82, 0.74],
  chin: [-1.82, -0.25, -0.34],
  reach: [-1.43, -0.19, -0.24],
  tuck: [0.21, -2.15, 0.21],
  rib: [-1.11, -0.23, -0.29],
  clutch: [-1.39, -0.55, -0.16],
  swing: [0.73, -0.9, 1.16],
  arc: [-2.54, -0.31, 0.22],
  high: [-2.91, -0.87, 0.32],
  press: [-1.13, -0.49, -0.19],
  drop: [-0.52, -0.09, -0.38],
  wide: [-0.34, -0.41, 1.4],
  trail: [0.79, -0.22, 0.39],
  brace: [-1.19, -1.11, -0.32],
  cover: [-0.89, -1.81, -0.04],
};
type Key = [
  number,
  keyof typeof hands,
  keyof typeof hands,
  number,
  number,
  number?,
  number?,
  number?,
];
// Local beats for both participants. Last four controls are chest lean,
// leading knee drive, leg extension and eye-line yaw.
type Track = [Key[], Key[]];
const tracks: Record<Move, Track> = {
  draw: [
    [
      [0, "rest", "tuck", 0, 0],
      [4, "reach", "rest", -0.44, 0.07],
      [7, "press", "rest", -0.47, 0.11],
      [12, "press", "rest", -0.45, 0.22, 0, 0, 0.27],
      [16, "guard", "tuck", 0.58, 0.44, 0.41],
      [19, "swing", "rib", -0.7, 0.38],
      [22, "trail", "hook", -0.82, 0.22],
      [25, "guard", "rest", -0.14, 0.04],
    ],
    [
      [0, "guard", "rest", 0, 0],
      [6, "reach", "shield", -0.37, 0.19],
      [11, "clutch", "shield", -0.41, 0.26],
      [15, "hook", "guard", 0.54, 0.28],
      [20, "wide", "drop", -0.76, 0.31],
      [25, "cover", "tuck", 0.09, 0.11],
    ],
  ],
  wheel: [
    [
      [0, "tuck", "guard", 0, 0],
      [5, "arc", "guard", -0.58, 0.13],
      [8, "reach", "guard", 0.4, 0.07],
      [12, "press", "swing", 0.61, -0.21, 0.96],
      [16, "wide", "trail", -0.44, -0.42, 1, 1],
      [19, "reach", "guard", -0.49, -0.29, 0.78, 0.25],
      [24, "guard", "rest", 0, 0],
    ],
    [
      [0, "guard", "tuck", 0, 0],
      [5, "shield", "guard", 0.16, -0.07],
      [10, "tuck", "cover", 0.49, 0.17],
      [14, "chin", "guard", -0.64, 0.16],
      [17, "wide", "rest", 0.39, 0.48, 0.57],
      [21, "trail", "rest", 0.26, 0.14],
      [24, "rest", "guard", 0.03, 0],
    ],
  ],
  bind: [
    [
      [0, "guard", "rest", 0, 0],
      [4, "clutch", "guard", 0.26, 0.1],
      [6, "reach", "cover", -0.19, -0.08],
      [10, "clutch", "press", 0.41, 0.16],
      [13, "tuck", "clutch", 0.65, 0.27],
      [15, "rib", "swing", -0.66, 0.31],
      [18, "hook", "trail", -0.82, 0.19],
      [21, "guard", "rest", 0.13, 0],
    ],
    [
      [0, "tuck", "rest", 0, 0.12],
      [3, "arc", "cover", 0.55, -0.17],
      [6, "reach", "tuck", -0.43, 0.16],
      [11, "clutch", "guard", -0.21, 0.12],
      [15, "wide", "guard", 0.34, -0.19],
      [18, "rest", "shield", 0.59, 0.22],
      [21, "guard", "rest", 0.16, 0.14],
    ],
  ],
  scissors: [
    [
      [0, "rest", "rest", 0, 0],
      [4, "wide", "wide", 0.27, 0.12],
      [8, "shield", "shield", -0.13, 0.23],
      [12, "brace", "press", 0.37, 0.26],
      [15, "tuck", "reach", 0.62, 0.28],
      [17, "reach", "arc", -0.65, -0.06],
      [21, "trail", "wide", -0.58, 0.05],
      [24, "guard", "press", 0, 0],
    ],
    [
      [0, "guard", "tuck", 0, 0],
      [4, "high", "tuck", 0.53, -0.16],
      [8, "reach", "guard", -0.49, 0.18],
      [13, "press", "tuck", -0.53, 0.28],
      [18, "wide", "rest", 0.74, -0.19],
      [23, "shield", "rest", 0, 0.12],
    ],
  ],
  yield: [
    [
      [0, "guard", "rest", 0.21, 0],
      [4, "press", "tuck", -0.26, 0.07],
      [7, "shield", "rest", 0.21, -0.06],
      [10, "clutch", "guard", -0.41, 0.09],
      [13, "cover", "tuck", 0.46, -0.17],
      [16, "tuck", "guard", 0.64, 0.18],
      [18, "reach", "press", -0.58, 0.22],
      [22, "guard", "reach", -0.2, 0.05],
      [25, "guard", "rest", 0, 0],
    ],
    [
      [0, "tuck", "cover", 0, 0],
      [4, "arc", "guard", 0.48, 0],
      [7, "reach", "press", -0.51, 0.19],
      [10, "tuck", "hook", 0.48, 0.02],
      [14, "chin", "guard", -0.65, 0.22],
      [18, "trail", "wide", -0.79, 0.4],
      [22, "wide", "rest", 0.6, -0.21],
      [25, "guard", "tuck", 0, 0],
    ],
  ],
  vault: [
    [
      [0, "tuck", "press", 0, 0.22],
      [3, "trail", "rest", 0.49, 0.46, 0.7],
      [7, "arc", "trail", 0.62, -0.17, 0.91],
      [10, "reach", "wide", -0.54, 0.22, 1],
      [14, "tuck", "trail", 0.39, 0.03, 0.82],
      [16, "chin", "press", -0.65, -0.19, 0.43],
      [19, "drop", "wide", -0.54, 0.39],
      [22, "guard", "rest", 0, 0.04],
    ],
    [
      [0, "guard", "tuck", 0, 0],
      [6, "press", "guard", 0.4, 0.16],
      [10, "high", "cover", -0.44, -0.3],
      [14, "arc", "wide", 0.68, -0.19],
      [17, "rest", "wide", -0.66, 0.27],
      [22, "guard", "tuck", 0, 0.16],
    ],
  ],

  dive: [
    [
      [0, "guard", "tuck", 0, 0],
      [4, "clutch", "reach", -0.24, 0.25, 0.38],
      [7, "clutch", "guard", -0.36, -0.18],
      [10, "clutch", "swing", 0.68, -0.24, 0, 0, 0.45],
      [14, "clutch", "chin", -0.58, 0.28],
      [17, "press", "arc", 0.39, -0.18, 0.55],
      [20, "drop", "reach", -0.34, 0.36],
      [25, "trail", "trail", 0, 0.26],
      [27, "cover", "guard", 0, 0],
    ],
    [
      [0, "rest", "guard", 0, 0],
      [4, "cover", "press", 0.22, -0.14],
      [7, "swing", "clutch", 0.7, -0.16],
      [9, "chin", "clutch", -0.46, 0.11],
      [13, "tuck", "shield", 0.13, 0],
      [15, "wide", "rest", -0.59, -0.36, 0.58],
      [20, "trail", "wide", 0.21, -0.21, 0.78],
      [26, "shield", "guard", 0, 0.17],
    ],
  ],
  reversal: [
    [
      [0, "cover", "guard", 0, 0],
      [5, "reach", "clutch", -0.39, 0.13],
      [8, "arc", "clutch", 0.44, -0.18, 0.55],
      [10, "rest", "clutch", 0.63, -0.27],
      [14, "shield", "rest", -0.34, -0.35],
      [18, "wide", "trail", -0.65, 0.04, 0.91],
      [22, "guard", "wide", 0.33, 0.12],
      [27, "cover", "tuck", 0, 0.06],
    ],
    [
      [0, "rest", "cover", 0, 0],
      [5, "tuck", "press", 0.54, -0.18],
      [9, "chin", "press", -0.63, 0.1],
      [12, "clutch", "swing", 0.56, -0.19],
      [14, "clutch", "chin", -0.52, 0.19, 0.41],
      [18, "high", "arc", 0, -0.25, 0.63],
      [20, "drop", "drop", 0, 0.42],
      [24, "wide", "trail", -0.21, 0.24],
      [27, "guard", "tuck", 0, 0],
    ],
  ],
  hurl: [
    [
      [0, "tuck", "rest", 0, 0],
      [3, "reach", "clutch", -0.35, 0.24],
      [6, "clutch", "press", 0.57, -0.14, 0.35],
      [9, "reach", "swing", -0.87, 0.2],
      [13, "wide", "trail", -0.72, 0.39],
      [19, "guard", "rest", 0.1, 0],
    ],
    [
      [0, "guard", "rest", 0, 0],
      [5, "cover", "reach", -0.42, 0.22, 0.72],
      [9, "wide", "rest", 0.63, -0.21],
      [13, "trail", "wide", -0.47, 0.22, 0.36],
      [19, "cover", "guard", 0, 0],
    ],
  ],
  slam: [
    [
      [0, "guard", "cover", 0, 0],
      [3, "press", "clutch", 0.16, 0.38],
      [7, "arc", "high", -0.22, -0.29, 0.41],
      [9, "high", "arc", 0.14, -0.19],
      [12, "press", "press", 0.21, 0.47],
      [16, "rest", "guard", 0, 0.1],
    ],
    [
      [0, "guard", "tuck", 0, 0],
      [3, "rest", "wide", 0.14, 0.22],
      [8, "trail", "trail", -0.46, -0.34, 0.72],
      [11, "wide", "rest", 0.36, 0.13, 0.79],
      [16, "cover", "shield", 0, 0.23],
    ],
  ],
  riposte: [
    [
      [0, "guard", "rest", 0, 0],
      [2, "shield", "tuck", 0.48, 0.12],
      [5, "clutch", "swing", 0.57, -0.11],
      [8, "guard", "chin", -0.62, 0.09],
      [10, "guard", "reach", -0.61, 0.12],
    ],
    [
      [0, "tuck", "guard", 0, 0],
      [3, "reach", "tuck", -0.59, 0.12],
      [6, "reach", "rest", -0.63, 0.27],
      [8, "wide", "rest", 0.48, -0.27],
      [10, "cover", "guard", 0.29, -0.16],
    ],
  ],
  check: [
    [
      [0, "rest", "tuck", 0.07, 0],
      [5, "rest", "tuck", 0.06, 0],
      [7, "rest", "tuck", 0.04, -0.02, 0, 0, 0.53],
      [9, "guard", "tuck", -0.26, -0.08, 0, 0, 0.16],
      [11, "guard", "rib", 0.43, 0.14],
      [14, "guard", "press", 0.39, 0.19],
      [19, "tuck", "guard", 0.1, 0.02],
    ],
    [
      [0, "guard", "guard", 0, 0],
      [4, "swing", "guard", 0.57, -0.08],
      [6, "chin", "guard", -0.53, 0.1],
      [10, "reach", "tuck", -0.5, 0.14],
      [12, "rest", "shield", 0.47, 0.55, 0.45],
      [16, "wide", "tuck", 0.71, 0.18],
      [19, "wide", "rest", 0, 0],
    ],
  ],
  catch: [
    [
      [0, "rest", "guard", 0, 0],
      [5, "reach", "tuck", -0.5, 0.07],
      [9, "reach", "rest", -0.24, 0.02, 0, 0, 0.44],
      [13, "clutch", "rest", -0.43, 0.11],
      [16, "clutch", "tuck", 0.48, -0.17, 0.52],
      [19, "reach", "trail", -0.61, 0.23],
      [26, "rest", "rest", 0.05, 0],
    ],
    [
      [0, "brace", "guard", 0, 0],
      [6, "chin", "trail", 0.34, 0.44],
      [11, "trail", "trail", -0.54, 0.31],
      [14, "wide", "cover", 0.72, -0.36, 0.71],
      [18, "guard", "rest", -0.16, 0.1],
      [22, "wide", "wide", -0.39, -0.13],
      [29, "guard", "guard", 0, 0],
    ],
  ],
  flurry: [
    [
      [0, "guard", "guard", 0, 0],
      [5, "tuck", "cover", 0.41, -0.16],
      [7, "chin", "guard", -0.59, 0.07],
      [10, "guard", "guard", -0.19, -0.03],
      [13, "wide", "cover", 0.48, -0.16, 0.6, 0, -0.42],
      [15, "guard", "tuck", -0.44, 0.08],
      [17, "guard", "rib", 0.49, 0.26],
      [19, "tuck", "guard", 0.32, 0.17],
      [21, "chin", "cover", -0.44, -0.14, 0.59],
      [24, "high", "high", 0, -0.4, 0.57],
      [26, "drop", "drop", 0, 0.54],
      [30, "trail", "trail", 0, 0.41],
      [34, "guard", "tuck", 0, 0],
    ],
    [
      [0, "rest", "tuck", 0, 0],
      [8, "wide", "rest", -0.49, -0.28, 0.49],
      [10, "guard", "swing", -0.53, 0],
      [12, "guard", "hook", 0.72, 0.08],
      [16, "guard", "guard", 0, 0.06],
      [18, "guard", "tuck", -0.34, 0.43, 0.79],
      [22, "wide", "wide", 0.43, -0.37],
      [25, "shield", "guard", 0, 0],
      [27, "trail", "rest", -0.37, 0.38],
      [34, "cover", "rest", 0, 0],
    ],
  ],
  rush: [
    [
      [0, "rest", "rest", 0, 0],
      [4, "shield", "shield", 0, 0.06, 0.49],
      [7, "brace", "brace", 0.12, 0.34],
      [11, "cover", "guard", -0.3, 0.11],
      [15, "wide", "reach", 0.49, 0.29],
      [19, "trail", "trail", 0.24, 0.26],
      [24, "rest", "rest", 0, 0],
    ],
    [
      [0, "rest", "rest", 0, 0],
      [8, "wide", "wide", 0.12, -0.22],
      [12, "guard", "cover", 0, 0.13],
      [16, "wide", "rest", -0.48, -0.26],
      [24, "brace", "rest", 0, 0],
    ],
  ],
  sweep: [
    [
      [0, "guard", "rest", 0, 0],
      [4, "tuck", "reach", 0.35, 0.31],
      [8, "chin", "clutch", -0.48, -0.12, 0.31],
      [11, "arc", "reach", 0.31, -0.18],
      [13, "drop", "press", 0.89, 0.47],
      [19, "trail", "rest", 0.5, 0.18],
      [22, "guard", "rest", 0, 0],
    ],
    [
      [0, "rest", "guard", 0, 0],
      [7, "rest", "guard", 0.47, -0.16],
      [10, "wide", "tuck", 0.51, 0.34, 0.72],
      [14, "trail", "wide", 0.67, -0.12],
      [22, "cover", "rest", 0, 0],
    ],
  ],
  crusher: [
    [
      [0, "guard", "guard", 0, 0],
      [4, "tuck", "tuck", 0, 0.37, 0.42],
      [7, "chin", "chin", 0, -0.31],
      [11, "arc", "arc", 0, -0.39, 0.63],
      [14, "high", "high", 0, -0.37],
      [16, "press", "press", 0, 0.51],
      [21, "drop", "drop", 0, 0.54, 0.47],
      [23, "rest", "rest", 0, 0.08],
    ],
    [
      [0, "rest", "rest", 0, 0],
      [6, "shield", "cover", 0, 0.25],
      [9, "trail", "trail", 0.31, -0.46],
      [14, "wide", "rest", 0.45, -0.28, 0.49],
      [17, "guard", "tuck", 0, 0.55, 0.9],
      [23, "cover", "guard", 0, 0],
    ],
  ],
  rebound: [
    [
      [0, "swing", "tuck", 0, 0],
      [6, "clutch", "rest", -0.31, 0.18],
      [10, "clutch", "tuck", 0.42, -0.27, 1],
      [13, "trail", "wide", 0.36, -0.34, 0.96, 1],
      [16, "wide", "rest", -0.45, -0.11, 0.67, 0.6],
      [21, "tuck", "rest", 0.1, 0.13],
    ],
    [
      [0, "rest", "guard", 0, 0],
      [7, "reach", "guard", 0.41, 0.28],
      [11, "reach", "cover", 0.21, 0.11],
      [14, "wide", "rest", 0.36, -0.41],
      [19, "guard", "rest", 0.19, 0],
    ],
  ],
};
export function sampleFight(
  e: Exchange,
  time: number,
  index: number,
  out: Float32Array,
  j: number,
  answers = true,
) {
  const track = tracks[e.kind][e.from === index ? 0 : 1];
  if (time < e.start || time >= (e.abort ?? e.end + 0.19)) return;
  const t = (time - e.start) * hz;
  let n = 0;
  while (n + 1 < track.length && track[n + 1][0] < t) n++;
  const a = track[n],
    b = track[n + 1] ?? a;
  const f = a === b ? 0 : ease(a[0], b[0], t);
  const mix = (x = 0, y = 0) => x + (y - x) * f;
  // A grounded target cannot throw the optional flying counter.
  const cover =
    !answers && e.kind === "dive" ? ease(4, 7, t) * (1 - ease(10, 14, t)) : 0;
  const s = e.hand * (index === e.from ? 1 : -1);
  for (let arm = 0; arm < 2; arm++) {
    const l = s < 0 ? arm + 1 : 2 - arm;
    const x = hands[l === 1 ? a[1] : a[2]],
      y = hands[l === 1 ? b[1] : b[2]];
    for (let k = 0; k < 3; k++) {
      const braced = (index === e.from ? hands.clutch : hands.cover)[k];
      out[j + 3 * arm + k] = mix(x[k], y[k]) * (1 - cover) + braced * cover;
    }
  }
  out[j + 6] = s * mix(a[3], b[3]) * (1 - cover);
  out[j + 7] = ease(0, 2.1, t) * (1 - ease(e.end, e.end + 0.19, time));
  out[j + 8] = mix(a[4], b[4]) * (1 - cover);
  out[j + 9] = s * mix(a[5], b[5]);
  out[j + 10] = mix(a[6], b[6]);
  out[j + 11] = s * mix(a[7], b[7]) * (1 - cover);
}
