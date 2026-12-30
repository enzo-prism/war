import * as T from "three";
import { hero } from "./cast.ts";
import { stature } from "./dimensions.ts";
import { surface, type BodyPose } from "./contact.ts";
import { humanoid } from "./physics.ts";
import { types } from "./battle.ts";
import { ease } from "./motion.ts";

type Site = { point: T.Vector3; radius: number };
type Volume = {
  body: BodyPose;
  min: number;
  max: number;
  sites: Site[];
  mobility: number;
};
// Overlapping spheres along the posed spine, with a smaller head. Arms
// are intentionally outside the envelope so a clinch can close fully.
function volume(body: BodyPose): Volume {
  const { k, root } = body,
    h = stature(k),
    b = hero(k)?.build ?? 1;
  let sites: Site[];
  if (humanoid(k)) {
    const chest = surface(body, 1, true);
    chest.radius = h * b * 0.113;
    const hips = {
      point: new T.Vector3(0, 0.463 * h, 0)
        .applyQuaternion(root.quaternion)
        .add(root.position),
      radius: h * b * 0.1,
    };
    const head = surface(body, 0, false);
    head.radius = Math.min(0.105 * h, head.radius);
    sites = [hips, chest, head];
  } else {
    const core = surface(body, 1, false);
    core.radius = types[k].r * 0.72;
    sites = [core];
  }
  let min = Infinity,
    max = -Infinity;
  for (const s of sites) {
    min = Math.min(min, s.point.x - s.radius);
    max = Math.max(max, s.point.x + s.radius);
  }
  return { body, min, max, sites, mobility: 1 / Math.max(1, h * b) ** 1.7 };
}
function push(a: Volume, x: number, z: number) {
  for (const site of a.sites) {
    site.point.x += x;
    site.point.z += z;
  }
  a.body.root.position.x += x;
  a.body.root.position.z += z;
  a.body.root.updateMatrix();
}

// Sweep and prune in X. Resolve only the deepest overlap for each pair
// in a pass so adjacent torso proxies cannot add three impulses.
export function separate(bodies: BodyPose[], strength = 1) {
  const list: Volume[] = [];
  for (const a of bodies) if (!a.dead) list.push(volume(a));
  list.sort((a, b) => a.min - b.min || a.body.i - b.body.i);
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    for (let j = i + 1; j < list.length && list[j].min < a.max; j++) {
      const b = list[j];
      let x = 0,
        z = 0,
        depth = 0;
      for (const p of a.sites)
        for (const q of b.sites) {
          const dx = p.point.x - q.point.x,
            dz = p.point.z - q.point.z;
          const r = p.radius + q.radius,
            y = Math.abs(p.point.y - q.point.y);
          if (y >= r || dx * dx + dz * dz + y * y >= r * r) continue;
          const l = Math.hypot(dx, dz);
          // A vault can pass above a shoulder. Do not force the two
          // fighters into opposite lanes when their centres cross overhead.
          const overlap =
            (Math.sqrt(r * r - y * y) - l) * (1 - ease(0.6, 1, y / r));
          if (overlap <= depth) continue;
          depth = overlap;
          x = l > 1e-5 ? dx / l : a.body.i < b.body.i ? -1 : 1;
          z = l > 1e-5 ? dz / l : 0;
        }
      if (depth < 0.0001) continue;
      const fraction = a.mobility / (a.mobility + b.mobility);
      const move =
        strength *
        Math.min(depth, 0.19 * Math.min(stature(a.body.k), stature(b.body.k)));
      push(a, x * move * fraction, z * move * fraction);
      push(b, -x * move * (1 - fraction), -z * move * (1 - fraction));
    }
  }
}
