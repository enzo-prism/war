import test from "node:test";
import assert from "node:assert/strict";
import { formation, simulate, types, sum, stride, hz } from "../src/battle.ts";
test("mirrored formations preserve all quantities", () => {
  const army = [16, 10, 8, 4, 2],
    n = sum(army),
    units = formation([army, army]);
  assert.equal(units.length, 2 * n);
  for (let i = 0; i < n; i++) {
    assert.equal(units[i].x, -units[i + n].x);
    assert.equal(units[i].z, units[i + n].z);
  }
});
test("replay is deterministic and extends beyond the last casualty", () => {
  const u = formation([
    [3, 1, 0, 1, 0],
    [0, 1, 2, 1, 1],
  ]);
  const r = simulate(u, 42);
  assert.deepEqual(r, simulate(u, 42));
  assert.equal(r.frames.length, Math.round(r.duration * hz) + 1);
  assert.ok(r.deaths.filter(isFinite).every((t) => t < r.duration - 1));
  assert.ok(r.hits.some((h) => u[h.from].kind === 2));
});
test("full armies resolve for all unit types and mixed forces", () => {
  for (let i = 0; i <= types.length; i++) {
    const army = Array.from({ length: types.length }, (_, j) =>
      i === types.length
        ? Math.floor(100 / types.length) + Number(j < 100 % types.length)
        : i === j
          ? 100
          : 0,
    );
    const units = formation([army, army]),
      r = simulate(units, 123);
    console.log(
      i,
      r.duration,
      (r.frames.length * units.length * stride * 4) / 1e6,
      "MB",
    );
    assert.ok(r.duration < 180);
    assert.ok(
      [0, 1].some((s) =>
        units.every((u, j) => u.side !== s || isFinite(r.deaths[j])),
      ),
    );
    assert.ok(r.frames.every((f) => f.every(isFinite)));
  }
});
test("every matchup enters combat and resolves", () => {
  for (let a = 0; a < types.length; a++)
    for (let b = 0; b < types.length; b++) {
      const unit = (k: number) =>
        Array.from({ length: types.length }, (_, j) => Number(k === j));
      const r = simulate(formation([unit(a), unit(b)]), 345);
      assert.ok(r.deaths.some(isFinite), a + " vs " + b);
    }
});
test("replays account for every fatal hit and settle ragdolls above the ground", () => {
  const army = [6, 2, 3, 1, 1, 2, 2, 1, 1, 3, 1, 1, 1, 1, 1, 2, 1];
  const r = simulate(formation([army, army]), 4484);
  assert.equal(sum(r.kills), r.deaths.filter(Number.isFinite).length);
  assert.ok(r.ragdolls.some(Boolean));
  for (const rag of r.ragdolls)
    if (rag) {
      assert.ok(rag.every(Number.isFinite));
      for (let i = 1; i < rag.length; i += 4) assert.ok(rag[i] >= 0);
    }
});
test("tracking health and kills can be reconstructed at any playhead", () => {
  const army = [4, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1];
  const units = formation([army, army]),
    r = simulate(units, 12);
  for (let i = 0; i < units.length; i++) {
    const last = r.frames.at(-1)!;
    assert.equal(last[i * stride + 7], r.kills[i]);
    assert.equal(last[i * stride + 6] === 0, Number.isFinite(r.deaths[i]));
    for (let j = 1; j < r.frames.length; j++) {
      assert.ok(r.frames[j][i * stride + 6] <= r.frames[j - 1][i * stride + 6]);
      assert.ok(r.frames[j][i * stride + 7] >= r.frames[j - 1][i * stride + 7]);
    }
  }
});
