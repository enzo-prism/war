import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  formation,
  types,
  hz,
  simulate,
  stride,
  type Armies,
} from "../src/battle.ts";
import { beats, stage, type Move, type Exchange } from "../src/clash.ts";
import { balance, combination, grounds } from "../src/sequence.ts";
import { sampleFight } from "../src/choreography.ts";
import { faction } from "../src/cast.ts";
import { score, type Strike } from "../src/motion.ts";
import { reach } from "../src/reach.ts";
import { width } from "../src/damage.ts";

const match = (a: number[], b: number[]) => {
  const units = formation(
    [a, b].map((row) => types.map((_, i) => +row.includes(i))) as Armies,
  );
  const replay = simulate(units, 2223);
  return { units, replay, sheet: score(replay, units) };
};
const participants = (e: Exchange) =>
  e.partner ? [e.from, e.to, e.partner.i] : [e.from, e.to];
function pose(e: Exchange, i: number, t: number) {
  const values = new Float32Array(12);
  sampleFight(e, t, i, values, 0);
  return values;
}

test("all twelve additional exchanges connect on their own ticks with the correct participant", () => {
  const cases: [number[], number[], Move[]][] = [
    [[17, 27], [67, 76], ["relay"]],
    [
      [37, 51],
      [77, 88],
      ["pincer", "rescue"],
    ],
    [[51], [37], ["flip", "rake"]],
    [[70], [43], ["blitz"]],
    [[43], [51], ["blink"]],
    [[19], [36], ["bridge"]],
    [[69], [76], ["comet"]],
    [[4], [8], ["tackle"]],
    [[0], [15], ["reap", "clinch"]],
  ];
  for (const [a, b, moves] of cases) {
    const { units, replay, sheet } = match(a, b);
    for (const kind of moves) {
      const e = replay.exchanges.find((e) => e.kind === kind && !e.abort)!;
      assert.ok(e, kind);
      assert.ok(combination(kind));
      for (const i of participants(e)) assert.ok(sheet.pairs[i].includes(e));
      for (const beat of beats[kind]!) {
        const time = e.start + beat.tick / hz;
        const from = beat.helper ? e.partner!.i : beat.reverse ? e.to : e.from;
        const to = beat.reverse ? e.from : e.to;
        const h = replay.hits.find(
          (h) => h.combo === beat.name && Math.abs(h.applied! - time) < 1e-5,
        );
        assert.ok(h && h.damage! > 0, beat.name);
        assert.equal(h.from, from);
        assert.equal(h.to, to);
        assert.notEqual(units[from].side, units[to].side);
        const attacker = pose(e, from, time);
        assert.equal(attacker[7], 1);
        assert.notDeepEqual(attacker, pose(e, to, time));
        assert.ok(attacker.every(Number.isFinite));
        for (const i of participants(e)) {
          const pose = balance(e, beat.tick, i);
          assert.ok(Object.values(pose).every(Number.isFinite));
        }
        const p = stage(e, time);
        stage(e, e.end);
        assert.deepEqual(stage(e, time), p);
        assert.deepEqual(pose(e, from, time), attacker);
        if (e.partner && "cx" in p) {
          const f = replay.frames[Math.round(time * hz)],
            j = e.partner.i * stride;
          assert.ok(
            Math.hypot(p.cx - f[j], p.cz - f[j + 1], p.cy - f[j + 9]) < 0.001,
          );
        }
      }
      const landing = replay.hits.some(
        (h) =>
          h.from === e.from &&
          h.to === e.to &&
          h.applied === e.end &&
          h.technique === "landing",
      );
      assert.equal(landing, grounds(kind), kind);
    }
  }
});

test("rescue gives the trapped fighter a real counter, without a phantom finishing hit", () => {
  const { replay, units } = match([37, 51], [77, 88]);
  const e = replay.exchanges.find((e) => e.kind === "rescue")!;
  assert.equal(units[e.partner!.i].side, units[e.to].side);
  const hits = replay.hits.filter(
    (h) =>
      h.time > e.start &&
      h.time <= e.end &&
      participants(e).includes(h.from) &&
      h.technique === "strike",
  );
  assert.deepEqual(
    hits.map((h) => h.from),
    [e.from, e.partner!.i, e.to],
  );
  assert.ok(
    !replay.hits.some(
      (h) => h.time === e.end && h.from === e.from && h.to === e.to,
    ),
  );
});

test("a fighter can occupy only one role at a time and aborted assists release all tracks", () => {
  const group = (n: number) =>
    types.map((_, k) => k).filter((k) => faction(k) === n);
  const { replay, sheet } = match(group(1), group(6));
  for (const row of sheet.pairs)
    for (let i = 1; i < row.length; i++)
      assert.ok((row[i - 1].abort ?? row[i - 1].end) <= row[i].start);
  const e = replay.exchanges.find(
    (e) => e.partner && e.abort && e.abort < e.end - 0.55,
  )!;
  assert.ok(e);
  for (const i of participants(e))
    assert.ok(pose(e, i, e.abort!).every((v) => v === 0));
  for (const beat of beats[e.kind]!) {
    const t = e.start + beat.tick / hz;
    if (t <= e.abort!) continue;
    assert.ok(
      !replay.hits.some(
        (h) =>
          participants(e).includes(h.from) &&
          h.combo === beat.name &&
          Math.abs(h.time - t) < 1e-5,
      ),
    );
  }
});
test("the wrist solve preserves both bone lengths and backs off outside physical reach", () => {
  const buf = new Float32Array(width * 4);
  buf[43] = 1;
  const root = new T.Object3D();
  const hit = {
    landed: true,
    contact: 2,
    x: 0.32,
    y: 1.58,
    z: 0.57,
    hit: { technique: "strike", combo: "Air return" },
  } as Strike;
  reach(root, 2, 1, hit, 2, buf, 0);
  assert.ok(buf[55] > 0.99);
  assert.ok(Math.abs(Math.hypot(...buf.slice(52, 55)) - 0.32) < 1e-6);
  assert.ok(Math.abs(Math.hypot(...buf.slice(56, 59)) - 0.36) < 1e-6);
  buf.fill(0, 52);
  reach(root, 2, 1, { ...hit, z: 4 }, 2, buf, 0);
  assert.ok(!buf.slice(52).some(Boolean));
});
