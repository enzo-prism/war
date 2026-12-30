import assert from "node:assert/strict";
import { test } from "node:test";
import { type Replay, stride, hz } from "../src/battle.ts";
import { disturbance, grid, pressure, span } from "../src/disturbance.ts";
import { fallbackWeather, volumeTexture } from "../src/weather.ts";
const data = () => new Uint8Array(grid * grid * 4);
function walking(): Replay {
  const frames = Array.from({ length: 96 }, (_, n) => {
    const f = new Float32Array(stride);
    f[0] = n * 0.11;
    f[3] = n * 0.11;
    f[6] = 100;
    return f;
  });
  return { frames, dents: [], wrecks: [] } as unknown as Replay;
}
function sample(buf: Uint8Array, x = 0, z = 0) {
  return buf[
    4 *
      (Math.round(grid * (0.5 + x / span)) +
        grid * Math.round(grid * (0.5 + z / span)))
  ];
}
test("ground pressure tracks actual footsteps and decays identically on hard seeks", () => {
  const r = walking(),
    a = data(),
    b = data();
  pressure(a, r, 23);
  assert.ok(sample(a, 2.53) > 82);
  pressure(b, r, 90);
  assert.equal(sample(b, 2.53), 0);
  pressure(b, r, 23);
  assert.deepEqual(a, b);
  const map = disturbance();
  map.update(23.1 / hz, r);
  const upload = map.texture.version;
  map.update(23.8 / hz, r);
  assert.equal(map.texture.version, upload);
  map.update(0, undefined);
  assert.ok(map.texture.image.data!.every((v) => v === 0));
  map.texture.dispose();
});
test("flying and fallen units leave no tracks and crater pressure begins at impact", () => {
  const r = walking(),
    buf = data();
  for (const f of r.frames) f[9] = 2;
  pressure(buf, r, 30);
  assert.ok(!buf.some(Boolean));
  for (const f of r.frames) {
    f[9] = 0;
    f[6] = 0;
  }
  r.dents.push({ x: 0, z: 0, r: 2.6, time: 2 });
  pressure(buf, r, 29);
  assert.ok(!buf.some(Boolean));
  pressure(buf, r, 30);
  assert.equal(sample(buf), 255);
  assert.ok(sample(buf, 2) > 0);
  pressure(buf, r, 92);
  assert.ok(sample(buf) < 64);
});
test("pressure outside the simulation square never wraps onto opposite edges", () => {
  const r = walking(),
    buf = data();
  for (const f of r.frames) {
    f[0] = 24;
    f[1] = 24;
  }
  pressure(buf, r, 14);
  assert.ok(!buf.some(Boolean));
});
test("the non-WebGPU volumetric field is deterministic and has usable density variation", () => {
  const a = fallbackWeather();
  assert.deepEqual(a, fallbackWeather());
  assert.equal(a.length, 4 * 32 ** 3);
  const density = a.filter((_, i) => i % 4 === 0);
  assert.ok(Math.max(...density) - Math.min(...density) > 145);
  const tex = volumeTexture(a);
  assert.equal(tex.image.depth, 32);
  assert.equal(tex.image.width, 32);
  tex.dispose();
});
