import test from "node:test";
import assert from "node:assert/strict";
import { formation, simulate, hz, stride, types } from "../src/battle.ts";
import { score } from "../src/motion.ts";
import { weaponState } from "../src/weaponState.ts";
import { beats, stage, footwork, type Move } from "../src/clash.ts";
import { sampleFight } from "../src/choreography.ts";
function duel(l: number, r: number) {
  const units = formation(
    [l, r].map((k) => types.map((_, i) => +(k === i))) as [number[], number[]],
  );
  const replay = simulate(units, 2223),
    sheet = score(replay, units);
  const read = (k: number, t: number) => {
    const i = units.findIndex((u) => u.kind === k),
      p = i * stride + 6;
    const data = new Float32Array(4);
    const label = weaponState(
      k,
      i,
      t,
      replay,
      sheet,
      replay.frames[Math.floor(t * hz)][p] / types[k].hp,
      data,
      0,
    );
    return { data, label };
  };
  return { units, replay, sheet, read };
}
test("blade contacts, counters and steps are synchronized with both poses", () => {
  const cases: [number, number, Move][] = [
    [77, 84, "bind"],
    [78, 86, "scissors"],
    [81, 79, "yield"],
    [85, 83, "vault"],
    [87, 37, "draw"],
    [79, 85, "wheel"],
  ];
  for (const [a, b, kind] of cases) {
    const { replay } = duel(a, b);
    const e = replay.exchanges.find((e) => e.kind === kind);
    assert.ok(e, kind);
    assert.ok(footwork(kind));
    for (const beat of beats[kind]!) {
      const t = e.start + beat.tick / hz;
      assert.ok(
        replay.hits.some(
          (h) =>
            h.combo === beat.name &&
            Math.abs(h.applied! - t) < 0.001 &&
            h.damage! > 0,
        ),
        kind + beat.name,
      );
      const p = stage(e, t),
        frame = replay.frames[Math.round(t * hz)];
      assert.ok(Math.abs(p.ax - frame[e.from * stride]) < 0.001);
      assert.ok(Math.abs(p.bz - frame[e.to * stride + 1]) < 0.001);
      const poses = [e.from, e.to].map((i) => {
        const pose = new Float32Array(12);
        sampleFight(e, t, i, pose, 0);
        assert.equal(pose[7], 1);
        return pose;
      });
      assert.notDeepEqual(...(poses as [Float32Array, Float32Array]));
    }
    assert.ok(new Set(replay.exchanges.map((e) => e.kind)).size >= 2);
  }
});
test("a blaster bolt can return once, while rockets and cables cannot bounce", () => {
  for (const [a, b] of [
    [77, 82],
    [85, 80],
  ]) {
    const { replay, sheet, read } = duel(a, b);
    const deflected = sheet.events.filter((e) => e.hit.event === "Deflected");
    const reflected = sheet.events.filter(
      (e) => e.hit.combo === "Returned bolt",
    );
    assert.ok(deflected.length > 0);
    assert.equal(reflected.length, deflected.length);
    assert.ok(
      deflected.every((e) => !e.landed && !e.hit.signature && !e.hit.damage),
    );
    assert.ok(
      reflected.some((e) => e.contact > e.release && e.hit.damage! > 0),
    );
    assert.ok(replay.hits.some((h) => h.signature && h.event !== "Deflected"));
    assert.equal(read(a, deflected[0].contact).label, "Deflecting");
  }
});
test("independent emitter, weapon draw and disabled wrist states rewind", () => {
  for (const [k, b] of [
    [83, 78],
    [79, 85],
    [87, 37],
  ]) {
    const { read } = duel(k, b);
    const opening = read(k, 0.04),
      mid = read(k, 5.5);
    assert.equal(opening.data[1], 0);
    assert.equal(mid.data[1], 1);
    assert.deepEqual(read(k, 0.04), opening);
  }
  const { read, replay } = duel(85, 83);
  const i = replay.frames.findIndex(
    (f) => f[stride + 6] < types[83].hp * 0.38 && f[stride + 6] > 0,
  );
  assert.ok(i > 0);
  assert.equal(read(83, (i + 0.1) / hz).label, "Three blades");
  assert.notEqual(read(83, 0.6).label, "Three blades");
});
