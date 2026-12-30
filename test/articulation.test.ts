import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { chain, articulate } from "../src/articulation.ts";
import {
  formation,
  types,
  simulate,
  hz,
  stride,
  type Hit,
} from "../src/battle.ts";
import { profiles } from "../src/affinity.ts";
import { width } from "../src/damage.ts";
import {
  finishes,
  signatures,
  personal,
  options,
  chooseFinish,
  finishDecks,
} from "../src/finish.ts";
import { finishAt, writeFinish } from "../src/finishPose.ts";
import { score } from "../src/motion.ts";
import { locomotion } from "../src/footwork.ts";

test("exclusive finish tracks differ in motion or ability, never just the title", () => {
  const owned = new Set<string>(),
    tracks = new Set<string>();
  for (const [k, p] of profiles.entries()) {
    const picks = personal(p.id);
    assert.equal(picks.length, 2);
    for (const id of picks) {
      assert.ok(!owned.has(id) && finishDecks[k].includes(id));
      const { name, ...motion } = finishes[id];
      assert.ok(motion.cue, name);
      assert(!tracks.has(JSON.stringify(motion)), name);
      owned.add(id);
      tracks.add(JSON.stringify(motion));
    }
    for (let enemy = 0; enemy < types.length; enemy++) {
      assert.ok(options(k, enemy, 0).length);
      assert.ok(options(k, enemy, 2).length);
    }
  }
  assert.equal(owned.size, types.length * 2);
  assert.equal(tracks.size, Object.keys(signatures).length);
});
test("named powers retain their element and filter out inappropriate opponents", () => {
  const hit: Hit = {
    from: 0,
    to: 1,
    launch: 0,
    time: 1,
    fatal: true,
    x: 0,
    z: 0,
    signature: "Freeze breath",
  };
  for (let s = 0; s < 32; s++) {
    assert.equal(finishes[chooseFinish(67, 7, hit, s, 0, 0)!].impact, "frost");
    assert.equal(
      finishes[chooseFinish(39, 7, { ...hit, signature: "Cyclone" }, s, 0, 0)!]
        .cue,
      "cyclone",
    );
  }
  assert(!options(41, 5, 0).some((id) => finishes[id].cue === "drain"));
  assert(!options(45, 9, 0).includes("magneto.0"));
  assert(options(45, 5, 0).includes("magneto.0"));
  assert(!options(14, 2, 3).some((id) => finishes[id].path === "behind"));
});
test("two-link solver preserves segment lengths and reaches in-range targets, even along the elbow pole", () => {
  const data = new Float32Array(8);
  for (const v of [
    new T.Vector3(0.31, 0.26, 0.17),
    new T.Vector3(0.6, 0, 0),
    new T.Vector3(1, 6, -3),
    new T.Vector3(-0.12, -0.26, 0.02),
  ]) {
    chain(data, 0, v, 0.32, 0.357, 1, 0, 0, 0.7);
    const first = new T.Vector3().fromArray(data),
      last = new T.Vector3().fromArray(data, 4);
    assert.ok(Math.abs(first.length() - 0.32) < 1e-6);
    assert.ok(Math.abs(last.length() - 0.357) < 1e-6);
    if (v.length() < 0.67) assert.ok(first.add(last).distanceTo(v) < 1e-6);
  }
});
const side = (k: number) => types.map((_, i) => Number(i === k));
test("body channels reconstruct when seeking, with a separate solution for each gripping arm", () => {
  const units = formation([side(19), side(4)]),
    replay = simulate(units, 2224),
    sheet = score(replay, units);
  const a = sheet.executions[0];
  assert.equal(a.hit.finish, "conquest.0");
  const root = new T.Object3D();
  function sample(t: number) {
    const row = new Float32Array(width * 4);
    const frame = replay.frames[Math.floor(t * hz)];
    root.position.set(frame[0], 0, frame[1]);
    root.rotation.y = frame[2];
    const f = finishAt(sheet, 0, t);
    if (f) writeFinish(f, row, 36);
    const posture = locomotion(
      replay,
      0,
      19,
      t,
      frame[3],
      frame[2],
      f?.w ?? 0,
      row,
      0,
    );
    articulate(
      root,
      19,
      f,
      t,
      replay,
      row,
      0,
      0,
      0,
      frame[8],
      frame[3],
      0,
      0,
      0,
      0,
    );
    assert(row.every(Number.isFinite));
    assert(Object.values(posture).every(Number.isFinite));
    return row;
  }
  const at = sample(a.contact);
  assert(at[55] * at[63] < -0.98);
  assert.notDeepEqual(at, sample(a.contact - 0.31));
  assert.deepEqual(at, sample(a.contact));
  assert.equal(replay.frames[0].length, units.length * stride);
});
test("a rapid second kill takes over from recovery at its own contact", () => {
  const units = formation([side(27), side(14)]),
    sheet = score(simulate(units, 2234), units);
  const a = sheet.executions[0],
    b = { ...a, release: a.release + 0.24, contact: a.contact + 0.24 };
  sheet.finishing[0] = [a, b];
  assert.equal(finishAt(sheet, 0, a.release)?.a, a);
  assert.equal(finishAt(sheet, 0, b.release)?.a, b);
});
