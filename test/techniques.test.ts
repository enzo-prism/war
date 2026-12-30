import { test } from "node:test";
import assert from "node:assert/strict";
import { formation, simulate, types, type Armies } from "../src/battle.ts";
import { profiles } from "../src/affinity.ts";
import {
  arsenal,
  chooseForm,
  resolveForm,
  tactics,
} from "../src/techniques.ts";
import { tracks, sampleForm } from "../src/formPose.ts";
import { score, type Strike } from "../src/motion.ts";
import { signature } from "../src/powers.ts";
function fight(k: number, b: number) {
  const units = formation(
    [k, b].map((q, j) =>
      types.map((_, i) => (i === q ? (j ? 2 : 3) : 0)),
    ) as Armies,
  );
  const replay = simulate(units, 2223);
  return { units, replay, sheet: score(replay, units) };
}
function pose(a: Strike, t: number) {
  const out = new Float32Array(12);
  sampleForm(a, undefined, t, out, 0);
  return out;
}
test("each kit offers three different forms and effects, separate from signatures", () => {
  const names = new Set(
    types.map((_, k) => signature(k)?.name).filter(Boolean),
  );
  assert.equal(arsenal.length, types.length);
  for (const kit of arsenal) {
    assert.equal(new Set(kit.map((m) => m.form)).size, 3);
    assert.equal(new Set(kit.map((m) => m.tactic)).size, 3);
    for (const m of kit) {
      assert(!names.has(m.name), m.name);
      names.add(m.name);
      assert.ok(tracks[m.form] && tactics[m.tactic]);
      for (const target of profiles)
        for (const open of [true, false]) {
          const result = resolveForm(m.tactic, target, open, !open);
          assert(Object.values(result).every(Number.isFinite));
        }
    }
  }
  assert.equal(
    new Set(arsenal.flat().map((m) => m.form)).size,
    Object.keys(tracks).length,
  );
  assert.equal(
    new Set(arsenal.flat().map((m) => m.tactic)).size,
    Object.keys(tactics).length,
  );
});
test("attackers react to danger and openings, spend all options and never repeat across resets", () => {
  assert.equal(chooseForm(0, -1, false, false), 0);
  assert.equal(chooseForm(0, -1, false, true), 1);
  assert.equal(chooseForm(0, -1, true, true), 2);
  for (let variation = 0; variation < 64; variation++) {
    let last = -1,
      mask = 0;
    for (let n = 0; n < 12; n++) {
      const x = chooseForm(
        mask,
        last,
        !!(variation & (1 << (n % 6))),
        !!(variation & (1 << ((n + 1) % 6))),
        n % 3,
      );
      if (mask === 7) mask = 0;
      assert.notEqual(x, last);
      assert.equal(mask & (1 << x), 0);
      mask |= 1 << x;
      if (n % 3 === 2) assert.equal(mask, 7);
      last = x;
    }
  }
});
test("every new move lands in a simulated battle and samples its own pose on seek", () => {
  const landed = new Set<string>(),
    poses = new Set<string>();
  let covers = 0,
    conversions = 0;
  for (let k = 0; k < types.length; k++) {
    for (const b of [k, 18, 63, 5, 0, 17, 31, 4]) {
      const { units, replay, sheet } = fight(k, b);
      for (const a of sheet.events) {
        if (!a.move) continue;
        assert.ok(
          a.primary && !a.hit.secondary && !a.hit.signature && !a.hit.technique,
        );
        if (!a.landed) {
          assert(!a.hit.covered && !a.hit.converted);
          continue;
        }
        if (a.hit.covered !== undefined && a.hit.covered !== a.hit.from) {
          assert.equal(units[a.hit.covered].side, units[a.hit.from].side);
          assert.ok(replay.deaths[a.hit.covered] >= a.contact);
          covers++;
        }
        if (a.hit.converted) {
          assert.equal(a.move.tactic, "cleave");
          conversions++;
        }
        if (landed.has(a.move.name)) continue;
        landed.add(a.move.name);
        const t = a.release;
        const hit = pose(a, t);
        const prep = pose(a, a.start + (t - a.start) * 0.4);
        const end = pose(a, a.end);
        assert(hit.every(Number.isFinite));
        assert.equal(hit[7], 1);
        assert.equal(end[7], 0);
        assert.notDeepEqual(prep, hit);
        assert.deepEqual(pose(a, t), hit);
        poses.add([prep, hit, pose(a, t + (a.end - t) * 0.5)].join("/"));
      }
      if (arsenal[k].every((m) => landed.has(m.name))) break;
    }
  }
  assert.deepEqual(
    arsenal.flat().filter((m) => !landed.has(m.name)),
    [],
  );
  assert(poses.size >= Object.keys(tracks).length);
  assert(covers > 0 && conversions > 0);
});
test("light, armored, mechanical and airborne defenders change the outcome", () => {
  assert.ok(resolveForm("lift", profiles[0], false, false).lift);
  assert.equal(resolveForm("lift", profiles[5], false, false).lift, undefined);
  assert.ok(resolveForm("sap", profiles[5], false, false).slow);
  assert.ok(resolveForm("sap", profiles[1], false, false).weaken);
  assert.ok(
    resolveForm("pierce", profiles[5], false, false).power! >
      resolveForm("pierce", profiles[2], false, false).power!,
  );
  assert.ok(resolveForm("trip", profiles[10], false, false).pin);
  assert.ok(resolveForm("trip", profiles[2], false, false).stagger);
});
