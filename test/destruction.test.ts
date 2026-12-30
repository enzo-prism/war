import assert from "node:assert/strict";
import test from "node:test";
import { PlaneGeometry, Float32BufferAttribute } from "three";
import { formation, types, simulate } from "../src/battle.ts";
import { destruction } from "../src/destruction.ts";
import { ground, excavate } from "../src/ground.ts";
import { score } from "../src/motion.ts";
const units = formation(
  [17, 27].map((m) => types.map((_, i) => +(i === m))) as [number[], number[]],
);
const r = simulate(units, 2223);
test("an impact can set off secondary explosions, uproot trees and scatter rocks", () => {
  const events = r.failures;
  for (const kind of ["tree", "rock", "fuel"])
    assert.ok(events.some((e) => e.kind === kind));
  assert.equal(events.length, new Set(events.map((e) => e.index)).size);
  assert.ok(events.some((e) => e.depth >= 2));
  assert.ok(events.every((e) => e.depth <= 5));
  const hits = score(r, units).events.filter(
    (e) => e.hit.technique === "environment",
  );
  assert.ok(hits.some((e) => e.landed && e.hit.damage! > 0));
  assert.ok(hits.every((e) => !e.primary));
  assert.ok(
    r.deaths.filter(isFinite).length === r.kills.reduce((a, b) => a + b, 0),
  );
});
test("a blast travels, each object breaks once and there is no same-tick recursion", () => {
  const state = destruction(
    [0, 2, 4].map((x) => ({ kind: "fuel", x, z: 0, h: 1, r: 0.48, angle: 0 })),
    [],
    [],
  );
  state.shock(0, 0, 0.47, 0.35, 0, 0);
  const observed: number[] = [];
  for (let t = 0; t < 2; t += 1 / 15) {
    state.advance(t, (s) => {
      observed.push(t);
      state.shock(s.x, s.z, 0, 2.14, t, s.from, s.depth);
    });
  }
  assert.equal(observed.length, 3);
  assert.ok(
    observed[0] > 0 && observed[1] > observed[0] && observed[2] > observed[1],
  );
});
test("crater mesh height matches ground sampling across rewinds and setup", () => {
  const g = new PlaneGeometry(12, 12, 60, 60).rotateX(-Math.PI / 2),
    p = g.attributes.position;
  g.setAttribute(
    "color",
    new Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3),
  );
  const deform = excavate(g),
    replay = { ...r, dents: [{ time: 2, x: 0, z: 0, r: 2.5 }] };
  const mid = Math.floor(p.count / 2);
  for (const t of [0, 2.12, 4, 0, 4, 2.05]) {
    deform(replay, t, 1);
    assert.ok(Math.abs(p.getY(mid) - ground(replay, t, 0, 0)) < 1e-5);
    if (t > 2.17) {
      assert.ok(p.getY(mid) < -0.3);
      assert.ok(p.getY(mid + 9) > 0.05);
    }
  }
  deform(undefined, 0, 1);
  assert.ok(Math.abs(p.getY(mid)) < 1e-5);
  assert.ok(g.attributes.normal.array.every(isFinite));
  g.dispose();
});

test("separated craters upload only the rows containing changed vertices and normals", () => {
  const g = new PlaneGeometry(16, 16, 80, 80).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  g.setAttribute(
    "color",
    new Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3),
  );
  const layers = [p, g.attributes.color, g.attributes.normal];
  const original = layers.map((a) => a.array.slice());
  excavate(g)(
    { ...r, dents: [-6, 6].map((z) => ({ x: 2, z, r: 1.1, time: 0 })) },
    1,
    1,
  );
  for (const [j, attr] of layers.entries()) {
    const sent = new Uint8Array(attr.array.length);
    for (const { start, count } of attr.updateRanges)
      sent.fill(1, start, start + count);
    const size = sent.reduce((n, v) => n + v, 0);
    assert.ok(size > 0 && size < sent.length * 0.12);
    attr.array.forEach((v, i) => {
      if (v !== original[j][i]) assert.ok(sent[i]);
    });
  }
  g.dispose();
});
