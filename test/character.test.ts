import { test } from "node:test";
import assert from "node:assert/strict";
import { formation, simulate, hz, types } from "../src/battle.ts";
import { beats, type Move } from "../src/clash.ts";
import { sampleFight } from "../src/choreography.ts";
import { injuries, record, width, wounds } from "../src/damage.ts";
import { score } from "../src/motion.ts";

function duel(a: number, b: number, seed = 2223) {
  const units = formation(
    [a, b].map((k) => types.map((_, i) => +(k === i))) as [number[], number[]],
  );
  return { r: simulate(units, seed), units };
}
test("each paired move has two distinct poses and hits on the authored frames", () => {
  const fixtures: [Move, number, number, number?][] = [
    ["rush", 17, 27],
    ["catch", 27, 17],
    ["check", 27, 17],
    ["rebound", 30, 17],
    ["sweep", 22, 27],
    ["flurry", 20, 18],
    ["crusher", 50, 37, 18],
  ];
  for (const [kind, a, b, seed] of fixtures) {
    const { r } = duel(a, b, seed);
    const e = r.exchanges.find((e) => e.kind === kind)!;
    assert.ok(e, kind);
    const pose = (i: number, time: number) => {
      const data = new Float32Array(12);
      sampleFight(e, time, i, data, 0);
      assert.ok(data.every(Number.isFinite));
      return data;
    };
    for (const beat of beats[kind]!) {
      const time = e.start + beat.tick / hz;
      const hit = r.hits.find(
        (h) => h.combo === beat.name && Math.abs(h.applied! - time) < 0.001,
      );
      assert.ok(hit && hit.damage! > 0, kind + " " + beat.name);
      assert.equal(hit.from, beat.reverse ? e.to : e.from);
      assert.equal(hit.to, beat.reverse ? e.from : e.to);
      const attacker = pose(hit.from, time);
      assert.equal(attacker[7], 1);
      assert.notDeepEqual(attacker, pose(hit.to, time));
      assert.notDeepEqual(attacker, pose(hit.from, time - 2 / hz));
      assert.deepEqual(attacker, pose(hit.from, time));
    }
    assert.ok(pose(e.from, e.end + 0.25).every((x) => x === 0));
  }
});
test("a fatal interruption cancels subsequent contacts and releases the pose", () => {
  const { r } = duel(30, 17);
  const e = r.exchanges.find((e) => e.kind === "check" && e.abort);
  assert.ok(e);
  assert.ok(
    !r.hits.some((h) => h.combo === "Rib counter" && h.applied! >= e.start),
  );
  const pose = new Float32Array(12);
  sampleFight(e, e.abort! + 0.001, e.from, pose, 0);
  assert.ok(pose.every((x) => !x));
});
test("contact injuries follow the actual target and are reversible across seeks", () => {
  const { r, units } = duel(27, 17);
  const rows = injuries(r, units);
  const contacts = score(r, units).events.filter(
    (e) => e.landed && e.hit.damage! > 0,
  );
  assert.equal(rows.flat().length, contacts.length);
  for (const [move, region] of [
    ["Jaw hook", 0],
    ["Rib counter", 1],
  ] as const) {
    const strike = contacts.find((e) => e.hit.combo === move)!;
    assert.equal(strike.region, region);
    const row = rows[strike.hit.to];
    const site = row.find(
      (q) => q.time === strike.contact && q.region === region,
    );
    assert.ok(site);
    const buf = new Float32Array(width * 4 + 2).fill(-1);
    const seek = (t: number) => {
      record(row, t, buf, 1);
      assert.equal(buf[0], -1);
      assert.equal(buf.at(-1), -1);
      return buf.slice(1, -1);
    };
    const after = seek(strike.contact + 0.05);
    assert.ok(after[4 * wounds + region] > 0);
    assert.ok(Math.abs(after[1] - site.y) < 1e-5);
    assert.ok(seek(0).every((x) => x === 0));
    assert.deepEqual(seek(strike.contact + 0.05), after);
    assert.ok(
      seek(r.duration)
        .slice(4 * wounds, 4 * wounds + 4)
        .every((x) => x >= 0 && x <= 1),
    );
  }
});
