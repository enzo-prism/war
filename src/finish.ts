import { forms, rangedForm } from "./omnitrix.ts";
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
export type Cue =
  | "arc"
  | "arrow"
  | "beam"
  | "bite"
  | "blade"
  | "blink"
  | "cage"
  | "cards"
  | "check"
  | "clamp"
  | "claw"
  | "cross"
  | "cyclone"
  | "disc"
  | "drain"
  | "drive"
  | "drop"
  | "flame"
  | "flurry"
  | "force"
  | "frost"
  | "kick"
  | "knee"
  | "metal"
  | "mind"
  | "orbit"
  | "powder"
  | "prism"
  | "quake"
  | "ram"
  | "shell"
  | "smoke"
  | "sonic"
  | "spear"
  | "speed"
  | "stone"
  | "storm"
  | "sweep"
  | "tether"
  | "tracer"
  | "twin"
  | "volley"
  | "web";
function fin(
  name: string,
  path: Path,
  impact: Impact,
  wind: Form,
  catchPose: Form,
  hit: Form,
  recover: Form,
  region: number,
  cue?: Cue,
) {
  return { name, path, impact, wind, catchPose, hit, recover, region, cue };
}
// The intercept and the release are distinct beats. The victim braces,
// loses balance, then hands its momentum over to the joint solver.
// prettier-ignore
const shared={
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
// First strike and alternate, keyed by roster ID. The four poses specify
// entry, interception, the striking limb, and recovery. Cues drive secondary
// motion, the physical release and the trajectory of ability effects.
// prettier-ignore
const original = {
  "0.0": fin("Pommel under guard", "plant", "smash", "guard", "fold", "elbow", "brace", 0, "check"),
  "0.1": fin("Visor slit", "low", "skewer", "duck", "guard", "point", "draw", 0, "blade"),
  "1.0": fin("Boar stop", "plant", "skewer", "rear", "brace", "point", "pull", 1, "spear"),
  "1.1": fin("Crook and cast", "wheel", "twist", "sweep", "hook", "throw", "guard", 3, "sweep"),
  "2.0": fin("Split fletching", "recoil", "pierce", "aim", "high", "draw", "pull", 1, "arrow"),
  "2.1": fin("Drop shot", "low", "pierce", "strafe", "duck", "aim", "guard", 0, "arrow"),
  "3.0": fin("Stirrup hook", "orbit", "twist", "bank", "hook", "trample", "rear", 2, "sweep"),
  "3.1": fin("Canter through", "rush", "skewer", "leap", "rear", "point", "bank", 1, "spear"),
  "4.0": fin("Timber mill", "wheel", "launch", "sweep", "rear", "backhand", "high", 1, "ram"),
  "4.1": fin("Quarry driver", "spike", "slam", "rear", "double", "hammer", "fold", 0, "drop"),
  "5.0": fin("Turret punch", "recoil", "pierce", "bank", "siege", "salvo", "brace", 1, "shell"),
  "5.1": fin("High explosive", "plant", "burst", "siege", "high", "salvo", "pull", 1, "shell"),
  "6.0": fin("Two to center", "recoil", "pierce", "strafe", "aim", "salvo", "pull", 1, "volley"),
  "6.1": fin("Sight transition", "low", "pierce", "brace", "salvo", "aim", "strafe", 0, "volley"),
  "7.0": fin("Powder and lead", "plant", "pierce", "rear", "aim", "brace", "pull", 1, "powder"),
  "7.1": fin("Last musket ball", "recoil", "pierce", "brace", "high", "aim", "fold", 0, "powder"),
  "8.0": fin("Knuckle avalanche", "rush", "smash", "leap", "hook", "double", "rear", 1, "flurry"),
  "8.1": fin("Overhead tear", "haul", "rend", "duck", "grasp", "high", "pull", 2, "clamp"),
  "9.0": fin("Hamstring drag", "low", "rend", "bank", "sweep", "bite", "pull", 3, "bite"),
  "9.1": fin("Mane toss", "rise", "launch", "pounce", "bite", "rear", "rake", 1, "bite"),
  "10.0": fin("Ash spiral", "orbit", "burn", "bank", "glide", "swoop", "rear", 1, "flame"),
  "10.1": fin("Kiln breath", "cast", "burn", "coil", "high", "beam", "fold", 0, "flame"),
  "11.0": fin("Counterweight", "plant", "slam", "coil", "siege", "lob", "rear", 0, "stone"),
  "11.1": fin("Boulder skip", "recoil", "smash", "high", "lob", "broadside", "brace", 3, "stone"),
  "12.0": fin("Cold bore", "plant", "pierce", "fold", "aim", "brace", "duck", 0, "tracer"),
  "12.1": fin("Through the plate", "recoil", "pierce", "aim", "guard", "point", "pull", 1, "tracer"),
  "13.0": fin("Sheath reversal", "low", "edge", "guard", "draw", "backhand", "fold", 0, "blade"),
  "13.1": fin("Pine splitter", "spike", "edge", "draw", "high", "chop", "pull", 2, "cross"),
  "14.0": fin("Smoke and steel", "behind", "edge", "sweep", "duck", "rake", "draw", 0, "smoke"),
  "14.1": fin("Tendon cut", "orbit", "edge", "leap", "bank", "sweep", "fold", 3, "blade"),
  "15.0": fin("Bronze anvil", "plant", "smash", "brace", "ram", "backhand", "guard", 0, "check"),
  "15.1": fin("Phalanx step", "rush", "skewer", "guard", "sweep", "point", "brace", 1, "spear"),
  "16.0": fin("Wheel trap", "low", "twist", "bank", "sweep", "trample", "rear", 3, "sweep"),
  "16.1": fin("Double harness", "rush", "launch", "rear", "trample", "broadside", "bank", 1, "ram"),
  "nolan.0": fin("Mach shear", "fly", "rend", "bank", "glide", "backhand", "dive", 0, "sonic"),
  "nolan.1": fin("Stratosphere driver", "spike", "slam", "glide", "grasp", "dive", "ram", 1, "drop"),
  "thragg.0": fin("Regent’s divide", "haul", "rend", "rear", "double", "pull", "nova", 2, "clamp"),
  "thragg.1": fin("Crown fracture", "rise", "smash", "guard", "grasp", "knee", "throw", 0, "knee"),
  "conquest.0": fin("Prosthetic vice", "crush", "rend", "hook", "grasp", "hammer", "pull", 0, "clamp"),
  "conquest.1": fin("Iron piston", "rush", "launch", "ram", "duck", "cross", "rear", 1, "drive"),
  "kregg.0": fin("Blind arc", "orbit", "smash", "guard", "bank", "elbow", "brace", 0, "check"),
  "kregg.1": fin("Command interception", "fly", "slam", "glide", "hook", "hammer", "bank", 2, "drive"),
  "anissa.0": fin("Slipstream scissor", "wheel", "twist", "leap", "knee", "heel", "bank", 0, "kick"),
  "anissa.1": fin("Descending intercept", "fly", "smash", "high", "bank", "knee", "glide", 1, "knee"),
  "lucan.0": fin("Fault line", "spike", "slam", "rear", "grasp", "double", "fold", 1, "quake"),
  "lucan.1": fin("Waistlock heave", "haul", "launch", "duck", "fold", "rise", "throw", 1, "clamp"),
  "thula.0": fin("Braid garrote", "orbit", "edge", "bank", "rake", "pull", "wheel", 0, "tether"),
  "thula.1": fin("Razor pendulum", "wheel", "rend", "duck", "throw", "sweep", "high", 3, "tether"),
  "vidor.0": fin("Visor ram", "rush", "smash", "guard", "duck", "ram", "fold", 1, "ram"),
  "vidor.1": fin("Three-beat rush", "rise", "launch", "jab", "hook", "elbow", "high", 0, "flurry"),
  "argall.0": fin("Regal riposte", "plant", "twist", "brace", "guard", "backhand", "fold", 0, "check"),
  "argall.1": fin("Escort crush", "rush", "slam", "guard", "ram", "hammer", "brace", 1, "drive"),
  "thaedus.0": fin("Equilibrium break", "plant", "twist", "duck", "double", "palm", "guard", 0, "sonic"),
  "thaedus.1": fin("Defector’s wedge", "low", "smash", "guard", "jab", "cross", "pull", 1, "check"),
  "mark.0": fin("Second wind surge", "rise", "launch", "fold", "duck", "rise", "glide", 0, "flurry"),
  "mark.1": fin("Cloud breaker", "fly", "smash", "bank", "hook", "cross", "dive", 1, "sonic"),
  "eve.0": fin("Prism compression", "cast", "void", "palm", "high", "fold", "pull", 1, "cage"),
  "eve.1": fin("Crystal guillotine", "spike", "edge", "coil", "nova", "chop", "palm", 0, "prism"),
  "robot.0": fin("Drone triangulation", "cast", "burst", "guard", "aim", "double", "fold", 1, "volley"),
  "robot.1": fin("Plasma zipper", "recoil", "pierce", "brace", "strafe", "pulse", "guard", 2, "twin"),
  "beast.0": fin("Mace butcher", "wheel", "smash", "rake", "high", "backhand", "guard", 0, "ram"),
  "beast.1": fin("Oathbreaker", "spike", "rend", "rear", "grasp", "hammer", "pull", 2, "claw"),
  "immortal.0": fin("Resurgent haymaker", "rise", "launch", "fold", "guard", "hook", "glide", 0, "drive"),
  "immortal.1": fin("Undying grip", "haul", "twist", "rear", "grasp", "elbow", "throw", 0, "clamp"),
  "dark.0": fin("Blackout clinch", "behind", "twist", "vault", "duck", "pull", "fold", 0, "smoke"),
  "dark.1": fin("Shadow heel", "leap", "slam", "sweep", "vault", "heel", "guard", 0, "kick"),
  "tech.0": fin("Orbital crosshairs", "cast", "pierce", "high", "aim", "point", "pull", 0, "orbit"),
  "tech.1": fin("Satellite rake", "fly", "burst", "glide", "beam", "sweep", "bank", 1, "volley"),
  "gda.0": fin("Deadlock", "haul", "rend", "ram", "double", "grasp", "pull", 2, "clamp"),
  "gda.1": fin("Cadaver charge", "rush", "slam", "rear", "grasp", "ram", "fold", 1, "ram"),
  "cecil.0": fin("Skyfall order", "plant", "burst", "guard", "aim", "point", "duck", 1, "orbit"),
  "cecil.1": fin("Hammer signal", "cast", "burn", "brace", "high", "palm", "pull", 0, "orbit"),
  "allen.0": fin("Adaptive reversal", "plant", "launch", "guard", "fold", "rise", "hook", 1, "check"),
  "allen.1": fin("Unopan meteor", "fly", "slam", "rear", "glide", "hammer", "bank", 0, "drop"),
  "logan.0": fin("Six-point cross", "rush", "rend", "duck", "double", "rake", "pull", 1, "claw"),
  "logan.1": fin("Lifting talons", "rise", "rend", "fold", "sweep", "rise", "high", 0, "claw"),
  "scott.0": fin("Visor sweep", "cast", "launch", "aim", "fold", "sweep", "guard", 1, "beam"),
  "scott.1": fin("Concussion lance", "recoil", "smash", "brace", "aim", "beam", "pull", 0, "beam"),
  "storm.0": fin("Forked judgment", "cast", "shock", "coil", "high", "double", "nova", 0, "storm"),
  "storm.1": fin("Eye of the squall", "rise", "launch", "fold", "coil", "high", "throw", 1, "cyclone"),
  "jean.0": fin("Psychic suspension", "cast", "slam", "guard", "palm", "high", "fold", 1, "force"),
  "jean.1": fin("Mind vise", "plant", "void", "rear", "double", "grasp", "pull", 0, "mind"),
  "rogue.0": fin("Stolen pulse", "haul", "void", "duck", "grasp", "palm", "pull", 0, "drain"),
  "rogue.1": fin("Life siphon", "crush", "void", "hook", "double", "fold", "rear", 1, "drain"),
  "gambit.0": fin("Dead man’s hand", "throw", "burst", "fold", "draw", "throw", "strafe", 1, "cards"),
  "gambit.1": fin("Royal flush", "orbit", "burst", "coil", "backhand", "double", "guard", 2, "cards"),
  "kurt.0": fin("Midnight return", "behind", "edge", "high", "duck", "backhand", "vault", 0, "blink"),
  "kurt.1": fin("Bamf drop", "leap", "slam", "bank", "vault", "heel", "fold", 1, "blink"),
  "hank.0": fin("Inverted axe", "leap", "slam", "high", "vault", "heel", "duck", 0, "kick"),
  "hank.1": fin("Vault and sling", "orbit", "twist", "sweep", "grasp", "throw", "rear", 2, "sweep"),
  "magneto.0": fin("Iron lotus", "cast", "pierce", "rear", "high", "fold", "nova", 1, "metal"),
  "magneto.1": fin("Polar inversion", "rise", "slam", "palm", "grasp", "high", "hammer", 1, "cage"),
  "peter.0": fin("Steel clothesline", "rush", "smash", "bank", "guard", "backhand", "brace", 0, "ram"),
  "peter.1": fin("Foundry press", "crush", "slam", "grasp", "high", "double", "rear", 1, "quake"),
  "tony.0": fin("Arc core discharge", "recoil", "burn", "coil", "high", "pulse", "brace", 1, "beam"),
  "tony.1": fin("Jericho fan", "fly", "burst", "bank", "glide", "double", "pull", 2, "volley"),
  "steve.0": fin("Vibranium rebound", "throw", "twist", "guard", "wheel", "backhand", "pull", 0, "disc"),
  "steve.1": fin("Skipping shield", "low", "smash", "brace", "sweep", "throw", "guard", 3, "disc"),
  "thor.0": fin("Bifrost impact", "spike", "shock", "glide", "high", "hammer", "rear", 0, "storm"),
  "thor.1": fin("Thunder return", "wheel", "launch", "throw", "pull", "hook", "high", 1, "storm"),
  "hulk.0": fin("Worldbreaker clap", "plant", "smash", "rear", "nova", "double", "fold", 1, "sonic"),
  "hulk.1": fin("Gamma dunk", "crush", "slam", "duck", "grasp", "hammer", "ram", 1, "quake"),
  "panther.0": fin("Vibranium release", "rise", "launch", "fold", "coil", "rake", "nova", 1, "sonic"),
  "panther.1": fin("Silent hunt", "behind", "rend", "pounce", "duck", "double", "pull", 2, "claw"),
  "widow.0": fin("Sting circuit", "cast", "shock", "guard", "double", "pulse", "duck", 1, "arc"),
  "widow.1": fin("Widow’s wire", "throw", "shock", "strafe", "draw", "throw", "brace", 2, "tether"),
  "clint.0": fin("Fuse arrow", "plant", "burst", "aim", "draw", "high", "fold", 1, "arrow"),
  "clint.1": fin("Shock broadhead", "recoil", "shock", "strafe", "brace", "draw", "guard", 2, "arc"),
  "wanda.0": fin("Scarlet unbinding", "cast", "void", "coil", "grasp", "nova", "high", 1, "prism"),
  "wanda.1": fin("Chaos inversion", "rise", "slam", "palm", "double", "fold", "hammer", 0, "force"),
  "vision.0": fin("Solar aperture", "cast", "burn", "guard", "fold", "beam", "high", 0, "beam"),
  "vision.1": fin("Density collapse", "fly", "smash", "glide", "bank", "palm", "nova", 1, "mind"),
  "spidey.0": fin("Slingshot recoil", "throw", "launch", "fold", "double", "pull", "leap", 1, "web"),
  "spidey.1": fin("Web hammock", "leap", "slam", "vault", "throw", "grasp", "duck", 3, "web"),
  "prime.0": fin("Energon divider", "rush", "edge", "bank", "rear", "chop", "brace", 2, "blade"),
  "prime.1": fin("Convoy impact", "plant", "launch", "guard", "ram", "cross", "high", 1, "ram"),
  "bee.0": fin("Scout flanker", "orbit", "burst", "strafe", "aim", "pulse", "bank", 2, "tracer"),
  "bee.1": fin("Pulse tag", "recoil", "shock", "bank", "point", "salvo", "pull", 1, "arc"),
  "arcee.0": fin("Twin strafers", "orbit", "pierce", "duck", "strafe", "double", "bank", 1, "twin"),
  "arcee.1": fin("Crossed fire", "recoil", "burst", "brace", "double", "salvo", "fold", 2, "volley"),
  "grim.0": fin("Molten bite", "crush", "burn", "rear", "pounce", "bite", "pull", 1, "flame"),
  "grim.1": fin("Dinobot tailbreaker", "wheel", "twist", "bank", "trample", "sweep", "rear", 3, "sweep"),
  "ironhide.0": fin("Cryo fracture", "plant", "frost", "siege", "coil", "double", "rear", 1, "frost"),
  "ironhide.1": fin("Siege barrage", "recoil", "burst", "guard", "brace", "broadside", "pull", 2, "twin"),
  "jazz.0": fin("Bass drop", "cast", "slam", "bank", "high", "pulse", "duck", 1, "sonic"),
  "jazz.1": fin("Feedback slide", "orbit", "launch", "sweep", "strafe", "nova", "pull", 0, "sonic"),
  "mega.0": fin("Fusion bore", "recoil", "pierce", "guard", "aim", "beam", "fold", 1, "beam"),
  "mega.1": fin("Overload cannon", "plant", "burst", "rear", "siege", "pulse", "brace", 2, "shell"),
  "scream.0": fin("Null dive", "fly", "shock", "glide", "bank", "dive", "rear", 1, "arc"),
  "scream.1": fin("Afterburn salvo", "orbit", "burst", "bank", "aim", "salvo", "glide", 2, "volley"),
  "sound.0": fin("Carrier collapse", "cast", "slam", "high", "aim", "fold", "guard", 1, "sonic"),
  "sound.1": fin("Signal scrambler", "recoil", "shock", "brace", "coil", "beam", "pull", 0, "arc"),
  "shock.0": fin("Particle drill", "plant", "pierce", "guard", "coil", "beam", "high", 1, "beam"),
  "shock.1": fin("Cyclotron surge", "recoil", "burst", "aim", "high", "pulse", "brace", 0, "prism"),
  "kal.0": fin("Solar scissor", "fly", "burn", "glide", "bank", "beam", "high", 0, "twin"),
  "kal.1": fin("Arctic lock", "plant", "frost", "brace", "rear", "nova", "guard", 1, "frost"),
  "bruce.0": fin("Grapnel snatch", "throw", "slam", "duck", "point", "pull", "guard", 2, "tether"),
  "bruce.1": fin("Smokescreen ambush", "low", "burst", "sweep", "draw", "throw", "fold", 1, "smoke"),
  "diana.0": fin("Golden cinch", "haul", "twist", "throw", "grasp", "pull", "guard", 1, "tether"),
  "diana.1": fin("Amazon riposte", "rush", "edge", "brace", "guard", "chop", "rear", 2, "blade"),
  "flash.0": fin("Infinite mass", "rush", "launch", "duck", "jab", "cross", "glide", 1, "speed"),
  "flash.1": fin("Scarlet vortex", "orbit", "twist", "bank", "double", "hook", "wheel", 0, "cyclone"),
  "john.0": fin("Emerald compactor", "cast", "void", "aim", "high", "grasp", "fold", 1, "cage"),
  "john.1": fin("Construct mallet", "spike", "slam", "coil", "high", "hammer", "brace", 0, "prism"),
  "shayera.0": fin("Nth metal breaker", "fly", "smash", "bank", "glide", "hook", "high", 0, "drive"),
  "shayera.1": fin("Wingfold plunge", "spike", "slam", "rear", "high", "hammer", "fold", 1, "drop"),
  "jonn.0": fin("Martian eclipse", "cast", "void", "palm", "high", "double", "fold", 0, "mind"),
  "jonn.1": fin("Synaptic break", "plant", "twist", "brace", "grasp", "pull", "rear", 1, "mind"),
  "arthur.0": fin("Trident drag", "haul", "skewer", "brace", "point", "pull", "sweep", 1, "spear"),
  "arthur.1": fin("Riptide pitch", "rise", "launch", "duck", "hook", "high", "throw", 2, "cyclone"),
  "ollie.0": fin("Anchor shaft", "plant", "slam", "aim", "high", "draw", "pull", 3, "tether"),
  "ollie.1": fin("Emerald barb", "recoil", "pierce", "strafe", "fold", "draw", "guard", 1, "arrow"),
  "kara.0": fin("Sunward spiral", "rise", "launch", "coil", "duck", "rise", "bank", 1, "sonic"),
  "kara.1": fin("Reentry blow", "spike", "smash", "glide", "hook", "dive", "rear", 0, "drop"),
  "vader.0": fin("Closed fist", "cast", "void", "guard", "palm", "grasp", "fold", 0, "force"),
  "vader.1": fin("Crimson sentence", "plant", "edge", "high", "brace", "backhand", "guard", 0, "blade"),
  "ahsoka.0": fin("Reverse grip split", "orbit", "edge", "guard", "fold", "double", "pull", 2, "cross"),
  "ahsoka.1": fin("Shoto riposte", "low", "skewer", "duck", "draw", "point", "wheel", 1, "blade"),
  "maul.0": fin("Opposing emitters", "wheel", "edge", "coil", "sweep", "wheel", "guard", 0, "cross"),
  "maul.1": fin("Back blade", "orbit", "skewer", "leap", "knee", "backhand", "draw", 1, "blade"),
  "din.0": fin("Beskar tow", "throw", "twist", "guard", "point", "pull", "bank", 2, "tether"),
  "din.1": fin("Whistling volley", "plant", "pierce", "brace", "high", "salvo", "fold", 1, "volley"),
  "kenobi.0": fin("Soresu return", "plant", "edge", "guard", "fold", "backhand", "brace", 2, "blade"),
  "kenobi.1": fin("Receding palm", "recoil", "launch", "brace", "duck", "palm", "guard", 1, "force"),
  "boba.0": fin("Jetpack strafing run", "fly", "pierce", "bank", "glide", "salvo", "rear", 1, "volley"),
  "boba.1": fin("Wrist detonation", "recoil", "burst", "aim", "brace", "point", "bank", 2, "shell"),
  "grievous.0": fin("Fourfold mill", "wheel", "edge", "high", "double", "wheel", "rake", 1, "cross"),
  "grievous.1": fin("Collector’s clamp", "rush", "skewer", "rear", "grasp", "double", "pull", 2, "cross"),
  "luke.0": fin("Emerald parry", "plant", "edge", "fold", "guard", "chop", "draw", 2, "blade"),
  "luke.1": fin("Open-hand reversal", "rise", "launch", "duck", "brace", "palm", "high", 1, "force"),
  "yoda.0": fin("Canopy vault", "leap", "edge", "duck", "vault", "wheel", "fold", 0, "blade"),
  "yoda.1": fin("Master’s rebuke", "cast", "launch", "fold", "coil", "palm", "rear", 1, "force"),
  "ventress.0": fin("Crescent trap", "haul", "edge", "draw", "grasp", "double", "pull", 0, "cross"),
  "ventress.1": fin("Curved fang", "orbit", "skewer", "guard", "hook", "point", "duck", 1, "blade"),
  "wade.0": fin("Staggered X", "wheel", "edge", "duck", "backhand", "double", "fold", 2, "cross"),
  "wade.1": fin("False stumble", "low", "skewer", "leap", "fold", "point", "draw", 1, "blade"),
  "slade.0": fin("Staff fulcrum", "plant", "twist", "sweep", "guard", "pull", "hook", 2, "sweep"),
  "slade.1": fin("Mercenary’s check", "rush", "smash", "brace", "point", "elbow", "rear", 0, "check"),
};
type Track = ReturnType<typeof fin>;
export const signatures: Record<string, Track> = { ...original };
const dnaDecks: Record<string, string[]> = {};
const element: Record<(typeof forms)[number]["art"], [Impact, Cue, Form]> = {
  fire: ["burn", "flame", "beam"],
  bite: ["rend", "bite", "bite"],
  prism: ["pierce", "beam", "point"],
  wake: ["launch", "drive", "wheel"],
  scan: ["shock", "arc", "aim"],
  fist: ["smash", "clamp", "double"],
  net: ["slam", "web", "pull"],
  jolt: ["shock", "arc", "palm"],
  cloak: ["twist", "blink", "cross"],
  quake: ["slam", "drop", "hammer"],
  wave: ["launch", "cyclone", "nova"],
  missile: ["burst", "volley", "salvo"],
  sight: ["pierce", "beam", "beam"],
  frost: ["frost", "frost", "pulse"],
  sun: ["burn", "beam", "nova"],
  siphon: ["void", "drain", "grasp"],
  vortex: ["void", "force", "pull"],
  cut: ["rend", "claw", "rake"],
  orbit: ["launch", "orbit", "high"],
  storm: ["shock", "arc", "double"],
  field: ["void", "cage", "coil"],
};
const guards: Form[] = [
  "guard",
  "duck",
  "fold",
  "brace",
  "bank",
  "high",
  "draw",
];
const winds: Form[] = [
  "coil",
  "aim",
  "draw",
  "high",
  "brace",
  "glide",
  "grasp",
];
for (const [i, a] of forms.entries()) {
  const [impact, cue, hit] = element[a.art];
  const far = rangedForm(a);
  dnaDecks[a.id] = far
    ? ["wave", "force", "toss"]
    : ["pound", "rider", "trade"];
  for (let j = 0; j < 2; j++) {
    const n = i * 2 + j;
    const path: Path = far
      ? j
        ? "throw"
        : "cast"
      : a.shape === "racer"
        ? "orbit"
        : j
          ? "rise"
          : "rush";
    signatures[a.id + "." + j] = fin(
      a.skill + (j ? " reversal" : " overload"),
      path,
      impact,
      winds[n % 7],
      guards[Math.floor(n / 7) % 7],
      hit,
      guards[Math.floor(n / 49) % 7],
      j ? 2 : 1,
      cue,
    );
  }
}
export const finishes: Record<string, Track> = { ...shared, ...signatures };
export type Finish = keyof typeof finishes;
export function personal(id: string): Finish[] {
  return [`${id}.0`, `${id}.1`] as Finish[];
}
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
export const finishDecks = profiles.map((p) => [
  ...personal(p.id),
  ...(decks[p.id] ?? dnaDecks[p.id]),
]);
// Discard incompatible target states before dealing a card. Use the actual
// attack to favour the fighter's special rather than changing damage or timing.
export function options(k: number, b: number, altitude: number) {
  const target = profiles[b],
    source = profiles[k];
  const fixed = target.machine || target.heavy;
  return finishDecks[k].filter((id) => {
    const f = finishes[id];
    if (
      fixed &&
      (["snap", "break", "throat", "drain", "stake"].includes(id) ||
        f.cue === "drain" ||
        f.cue === "mind" ||
        f.path === "behind" ||
        f.path === "haul")
    )
      return false;
    if (
      target.titan &&
      !source.titan &&
      (f.path === "behind" || f.path === "haul")
    )
      return false;
    if (altitude > 1.65 && ["low", "behind", "crush"].includes(f.path))
      return false;
    if (source.id === "magneto" && f.cue === "metal" && !target.metal)
      return false;
    if (source.id === "10" && id === "talon") return false;
    if (source.id === "scott" && id === "lens") return false;
    if (source.id === "spidey" && id === "toss" && fixed) return false;
    return true;
  });
}
// These powers use the second sequence in the personal pair. All other
// powers lead with the first. Preserve a power's own element on fatal hits.
const alternatePowers = new Set(
  "anissa vidor storm jazz kal flash john arthur boba tony gambit bruce kenobi conquest".split(
    " ",
  ),
);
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
  const good = options(k, b, altitude);
  const list = good.length ? good : finishDecks[k];
  const preferred = list.filter((id) => finishes[id].cue);
  const noise = Math.imul(
    seed ^ Math.imul(k + 1, 37249) ^ Math.imul(h.from + 1, 8747),
    0x45d9f3b,
  );
  const pick = (noise ^ (noise >>> 16)) >>> 0;
  // Rotate through the whole pool. Put each exclusive between shared
  // options, with a second appearance on long streaks.
  const cycle = list.slice();
  if (preferred.length) cycle.splice(3, 0, ...preferred);
  // Keep a named power on its matching visual track. For example, a
  // blizzard must not become heat vision on the last tick of a fight.
  if (h.signature && preferred.length) {
    const choice = personal(profiles[k].id)[
      Number(alternatePowers.has(profiles[k].id))
    ];
    if (preferred.includes(choice)) return choice;
  }
  if (preferred.length && h.form === 1)
    return preferred[(pick + count) % preferred.length];
  return cycle[(pick + count) % cycle.length];
}

export function liftFor(id: Finish) {
  const { cue, impact, path } = finishes[id];
  if (id === "force" || (cue === "force" && impact === "slam")) return 1.86;
  if (id === "web" || cue === "web") return 0.84;
  if (cue === "cage" || cue === "cyclone" || cue === "metal") return 1.19;
  if (cue === "force" && impact === "void") return 1.05;
  if (cue === "knee") return 0.13;
  if (
    cue === "clamp" ||
    cue === "drain" ||
    (cue === "drop" && path === "spike") ||
    ["break", "drain", "rip"].includes(id)
  )
    return 0.45;
  return 0;
}
// Velocities in m/s and local angular impulse. Cut locations refer to the
// constrained head and limb points, never to the spine or pelvis.
export function releasePhysics(id: Finish, target: number, hand: number) {
  const { impact, region, cue, path } = finishes[id];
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
  const momentum =
    cue === "speed" || cue === "ram"
      ? 1.52
      : cue === "drive" || path === "fly"
        ? 1.26
        : cue === "clamp" || cue === "drain"
          ? 0.49
          : 1;
  const downward = cue === "drop" || cue === "quake";
  return {
    region,
    path,
    forward:
      forward *
      mass *
      momentum *
      (path === "behind" ? -1 : cue === "tether" ? -0.69 : 1),
    up: (downward ? -9.7 : cue === "cyclone" ? 6.4 : up) * mass,
    spin:
      spin *
      hand *
      mass *
      (cue === "sweep" || cue === "cyclone" ? 1.6 : cue === "cage" ? 0.46 : 1),
    yaw: (yaw + (path === "orbit" ? 0.61 : path === "wheel" ? 0.41 : 0)) * hand,
    sever:
      region === 3 && (impact === "edge" || impact === "rend")
        ? hand > 0
          ? 5
          : 6
        : sever,
  };
}
