import test from "node:test";
import assert from "node:assert/strict";
import { formation, simulate, hz, stride, types } from "../src/battle.ts";
import {
  score,
  actionAt,
  reactionAt,
  movement,
  weaponPose,
  melee,
} from "../src/motion.ts";

const army = types.map(() => 2);
const units = formation([army, army]);
const replay = simulate(units, 19461);
const sheet = score(replay, units);

test("one animation per launch, one lethal cue per casualty", () => {
  // Debris impacts have a damage owner, but no new weapon launch.
  const launches = new Set(
    replay.hits
      .filter((h) => h.technique !== "environment")
      .map((h) => h.from + "@" + h.launch),
  );
  assert.equal(sheet.out.flat().length, launches.size);
  assert.equal(
    sheet.events.filter((a) => a.fatal).length,
    replay.deaths.filter(isFinite).length,
  );
  for (const a of sheet.events) {
    const { from, to } = a.hit;
    assert.ok(a.start <= a.release && a.release <= a.contact);
    if (a.hit.technique === "environment") assert.equal(a.primary, false);
    if (a.primary) assert.equal(actionAt(sheet, from, a.release), a);
    if (a.landed) {
      const tick = Math.round(a.contact * hz);
      assert.equal(
        replay.frames[tick][to * stride + 5],
        Math.fround(a.contact),
      );
      if (a.fatal) assert.equal(a.contact, replay.deaths[to]);
      assert.equal(reactionAt(sheet, to, a.contact)?.contact, a.contact);
    }
  }
});
test("direct seeks match forward sampling through the strike, release and recovery", () => {
  for (const a of sheet.out.flat()) {
    const inspect = (t: number) => {
      const pose = movement(actionAt(sheet, a.hit.from, t), t);
      const grip = weaponPose(a.kind, pose);
      assert.ok(Object.values({ ...pose, ...grip }).every(Number.isFinite));
      return { pose, grip };
    };
    const t = melee(a.kind) ? a.contact : a.release;
    const target = inspect(t);
    assert.equal(target.pose.strike, 1);
    inspect(a.end);
    inspect(a.start);
    inspect(t - 0.055);
    assert.deepEqual(inspect(t), target);
  }
});
test("all types have finite poses, including the first and last frames", () => {
  for (let k = 0; k < types.length; k++) {
    const row = types.map((_, j) => Number(k === j));
    const units = formation([row, row]);
    const replay = simulate(units, 101);
    const sheet = score(replay, units);
    assert.ok(sheet.events.length);
    for (let i = 0; i < 2; i++)
      for (let tick = 0; tick < replay.frames.length; tick++) {
        const t = tick / hz;
        const m = movement(actionAt(sheet, i, t), t);
        assert.ok(Object.values(m).every(Number.isFinite));
      }
  }
});
