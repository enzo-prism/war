import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { formation, simulate, types, hz, stride } from "../src/battle.ts";
import { player, trackingPoint } from "../src/continuity.ts";
import { skeletons, type State } from "../src/poses.ts";
import { stature } from "../src/dimensions.ts";
import { hero } from "../src/cast.ts";
import { separate } from "../src/spacing.ts";

function scene(red: number[], blue: number[]) {
  const units = formation(
    [red, blue].map((side) =>
      types.map((_, j) => side.filter((k) => k === j).length),
    ),
  );
  const r = simulate(units, 2223),
    b = skeletons(units),
    s: State[] = [],
    play = player(units);
  const at = (t: number) => play(b, s, t, r);
  return { r, b, s, play, at };
}
const centre = (a: ReturnType<typeof skeletons>[number]) =>
  new T.Vector3(0, 0.53 * stature(a.k), 0).applyMatrix4(a.root.matrix);

test("the attack into a high grip keeps the torso aloft and carries release momentum", () => {
  const { r, b, at } = scene([17], [57]);
  const e = r.exchanges.find((e) => e.kind === "hurl")!;
  const a = b[e.from];
  let previous: T.Vector3 | undefined, velocity: T.Vector3 | undefined;
  for (let j = -18; j < 104; j++) {
    at(e.start + j / 120);
    const p = centre(a);
    if (previous) {
      const v = p.clone().sub(previous);
      assert.ok(v.length() < 0.32);
      if (velocity) assert.ok(v.clone().sub(velocity).length() < 0.083);
      velocity = v;
    }
    if (Math.abs(j) < 4) assert.ok(p.y > 4);
    previous = p;
  }
});
test("ground support pins the boot while the pelvis travels and releases on the next step", () => {
  const { b, at } = scene([0], [13]);
  const a = b[0],
    p = new T.Vector3();
  const ankle = (t: number) => {
    at(t);
    const d = a.data;
    assert.ok(d[75] > 0.99);
    return new T.Vector3(-0.109, 0.943, 0)
      .add(p.fromArray(d, 72))
      .add(p.fromArray(d, 76))
      .multiplyScalar(stature(0) / 2)
      .applyMatrix4(a.root.matrix);
  };
  const x = ankle(0.3),
    start = centre(a),
    y = ankle(0.38);
  assert.ok(start.distanceTo(centre(a)) > 0.1);
  assert.ok(x.distanceTo(y) < 0.012);
  assert.ok(ankle(0.68).y > y.y + 0.045);
});
test("the separation solve makes space for the torso, yields by size, and permits a flyover", () => {
  const { b } = scene([17], [57]);
  const [small, tall] = b;
  for (const a of b) {
    a.root.position.set(0, -0.69 * stature(a.k), 0);
    a.root.updateMatrix();
  }
  tall.root.position.x = 0.18;
  separate(b);
  assert.ok(small.root.position.x < 0 && tall.root.position.x > 0.18);
  assert.ok(-small.root.position.x > tall.root.position.x - 0.18);
  small.root.position.set(0, 12, 0);
  separate(b);
  assert.equal(small.root.position.x, 0);
});
test("replaying, rewinding and sampling a blade trail give identical world transforms and rig rows", () => {
  const { r, b, s, at, play } = scene(
    [0, 17, 46, 87, 77, 50],
    [13, 27, 57, 88, 78, 85],
  );
  const snapshot = (t: number) => {
    at(t);
    return b.map((a, i) => [
      ...a.root.matrix.elements,
      ...a.data,
      s[i].attack,
      s[i].walk,
      ...s[i].paired,
    ]);
  };
  const sample = Math.min(r.duration * 0.6, 4.38);
  const reference = snapshot(sample);
  const i = b.find((a) => a.k === 0)!.i;
  const root = new T.Object3D();
  const grip = play.weapon(root, i, sample, r);
  if (!s[i].dead) {
    assert.deepEqual(root.matrix.elements, b[i].root.matrix.elements);
    assert.deepEqual(grip, s[i].grip);
  }
  for (const t of [
    0,
    r.duration,
    0.011,
    sample + 0.28,
    1.77,
    0.86,
    sample - 0.004,
  ]) {
    assert.ok(snapshot(t).every((row) => row.every(Number.isFinite)));
  }
  assert.deepEqual(snapshot(sample), reference);
});
test("a thrown body retains its live orientation in the ragdoll frame at the exact death tick", () => {
  const { r, b, at } = scene([17], [66]);
  const h = r.hits.find((h) => h.fatal && h.thrown)!;
  const t = r.deaths[h.to],
    a = b[h.to];
  at(t - 0.0001);
  const prior = centre(a),
    priorRotation = a.root.quaternion.clone();
  at(t);
  const q = new T.Quaternion().fromArray(a.data, 108);
  const p = new T.Vector3(0, 0.53, 0)
    .applyQuaternion(q)
    .add(new T.Vector3().fromArray(a.data, 112))
    .multiplyScalar(stature(a.k))
    .applyMatrix4(a.root.matrix);
  assert.ok(p.distanceTo(prior) < 0.02);
  assert.ok(
    a.root.quaternion.clone().multiply(q).normalize().angleTo(priorRotation) <
      0.008,
  );
  assert.equal(a.root.position.x, r.frames[Math.round(t * hz)][h.to * stride]);
});
test("switching sides never blends one arm into the opposite socket or changes bone lengths", () => {
  const { r, b, at } = scene([17], [27]);
  for (let j = 0; j < r.duration * 55; j++) {
    at(j / 55);
    for (const a of b) {
      assert.ok(hero(a.k));
      const d = a.data;
      assert.ok(d[55] <= 0 && d[63] >= 0);
      for (const k of [52, 60, 72, 80])
        if (Math.abs(d[k + 3]) > 0.01) {
          const bone = (j: number) => Math.hypot(d[j], d[j + 1], d[j + 2]);
          assert.ok(Math.abs(bone(k) - (k < 72 ? 0.32 : 0.428)) < 1e-5);
          assert.ok(Math.abs(bone(k + 4) - (k < 72 ? 0.357 : 0.439)) < 1e-5);
        }
    }
  }
});

test("follow camera stays on the thrown fighter from the last live pose through the fall and rewind", () => {
  const { r, b, s, at } = scene([17], [66]);
  const i = r.hits.find((h) => h.fatal && h.thrown)!.to;
  const t = r.deaths[i];
  const point = (dt: number, head: boolean) => {
    at(t + dt);
    return trackingPoint(b[i], s[i], head);
  };
  for (const head of [false, true]) {
    const before = point(-0.0001, head);
    const impact = point(0, head);
    assert.ok(before.distanceTo(impact) < 0.025);
    const settled = point(2.25, head);
    assert.ok(settled.distanceTo(impact) > 0.25);
    assert.ok(settled.y < b[i].root.position.y + 0.75 * stature(b[i].k));
    assert.deepEqual(point(0, head), impact);
    assert.deepEqual(point(2.25, head), settled);
  }
});
