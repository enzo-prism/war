import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { nearest, separate, shell, type Capsule } from "../src/spacing.ts";
import { formation, simulate, types } from "../src/battle.ts";
import { skeletons, type State } from "../src/poses.ts";
import { player } from "../src/continuity.ts";
import { sweepEdge, weapons } from "../src/deflect.ts";
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const line = (a: T.Vector3, b: T.Vector3): Capsule => ({
  a,
  b,
  r: 0.04,
  part: "plate",
});
const row = (k: number, n = 1) => types.map((_, j) => (k === j ? n : 0));
test("finite capsule distances include tips, crossing shafts and zero-length caps", () => {
  const n = v(),
    p = line(v(-2), v(2));
  assert.equal(nearest(p, line(v(0, -2), v(0, 2)), n), 0.5);
  assert.equal(n.length(), 0);
  nearest(p, line(v(3), v(4)), n);
  assert.equal(n.length(), 1);
  nearest(p, line(v(-1, 1), v(1, 1)), n);
  assert.equal(n.length(), 1);
  nearest(line(v(), v()), line(v(0, 0, 1), v(0, 0, 1)), n);
  assert.equal(n.length(), 1);
});
test("a sword crossing a guard between two clear samples deflects without changing length", () => {
  const [a, b] = skeletons(formation([row(0), row(1)]));
  a.gear = { x: -0.2, y: 1.25, z: 0.28, pitch: Math.PI / 2, yaw: 0, roll: 0 };
  const [edge] = weapons(shell(a)),
    guard = shell(b),
    l = edge.a.distanceTo(edge.b);
  const middle = edge.a.clone().lerp(edge.b, 0.69).add(v(-0.26));
  guard.parts = [
    line(middle.clone().add(v(0, -0.3)), middle.clone().add(v(0, 0.3))),
  ];
  const prior = edge.b.clone();
  sweepEdge(
    edge,
    [edge.a.clone().add(v(-0.52)), edge.b.clone().add(v(-0.52))],
    guard,
    v(),
  );
  assert.ok(edge.b.x < prior.x - 0.025);
  assert.ok(Math.abs(l - edge.a.distanceTo(edge.b)) < 1e-6);
});
test("a giant's shins give a small grounded fighter room, without forcing separation overhead", () => {
  const b = skeletons(formation([row(94), row(57)])),
    [a, giant] = b;
  a.root.position.set(0.61, 0, 0.16);
  giant.root.position.set(0, 0, 0);
  const old = a.root.position.clone();
  separate(b);
  assert.ok(a.root.position.distanceTo(old) > 0.05);
  assert.ok(giant.root.position.length() < 0.015);
  a.root.position.y = 9;
  const high = a.root.position.clone();
  separate(b);
  assert.deepEqual(a.root.position, high);
});
test("a crowded weapon clash gives the same solved grips and poses after distant seeks", () => {
  const team = types.map((_, k) =>
    [0, 1, 13, 14, 57, 77, 78, 85, 95, 94].includes(k) ? 3 : 0,
  );
  const u = formation([team, team]),
    r = simulate(u, 2223),
    b = skeletons(u),
    s: State[] = [],
    play = player(u);
  const at = (t: number) => {
    play(b, s, t, r);
    return b.map((a, i) => [
      ...a.root.matrix.elements,
      ...a.data,
      ...Object.values(s[i].grip),
    ]);
  };
  const before = at(3.71);
  assert.ok(before.flat().every(Number.isFinite));
  at(7.18);
  at(0.77);
  at(3.49);
  assert.deepEqual(at(3.71), before);
});
