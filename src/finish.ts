import type { Hit } from "./battle.ts";
import type { Form } from "./techniques.ts";
import { profiles } from "./affinity.ts";

// A finish is attached only after lethal damage is confirmed. The simulation
// reads the impulse, the renderer reads the choreography from this same table.
type Path =
  | "behind"
  | "orbit"
  | "rush"
  | "leap"
  | "rise"
  | "spike"
  | "haul"
  | "wheel"
  | "low"
  | "plant"
  | "cast"
  | "recoil"
  | "fly"
  | "throw"
  | "crush"
  | "fall";
type Impact =
  | "edge"
  | "skewer"
  | "smash"
  | "launch"
  | "twist"
  | "slam"
  | "burst"
  | "burn"
  | "shock"
  | "frost"
  | "rend"
  | "pierce"
  | "void";
function fin(
  name: string,
  path: Path,
  impact: Impact,
  wind: Form,
  catchPose: Form,
  hit: Form,
  recover: Form,
  region: number,
) {
  return { name, path, impact, wind, catchPose, hit, recover, region };
}
// The intercept and the release are distinct beats. The victim braces,
// loses balance, then hands its momentum over to the joint solver.
// prettier-ignore
export const finishes={
 veil:fin("Blindside execution","behind","skewer","duck","grasp","point","pull",1),
 crescent:fin("Crescent sever","wheel","edge","draw","wheel","backhand","guard",0),
 draw:fin("Final draw","low","edge","fold","draw","rake","throw",1),
 guillotine:fin("Falling steel","leap","edge","guard","high","chop","hammer",0),
 cleaver:fin("Shoulder cleave","rush","edge","hook","grasp","chop","fold",2),
 silence:fin("Silent crossing","orbit","edge","duck","sweep","cross","guard",0),
 lance:fin("Lance through","rush","skewer","rear","brace","point","pull",1),
 stake:fin("Pin to earth","spike","skewer","grasp","high","dive","pull",1),
 shield:fin("Shield breaker","plant","twist","guard","ram","backhand","brace",0),
 reap:fin("Reap and impale","low","skewer","sweep","hook","point","draw",1),
 rider:fin("Ride down","rush","smash","rear","trample","ram","bank",1),
 axle:fin("Scything pass","orbit","twist","trample","bank","sweep","broadside",3),
 stamp:fin("Underhoof","crush","slam","trample","rear","hammer","trample",1),
 club:fin("Bell ringer","wheel","smash","throw","backhand","hook","rake",0),
 pound:fin("Ground burial","spike","slam","grasp","high","hammer","brace",1),
 punt:fin("Siege uppercut","rise","launch","duck","duck","rise","nova",1),
 maul:fin("Pounce and tear","leap","rend","pounce","grasp","bite","pull",0),
 throat:fin("Jaw lock","haul","rend","bite","grasp","pull","bank",0),
 beast:fin("Primal crush","crush","slam","rear","pounce","hammer","grasp",1),
 talon:fin("Talon rake","fly","rend","glide","swoop","rake","bank",2),
 fire:fin("Cinder trail","fly","burn","rear","swoop","dive","bank",1),
 inferno:fin("Furnace roar","cast","burn","rear","coil","beam","rear",1),
 arrow:fin("Last feather","cast","pierce","aim","draw","draw","pull",0),
 rain:fin("Plunging shaft","plant","skewer","brace","draw","high","guard",1),
 punch:fin("Exit wound","plant","pierce","aim","brace","salvo","pull",1),
 sight:fin("Deadeye","plant","pierce","duck","brace","aim","guard",0),
 burst:fin("Final burst","recoil","pierce","aim","strafe","salvo","brace",1),
 breach:fin("Armor breach","recoil","burst","siege","aim","salvo","broadside",2),
 crush:fin("Buried alive","recoil","slam","brace","high","lob","siege",1),
 shell:fin("Shatter shot","plant","burst","brace","siege","salvo","pull",1),
 knee:fin("Clinch to knee","haul","launch","guard","grasp","knee","throw",1),
 visor:fin("Visor shatter","rush","smash","duck","jab","elbow","guard",0),
 cork:fin("Corkscrew kick","wheel","twist","duck","knee","heel","sweep",0),
 break:fin("Spine breaker","crush","slam","grasp","pull","knee","hammer",1),
 comet:fin("Comet drop","spike","slam","glide","high","dive","palm",1),
 sky:fin("Sky burial","rise","launch","duck","hook","rise","glide",0),
 meteor:fin("Terminal velocity","fly","smash","rear","glide","cross","bank",1),
 snap:fin("Neck twist","behind","twist","duck","grasp","pull","fold",0),
 rip:fin("Trophy pull","haul","rend","ram","grasp","pull","backhand",2),
 claw:fin("Crossed talons","rush","rend","pounce","double","rake","nova",1),
 spring:fin("Vaulting heel","leap","slam","duck","vault","heel","guard",0),
 vanish:fin("Vanishing point","behind","edge","fold","rake","point","wheel",1),
 bind:fin("Crossguard split","plant","edge","point","fold","double","backhand",2),
 spiral:fin("Spiral cut","wheel","edge","coil","leap","wheel","rake",1),
 drain:fin("Last heartbeat","haul","void","grasp","fold","pull","palm",1),
 fist:fin("Crater fist","rush","smash","guard","hook","cross","glide",1),
 blast:fin("Core rupture","recoil","burst","brace","coil","pulse","guard",1),
 arc:fin("Arc overload","cast","shock","coil","high","pulse","fold",1),
 storm:fin("Thunder verdict","spike","shock","rise","high","hammer","palm",0),
 winter:fin("Flash freeze","cast","frost","aim","fold","beam","nova",1),
 implode:fin("Singularity","cast","void","nova","grasp","fold","pull",1),
 lens:fin("White hot","cast","burn","guard","aim","beam","backhand",0),
 wave:fin("Pressure front","cast","launch","duck","coil","nova","pulse",1),
 force:fin("Gravity drop","cast","slam","palm","high","hammer","guard",1),
 whip:fin("Lash and drag","throw","twist","throw","grasp","pull","wheel",2),
 web:fin("Snare and spike","throw","slam","double","pull","hammer","duck",1),
 flash:fin("Passing thunder","orbit","shock","duck","double","cross","wheel",0),
 throwShield:fin("Ricochet knockout","throw","twist","duck","brace","backhand","throw",0),
 toss:fin("Rebound strike","throw","smash","guard","backhand","throw","pull",0),
 rainfire:fin("Air strike","fly","burst","bank","aim","dive","glide",1),
 crash:fin("Impact crater","fall","slam","ram","grasp","hammer","guard",1),
 wall:fin("Through the wall","fall","smash","grasp","glide","throw","guard",1),
 trade:fin("Final reversal","fall","twist","duck","guard","hook","backhand",0),
 crushmetal:fin("Reactor split","crush","burst","ram","grasp","double","pull",1),
};
export type Finish = keyof typeof finishes;
// Three or more options per fighter. Projectile finishes never pull a
// distant shooter into melee. No target may be executed twice.
const decks: Record<string, Finish[]> = {};
function give(ids: string, ...options: Finish[]) {
  for (const id of ids.split(" ")) decks[id] = options;
}
give("0", "shield", "cleaver", "guillotine");
give("1", "reap", "lance", "stake");
give("2 clint ollie", "arrow", "rain", "sight");
give("3", "lance", "stamp", "rider");
give("4", "club", "punt", "pound");
give("5", "breach", "shell", "burst");
give("6 7 12", "sight", "burst", "punch");
give("8", "beast", "break", "rip");
give("9", "maul", "throat", "talon");
give("10", "fire", "inferno", "talon");
give("11", "crush", "shell", "breach");
give("13", "draw", "crescent", "guillotine", "silence");
give("14", "veil", "silence", "vanish", "spiral");
give("15", "shield", "reap", "stake");
give("16", "axle", "rider", "stamp");
give("nolan thragg", "meteor", "snap", "rip", "comet", "sky");
give("conquest lucan", "break", "rip", "fist", "pound");
give("anissa kregg vidor", "meteor", "knee", "sky", "cork");
give("argall thaedus", "snap", "visor", "sky");
give("thula", "whip", "crescent", "silence");
give("mark immortal allen", "sky", "meteor", "comet", "fist");
give("eve jean wanda magneto john jonn", "implode", "force", "wave");
give("robot tech tony", "blast", "rainfire", "lens");
give("cecil", "blast", "shell", "breach");
give("beast", "club", "cleaver", "pound");
give("dark", "snap", "cork", "spring");
give("gda peter hulk", "break", "pound", "punt", "rip");
give("logan panther", "claw", "rip", "spring", "cleaver");
give("scott vision", "lens", "wave", "blast");
give("storm", "arc", "wave", "force");
give("rogue", "drain", "sky", "knee");
give("gambit", "blast", "toss", "shell");
give("kurt", "vanish", "veil", "spring");
give("hank", "cork", "spring", "break");
give("steve", "toss", "throwShield", "wave");
give("thor", "storm", "club", "sky");
give("widow", "arc", "sight", "burst");
give("spidey", "web", "whip", "toss");
give("prime", "cleaver", "crushmetal", "fist");
give("bee arcee", "blast", "breach", "burst");
give("grim", "maul", "inferno", "crushmetal");
give("ironhide", "winter", "shell", "blast");
give("jazz sound", "wave", "arc", "blast");
give("mega shock", "blast", "lens", "breach");
give("scream", "rainfire", "arc", "blast");
give("kal kara", "meteor", "winter", "sky", "comet", "lens");
give("bruce", "web", "toss", "shell");
give("diana", "whip", "cleaver", "shield", "sky");
give("flash", "flash", "cork", "visor");
give("shayera", "comet", "club", "punt");
give("arthur", "reap", "lance", "wave");
give("vader", "force", "cleaver", "implode", "bind");
give("ahsoka ventress", "spiral", "bind", "crescent", "silence");
give("maul grievous", "spiral", "bind", "guillotine", "cork");
give("din boba", "rainfire", "burst", "sight", "web");
give("luke kenobi", "bind", "force", "crescent");
give("yoda", "spring", "spiral", "force");
give("wade slade", "veil", "spiral", "bind", "draw");
export const finishDecks = profiles.map((p) => decks[p.id]);
export function chooseFinish(
  k: number,
  b: number,
  h: Hit,
  seed: number,
  count: number,
  altitude: number,
): Finish | undefined {
  if (
    !h.fatal ||
    h.evade ||
    h.revived ||
    h.technique === "environment" ||
    h.from === h.to
  )
    return;
  if (h.technique === "landing" || h.technique === "collision")
    return h.combo?.includes("Wall") ? "wall" : "crash";
  if (h.combo === "Returned bolt") return "blast";
  if (h.technique === "counter") return "trade";
  if (h.technique === "strike") {
    if (/rake|claw/i.test(h.combo ?? "")) return "claw";
    if (/kick|heel/i.test(h.combo ?? "")) return "cork";
    if (/hook|chin|uppercut/i.test(h.combo ?? "")) return "sky";
    if (/sweep|trip|spike/i.test(h.combo ?? "")) return "crash";
  }
  if (h.combo === "Heat vision") return "lens";
  const target = profiles[b],
    heavy = target.machine || target.heavy || target.titan;
  let list = finishDecks[k];
  const good = list.filter((id) => {
    const f = finishes[id];
    if (
      heavy &&
      ["behind", "haul"].includes(f.path) &&
      (!profiles[k].titan || target.machine || target.heavy)
    )
      return false;
    if (
      (target.machine || target.heavy) &&
      ["snap", "break", "throat", "drain", "stake"].includes(id)
    )
      return false;
    if (altitude > 1.65 && ["low", "behind", "crush"].includes(f.path))
      return false;
    return true;
  });
  if (good.length) list = good;
  const noise = Math.imul(
    seed ^ Math.imul(k + 1, 37249) ^ Math.imul(h.from + 1, 8747),
    0x45d9f3b,
  );
  return list[(((noise ^ (noise >>> 16)) >>> 0) + count) % list.length];
}

// Velocities in m/s and local angular impulse. Cut locations refer to the
// constrained head and limb points, never to the spine or pelvis.
export function releasePhysics(id: Finish, target: number, hand: number) {
  const { impact, region } = finishes[id];
  const mass = profiles[target].heavy
    ? 0.54
    : profiles[target].cyber
      ? 0.74
      : 1;
  const sever =
    impact === "edge"
      ? region === 0
        ? 2
        : hand > 0
          ? 3
          : 4
      : impact === "rend"
        ? region === 0
          ? 2
          : hand > 0
            ? 4
            : 3
        : impact === "burst"
          ? hand > 0
            ? 6
            : 5
          : -1;
  const [forward, up, spin, yaw] = {
    edge: [1.76, 1.32, 4.6, 0.71],
    skewer: [1.18, -0.84, 2.9, 0.15],
    smash: [7.1, 2.72, 4.4, 0.16],
    launch: [4.85, 7.76, 6.51, 0.11],
    twist: [3.37, 1.36, 6.26, 1.13],
    slam: [1.86, -7.2, 4.65, 0.12],
    burst: [6.55, 4.14, 6.25, 0.27],
    burn: [2.17, 1.07, 1.69, 0.18],
    shock: [3.73, 3.47, 5.63, 0.49],
    frost: [1.35, 0.28, 0.77, 0.1],
    rend: [2.14, 1.65, 3.24, -0.72],
    pierce: [2.63, 1.39, 3.37, 0.22],
    void: [0.81, -2.34, 4.87, -0.35],
  }[impact];
  return {
    forward: forward * mass,
    up: up * mass,
    spin: spin * hand * mass,
    yaw: yaw * hand,
    sever,
  };
}
