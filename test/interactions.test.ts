import assert from "node:assert/strict";
import test from "node:test";
import { matchup, profiles } from "../src/affinity.ts";
import { types, simulate, formation, stride } from "../src/battle.ts";
import { cast, faction } from "../src/cast.ts";
import { score } from "../src/motion.ts";

const kind = (name: string) => {
  const k = types.findIndex((u) => u.name === name);
  assert.ok(k >= 0, name);
  return k;
};
function battle(a: string[], b: string[], seed = 72) {
  const units = formation([
    types.map((t) => +a.includes(t.name)),
    types.map((t) => +b.includes(t.name)),
  ]);
  const r = simulate(units, seed);
  return { r, units, powers: r.hits.map((h) => h.combo || h.event) };
}
test("full factions and the mercenary duo have distinct playable members and complete counter data", () => {
  assert.equal(types.length, 245);
  assert.equal(new Set(cast.map((s) => s.id)).size, 228);
  assert.equal(new Set(cast.map((s) => s.skill)).size, 228);
  assert.equal(types.filter((_, k) => faction(k) === 8).length, 2);
  for (let i = 1; i <= 7; i++)
    assert.equal(types.filter((_, k) => faction(k) === i).length, 10);
  for (let i = 0; i < types.length; i++)
    for (let j = 0; j < types.length; j++) {
      const rule = matchup(i, j);
      assert.ok(rule.scale > 0 && rule.dodge >= 0 && rule.dodge < 1);
    }
});
test("anatomy, circuitry, magic and weapon type change counters independently", () => {
  const rule = (a: string, b: string) => matchup(kind(a), kind(b));
  assert.ok(rule("Magneto", "Colossus").scale > rule("Magneto", "Hulk").scale);
  assert.ok(rule("Magneto", "Optimus Prime").hold > 0);
  assert.ok(rule("Megatron", "Magneto").scale < 1);
  assert.ok(
    rule("Scarlet Witch", "Superman").scale > rule("Sniper", "Superman").scale,
  );
  assert.ok(rule("Storm", "Ironhide").scale > 1);
  assert.ok(rule("Jazz", "Omni-Man").hold > 0);
  assert.ok(rule("Dragon", "Martian Manhunter").scale > 1);
  assert.ok(rule("Hawkgirl", "Scarlet Witch").scale > 1);
  assert.equal(rule("Jean Grey", "Flash").dodge, 0);
  assert.ok(rule("Flash", "Vision").dodge > 0);
  assert.ok(
    profiles[kind("Wolverine")].metal && !profiles[kind("Wolverine")].machine,
  );
});
test("support bonuses require the partner and enemy counterplay stays replayable", () => {
  for (const [a, b, combo] of [
    ["Wolverine", "Colossus", "Fastball special"],
    ["Iron Man", "Thor", "Lightning overcharge"],
    ["Jean Grey", "Cyclops", "Psychic link"],
    ["Hawkeye", "Captain America", "Shield cover"],
    ["Tech Jacket", "Robot", "Shared targeting"],
  ]) {
    assert.ok(battle([a, b], ["Hulk"]).powers.includes(combo), combo);
    assert.ok(!battle([a], ["Hulk"]).powers.includes(combo));
  }
  const { r, units } = battle(
    ["Flash"],
    ["Spider-Man", "Green Arrow", "Hawkeye"],
  );
  assert.ok(r.hits.some((h) => h.pin));
  assert.ok(r.hits.every((h) => !h.evade || (!h.damage && !h.fatal)));
  assert.deepEqual(r, simulate(units, 72));
});
test("evaded hits produce neither injury nor a lethal cue", () => {
  const { r, units } = battle(
    ["Flash"],
    ["Captain America", "Iron Man", "Wolverine"],
  );
  const dodges = score(r, units).events.filter((e) => e.hit.evade);
  assert.ok(dodges.length > 0);
  assert.ok(dodges.every((e) => !e.landed && !e.fatal && e.hit.damage === 0));
});
test("regeneration is bounded and cannot cause an endless fight", () => {
  const { r, units } = battle(["Wolverine"], ["Colossus"]);
  const j = units.findIndex((u) => u.kind === kind("Wolverine")) * stride + 6;
  assert.ok(r.frames.some((f, i) => i > 0 && f[j] > r.frames[i - 1][j]));
  assert.ok(r.frames.every((f) => f[j] <= types[kind("Wolverine")].hp));
  assert.ok(r.duration < 180);
});
test("terrain-scale formations leave room for both human and mechanical bodies", () => {
  for (const id of [3, 4, 5, 6]) {
    const army = types.map((_, k) => (faction(k) === id ? 10 : 0));
    const units = formation([army, army]);
    for (const [i, a] of units.entries())
      for (const b of units.slice(i + 1)) {
        assert.ok(
          Math.hypot(a.x - b.x, a.z - b.z) >= types[a.kind].r + types[b.kind].r,
        );
      }
  }
});
test("the seven preset teams are complete and use all their named fighters", () => {
  for (const [a, b] of [
    [1, 2],
    [3, 4],
    [5, 6],
    [1, 6],
    [4, 5],
    [3, 2],
    [7, 4],
  ]) {
    const units = formation([
      types.map((_, k) => +(faction(k) === a)),
      types.map((_, k) => +(faction(k) === b)),
    ]);
    assert.equal(new Set(units.map((u) => u.kind)).size, 20);
    const r = simulate(units, 49007);
    assert.ok(r.duration < 180);
    for (const hit of r.hits) {
      if (hit.applied === undefined) continue;
      assert.ok(Number.isFinite(hit.damage));
      if (hit.evade) assert.equal(hit.damage, 0);
      assert.ok(hit.applied >= hit.launch);
    }
  }
});
test("standard-form duels separate firepower from survivability", () => {
  for (const [favorite, opponent] of [
    ["Superman", "Sniper"],
    ["Thragg", "Omni-Man"],
    ["Magneto", "Colossus"],
    ["Hulk", "Wolverine"],
    ["Black Panther", "Navy SEAL"],
    ["Flash", "Batman"],
  ]) {
    let wins = 0;
    for (let i = 0; i < 12; i++) {
      const { r } = battle([favorite], [opponent], 777 * i + 141);
      if (!Number.isFinite(r.deaths[0]) && Number.isFinite(r.deaths[1])) wins++;
    }
    assert.ok(wins >= 9, favorite + " vs " + opponent + " won " + wins);
  }
});
test("previous attacks can set up different finishers", () => {
  const tech = battle(
    ["Vision", "Black Widow", "Iron Man"],
    ["Grimlock", "Ironhide", "Shockwave"],
  );
  assert.ok(tech.r.hits.some((h) => h.event === "Systems breach"));
  const trap = battle(["Green Arrow", "Gambit", "Batman"], ["Hulk"]);
  assert.ok(trap.r.hits.some((h) => h.event === "Setup exploited"));
  const guard = battle(["Wolverine"], ["Black Panther"]);
  assert.ok(guard.r.hits.some((h) => h.combo === "Kinetic discharge"));
});
