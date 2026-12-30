import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { formation, simulate, types } from "../src/battle.ts";
import { stage, releaseAt } from "../src/clash.ts";
import { gripPoint, contacts, surface, type BodyPose } from "../src/contact.ts";
import { hero } from "../src/cast.ts";
import { stature, reachableRegion } from "../src/dimensions.ts";
import { score } from "../src/motion.ts";
import { sampleFight } from "../src/choreography.ts";
import { landingFloor } from "../src/ground.ts";
import { thrown } from "../src/throw.ts";
import { bones, tumble, poseSize } from "../src/physics.ts";
function duel(a: number, b: number) {
  const units = formation([a, b].map((k) => types.map((_, i) => +(k === i))));
  const r = simulate(units, 2223);
  return { units, r, sheet: score(r, units) };
}
// Forward-kinematics check, using the order of transforms in championRig.
function wrist(a: BodyPose, index: number) {
  const { root, k, data: d } = a;
  const side = Math.sign(d[index + 3]);
  const p = new T.Vector3().fromArray(d, index);
  const q = new T.Vector3().fromArray(d, index + 4);
  assert.ok(Math.abs(p.length() - 0.32) < 1e-5);
  assert.ok(Math.abs(q.length() - 0.357) < 1e-5);
  p.add(q).add(new T.Vector3(0.304 * hero(k)!.build * side, 0.51, d[88]));
  p.applyAxisAngle(new T.Vector3(0, 1, 0), -d[42]).applyAxisAngle(
    new T.Vector3(1, 0, 0),
    d[44],
  );
  p.y += 1;
  return p
    .multiplyScalar(stature(k) / 2)
    .applyQuaternion(root.quaternion)
    .add(root.position);
}
function pair(x: number, y: number, index: number) {
  const { units, r, sheet } = duel(x, y);
  const e = r.exchanges[index],
    length = e.end - e.start;
  const sample = (fraction: number) => {
    const time = e.start + length * fraction;
    const s = stage(e, time);
    const bodies: BodyPose[] = units.map(({ kind: k }, i) => {
      const root = new T.Object3D(),
        data = new Float32Array(108);
      const first = i === e.from;
      root.position.set(
        ...((first ? [s.ax, s.ay, s.az] : [s.bx, s.by, s.bz]) as [
          number,
          number,
          number,
        ]),
      );
      const yaw = Math.atan2(s.bx - s.ax, s.bz - s.az) + (first ? 0 : Math.PI);
      root.rotation.set(0, yaw, 0, "YXZ");
      if (!first) {
        const p = thrown(e, time, stature(k));
        root.rotation.set(p.pitch, yaw, p.roll, "YXZ");
        const pivot = new T.Vector3(0, p.centre * stature(k), 0);
        root.position.add(pivot).sub(pivot.applyQuaternion(root.quaternion));
        root.position.y -= p.dip * stature(k);
      }
      sampleFight(e, time, i, data, 36);
      return { i, k, root, data, floor: 0, flight: 0, pair: e, dead: false };
    });
    contacts(bodies, sheet, time, r);
    return [bodies[e.from], bodies[e.to]];
  };
  return { e, sample };
}
test("opposing sizes use reachable anatomy and keep both elbow chains during the wind-up", () => {
  assert.equal(reachableRegion(46, 57, 0), 3);
  assert.equal(reachableRegion(17, 57, 0), 0);
  assert.equal(reachableRegion(57, 85, 1), 0);
  for (const [a, b, n] of [
    [17, 66, 0],
    [46, 57, 1],
    [57, 85, 0],
    [57, 17, 0],
    [50, 85, 0],
  ]) {
    const { e, sample } = pair(a, b, n);
    const u = releaseAt(e.kind);
    const at = sample(0.77 * u)[0];
    for (const q of [0.51, 0.71, 0.82, 0.96, 1]) {
      const [carrier, victim] = sample(q * u);
      const { point, radius } = gripPoint(carrier, victim);
      assert.ok(carrier.data[55] * carrier.data[63] < -0.98);
      for (const index of [52, 60]) {
        const gap = wrist(carrier, index).distanceTo(point) - radius;
        assert.ok(
          gap < 0.063 * stature(carrier.k),
          [a, b, q, index, gap].join(" "),
        );
      }
    }
    const [released] = sample(u + (1 - u) * 0.36);
    assert.equal(released.data[63], 0);
    assert.deepEqual(sample(0.77 * u)[0].data, at.data);
  }
});
test("hurl uses a gravity arc and lands at the scheduled point", () => {
  const e = duel(17, 66).r.exchanges[0];
  assert.equal(e.kind, "hurl");
  const start = e.start + (e.end - e.start) * releaseAt(e.kind),
    dt = (e.end - start) / 4;
  const heights = [0, 1, 2, 3, 4].map((i) => stage(e, start + dt * i).by);
  assert.ok(Math.abs(heights[4]) < 1e-6);
  for (let i = 1; i < 4; i++)
    assert.ok(
      Math.abs(
        (heights[i - 1] - 2 * heights[i] + heights[i + 1]) / dt ** 2 + 9.81,
      ) < 1e-5,
    );
});
test("punch lands on the guard surface and the head reacts after impact", () => {
  const { r, sheet, units } = duel(17, 27);
  const s = sheet.events.find((q) => q.hit.combo === "Sky strike")!;
  assert.ok(s?.landed);
  const sample = (dt: number) => {
    const bodies = units.map(({ kind: k }, i) => {
      const root = new T.Object3D(),
        data = new Float32Array(108);
      root.position.z = i * 1.35;
      root.rotation.set(0, i * Math.PI, 0, "YXZ");
      return {
        root,
        k,
        i,
        data,
        dead: false,
        flight: 0,
        floor: 0,
        pair: r.exchanges[0],
      };
    });
    contacts(bodies, sheet, s.contact + dt, r);
    return [bodies[s.hit.from], bodies[s.hit.to]];
  };
  const [a, b] = sample(0);
  const site = surface(b, s.region, false);
  assert.ok(wrist(a, 52).distanceTo(site.point) < site.radius + 0.13);
  assert.ok(Math.abs(sample(0.06)[1].data[70]) > 0);
  assert.equal(sample(0.43)[1].data[70], 0);
});
test("a lethal throw starts horizontal and the same local momentum survives a change of bearing", () => {
  const { r } = duel(17, 66);
  const hit = r.hits.find((h) => h.fatal)!;
  assert.ok(hit.thrown);
  const data = r.ragdolls[hit.to]!;
  assert.ok(Math.abs(data[5] - data[1]) < 0.05);
  assert.ok(Math.abs(data[6] - data[2]) > 0.3);
  for (let off = 0; off < data.length; off += poseSize) {
    for (let j = 0; j < bones.length; j++)
      assert.ok(data[off + j * 4 + 1] >= 0);
  }
  const carry = { x: 1, y: 0, z: -4, height: 3 };
  const pose = { pitch: -1.5, roll: 0.16, dip: 0.3, centre: 0.53 };
  for (const angle of [-1, 1]) {
    const f = tumble(1.9, 0, angle, () => 0.5, carry, undefined, pose);
    assert.ok(f[poseSize] > f[0] && f[poseSize + 2] < f[2]);
  }
});
test("joints clear a growing crater rim as the pelvis slides out of the basin", () => {
  const terrain = landingFloor(
    [{ time: 1, x: 0, z: 0, r: 2.7 }],
    1,
    0,
    0,
    1.45,
    2,
  )!;
  assert.equal(terrain(0, 0, 0.5), 0);
  assert.ok(terrain(1, 0, 0.5) > 0.2);
  const data = tumble(
    2,
    1,
    0,
    () => 0.5,
    { height: 0, x: 4.5, y: -4, z: 1 },
    undefined,
    { centre: 0.53, roll: 0, dip: 0.39, pitch: -1.52 },
    terrain,
  );
  const off = data.length - poseSize;
  for (let j = 0; j < 11; j++) {
    const k = off + 4 * j;
    assert.ok(data[k + 1] >= terrain(data[k], data[k + 2], 2.1) + 0.038);
  }
});
