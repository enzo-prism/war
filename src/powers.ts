import { forms, role } from "./omnitrix.ts";
import { hero } from "./cast.ts";
import { profiles } from "./affinity.ts";

// Each move has an activation cadence and an opponent-dependent payload.
// Distances are metres, durations seconds. Damage is a multiplier on a
// regular attack, before the defender's resistances and support effects.
export type Effect = {
  power?: number;
  push?: number;
  lift?: number;
  stagger?: number;
  slow?: number;
  mark?: number;
  weaken?: number;
  heal?: number;
  shield?: number;
  splash?: number;
  breakRadius?: number;
  pull?: number;
  pin?: number;
  dash?: number;
};
type Target = (typeof profiles)[number];
type Art =
  | "wake"
  | "fist"
  | "quake"
  | "cut"
  | "scan"
  | "field"
  | "vortex"
  | "fire"
  | "frost"
  | "cloak"
  | "net"
  | "wave"
  | "siphon"
  | "storm"
  | "prism"
  | "missile"
  | "orbit"
  | "jolt"
  | "sun"
  | "sight";
type Move = {
  name: string;
  art: Art;
  first: number;
  every: number;
  note: string;
  resolve: (b: Target) => Effect;
};
function move(
  name: string,
  art: Art,
  first: number,
  every: number,
  note: string,
  effect: Effect | ((b: Target) => Effect),
): Move {
  return {
    name,
    art,
    first,
    every,
    note,
    resolve: typeof effect === "function" ? effect : () => effect,
  };
}
const book: Record<string, Move> = {
  vader: move(
    "Suspension",
    "vortex",
    1,
    3,
    "Holds a target in the air. Heavy opponents resist the lift.",
    (b) =>
      b.heavy || b.titan || b.cyber
        ? { slow: 0.6, power: 1.08 }
        : { lift: 1.52, stagger: 0.94, pull: 1.7, mark: 1 },
  ),
  ahsoka: move(
    "Inside blade",
    "cut",
    2,
    3,
    "The short blade catches the return while the long blade clears the line.",
    { shield: 0.64, dash: 1.1, mark: 0.94 },
  ),
  maul: move(
    "Rear ignition",
    "cut",
    1,
    3,
    "The rear emitter ignites into a sweep that creates space.",
    { splash: 2.25, push: 1.43, power: 1.15 },
  ),
  din: move(
    "Gauntlet line",
    "net",
    2,
    3,
    "The cable pulls back a light fighter or holds a flying one down.",
    (b) => ({
      pin: b.flyer ? 1.85 : 0.97,
      pull: b.heavy || b.titan ? 0 : 1.85,
    }),
  ),
  kenobi: move(
    "Give ground",
    "wave",
    2,
    3,
    "Redirects a heavy swing into a two-step retreat.",
    { push: 2.53, shield: 0.64, stagger: 0.52 },
  ),
  boba: move(
    "Wrist rocket",
    "missile",
    2,
    4,
    "Jet-assisted launch with a blast that scatters tight formations.",
    { power: 1.49, breakRadius: 2.61, splash: 2.46, dash: 1.73, push: 1.28 },
  ),
  grievous: move(
    "Counter-rotating blades",
    "cut",
    1,
    3,
    "Separates the wrists, sweeping the outer pair through nearby targets.",
    { splash: 2.46, mark: 1.4, power: 1.19 },
  ),
  luke: move(
    "Stay the hand",
    "field",
    2,
    3,
    "Stops short of overextending and weakens the next reply.",
    { weaken: 1.32, shield: 0.41 },
  ),
  yoda: move(
    "Over the shoulder",
    "wake",
    1,
    3,
    "Springs across a tall guard, changing the angle on landing.",
    (b) => ({
      dash: 1.21,
      power: b.heavy || b.titan ? 1.4 : 1.17,
      shield: 0.46,
    }),
  ),
  ventress: move(
    "Closing scissors",
    "cut",
    2,
    3,
    "Both blades close on the center line and briefly trap the opponent.",
    { pin: 0.8, stagger: 0.56, mark: 1.27 },
  ),
  wade: move(
    "Delayed crosscut",
    "cut",
    2,
    3,
    "Breaks the rhythm of the first cut with a low second blade.",
    { power: 1.29, dash: 1.16, weaken: 0.88 },
  ),
  slade: move(
    "Control the exit",
    "sight",
    1,
    3,
    "A staff check denies the next approach and slows the weapon hand.",
    { slow: 1.21, stagger: 0.63, push: 1.23 },
  ),

  nolan: move(
    "Sonic boom",
    "wake",
    1,
    4,
    "The shock front knocks aside nearby ranks and fractures walls.",
    { splash: 2, push: 1.7, breakRadius: 3.1 },
  ),
  thragg: move(
    "Aerial execution",
    "cut",
    2,
    3,
    "Intercepts flyers and cuts off their escape.",
    (b) => (b.flyer ? { pin: 0.55, power: 1.14 } : { power: 1.06 }),
  ),
  conquest: move(
    "Prosthetic piledriver",
    "fist",
    1,
    3,
    "Drives a metal fist through cover and armor.",
    (b) => ({ breakRadius: 3, power: b.armor ? 1.23 : 1.08, push: 1.6 }),
  ),
  kregg: move(
    "Pursuit vector",
    "scan",
    1,
    3,
    "Marks prey for follow-up attacks.",
    { mark: 1.65 },
  ),
  anissa: move(
    "Flyby",
    "wake",
    2,
    3,
    "Passes through a firing line and delays the next shot.",
    (b) => ({ dash: 1.6, stagger: b.ranged || b.energy ? 0.58 : 0.2 }),
  ),
  lucan: move(
    "Seismic crush",
    "quake",
    1,
    2,
    "Shatters walls and knocks down a crowd.",
    { breakRadius: 4.3, splash: 4, push: 2.2 },
  ),
  thula: move(
    "Braid snare",
    "cut",
    1,
    3,
    "Hooks the target with her bladed braid.",
    { pull: 1.4, pin: 0.52 },
  ),
  vidor: move(
    "Ram rush",
    "wake",
    3,
    3,
    "Turns his third hit into a flying battering ram.",
    { push: 2.8, breakRadius: 3.6 },
  ),
  argall: move(
    "Royal advance",
    "field",
    1,
    3,
    "Braces against a counterattack while leading the charge.",
    { shield: 1.1 },
  ),
  thaedus: move(
    "Pressure point",
    "sight",
    2,
    3,
    "Staggers Viltrumites at close range.",
    (b) => (b.viltrum ? { stagger: 0.59, mark: 0.69 } : { stagger: 0.24 }),
  ),
  mark: move(
    "Rising uppercut",
    "fist",
    2,
    3,
    "Launches an opponent upward, interrupting a swing.",
    { lift: 2.15, stagger: 0.45 },
  ),
  eve: move(
    "Matter shell",
    "prism",
    1,
    3,
    "Builds a protective shell as she strikes.",
    { shield: 1.12 },
  ),
  robot: move(
    "Drone crossfire",
    "missile",
    2,
    4,
    "A converging salvo marks exposed circuitry.",
    (b) => ({ splash: 1, mark: b.circuitry ? 1.74 : 0.84 }),
  ),
  beast: move(
    "Mace cleave",
    "cut",
    1,
    3,
    "Cleaves a wide arc and breaks defenses.",
    { splash: 3, mark: 0.81, breakRadius: 2.72 },
  ),
  immortal: move(
    "Flying haymaker",
    "fist",
    2,
    3,
    "Turns flight momentum into a launch.",
    { push: 2, lift: 1.36 },
  ),
  dark: move(
    "Shadow ambush",
    "cloak",
    1,
    3,
    "Strikes from the shadows and breaks line of attack.",
    { dash: 1.2, weaken: 0.85 },
  ),
  tech: move(
    "Orbital barrage",
    "missile",
    2,
    3,
    "Rockets saturate the impact zone.",
    { splash: 3, breakRadius: 3.62 },
  ),
  gda: move("Crushing hold", "fist", 1, 3, "Locks a victim in place.", {
    pin: 0.69,
    stagger: 0.38,
  }),
  cecil: move(
    "Orbital bombardment",
    "sun",
    1,
    2,
    "An orbital blast tears down buildings.",
    { breakRadius: 5.7, push: 1.96 },
  ),
  allen: move(
    "Counter rush",
    "wake",
    2,
    3,
    "Braces for the next hit and drives through the line.",
    { shield: 1.12, push: 1.43 },
  ),
  logan: move(
    "Berserker flurry",
    "cut",
    2,
    4,
    "Cuts through armor with crossing claw strikes.",
    (b) => ({ power: b.armor ? 1.29 : 1.17, mark: 0.71 }),
  ),
  scott: move("Wide optic blast", "wave", 2, 3, "Fans out a concussive beam.", {
    splash: 3,
    push: 2.22,
    breakRadius: 3.1,
  }),
  storm: move(
    "Cyclone",
    "vortex",
    1,
    2,
    "Lifts a cluster before the lightning strike.",
    { lift: 2.91, slow: 1.19 },
  ),
  jean: move(
    "Telekinetic lift",
    "orbit",
    1,
    2,
    "Lifts physical bodies even when telepathy fails.",
    { lift: 3.35, stagger: 0.51 },
  ),
  rogue: move(
    "Power absorption",
    "siphon",
    1,
    3,
    "Uses a living opponent’s strength to recover.",
    (b) => (b.machine ? {} : { heal: 0.51, weaken: 1.71 }),
  ),
  gambit: move(
    "Kinetic cascade",
    "prism",
    2,
    3,
    "Charged cards detonate in a chain.",
    { splash: 3, breakRadius: 3.54, push: 1.39 },
  ),
  kurt: move(
    "Teleport cross",
    "cloak",
    1,
    2,
    "Reappears behind the target to expose its flank.",
    { dash: 2.15, mark: 0.89 },
  ),
  hank: move(
    "Acrobatic sweep",
    "wake",
    1,
    3,
    "Vaults past a target and trips it.",
    { dash: 1.38, stagger: 0.46, slow: 0.6 },
  ),
  magneto: move(
    "Magnetic suspension",
    "orbit",
    1,
    2,
    "Suspends metal bodies and pulls them out of formation.",
    (b) => (b.metal ? { lift: 3.24, pull: 2.2, stagger: 0.61 } : { push: 0.5 }),
  ),
  peter: move(
    "Steel shoulder",
    "fist",
    1,
    3,
    "Plows through cover behind an armored shoulder.",
    { breakRadius: 3.25, push: 2.72, shield: 0.75 },
  ),
  tony: move(
    "Micro missiles",
    "missile",
    2,
    3,
    "Homing rockets set up the unibeam.",
    { splash: 3, mark: 1.56, breakRadius: 2.93 },
  ),
  steve: move(
    "Returning shield",
    "orbit",
    1,
    2,
    "Catches his returning shield and guards against the next volley.",
    { shield: 0.96, stagger: 0.33 },
  ),
  thor: move(
    "God of Thunder",
    "storm",
    1,
    3,
    "Calls lightning across a group and shatters cover.",
    { splash: 4, breakRadius: 4.42, stagger: 0.37 },
  ),
  hulk: move(
    "Thunderclap",
    "wave",
    2,
    3,
    "Claps out a pressure wave that scatters a whole rank.",
    { push: 3.79, splash: 5, breakRadius: 5.6 },
  ),
  panther: move(
    "Vibranium pulse",
    "wave",
    2,
    3,
    "Releases a radial shockwave while countering.",
    { splash: 2, push: 1.54 },
  ),
  widow: move(
    "Shock discs",
    "jolt",
    1,
    3,
    "Stuns machines with a paired electrical discharge.",
    (b) => ({ stagger: b.circuitry ? 0.78 : 0.37, slow: 0.81 }),
  ),
  clint: move(
    "Explosive broadhead",
    "fire",
    2,
    3,
    "Blows open cover behind a marked target.",
    { breakRadius: 3.15, splash: 2, push: 1.24 },
  ),
  wanda: move(
    "Hex collapse",
    "vortex",
    1,
    3,
    "Folds a cluster inward and disrupts attacks.",
    { pull: 1.69, lift: 1.53, weaken: 1.88 },
  ),
  vision: move(
    "Density surge",
    "sun",
    2,
    3,
    "Increases density to brace while firing the forehead gem.",
    { shield: 0.83, power: 1.12 },
  ),
  spidey: move(
    "Web yank",
    "net",
    2,
    3,
    "Hauls light targets in. Heavy targets pull him forward.",
    (b) =>
      b.cyber || b.titan || b.heavy ? { dash: 1.7 } : { pull: 2.62, pin: 1.22 },
  ),
  prime: move(
    "Energon cleave",
    "cut",
    2,
    3,
    "Sweeps an energy blade through armor and masonry.",
    (b) => ({ power: b.armor ? 1.2 : 1.08, breakRadius: 4.34 }),
  ),
  bee: move(
    "Scout flank",
    "scan",
    1,
    3,
    "Dashes sideways and lights up a target for allies.",
    { dash: 0.96, mark: 2.34 },
  ),
  arcee: move(
    "Strafing volley",
    "missile",
    2,
    3,
    "Sidesteps and fires overlapping blaster rounds.",
    { dash: 1.28, power: 1.17 },
  ),
  grim: move(
    "Flame breath",
    "fire",
    1,
    2,
    "Breathes a cone of fire across the front line.",
    { splash: 5, breakRadius: 4.71, weaken: 1.02 },
  ),
  ironhide: move(
    "Cryogenic spray",
    "frost",
    2,
    3,
    "Freezes joints with a liquid nitrogen blast.",
    { pin: 0.63, slow: 1.63 },
  ),
  jazz: move(
    "Light and sound",
    "wave",
    1,
    2,
    "Dazzles opponents and interrupts their aim.",
    { weaken: 1.18, stagger: 0.4 },
  ),
  mega: move(
    "Fusion overload",
    "sun",
    2,
    3,
    "An overcharged shell launches targets through cover.",
    { push: 3.5, lift: 1.86, breakRadius: 5.7 },
  ),
  scream: move(
    "Null ray",
    "jolt",
    1,
    2,
    "Shuts down electronic weapons and flight systems.",
    (b) =>
      b.circuitry ? { stagger: 0.87, weaken: 1.42, pin: 0.63 } : { slow: 0.36 },
  ),
  sound: move(
    "Signal lock",
    "scan",
    1,
    3,
    "Tracks enemy transmissions and broadcasts positions.",
    (b) => ({ mark: b.circuitry ? 2.93 : 1.97, splash: 3 }),
  ),
  shock: move(
    "Focused particle beam",
    "sight",
    2,
    3,
    "Burns through armor on a sustained lock.",
    { power: 1.16, mark: 1.91, breakRadius: 3.18 },
  ),
  kal: move(
    "Freeze breath",
    "frost",
    2,
    3,
    "Freezes a cluster before the next heat vision pass.",
    { pin: 0.65, slow: 1.13, splash: 2 },
  ),
  bruce: move(
    "Smoke pellets",
    "cloak",
    1,
    3,
    "Conceals a flanking move and spoils enemy aim.",
    { dash: 1.04, weaken: 1.36 },
  ),
  diana: move(
    "Lasso sweep",
    "net",
    1,
    3,
    "Yanks even a heavy target out of position.",
    { pull: 2.39, pin: 1.07, stagger: 0.44 },
  ),
  flash: move(
    "Cyclone run",
    "vortex",
    3,
    5,
    "Runs a vortex around a group and lifts light enemies.",
    (b) => ({ lift: b.titan || b.cyber ? 0.59 : 1.7, splash: 2, dash: 2.18 }),
  ),
  john: move(
    "Construct hammer",
    "prism",
    2,
    3,
    "A solid-light hammer scatters targets and breaks walls.",
    { push: 2.35, breakRadius: 3.74, stagger: 0.46 },
  ),
  shayera: move(
    "Mace dive",
    "fist",
    1,
    3,
    "Smashes through magical defenses and grounds flyers.",
    (b) => ({ pin: b.flyer ? 0.84 : 0.35, breakRadius: 2.7 }),
  ),
  jonn: move(
    "Telepathic shock",
    "orbit",
    1,
    3,
    "Stuns organic minds. Machines and shielded minds resist.",
    (b) =>
      b.machine || b.id === "magneto" ? {} : { weaken: 1.4, stagger: 0.53 },
  ),
  arthur: move(
    "Undertow",
    "wave",
    2,
    3,
    "A water surge drags a soaked cluster toward his hook.",
    { pull: 2.09, splash: 2, slow: 0.78 },
  ),
  ollie: move(
    "Cable arrow",
    "net",
    1,
    3,
    "Entangles a target in a cable snare.",
    { pin: 1.23, slow: 1.6 },
  ),
  kara: move(
    "Solar uppercut",
    "wake",
    2,
    3,
    "Throws flyers higher on the return strike.",
    (b) => ({ lift: b.flyer ? 3.45 : 1.99, push: 1.69 }),
  ),
};
for (const a of forms) {
  const family = a.art;
  book[a.id] = move(
    a.skill,
    family === "bite" ? "fist" : family,
    2,
    3 + (a.height > 3 ? 1 : 0),
    role[family],
    (b) => {
      const light = !(b.titan || b.heavy),
        bonus = a.chapter === 8 ? 0.21 : a.chapter === 9 ? 0.15 : 0;
      const shield = a.chapter === 9 ? 0.54 : a.chapter === 10 ? 0.29 : 0;
      const effects: Record<typeof family, Effect> = {
        fire: { power: b.fire ? 0.88 : 1.41, splash: 2.56, breakRadius: 3.81 },
        bite: { pull: light ? 2.2 : 0.61, stagger: 0.35, power: 1.42 },
        prism: { power: b.armor ? 1.85 : 1.37, mark: 0.62 },
        wake: { dash: 2.3, push: 1.35, stagger: 0.32 },
        scan: { weaken: 0.75, power: b.circuitry ? 2.12 : 1.12, mark: 1.23 },
        fist: {
          push: light ? 3.1 : 0.96,
          lift: light ? 2.66 : 0,
          stagger: 0.52,
          power: 1.38,
        },
        net: { pin: b.flyer ? 1.8 : 0.98, pull: 1.02, slow: 0.79 },
        jolt: {
          power: b.circuitry ? 1.97 : 1.32,
          stagger: b.machine ? 0.9 : 0.31,
        },
        cloak: { dash: 2.4, shield: 0.54, mark: 0.8 },
        quake: {
          lift: light ? 2.3 : 0.38,
          splash: 3.11,
          breakRadius: 4.16,
          push: 2.2,
        },
        wave: { push: light ? 2.84 : 0.87, splash: 2.41, stagger: 0.32 },
        missile: { splash: 2.57, breakRadius: 3.73, power: 1.56 },
        sight: { mark: 1.39, power: 1.53 },
        frost: { pin: 1.4, slow: 1.52 },
        sun: { splash: 3.4, breakRadius: 5.04, power: 1.65 },
        siphon: { heal: b.machine ? 7 : 29, weaken: 0.81 },
        vortex: { pull: 2.47, lift: 2.98, power: 1.33 },
        cut: { mark: 0.87, power: 1.61 },
        orbit: { lift: 3.47, slow: 0.74, pull: 1.09 },
        storm: { power: b.armor ? 1.79 : 1.36, splash: 2.78 },
        field: { stagger: 0.7, slow: 1.12 },
      };
      const effect = effects[family];
      return {
        ...effect,
        power: (effect.power ?? 1) + bonus,
        ...(shield ? { shield } : {}),
      };
    },
  );
}
export function signature(k: number) {
  return book[hero(k)?.id ?? ""] as Move | undefined;
}
export function trigger(k: number, n: number) {
  const s = signature(k);
  return s && n >= s.first && (n - s.first) % s.every === 0 ? s : undefined;
}
