import test from "node:test";
import assert from "node:assert/strict";
import { types, formation, hz, simulate, stride } from "../src/battle.ts";
import { district, stage } from "../src/clash.ts";
import { fracture, last } from "../src/fracture.ts";
import { signature, trigger } from "../src/powers.ts";
import { profiles } from "../src/affinity.ts";
import { faction } from "../src/cast.ts";
const duel = (a: number, b: number) =>
  formation(
    [a, b].map((m) => types.map((_, i) => +(m === i))) as [number[], number[]],
  );
test("the full roster has separate signature timings and target responses", () => {
  const names = new Set();
  for (let k = 17; k < types.length; k++) {
    const s = signature(k)!;
    names.add(s.name);
    assert.equal(trigger(k, s.first - 1), undefined);
    assert.equal(trigger(k, s.first), s);
    assert.equal(trigger(k, s.first + s.every), s);
    for (const b of profiles)
      assert.ok(Object.values(s.resolve(b)).every(Number.isFinite));
  }
  assert.equal(names.size, 228);
  assert.ok(signature(45)!.resolve(profiles[46]).lift);
  assert.ok(!signature(45)!.resolve(profiles[50]).lift);
  assert.ok(signature(56)!.resolve(profiles[50]).dash);
  assert.ok(signature(56)!.resolve(profiles[0]).pull);
  assert.ok(!signature(41)!.resolve(profiles[57]).heal);
});
test("paired flight has vertical reach, an answering strike, wall contact and a reversal", () => {
  const units = duel(17, 27),
    r = simulate(units, 2223);
  assert.deepEqual(r, simulate(units, 2223));
  const e = r.exchanges[0],
    mid = (e.start + e.end) * 0.5;
  assert.equal(e.kind, "dive");
  const f = r.frames[Math.round(mid * hz)];
  assert.ok(f[9] > 4 && f[stride + 9] > 4);
  assert.ok(r.hits.some((h) => h.combo === "Midair hook" && h.damage! > 0));
  assert.ok(r.hits.some((h) => h.combo === "Sky strike" && h.damage! > 0));
  const reversal = simulate(duel(18, 67), 2223).exchanges.find(
    (e) => e.kind === "reversal",
  );
  assert.ok(reversal && !reversal.abort);
  const w = r.wrecks.find((w) => w.site === e.site)!;
  assert.ok(w.time > mid && w.time < e.end);
  assert.ok(
    r.hits.some((h) => h.combo === "Wall breaker" && h.applied === e.end),
  );
  const p = stage(e, mid);
  stage(e, e.end);
  assert.deepEqual(p, stage(e, mid));
});
test("a counter avoids the incoming hit then deals damage on a later tick", () => {
  const r = simulate(duel(13, 14), 2223),
    e = r.exchanges.find((e) => e.kind === "riposte")!;
  assert.ok(
    r.hits.some(
      (h) =>
        h.evade && h.damage === 0 && h.applied === e.start && h.to === e.from,
    ),
  );
  assert.ok(
    r.hits.some(
      (h) =>
        h.technique === "counter" &&
        h.damage! > 0 &&
        h.applied === e.end &&
        h.from === e.from,
    ),
  );
});
test("knockback, target collisions and building losses are replay events", () => {
  let collisions = 0,
    interrupts = 0;
  for (let seed = 2223; seed < 2229; seed++) {
    const units = formation(
      [1, 6].map((f) => types.map((_, k) => +(faction(k) === f))) as [
        number[],
        number[],
      ],
    );
    const sites = district(units, (k) => types[k].r);
    for (const s of sites)
      for (const u of units)
        assert.ok(Math.hypot(u.x - s.x, u.z - s.z) > types[u.kind].r + s.r);
    const r = simulate(units, seed);
    assert.equal(new Set(r.wrecks.map((w) => w.site)).size, r.wrecks.length);
    assert.equal(
      r.deaths.filter(isFinite).length,
      r.hits.filter((h) => h.fatal).length,
    );
    collisions += r.hits.filter(
      (h) => h.combo === "Body collision" && h.damage! > 0,
    ).length;
    interrupts += r.exchanges.filter((e) => e.abort).length;
    for (const e of r.exchanges)
      for (const f of r.exchanges)
        if (e !== f && [e.from, e.to].some((i) => i === f.from || i === f.to))
          assert.ok(
            (e.abort ?? e.end) <= f.start || (f.abort ?? f.end) <= e.start,
          );
  }
  assert.ok(collisions > 0 && interrupts > 0);
});
test("fracture clips return finite rotations and stay above the ground", () => {
  const w = simulate(duel(50, 37), 2223).wrecks[0];
  const blocks = Array.from({ length: 32 }, (_, i) => ({
    x: w.x + (i % 4) * 0.43,
    y: 0.25 + 0.48 * Math.floor(i / 4),
    z: w.z,
    w: 0.44,
    h: 0.47,
    d: 0.47,
    tilt: 0,
    yaw: 0,
    seed: i / 32,
    spin: Math.cos(i),
  }));
  const clips = fracture(blocks, w);
  assert.deepEqual(clips, fracture(blocks, w));
  for (const c of clips) {
    assert.equal(c.length, 7 * (last + 1));
    for (let n = 0; n < c.length; n += 7) {
      assert.ok(c[n + 1] > 0.2);
      assert.ok(Math.abs(Math.hypot(...c.slice(n + 3, n + 7)) - 1) < 0.00001);
    }
  }
});

import { drape } from "../src/cloth.ts";
import { bones, poseSize, tumble } from "../src/physics.ts";
test("cape motion lags a stop and samples identically after seeking", () => {
  const frames = Array.from({ length: 16 }, (_, i) => {
    const frame = new Float32Array(stride);
    frame[1] = Math.min(7, i) * 0.65;
    return frame;
  });
  const stop = drape(frames, 0, 9 / hz, 0, 0);
  assert.ok(stop[3] > 0.5 && stop[1] === 0);
  assert.deepEqual(drape(frames, 0, 15 / hz, 0, 0), [0, 0, 0, 0]);
  assert.deepEqual(drape(frames, 0, 9 / hz, 0, 0), stop);
});
test("falls carry momentum and preserve elbow and knee lengths after separation", () => {
  const data = tumble(1.9, 7, 0.2, () => 0.23, {
    height: 3,
    x: 2,
    y: -1,
    z: 3,
  });
  assert.equal(poseSize, 44);
  assert.ok(data[poseSize + 2] > data[2]);
  for (let i = 3; i < 7; i++) {
    const len = Math.hypot(...bones[i].map((v, j) => v - bones[i + 4][j]));
    for (let f = 0; f < data.length; f += poseSize) {
      const k = f + i * 4;
      assert.equal(data[k + 3], 1);
      const d = Math.hypot(
        ...[0, 1, 2].map((j) => data[k + j] - data[k + 16 + j]),
      );
      assert.ok(Math.abs(d - len) < 0.003);
    }
  }
});
