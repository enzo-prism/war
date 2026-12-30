import { hands } from "./choreography.ts";
import { ease, type Strike } from "./motion.ts";
import type { Form } from "./techniques.ts";

// Paired local hand targets, torso yaw and lean, leading knee, extension.
// Contact is pinned to the simulated release, independent of attack speed.
type Hand = keyof typeof hands;
type Key = [Hand, Hand, number, number, number?, number?];
type Track = [Key, Key, Key];
const guard: Key = ["guard", "cover", 0.1, 0.07];
// prettier-ignore
export const tracks:Record<Form,Track>={
jab:[["guard","guard",.32,.11],["reach","guard",-.52,.19],["brace","cover",-.16,.08]],
hook:[["swing","guard",.82,.16],["hook","tuck",-.64,.21],["chin","trail",-.91,.13]],
rise:[["tuck","brace",.57,.48,.4],["chin","trail",-.68,-.18,.59],["arc","wide",-.79,-.23,.33]],
hammer:[["high","high",.22,-.29,.5],["press","press",-.18,.5],["drop","drop",-.23,.69,.3]],
elbow:[["wide","brace",.72,-.08],["guard","tuck",-.89,.37],["cover","rest",-.92,.24]],
knee:[["clutch","clutch",.15,.36,.19],["tuck","press",-.4,-.16,1],["guard","rest",-.22,.21,.38]],
heel:[["guard","cover",.48,.34,.89],["trail","wide",-.61,-.42,1,1],["rest","guard",-.88,-.11,.76,.54]],
sweep:[["wide","cover",.62,.47,.49],["trail","drop",-.86,.22,.58,1],["drop","rest",-1,.45,.22]],
palm:[["tuck","guard",.46,.01],["reach","cover",-.47,.26],["press","guard",-.6,.17]],
ram:[["tuck","tuck",.63,.61,.51],["cover","trail",.53,.48,.32],["guard","wide",.26,.23]],
leap:[["high","wide",.65,-.33,.86],["rib","trail",-.54,.45,.39],["drop","rest",-.86,.58]],
backhand:[["shield","tuck",-.84,.13],["hook","guard",.4,.08],["wide","rest",1,-.08]],
cross:[["tuck","reach",.7,.24],["reach","tuck",-.72,.28],["chin","guard",-.64,.13]],
duck:[["cover","guard",-.55,.49,.36],["rib","cover",.34,.31],["tuck","brace",.5,.06]],
guard:[["guard","shield",.42,.21],["brace","shield",-.21,.26],["cover","guard",.06,.16]],
rake:[["arc","tuck",.93,-.18],["rib","wide",-.46,.25],["drop","swing",-.93,.49]],
wheel:[["tuck","tuck",.28,.26,.61],["reach","wide",-.48,-.13,.62,.92],["wide","rest",-.92,.12]],
chop:[["high","guard",.58,-.27],["reach","drop",-.38,.29],["drop","trail",-.64,.51]],
point:[["tuck","wide",.58,.14],["reach","trail",-.79,.24],["clutch","guard",-.55,.17]],
double:[["guard","reach",.58,.1],["reach","tuck",-.55,.21],["tuck","reach",.54,.28]],
fold:[["wide","wide",.37,-.04],["shield","shield",-.18,.27],guard],
vault:[["guard","tuck",.32,.56,1],["reach","arc",-.47,.08,.93,1],["drop","wide",-.7,.58,.26]],
grasp:[["wide","wide",.16,-.09],["clutch","clutch",-.14,.43],["tuck","brace",.62,-.18]],
draw:[["guard","reach",.86,.08],["swing","reach",.94,-.04],["trail","press",.72,.09]],
aim:[["rest","brace",.28,.23],["brace","reach",.38,.18],["guard","clutch",.51,-.06]],
brace:[["cover","tuck",.54,.39,.31],["brace","press",.35,.32],["guard","press",.46,.24]],
strafe:[["guard","rest",-.37,.45,.46],["reach","brace",-.57,.26,.3],["clutch","trail",-.82,.11]],
throw:[["swing","press",.99,.14],["reach","trail",-.52,.18],["drop","wide",-.91,.25]],
high:[["tuck","guard",.31,.29],["arc","chin",-.38,-.22],["wide","reach",-.54,-.18]],
pulse:[["tuck","tuck",0,.38],["reach","reach",0,-.18],["wide","wide",0,-.21]],
pull:[["reach","clutch",-.61,.37],["tuck","guard",.61,-.21],["trail","rest",.91,-.11]],
nova:[["shield","shield",0,.48,.39],["wide","wide",0,-.36],["swing","swing",0,-.1]],
coil:[["arc","drop",.74,.06],["clutch","press",-.38,.16],["drop","arc",-.78,.03]],
beam:[["tuck","cover",.35,.23],["guard","trail",-.09,-.04],["cover","wide",-.25,-.15]],
glide:[["tuck","trail",.48,.34,.36],["reach","trail",-.59,.39],["reach","wide",-.71,.11]],
dive:[["high","trail",.67,-.19,.64],["rib","swing",-.58,.46,.53,.9],["drop","trail",-.73,.52]],
bank:[["wide","trail",.61,.1,.33],["hook","wide",-.5,.13],["trail","wide",-.76,-.12]],
rear:[["rest","tuck",.06,.12],["high","wide",-.26,-.23,.83],["reach","trail",-.53,.15]],
pounce:[["trail","trail",.15,.69],["clutch","reach",-.22,.24],["press","drop",-.36,.54]],
bite:[["wide","swing",.44,-.13],["clutch","press",-.34,.43],["tuck","tuck",-.73,.05]],
trample:[["arc","cover",.75,-.09],["reach","guard",-.43,.36],["rib","guard",-.64,.21]],
lob:[["high","arc",.44,-.21],["chin","high",-.21,.12],["press","wide",-.71,.39]],
salvo:[["brace","guard",.31,.17],["reach","clutch",-.19,.17],["clutch","reach",.26,.19]],
siege:[["tuck","wide",.29,.11],["chin","brace",-.29,-.16],["guard","cover",-.44,.05]],
broadside:[["guard","wide",-.51,.16],["hook","trail",.83,-.07],["wide","trail",.91,.02]],
swoop:[["wide","wide",.46,-.17],["reach","trail",-.68,.49],["rest","swing",-.88,.05]]
};
export function timing(a: Strike, t: number) {
  const lead = Math.max(0.001, a.release - a.start),
    tail = Math.max(0.001, a.end - a.release);
  const pre = (t - a.start) / lead,
    post = (t - a.release) / tail;
  return {
    load: ease(0, 0.52, pre),
    snap: ease(0.52, 1, pre),
    pass: ease(0.04, 0.51, post),
    weight: ease(0, 0.37, pre) * (1 - ease(0.45, 1, post)),
    pre,
    post,
  };
}

// Pose channels 9–11 share the same texture as the paired choreography.
// Always leave paired choreography, falls and finished actions in charge.
export function sampleForm(
  a: Strike | undefined,
  r: Strike | undefined,
  t: number,
  out: Float32Array,
  j: number,
) {
  if (a?.move) {
    const { snap, pass, weight } = timing(a, t);
    const [load, hit, exit] = tracks[a.move.form];
    const hand = a.variant === 1 ? -1 : 1;
    const mix = (u = 0, v = 0, w = 0) =>
      (u + (v - u) * snap) * (1 - pass) + w * pass;
    for (let i = 0; i < 2; i++) {
      const n = (hand > 0 ? i : 1 - i) as 0 | 1;
      const l = hands[load[n]],
        h = hands[hit[n]],
        e = hands[exit[n]];
      for (let k = 0; k < 3; k++) out[j + 3 * i + k] = mix(l[k], h[k], e[k]);
    }
    out[j + 6] = hand * mix(load[2], hit[2], exit[2]);
    out[j + 7] = weight;
    out[j + 8] = mix(load[3], hit[3], exit[3]);
    out[j + 9] = hand * mix(load[4], hit[4], exit[4]);
    out[j + 10] = mix(load[5], hit[5], exit[5]);
    out[j + 11] = -0.31 * out[j + 6];
  }
  if (!r?.move || r.fatal) return;
  const dt = t - r.contact;
  const blocked = r.hit.ward || r.guarded;
  const impact = ease(0, 0.056, dt) * (1 - ease(0.075, 0.37, dt));
  const w = impact * (1 - 0.82 * out[j + 7]);
  if (w <= 0) return;
  const low = r.region === 3,
    side = r.dx * r.dz < 0 ? -1 : 1;
  const pose: Key = r.hit.evade
    ? ["tuck", "cover", 0.53, 0.39, 0.4]
    : blocked
      ? ["shield", "guard", -0.29, 0.23]
      : low
        ? ["wide", "trail", 0.42, 0.32, 0.64]
        : r.region === 0
          ? ["wide", "drop", -0.56, -0.32]
          : r.move.tactic === "turn"
            ? ["swing", "wide", 0.92, 0.06]
            : ["clutch", "tuck", -0.24, 0.48];
  const blend = out[j + 7] * (1 - w) + w;
  const keys = [
    ...hands[pose[0]],
    ...hands[pose[1]],
    side * pose[2],
    1,
    pose[3],
    side * (pose[4] ?? 0),
    0,
    -0.36 * side * pose[2],
  ];
  for (let i = 0; i < 12; i++)
    out[j + i] += ((keys[i] - out[j + i]) * w) / blend;
  out[j + 7] = blend;
}
