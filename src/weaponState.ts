import { type Replay, hz, stride } from "./battle.ts";
import { actionAt, ease, reactionAt, type Score } from "./motion.ts";
import { labels } from "./clash.ts";

// All channels are reconstructed at the playhead. No previous frame is
// needed to know which emitters are live or whether a wrist still works.
export function weaponState(
  k: number,
  i: number,
  t: number,
  r: Replay,
  score: Score,
  ratio: number,
  out: Float32Array,
  j: number,
) {
  const incoming = reactionAt(score, i, t);
  const active = actionAt(score, i, t);
  const pair = score.pairs[i].find(
    (e) => e.start <= t && t < (e.abort ?? e.end),
  );
  const dead = t >= r.deaths[i];
  const played = score.out[i];
  const strike = played[0]?.release ?? r.duration + 1;
  const ignition = ease(0.07, 0.32, t) * (1 - ease(0, 0.09, t - r.deaths[i]));
  const draw =
    k === 87 ? score.pairs[i].find((e) => e.kind === "draw") : undefined;
  const split = draw
    ? ease(draw.start + 0.78, draw.start + 1.18, t)
    : k === 83
      ? ease(strike - 0.42, strike + 0.02, t)
      : k === 79
        ? ease(strike - 0.25, strike + 0.035, t)
        : 1;
  const shield =
    incoming?.hit.event === "Deflected"
      ? 1 - ease(0.09, 0.39, t - incoming.contact)
      : 0;
  const skill = active?.hit.signature
    ? ease(active.start, active.release, t) *
      (1 - ease(active.release + 0.05, active.end, t))
    : 0;
  out[j] = ignition;
  out[j + 1] = split;
  out[j + 2] = shield;
  out[j + 3] = skill;
  if (dead) return "Fallen";
  if (shield > 0.1) return "Deflecting";
  if (k === 83 && ratio < 0.38) return "Three blades";
  if (k === 77 && ratio < 0.28) return "Life support damaged";
  if (draw && t > draw.start + 0.8 && t < draw.start + 1.15)
    return "Drawing katana";
  if (pair) return labels[pair.kind];
  if (skill > 0.11) return active!.hit.signature!;
  if (k === 83 && split > 0 && split < 1) return "Separating arms";
  if (k === 79 && split > 0 && split < 1) return "Rear ignition";
  if (incoming && t - incoming.contact < 0.27)
    return incoming.hit.evade ? "Evading" : "Reeling";
  if (active) return t < active.release ? "Winding up" : "Recovering";
  if (k === 87 && ratio < 1) {
    const f = Math.floor(t * hz),
      p = i * stride + 6;
    if (f > 0 && r.frames[f][p] > r.frames[f - 1][p]) return "Regenerating";
  }
  if (
    (k === 80 || k === 82) &&
    r.frames[Math.floor(t * hz)][i * stride + 8] > 0.51
  )
    return "Jet boost";
  return "Guard";
}
