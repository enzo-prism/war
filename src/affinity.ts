import { dna, plated, rangedForm } from "./omnitrix.ts";
import { hero, faction, cast, start } from "./cast.ts";

// Resolve tags once, outside the simulation's inner targeting loop.
// A metal skeleton is susceptible to magnetism but still has a living host.
export const profiles = Array.from({ length: cast.length + start }, (_, k) => {
  const alien = dna(k);
  const id = hero(k)?.id ?? String(k);
  const has = (list: string) => list.split(" ").includes(id);
  const cyber = faction(k) === 5,
    viltrum = faction(k) === 1 || id === "mark";
  const machine = cyber || has("5 11 robot vision");
  const circuitry =
    alien?.detail === "circuit" ||
    cyber ||
    has("5 robot vision gda tony tech vader grievous din boba");
  const metal =
    alien?.chapter === 9 ||
    alien?.chapter === 10 ||
    cyber ||
    has(
      "0 5 11 robot vision gda tony tech peter logan conquest vader grievous boba din slade",
    );
  const titan =
    (!!alien && alien.height >= 4) ||
    viltrum ||
    has("kal kara thor allen beast hulk diana jonn");
  const ranged =
    (!!alien && rangedForm(alien)) ||
    has("2 5 6 7 11 12 clint steve bruce ollie boba din");
  const area = !!hero(k)?.splash || has("4 5 10 11 16");
  const arcane = has("wanda diana thor shayera");
  const mind = has("jean jonn");
  const electric = alien?.art === "jolt" || has("storm thor widow scream");
  const sonic = alien?.base === 113 || alien?.base === 158 || has("sound jazz");
  const energy =
    (!!alien && ["sun", "prism", "sight", "storm"].includes(alien.art)) ||
    has(
      "scott tony robot tech vision shock mega ironhide bee arcee john eve cecil gambit",
    );
  const fire = alien?.art === "fire" || has("10 grim");
  const saber = has("vader ahsoka maul kenobi grievous luke yoda ventress");
  const blade = saber || has("wade slade logan 0 13 14 diana arcee thula kurt");
  const physical = !(arcane || mind || electric || sonic || energy || fire);
  const heavy = (!!alien && alien.height >= 3.1) || has("5 11 4 10");
  const flyer = !!hero(k)?.flight || k === 10;
  const armor =
    (!!alien && plated(alien)) || metal || has("panther steve 15 bruce");
  const fragile = has("clint ollie widow bruce 0 1 2 3 6 7 12 13 14 15 16");
  return {
    id,
    saber,
    blade,
    metal,
    titan,
    physical,
    cyber,
    viltrum,
    armor,
    arcane,
    mind,
    sonic,
    energy,
    electric,
    fire,
    area,
    ranged,
    flyer,
    heavy,
    machine,
    circuitry,
    fragile,
  };
});
export type Interaction = {
  scale: number;
  reason: string;
  dodge: number;
  hold: number;
  interrupt: number;
};
// Damage modifiers use a common baseline. The interaction inspector reads
// these same records. Dynamic states like stagger and rage are applied later.
function pair(
  a: (typeof profiles)[number],
  b: (typeof profiles)[number],
): Interaction {
  const x = a.id,
    y = b.id;
  let scale = 1,
    reason = "",
    dodge = 0,
    hold = 0,
    interrupt = 0;
  function rule(mult: number, why: string) {
    scale *= mult;
    reason = why;
  }
  if (a.saber && b.armor && !b.titan)
    rule(
      y === "din" || y === "boba" ? 0.64 : 1.19,
      y === "din" || y === "boba"
        ? "Beskar resists a glancing blade"
        : "A hot edge finds the armor joints",
    );
  if (a.saber && b.titan) rule(0.56, "Superhuman resilience limits the cut");
  if (b.saber && a.blade && !a.saber && x !== "logan" && x !== "diana")
    rule(0.68, "The energized guard turns a steel blade");
  if (y === "yoda" && a.electric) rule(0.48, "Open palm dissipates the charge");
  if (y === "kenobi" && a.blade)
    rule(0.83, "Compact guard against sweeping cuts");
  if (y === "ahsoka" && a.blade) dodge = 0.13;
  if ((y === "din" || y === "boba") && a.ranged)
    rule(0.68, "An angled pauldron covers the opening");
  if (a.cyber && y === "hulk") rule(0.68, "Enraged Hulk absorbs weapon fire");
  if (a.cyber && y === "tony" && !a.electric)
    rule(0.63, "Suit countermeasures disrupt a weapons lock");
  if (a.cyber && y === "steve")
    rule(0.56, "Vibranium deflects incoming cannon fire");
  if (a.cyber && b.titan && !a.sonic)
    rule(0.545, "Superhuman durability blunts heavy weapons");
  if (a.titan && b.cyber) rule(1.7, "Super-strength buckles vehicle armor");
  if (y === "magneto" && a.metal && !a.mind)
    rule(0.37, "Magnetic deflection against metal attackers");
  if (y === "wanda" && a.physical && !a.arcane)
    rule(0.6, "Hex barrier softens incoming force");
  if (x === "thor" && y === "hulk")
    rule(1.42, "Lightning penetrates a brawler’s guard");
  if (x === "mega" && b.cyber && y === "prime")
    rule(0.85, "Reinforced cab armor resists the fusion cannon");
  if (x === "thragg" && y === "beast")
    rule(1.13, "Regent counters the hunter in single combat");
  if (x === "nolan" && y === "mark")
    rule(1.14, "Experience against a developing Viltrumite");
  if (y === "jean" && (x === "flash" || x === "kurt"))
    rule(0.57, "A psychic barrier anticipates a speed blitz");
  if (x === "logan" && y === "hulk")
    rule(1.29, "Adamantium can break tough skin");
  if (a.viltrum && b.titan && !b.viltrum && b.flyer)
    rule(1.09, "Viltrumite aerial training");
  if (a.fragile && b.titan)
    rule(
      b.viltrum ? 0.075 : 0.055,
      "Conventional hits barely scratch this opponent",
    );
  if (a.fragile && (b.cyber || y === "peter"))
    rule(0.22, "Heavy plating stops small arms and blades");
  if (a.heavy && b.titan && !(a.fire && y === "jonn"))
    rule(0.38, "Superhuman durability absorbs most of the impact");
  if (a.physical && y === "peter" && x !== "logan")
    rule(0.61, "Organic steel resists physical hits");
  if (a.physical && y === "panther")
    rule(0.65, "Vibranium stores some of the incoming force");
  if (a.physical && y === "ironhide")
    rule(0.71, "Reinforced plating resists kinetic damage");
  if (a.physical && (y === "kal" || y === "kara") && !a.fragile)
    rule(0.76, "Kryptonian durability resists physical blows");
  if (a.arcane && (y === "kal" || y === "kara"))
    rule(1.65, "Magic bypasses Kryptonian physical protection");
  if (a.ranged && (y === "diana" || y === "steve"))
    rule(
      0.31,
      y === "diana"
        ? "Bracers deflect projectiles"
        : "Shield blocks projectiles",
    );
  if (
    (x === "logan" || x === "mega" || x === "grim" || x === "tony") &&
    b.armor
  )
    rule(x === "logan" ? 1.85 : 1.32, "Armor-piercing attack");
  if (x === "magneto" && b.metal) {
    rule(2.14, "Magnetic hold on metal");
    hold = 0.87;
    interrupt = 0.34;
  }
  if (x === "magneto" && b.ranged && !b.metal)
    rule(1.24, "Magnetic interference with weapons");
  if (a.mind && (y === "magneto" || b.machine)) {
    rule(
      0.48,
      y === "magneto"
        ? "Helmet blocks mental intrusion"
        : "Synthetic target resists mind attacks",
    );
  }
  if (a.electric && b.circuitry) {
    rule(x === "scream" ? 1.84 : 1.48, "Circuits overloaded");
    interrupt = 0.45;
  }
  if (x === "scream" && b.flyer) rule(1.3, "Strafing run against a flyer");
  if (a.sonic && b.viltrum) {
    rule(1.52, "Resonance disrupts Viltrumite balance");
    hold = 1.25;
    interrupt = 0.45;
  }
  if (x === "sound" && b.flyer) hold = 1.36;
  if (x === "eve" && b.machine)
    rule(1.48, "Matter shaping disrupts inorganic armor");
  if (a.fire && y === "jonn") rule(2.6, "Fire disrupts Martian focus");
  if (x === "shayera" && (b.arcane || y === "john" || y === "eve"))
    rule(1.88, "Nth metal breaks through a ward");
  if (x === "kara" && b.flyer)
    rule(1.33, "Rising strike catches airborne rivals");
  if (x === "hank" && (b.cyber || b.titan || b.heavy))
    rule(1.37, "Vault kick finds leverage on a larger rival");
  if (
    x === "spidey" ||
    x === "ollie" ||
    x === "john" ||
    x === "arthur" ||
    x === "diana" ||
    (x === "jean" && !b.machine && y !== "magneto")
  ) {
    hold = (b.titan || b.cyber) && !a.arcane ? 0.44 : 1.14;
    if (!reason)
      reason = b.flyer
        ? "Restraint grounds a flyer"
        : "Restraint suppresses dodging";
  }
  if (x === "widow" || x === "bruce") interrupt = Math.max(interrupt, 0.28);
  if (b.cyber && a.electric && !a.cyber)
    rule(1.45, "Lightning arcs through a mechanical frame");
  if (x === "john" && b.cyber) rule(1.7, "Constructs jam exposed joints");
  if (x === "vision" && b.cyber)
    rule(1.95, "Density shift disrupts internal systems");
  if (x === "wanda" && b.cyber) rule(1.45, "A hex disrupts machine systems");
  if (a.viltrum && b.flyer && !b.viltrum && !b.machine && x !== "thragg")
    rule(1.18, "Experienced aerial interceptor");
  if (x === "robot" && b.viltrum) rule(1.43, "Frequency-tuned plasma pulse");
  if (x === "rogue" && b.machine) reason = "Cannot drain a mechanical target";
  if (x === "rogue" && !b.machine)
    reason = "Contact drains vitality and weakens return strikes";
  if (x === "thragg" && b.flyer) reason = "Regent’s fist punishes flight";
  if (x === "thaedus" && b.viltrum)
    reason = "Defector knows Viltrumite weaknesses";
  if (x === "kurt" && b.ranged) rule(1.4, "Ambush from behind the firing line");
  if (
    y === "flash" ||
    y === "kurt" ||
    y === "arcee" ||
    y === "spidey" ||
    y === "bruce"
  ) {
    dodge =
      y === "flash" ? 0.76 : y === "kurt" ? 0.4 : y === "spidey" ? 0.46 : 0.23;
    if (a.area) dodge *= 0.18;
    if (a.mind || a.sonic || x === "bee") dodge = 0;
    if (!reason)
      reason = a.area
        ? "Wide attacks catch evasive targets"
        : "Direct attacks can be dodged";
  }
  if (
    (y === "vision" || y === "jonn") &&
    (a.physical || (a.cyber && a.energy))
  ) {
    dodge = 0.51;
    reason = "Phasing lets the attack pass through";
  }
  if (
    ["waterhazard", "overflow", "omnienhancedoverflow", "ripjaws"].includes(
      x,
    ) &&
    b.fire
  ) {
    scale *= 1.54;
    reason = "Water suppresses combustion";
  }
  if (x === "upgrade" && b.circuitry) {
    hold = 0.86;
    scale *= 1.34;
    reason = "Override seizes powered systems";
  }
  if ((y === "bigchill" || y === "ghostfreak") && a.physical) {
    dodge = 0.37;
    reason = "Intangible against direct contact";
  }
  if (y === "feedback" && a.energy) {
    scale *= 0.54;
    reason = "Conductive plugs absorb energy";
  }
  if (x === "lodestar" && b.metal) {
    hold = 0.74;
    scale *= 1.28;
    reason = "Magnetism pulls metal off balance";
  }
  return { scale, reason, dodge, hold, interrupt };
}
const matrix = profiles.map((a) => profiles.map((b) => pair(a, b)));
export const matchup = (from: number, to: number) => matrix[from][to];
