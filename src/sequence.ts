import type { Exchange, Move } from "./clash.ts";

// Local forward, lateral and vertical displacement, in metres. Both the
// simulation and the renderer evaluate the same arcs, even after a seek.
const moves = new Set<Move>([
  "relay",
  "rescue",
  "pincer",
  "comet",
  "bridge",
  "blitz",
  "blink",
  "rake",
  "reap",
  "flip",
  "clinch",
  "tackle",
]);
export const combination = (k: Move) => moves.has(k);
export const grounds = (k: Move) =>
  ["relay", "comet", "bridge", "reap", "tackle"].includes(k);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function curve(v: number) {
  const f = clamp(v);
  return f * f * (3 - 2 * f);
}
export function sequence(e: Exchange, p: number, r: number, length: number) {
  const t = p * length;
  const step = (a: number, b: number) => curve((t - a) / (b - a));
  const arc = (a: number, b: number) => {
    const s = clamp((t - a) / (b - a));
    return 4 * s * (1 - s);
  };
  const lock = step(0, 4),
    letGo = step(r * length, length);
  const gap = Math.max(0.94, Math.min(1.68, e.reach + 0.26));
  let a = 0,
    b = gap,
    c = 0,
    sa = 0,
    sb = 0,
    sc = 0,
    ha = 0,
    hb = 0,
    hc = 0;
  switch (e.kind) {
    case "relay":
      b += 2.18 * (step(6, 16) - step(16, 26)) + 2.32 * letGo;
      hb =
        1.12 * arc(6, 26) +
        0.47 * arc(6, 16) +
        0.61 * arc(16, 26) +
        0.54 * arc(26, length);
      c = 2.18 + gap * 2 + 0.43 * step(16, 24);
      sc = 0.97 * (1 - step(4, 15)) + 1.48 * step(17, 28);
      hc = 1.04 * arc(9, 23);
      ha = 0.88 * arc(19, 31);
      a = 0.39 * step(22, 29);
      break;
    case "rescue":
      a = -2.4 * letGo - 0.38 * step(12, 16);
      b -= 0.21 * step(2, 6) + 0.13 * step(14, 17);
      sb = 0.4 * step(7, 13);
      c = 0.08 + 0.67 * step(14, 22);
      sc = -1.8 + 0.84 * arc(5, 19);
      hc = 0.6 * arc(7, 17);
      ha = 0.42 * arc(18, 25);
      break;
    case "pincer":
      a = 0.21 * step(14, 20);
      b += 1.75 * letGo;
      sb = 0.28 * step(13, 18) + 0.86 * letGo;
      c = gap + 0.88 + 0.94 * (1 - step(2, 12)) + 0.65 * step(14, 22);
      sc = -1.05 + 0.63 * arc(6, 20) - 0.94 * step(14, 22);
      hb = 0.46 * arc(13, 21);
      break;
    case "comet":
      hb = 4.5 * arc(6, 31) + 0.78 * arc(15, 23);
      ha = 4.76 * arc(9, 29) + 1.08 * arc(16, 25);
      a = 2.42 * step(8, 24);
      b += 2.42 * step(8, 24) + 2.8 * letGo;
      sa = 0.5 * arc(9, 21);
      break;
    case "bridge":
      a = -0.39 * step(7, 17);
      b =
        (gap - 0.22 * step(3, 7)) * Math.cos(Math.PI * step(6, 19)) -
        0.97 * step(12, 20);
      hb = 1.46 * arc(7, 20);
      ha = 0.27 * arc(7, 17);
      sb = 0.32 * arc(6, 19);
      break;
    case "blitz":
      a = (gap + 1.98) * (step(4, 8) - step(10, 14)) + 0.44 * step(14, 17);
      sa = 1.04 * (arc(4, 8) - arc(10, 14));
      b +=
        0.56 * step(4, 9) -
        0.73 * step(10, 14) +
        0.34 * step(14, 17) +
        2.62 * letGo;
      hb = 0.49 * arc(17, 23);
      break;
    case "blink":
      a = gap * (1 - Math.cos(Math.PI * (step(6, 8) - step(11, 14))));
      sa = 1.19 * (arc(6, 8) - arc(11, 14));
      ha = 0.72 * arc(6, 13) + 0.45 * arc(14, 21);
      b += 1.65 * letGo;
      break;
    case "rake":
      a = 0.44 * step(6, 11) + 0.51 * step(12, 17);
      b += 0.54 * step(11, 16) + 1.51 * letGo;
      sa = 0.39 * arc(4, 11) - 0.32 * arc(11, 19);
      ha = 0.31 * arc(8, 15);
      break;
    case "reap":
      sa = 0.59 * arc(4, 19);
      a = 0.44 * step(4, 14);
      sb = -0.88 * letGo;
      hb = 0.45 * arc(12, 20);
      b += 0.71 * letGo;
      break;
    case "flip":
      ha = 1.67 * arc(6, 20);
      b += 0.54 * step(5, 11) + 1.62 * letGo;
      a = 0.75 * step(7, 18);
      break;
    case "clinch":
      a = 0.27 * step(2, 6) - 0.31 * step(14, 16) + 0.43 * step(16, 19);
      b += 0.2 * step(10, 15) + 1.36 * letGo;
      sb = 0.18 * arc(5, 17);
      break;
    case "tackle":
      a = 3.32 * step(5, 17);
      b += 3.32 * step(5, 17) - 0.19 * arc(6, 16) + 2.24 * letGo;
      hb = 0.44 * arc(6, 18) + 0.47 * arc(15, 22);
      sa = 0.32 * arc(3, 11);
      break;
  }
  const x = Math.sin(e.angle),
    z = Math.cos(e.angle),
    s = e.hand;
  const partner = e.partner,
    join = step(0, e.kind === "rescue" ? 10 : 12);
  return {
    p,
    lock,
    letGo,
    ax: e.ax + a * x + sa * z * s,
    az: e.az + a * z - sa * x * s,
    ay: ha + e.ay * (1 - lock),
    bx: e.bx + (e.ax + b * x + sb * z * s - e.bx) * lock,
    bz: e.bz + (e.az + b * z - sb * x * s - e.bz) * lock,
    by: hb + e.by * (1 - lock),
    cx: (partner?.x ?? 0) * (1 - join) + (e.ax + c * x + sc * z * s) * join,
    cz: (partner?.z ?? 0) * (1 - join) + (e.az + c * z - sc * x * s) * join,
    cy: hc + (partner?.y ?? 0) * (1 - join),
  };
}

// Body rotation around the pelvis. Full turns finish at exactly 2π,
// so blending back to locomotion doesn't rewind the somersault.
export function balance(e: Exchange, t: number, i: number) {
  const a = i === e.from,
    b = i === e.to;
  const step = (l: number, r: number) => curve((t - l) / (r - l));
  const pulse = (l: number, m: number, r: number) => step(l, m) - step(m, r);
  const knock = (l: number) => pulse(l, l + 1.7, l + 5);
  let pitch = 0,
    roll = 0,
    spin = 0,
    dip = 0;
  switch (e.kind) {
    case "relay":
      if (b) {
        pitch = -0.74 * knock(6) + 0.61 * knock(16) - 1.45 * step(26, 32);
        roll = 0.55 * pulse(6, 14, 25);
        dip = 0.34 * step(30, 34);
      } else if (a) {
        pitch = 0.38 * knock(25);
        dip = 0.21 * knock(29);
      } else {
        roll = -0.4 * pulse(9, 15, 22);
        dip = 0.23 * knock(21);
      }
      break;
    case "rescue":
      if (a) {
        roll = 0.64 * knock(12);
        pitch = -0.71 * knock(18);
      } else if (b) {
        pitch = -0.22 * pulse(12, 18, 21);
        dip = 0.17 * knock(10);
      } else {
        roll = -0.46 * knock(11);
        dip = 0.26 * knock(16);
      }
      break;
    case "pincer":
      if (b) {
        pitch = -0.56 * knock(13) + 0.6 * knock(20);
        roll = 0.48 * pulse(12, 16, 22);
      } else if (!a) {
        dip = 0.35 * pulse(5, 12, 21);
        roll = 0.59 * pulse(7, 14, 19);
      }
      break;
    case "comet":
      if (b) {
        pitch = -0.78 * knock(6) - 1.47 * step(23, 30);
        dip = 0.34 * step(28, 31);
        roll = 0.61 * knock(23);
      } else {
        spin = 2 * Math.PI * step(15, 25);
        pitch = -0.46 * knock(14);
        dip = 0.21 * knock(28);
      }
      break;
    case "bridge":
      if (a) {
        pitch = -1.23 * pulse(8, 16, 21);
        dip = 0.27 * pulse(13, 16, 21);
      } else {
        pitch = 4.76 * step(7, 20);
        dip = 0.35 * step(17, 20);
      }
      break;
    case "blitz":
      if (a) {
        pitch = 0.55 * (pulse(4, 6, 8) + pulse(10, 12, 14));
        roll = 0.54 * (knock(4) - knock(10));
      } else roll = 0.71 * (knock(4) - knock(10) + knock(17));
      break;
    case "blink":
      if (a) {
        roll = 0.83 * (knock(6) - knock(11));
        dip = 0.26 * knock(4);
      } else {
        pitch = 0.48 * knock(10) - 0.57 * knock(17);
        roll = -0.51 * knock(4);
      }
      break;
    case "rake":
      if (a) {
        dip = 0.32 * knock(6);
        roll = 0.33 * (knock(5) - knock(14));
      } else {
        pitch = -0.59 * knock(11);
        roll = 0.61 * knock(17);
      }
      break;
    case "reap":
      if (a) {
        dip = 0.3 * pulse(5, 12, 20);
        roll = 0.58 * pulse(7, 12, 17);
      } else {
        pitch = -1.37 * step(11, 19);
        roll = 0.87 * step(11, 18);
        dip = 0.33 * step(16, 20);
      }
      break;
    case "flip":
      if (a) {
        spin = 2 * Math.PI * step(6, 17);
        dip = 0.26 * (knock(2) + knock(19));
      } else {
        pitch = -0.38 * knock(5) + 0.53 * knock(17);
        dip = 0.35 * knock(17);
      }
      break;
    case "clinch":
      if (a) {
        pitch = -0.34 * knock(14) + 0.29 * knock(18);
        roll = 0.23 * knock(5);
      } else {
        roll = -0.39 * knock(5);
        pitch = 0.43 * knock(10) - 0.51 * knock(19);
      }
      break;
    case "tackle":
      if (a) {
        pitch = 0.45 * pulse(2, 8, 20);
        dip = 0.24 * knock(16);
      } else {
        roll = 0.54 * pulse(5, 11, 18);
        pitch = -1.5 * step(13, 21);
        dip = 0.34 * step(19, 22);
      }
  }
  return { pitch, spin, roll: roll * e.hand, dip };
}
