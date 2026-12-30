import assert from "node:assert/strict";
import { test } from "node:test";
import { formation, types, simulate, type Hit } from "../src/battle.ts";
import {
  chooseFinish,
  finishes,
  finishDecks,
  releasePhysics,
} from "../src/finish.ts";
import { finishAt, finishMotion, writeFinish } from "../src/finishPose.ts";
import { score } from "../src/motion.ts";
import { tumble, poseSize } from "../src/physics.ts";

const side = (k: number, count = 1) =>
  types.map((_, j) => (k === j ? count : 0));
const duel = (l: number, r: number, seed = 2223) => {
  const units = formation([side(l), side(r)]);
  const replay = simulate(units, seed);
  return { units, replay, sheet: score(replay, units) };
};
test("all 245 unit types have multiple finish options and all finishers are reachable", () => {
  const found = new Set<string>();
  let deaths = 0,
    executions = 0;
  for (let k = 0; k < types.length; k++) {
    assert.ok(new Set(finishDecks[k]).size >= 3, types[k].name);
    for (const [j, b] of [0, 4, 15, 7, 13, 5, 11, 8, 1, 6, 3, 14].entries()) {
      const { sheet, replay } = duel(k, b, 2223 + j);
      deaths += replay.deaths.filter(isFinite).length;
      const victims = new Set<number>();
      for (const a of sheet.executions) {
        const h = a.hit;
        found.add(h.finish!);
        assert.ok(h.fatal && h.damage && a.landed && !h.evade && !h.revived);
        assert.equal(h.applied, replay.deaths[h.to]);
        assert.notEqual(h.from, h.to);
        assert.notEqual(h.technique, "environment");
        assert(!victims.has(h.to));
        victims.add(h.to);
        assert.equal(sheet.fallen[h.to], a);
      }
      executions += victims.size;
    }
  }
  assert.ok(executions > 0.9 * deaths);
  // Target rare outcomes with their actual owners, including mirror duels.
  // The archer rarely survives against the twelve benchmark opponents.
  for (const [k, deck] of finishDecks.entries()) {
    if (deck.every((id) => found.has(id))) continue;
    for (
      let seed = 1;
      seed <= 48 && deck.some((id) => !found.has(id));
      seed++
    ) {
      for (const enemy of [k, 7, 1, 14]) {
        const { sheet } = duel(k, enemy, seed);
        for (const a of sheet.executions) found.add(a.hit.finish!);
      }
    }
  }
  assert.deepEqual(
    Object.keys(finishes).filter((k) => !found.has(k)),
    [],
  );
  assert.equal(
    new Set(Object.values(finishes).map((f) => f.name)).size,
    found.size,
  );
});
test("no finisher for dodges, revivals or environmental damage", () => {
  const h: Hit = {
    from: 0,
    to: 1,
    time: 1,
    launch: 0.5,
    x: 0,
    z: 0,
    fatal: true,
  };
  for (const overrides of [
    { evade: true },
    { revived: true },
    { fatal: false },
    { technique: "environment" as const },
    { from: 1 },
  ]) {
    assert.equal(
      chooseFinish(13, 14, { ...h, ...overrides }, 2223, 0, 0),
      undefined,
    );
  }
});
test("paired anticipation, contact, release and recovery reconstruct on a direct seek", () => {
  for (const [k, b] of [
    [13, 14],
    [14, 2],
    [17, 27],
    [5, 11],
    [10, 4],
    [77, 84],
  ]) {
    const { sheet, replay } = duel(k, b);
    const a = sheet.executions[0];
    const pose = (i: number, t: number) => {
      const f = finishAt(sheet, i, t);
      assert.ok(f);
      const data = new Float32Array(12);
      writeFinish(f, data, 0);
      assert(data.every(Number.isFinite));
      const motion = finishMotion(f);
      assert(Object.values(motion).every(Number.isFinite));
      return [data, motion];
    };
    const prep = pose(a.hit.from, a.release - 0.17);
    const strike = pose(a.hit.from, a.release);
    const caught = pose(a.hit.to, a.contact - 0.05);
    assert.notDeepEqual(prep, strike);
    assert.notDeepEqual(caught, strike);
    assert.notDeepEqual(strike, pose(a.hit.from, a.release + 0.25));
    assert.deepEqual(caught, pose(a.hit.to, a.contact - 0.05));
    assert.equal(finishAt(sheet, a.hit.to, a.contact + 0.2), undefined);
    assert.equal(replay.kills[a.hit.from], 1);
  }
});
test("launch, downward slam and blade separation drive different stable joint trajectories", () => {
  function solve(id: "sky" | "pound" | "crescent") {
    return tumble(
      1.85,
      3,
      0,
      () => 0.38,
      { height: 0, x: 0, y: 0, z: 0 },
      releasePhysics(id, 0, 1),
    );
  }
  const up = solve("sky"),
    down = solve("pound"),
    edge = solve("crescent");
  assert(up[poseSize * 10 + 5] > down[poseSize * 10 + 5] + 0.6);
  assert.equal(edge[11], 1);
  assert.equal(down[11], 0);
  for (const rag of [up, down, edge]) {
    assert.ok(rag.every(Number.isFinite));
    for (let i = 1; i < rag.length; i += 4) assert(rag[i] >= 0);
  }
});
test("crowded combat keeps exactly one credited finisher per directly killed unit", () => {
  const units = formation([side(13, 36), side(14, 36)]);
  const r = simulate(units, 2223);
  const s = score(r, units);
  assert(s.executions.length >= 36);
  assert.equal(
    s.executions.length,
    r.hits.filter(
      (h) => h.fatal && h.technique !== "environment" && h.from !== h.to,
    ).length,
  );
  assert.equal(
    r.kills.reduce((x, y) => x + y, 0),
    r.deaths.filter(isFinite).length,
  );
  for (const row of s.finishing)
    for (const a of row) {
      assert(a.primary && !a.hit.technique);
      assert(a.release < r.deaths[a.hit.from]);
    }
});
