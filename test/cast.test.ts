import test from "node:test";
import assert from "node:assert/strict";
import { formation, simulate, types, stride, hz } from "../src/battle.ts";
import { hero, cast, faction, start } from "../src/cast.ts";
import { score } from "../src/motion.ts";

const teams = (id: number) => types.map((_, k) => Number(faction(k) === id));
const armies = formation([teams(1), teams(2)]);
test("the showdown contains twenty distinct powers in non-overlapping ranks", () => {
  assert.equal(armies.length, 20);
  assert.equal(
    new Set(armies.map((u) => hero(u.kind)!).map((c) => c.skill)).size,
    20,
  );
  assert.equal(new Set(armies.map((u) => u.kind)).size, 20);
  for (const [i, u] of armies.entries()) {
    assert.equal(faction(u.kind), u.side + 1);
    assert.equal(types[u.kind], hero(u.kind));
    for (const v of armies.slice(i + 1))
      assert.ok(
        Math.hypot(u.x - v.x, u.z - v.z) >= types[u.kind].r + types[v.kind].r,
      );
  }
});
test("showdown replays preserve shields, flight and a single second life", () => {
  const r = simulate(armies, 4423);
  assert.deepEqual(r, simulate(armies, 4423));
  const sheet = score(r, armies);
  assert.ok(sheet.events.some((e) => e.hit.ward));
  assert.ok(r.frames.some((f) => f[8] > 0.5));
  const immortal = armies.findIndex((u) => hero(u.kind)?.id === "immortal");
  const revivals = sheet.incoming[immortal].filter((a) => a.hit.revived);
  assert.equal(revivals.length, 1);
  const e = revivals[0];
  assert.equal(e.fatal, false);
  assert.ok(r.frames[Math.round(e.contact * hz)][immortal * stride + 6] > 0);
  assert.ok(r.deaths[immortal] > e.contact);
  for (const a of sheet.events) {
    assert.ok(
      [a.x, a.y, a.z, a.strength, a.contact, a.release].every(Number.isFinite),
    );
    assert.ok(a.contact >= a.release);
  }
});
test("the full-team preset is winnable by either faction", () => {
  const wins = [0, 0];
  for (let seed = 0; seed < 40; seed++) {
    const replay = simulate(armies, seed * 5977 + 4423);
    assert.ok(replay.duration < 180);
    const winner = armies.find((_, i) => !Number.isFinite(replay.deaths[i]));
    if (winner) wins[winner.side]++;
  }
  assert.ok(
    wins.every((n) => n >= 6),
    wins.join(" vs "),
  );
});
test("roster offset preserves the classic index range", () => {
  assert.equal(types.length, start + cast.length);
  assert.equal(hero(16), undefined);
  assert.equal(types[16].name, "Chariot");
});
