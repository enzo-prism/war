import { forms, rangedForm } from "./omnitrix.ts";
import { profiles } from "./affinity.ts";

// Each fighter has an entry, a conversion and an answer. The first field
// directs the pose, the second resolves contact against the actual opponent.
export const tactics = {
  open: "Expose the target to the next unpaired attack.",
  check: "Delay the return swing and slow pursuit.",
  drive: "Drive the target back, harder against light units.",
  lift: "Launch lighter targets. Stagger heavy ones.",
  cleave: "Hit harder against an exposed or trapped target.",
  pierce: "Find a weak seam in armor or a raised guard.",
  hook: "Pull the opponent closer and slow their escape.",
  pin: "Ground a flier or catch a runner.",
  slip: "Cut sideways after contact, unless trapped.",
  retreat: "Open space after the hit.",
  brace: "Take less damage during recovery.",
  sap: "Weaken the next attacks from a living opponent. Slow machines.",
  cover: "Give a nearby wounded ally cover. Guard yourself when alone.",
  turn: "Knock the target sideways across the line of attack.",
  rush: "Step into the gap and accelerate the next attack.",
  trip: "Break a grounded stance or drag a flier down.",
  tempo: "Recover sooner on a clean hit.",
} as const;
export type Tactic = keyof typeof tactics;
export type Form =
  | "jab"
  | "hook"
  | "rise"
  | "hammer"
  | "elbow"
  | "knee"
  | "heel"
  | "sweep"
  | "palm"
  | "ram"
  | "leap"
  | "backhand"
  | "cross"
  | "duck"
  | "guard"
  | "rake"
  | "wheel"
  | "chop"
  | "point"
  | "double"
  | "fold"
  | "vault"
  | "grasp"
  | "draw"
  | "aim"
  | "brace"
  | "strafe"
  | "throw"
  | "high"
  | "pulse"
  | "pull"
  | "nova"
  | "coil"
  | "beam"
  | "glide"
  | "dive"
  | "bank"
  | "rear"
  | "pounce"
  | "bite"
  | "trample"
  | "lob"
  | "salvo"
  | "siege"
  | "broadside"
  | "swoop";
export type Technique = { name: string; form: Form; tactic: Tactic };
const m = (name: string, form: Form, tactic: Tactic): Technique => ({
  name,
  form,
  tactic,
});
type Kit = [Technique, Technique, Technique];
// prettier-ignore
const kits:Record<string,Kit>={
0:[m("Rim check","guard","open"),m("Half-sword thrust","point","pierce"),m("Shield reversal","backhand","turn")],
1:[m("Butt-end tap","hook","check"),m("Boar thrust","point","drive"),m("Planted shaft","brace","brace")],
2:[m("Fletching mark","draw","open"),m("Lofted shaft","high","pin"),m("Parting arrow","strafe","retreat")],
3:[m("Canted lance","trample","pierce"),m("Saddle sweep","bank","turn"),m("Rearing check","rear","drive")],
4:[m("Club drag","sweep","trip"),m("Quarry blow","hammer","lift"),m("Timber swat","backhand","drive")],
5:[m("Range bracket","siege","open"),m("Piercing shell","salvo","pierce"),m("Reverse fire","broadside","retreat")],
6:[m("Suppressive pair","salvo","check"),m("Shoulder switch","strafe","tempo"),m("Covering burst","brace","cover")],
7:[m("Line volley","aim","open"),m("Shouldered shot","brace","drive"),m("Retiring fire","strafe","retreat")],
8:[m("Knuckle drag","grasp","hook"),m("Twin fist pound","hammer","drive"),m("Bounding swat","leap","turn")],
9:[m("Hamstring bite","bite","trip"),m("Throat pounce","pounce","cleave"),m("Flanking claw","bank","slip")],
10:[m("Scorching pass","swoop","sap"),m("Furnace plunge","dive","drive"),m("Wing buffet","bank","turn")],
11:[m("High sling","lob","check"),m("Siege stone","siege","drive"),m("Short sling","salvo","pin")],
12:[m("Spotter round","brace","open"),m("Dead center","aim","pierce"),m("Relocation shot","strafe","slip")],
13:[m("Scabbard feint","draw","open"),m("Crown cleaver","chop","cleave"),m("Turning draw","wheel","slip")],
14:[m("Ankle cut","sweep","trip"),m("Descending fang","vault","pierce"),m("Shoulder slip","duck","slip")],
15:[m("Shield press","ram","drive"),m("High spear","point","pierce"),m("Locked shields","guard","cover")],
16:[m("Axle hook","bank","trip"),m("Hoof charge","trample","drive"),m("Wheel away","broadside","turn")],
nolan:[m("Flight check","glide","check"),m("Meteor elbow","dive","drive"),m("Backfist break","backhand","turn")],
thragg:[m("Collar wrench","grasp","open"),m("Royal knee","knee","cleave"),m("Forearm denial","elbow","brace")],
conquest:[m("Iron clamp","grasp","hook"),m("Ruinous overhand","hammer","pierce"),m("Crater shoulder","ram","drive")],
kregg:[m("Blindside feint","bank","slip"),m("Command strike","cross","pierce"),m("Escort guard","guard","cover")],
anissa:[m("Glancing heel","heel","turn"),m("Slipstream knee","glide","rush"),m("Rolling reversal","wheel","slip")],
lucan:[m("Waist cinch","fold","hook"),m("Two-arm launch","rise","lift"),m("Heavy check","ram","brace")],
thula:[m("Trailing lash","rake","open"),m("Whip recoil","pull","hook"),m("Braided trip","sweep","trip")],
vidor:[m("Headlong entry","ram","rush"),m("Lunging elbow","leap","drive"),m("Rib guard","duck","brace")],
argall:[m("Measured palm","palm","check"),m("Crest blow","chop","cleave"),m("Regent shelter","guard","cover")],
thaedus:[m("Nerve tap","jab","sap"),m("Pivot hook","hook","turn"),m("Measured retreat","duck","retreat")],
mark:[m("Skipping jab","jab","rush"),m("Comet knee","knee","lift"),m("Rolling haymaker","bank","turn")],
eve:[m("Prism seam","coil","open"),m("Crystal wedge","pulse","drive"),m("Faceted canopy","high","cover")],
robot:[m("Telemetry sweep","aim","open"),m("Alternating ports","salvo","tempo"),m("Thruster cut","strafe","slip")],
beast:[m("Mace hook","hook","hook"),m("Skull splitter","chop","cleave"),m("Haft reversal","wheel","drive")],
immortal:[m("Sky clinch","grasp","pin"),m("Pendulum fist","glide","lift"),m("Wide return","backhand","drive")],
dark:[m("Shadow step","duck","slip"),m("Exit heel","heel","turn"),m("Fading cross","cross","retreat")],
tech:[m("Paint target","aim","open"),m("Plasma lance","beam","pierce"),m("Vector jets","bank","slip")],
gda:[m("Wrist lock","fold","check"),m("Servo charge","ram","drive"),m("Deadweight grip","grasp","pin")],
cecil:[m("Range order","point","open"),m("Downlink strike","high","check"),m("Extraction order","brace","cover")],
allen:[m("Testing jab","jab","open"),m("Hammering ascent","rise","lift"),m("Shell up","guard","brace")],
logan:[m("Claw rake","rake","open"),m("Leaping X","leap","pierce"),m("Low scissor","sweep","trip")],
scott:[m("Optic trace","aim","open"),m("Visor surge","beam","drive"),m("Recoil slide","strafe","retreat")],
storm:[m("Static crown","high","open"),m("Downburst","nova","pin"),m("Crosswind","throw","turn")],
jean:[m("Mind snag","coil","sap"),m("Kinetic heave","pull","lift"),m("Telekinetic veil","fold","cover")],
rogue:[m("Draining palm","palm","sap"),m("Borrowed hook","hook","lift"),m("Air brake","bank","retreat")],
gambit:[m("Card fan","throw","open"),m("Charged ace","point","cleave"),m("Backstep deal","strafe","retreat")],
kurt:[m("Vanishing toe","sweep","trip"),m("Vaulting point","vault","pierce"),m("Blink pivot","wheel","slip")],
hank:[m("Low bound","pounce","rush"),m("Aerial heel","vault","turn"),m("Ankle scoop","sweep","trip")],
magneto:[m("Flux bind","fold","pin"),m("Pole reversal","nova","drive"),m("Metal bulwark","high","brace")],
peter:[m("Steel shove","palm","drive"),m("Foundry uppercut","rise","lift"),m("Iron screen","guard","cover")],
tony:[m("Range ping","aim","open"),m("Twin repulsors","pulse","drive"),m("Thruster roll","bank","slip")],
steve:[m("Rim throw","throw","check"),m("Banked rebound","backhand","turn"),m("Shield escort","guard","cover")],
thor:[m("Hammer pull","pull","hook"),m("Stormfall","leap","lift"),m("Thunder wheel","wheel","drive")],
hulk:[m("Ground scoop","grasp","trip"),m("Earth shaker","hammer","lift"),m("Breakout swing","hook","turn")],
panther:[m("Talon probe","rake","open"),m("Panther vault","vault","cleave"),m("Absorbing cross","fold","brace")],
widow:[m("Sting tag","point","open"),m("Wrist discharge","pulse","sap"),m("Sliding shot","strafe","slip")],
clint:[m("Tracing arrow","draw","open"),m("Pinning arrow","high","pin"),m("Quick nock","aim","tempo")],
wanda:[m("Crimson tether","pull","hook"),m("Hex rupture","nova","cleave"),m("Chaos curtain","coil","cover")],
vision:[m("Density lock","coil","pin"),m("Forehead ray","beam","pierce"),m("Phasing drift","glide","slip")],
spidey:[m("Web splint","double","pin"),m("Swing kick","vault","drive"),m("Pendulum shot","bank","slip")],
prime:[m("Axle check","ram","check"),m("Rising axe","rise","pierce"),m("Convoy screen","guard","cover")],
bee:[m("Headlamp feint","strafe","slip"),m("Stinger burst","salvo","pierce"),m("Drift fire","bank","retreat")],
arcee:[m("Wheel cut","bank","turn"),m("Split volley","double","tempo"),m("Diving fire","dive","slip")],
grim:[m("Steel jaws","bite","hook"),m("Tail crusher","wheel","turn"),m("Rising roar","rear","drive")],
ironhide:[m("Heavy tracer","aim","open"),m("Twin barrage","salvo","drive"),m("Steel barricade","brace","cover")],
jazz:[m("Syncopation","double","check"),m("Bass drop","nova","drive"),m("Rhythm step","wheel","slip")],
mega:[m("Cannon lock","aim","pin"),m("Siege pulse","beam","cleave"),m("Weapon sweep","broadside","turn")],
scream:[m("Target sweep","glide","open"),m("Diving salvo","dive","pierce"),m("Afterburn","bank","retreat")],
sound:[m("Echo scan","coil","open"),m("Wave inversion","pulse","sap"),m("Static screen","fold","cover")],
shock:[m("Sight alignment","point","open"),m("Core lance","beam","pierce"),m("Recoil brace","brace","brace")],
kal:[m("Mach jab","jab","rush"),m("Rising comet","glide","lift"),m("Rescue guard","guard","cover")],
bruce:[m("Tracking dart","throw","open"),m("Grapnel jerk","pull","hook"),m("Cape retreat","duck","retreat")],
diana:[m("Bracelet check","fold","open"),m("Skyward edge","rise","pierce"),m("Shield pivot","backhand","turn")],
flash:[m("Lightning feint","duck","rush"),m("Afterimage cross","cross","tempo"),m("Sonic heel","wheel","slip")],
john:[m("Emerald cuff","grasp","pin"),m("Construct ram","pulse","drive"),m("Green canopy","high","cover")],
shayera:[m("Wing check","bank","turn"),m("Meteor mace","dive","pierce"),m("Haft block","guard","brace")],
jonn:[m("Mental probe","point","open"),m("Synaptic crush","coil","sap"),m("Phase reversal","fold","slip")],
arthur:[m("Fork catch","point","hook"),m("Tidal vault","leap","lift"),m("Reef sweep","sweep","turn")],
ollie:[m("Whistling shaft","draw","check"),m("Bodkin arrow","aim","pierce"),m("High cover","high","cover")],
kara:[m("Rushing elbow","elbow","rush"),m("Sunfall heel","dive","drive"),m("Orbit hook","bank","turn")],
vader:[m("Force drag","pull","hook"),m("Falling edge","chop","cleave"),m("Armored stop","guard","brace")],
ahsoka:[m("Reverse grip","backhand","open"),m("Scissor vault","vault","turn"),m("Twin parry","fold","slip")],
maul:[m("Haft jab","jab","check"),m("Spinning staff","wheel","pierce"),m("Low rotor","sweep","trip")],
din:[m("Gauntlet snap","point","check"),m("Jet volley","salvo","tempo"),m("Beskar turn","bank","brace")],
kenobi:[m("Binding touch","point","open"),m("Force palm","palm","drive"),m("Retreating cut","guard","retreat")],
boba:[m("Rangefinder lock","aim","open"),m("Rocket dive","dive","drive"),m("Lateral jets","bank","slip")],
grievous:[m("Forking feint","double","open"),m("Rotor charge","wheel","rush"),m("Fourfold cage","fold","brace")],
luke:[m("Blade probe","point","open"),m("Overhead rush","leap","cleave"),m("Turning push","palm","drive")],
yoda:[m("Spring cut","leap","rush"),m("Somersault cut","vault","pierce"),m("Redirecting palm","palm","turn")],
ventress:[m("Crossed bind","fold","check"),m("Spiral blades","wheel","cleave"),m("Low escape","duck","slip")],
wade:[m("False stumble","duck","open"),m("Twin plunge","leap","cleave"),m("Spinning exit","wheel","retreat")],
slade:[m("Hilt check","elbow","check"),m("Precision lunge","point","pierce"),m("Guarding slash","backhand","brace")],
};
for (const a of forms) {
  const step = (name: string, form: Form, tactic: Tactic) =>
    m(a.name + " · " + name, form, tactic);
  const moves: Record<string, Kit> = {
    beast: [
      step("Low stalk", "duck", "slip"),
      step("Pounce", "pounce", "rush"),
      step("Jaw lock", "bite", "hook"),
    ],
    brute: [
      step("Guard splitter", "double", "pierce"),
      step("Overhead", "hammer", "drive"),
      step("Rising blow", "rise", "lift"),
    ],
    racer: [
      step("Cutback", "bank", "slip"),
      step("Speed kick", "heel", "turn"),
      step("Running cross", "cross", "rush"),
    ],
    round: [
      step("Wind up", "coil", "brace"),
      step("Roll through", "ram", "drive"),
      step("Rebound", "wheel", "trip"),
    ],
    manta: [
      step("Climb", "glide", "slip"),
      step("Dive", "dive", "rush"),
      step("Wing sweep", "swoop", "turn"),
    ],
    vine: [
      step("Ensnare", "grasp", "pin"),
      step("Tighten", "pull", "hook"),
      step("Thorn cast", "throw", "pierce"),
    ],
  };
  const shots: Kit = [
    step("Target lock", "aim", "open"),
    step("Burst", "pulse", "cleave"),
    step("Discharge", "nova", "drive"),
  ];
  const strikes: Kit = [
    step("Opening feint", "guard", "open"),
    step("Pressure strike", "palm", "drive"),
    step("Leg cut", "sweep", "trip"),
  ];
  kits[a.id] = moves[a.shape] ?? (rangedForm(a) ? shots : strikes);
}
export const arsenal = profiles.map((p) => kits[p.id]);

// Spend each option once before the hand resets. Don't consume the shared
// random stream, which would change unrelated fighters' attack timings.
export function chooseForm(
  used: number,
  last: number,
  underPressure: boolean,
  opening: boolean,
  style = 0,
) {
  if (used === 7) used = 0;
  const preference = underPressure
    ? [2, 1, 0]
    : opening
      ? [1, 0, 2]
      : style === 1
        ? [1, 2, 0]
        : style === 2
          ? [2, 0, 1]
          : [0, 1, 2];
  return (
    preference.find((i) => !(used & (1 << i)) && i !== last) ??
    preference.find((i) => !(used & (1 << i)))!
  );
}
type Target = (typeof profiles)[number];
export function resolveForm(
  t: Tactic,
  b: Target,
  opening: boolean,
  guard: boolean,
) {
  const heavy = b.heavy || b.cyber || b.titan;
  switch (t) {
    case "open":
      return { window: 1.54 };
    case "check":
      return b.blade
        ? { stagger: 0.18, slow: 0.13 }
        : { stagger: 0.27, slow: 0.52 };
    case "drive":
      return { push: heavy ? 0.52 : 1.49 };
    case "lift":
      return heavy
        ? { stagger: 0.38, push: 0.32 }
        : { lift: b.flyer ? 1.22 : 0.72, push: 0.47 };
    case "cleave":
      return { power: opening ? 1.18 : 1 };
    case "pierce":
      return { power: guard ? 1.28 : b.armor ? 1.15 : 1.03 };
    case "hook":
      return b.armor
        ? { pull: 0.2, slow: 0.08 }
        : { pull: heavy ? 0.24 : 1.57, slow: 0.44 };
    case "pin":
      return { pin: b.flyer ? 0.85 : 0.58, slow: 0.78 };
    case "slip":
      return { dash: 0.8 };
    case "retreat":
      return { back: 1.03 };
    case "brace":
      return { shield: 0.73 };
    case "sap":
      return b.machine ? { slow: 0.93 } : { weaken: 1.04 };
    case "cover":
      return { cover: 0.94 };
    case "turn":
      return { side: heavy ? 0.41 : 1.06 };
    case "rush":
      return { advance: 0.54, tempo: 0.14 };
    case "trip":
      return b.flyer
        ? { pin: 0.82 }
        : { stagger: heavy ? 0.22 : 0.36, slow: b.blade ? 0.14 : 0.74 };
    case "tempo":
      return { tempo: 0.22 };
  }
}
