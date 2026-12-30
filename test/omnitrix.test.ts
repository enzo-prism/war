import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { profiles, matchup } from "../src/affinity.ts";
import { formation, simulate, types } from "../src/battle.ts";
import { autoForm, dna, forms } from "../src/omnitrix.ts";
import { faction, hero } from "../src/cast.ts";
import { skeletons } from "../src/poses.ts";
import { player } from "../src/continuity.ts";
import { signature } from "../src/powers.ts";
test("the dial, archive, and named fighter portraits all resolve", () => {
  assert.equal(forms.length, 156);
  assert.equal(types.filter((_, k) => faction(k) === 9).length, 122);
  assert.equal(types.filter((_, k) => faction(k) === 10).length, 34);
  assert.equal(types.filter((_, k) => dna(k)?.chapter === 1).length, 10);
  for (let k = 17; k < types.length; k++) {
    const bytes = readFileSync(
      new URL("../public/portraits/" + k + ".webp", import.meta.url),
    );
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    if (k >= 89) assert.equal(hero(k)?.id, dna(k)?.id);
  }
});
test("auto selection and special contact depend on the opponent", () => {
  const counter = (k: number) =>
    autoForm({ ...profiles[k], height: hero(k)?.height ?? 2 }, 0);
  assert.equal(counter(57), 98);
  assert.equal(counter(90), 126);
  assert.ok(matchup(98, 57).hold > 0);
  assert.ok(matchup(126, 90).scale > 1);
  assert.ok(matchup(0, 99).dodge > 0);
  assert.ok(
    signature(94)!.resolve(profiles[57]).power! >
      signature(94)!.resolve(profiles[0]).power!,
  );
});
test("watch transition is replay-time based, including when many copies transform together", () => {
  const u = formation([
    types.map((_, j) => +(dna(j)?.chapter === 1)),
    types.map((_, j) => +(faction(j) === 4)),
  ]);
  const r = simulate(u, 2223),
    b = skeletons(u),
    play = player(u);
  function pose(t: number) {
    play(b, [], t, r);
    return b.filter((a) => a.k >= 90).map((a) => [...a.data.slice(48, 52)]);
  }
  assert.ok(pose(0).every((v) => v[0] === 0));
  const flash = pose(0.3);
  assert.ok(flash.every((v) => v[2] > 0.3));
  assert.ok(pose(0.75).every((v) => Math.abs(v[0] - 1) < 0.0001));
  pose(3);
  assert.deepEqual(pose(0.3), flash);
});
