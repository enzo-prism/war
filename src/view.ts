import { wakes } from "./wakes";
import { scatter } from "./outposts";
import { ruins } from "./ruins";
import { stature } from "./dimensions";
import { humanoid } from "./physics";
import { hero } from "./cast";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { score, type Strike } from "./motion";
import { armyMeshes } from "./actors";
import { landscape } from "./terrain";
import { direct } from "./director";
import { film } from "./film";
import { effects } from "./effects";
import { type Fighter, type Replay, hz, stride, types } from "./battle.ts";
import { Sculpt, colors } from "./models";
export function lights(scene: T.Scene) {
  const sun = new T.DirectionalLight("#ffe0b5", 3.15);
  sun.position.set(-27, 16, -8);
  scene.add(new T.HemisphereLight("#ccdfff", "#c88d67", 0.91), sun, sun.target);
  return sun;
}
function standard(side: number) {
  const root = new T.Group(),
    sign = side ? 1 : -1;
  const pole = new Sculpt()
    .tube("#5d3723", 0, 2.8, 0, 0.048, 0.069, 5.62)
    .tube("#ffbc39", 0, 5.84, 0, 0, 0.152, 0.593);
  for (const y of [3.81, 5.48])
    pole.tube("#f5af3e", 0, y, 0, 0.092, 0.103, 0.131);
  const shaft = new T.Mesh(
    pole.build(),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  shaft.castShadow = true;
  const g = new T.PlaneGeometry(2.58, 1.65, 18, 4);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = colors[side];
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = "#fff3da";
  ctx.beginPath();
  for (const i of [-1, 1]) {
    ctx.moveTo(128, 103 + i * 17);
    ctx.lineTo(80, 65 + i * 17);
    ctx.lineTo(80, 46 + i * 17);
    ctx.lineTo(128, 77 + i * 17);
    ctx.lineTo(176, 46 + i * 17);
    ctx.lineTo(176, 65 + i * 17);
    ctx.closePath();
  }
  ctx.fill();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const flag = new T.Mesh(
    g,
    new T.MeshLambertMaterial({ map, side: T.DoubleSide }),
  );
  flag.castShadow = true;
  root.add(shaft, flag);
  const p = g.attributes.position;
  return {
    root,
    wave(t: number) {
      for (let i = 0; i < p.count; i++) {
        const u = (i % 19) / 18,
          v = Math.floor(i / 19) / 4;
        p.setXYZ(
          i,
          sign * (u * 2.73 - 0.46 * Math.sin(Math.PI * v) * u ** 9),
          5.47 - v * 1.65 + Math.sin(7 * u + t * 3) * 0.083 * u,
          0.194 * Math.sin(u * 8 - t * 3 + side) * Math.min(1, u * 6),
        );
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}
export function battlefield(canvas: HTMLCanvasElement, initialMap = 0) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.12, 490);
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const sun = lights(scene);
  const lens = film(renderer, camera);
  const rim = new T.DirectionalLight(0xffc27e, 1.47);
  const bounce = new T.DirectionalLight(0xd3e6ff, 0.41);
  scene.add(bounce, bounce.target, rim.target);
  rim.position.set(10, 9, -20);
  scene.add(rim);
  const ambient = scene.children.find(
    (o): o is T.HemisphereLight => o instanceof T.HemisphereLight,
  )!;
  lens.dusk.value = Number(
    (new URLSearchParams(location.search).get("light") ??
      localStorage.getItem("war-light")) === "dusk",
  );
  function lighting(index: number) {
    const night = lens.dusk.value === 1;
    lens.solar.value
      .set(night ? -12 : -19, night ? 6 : [15, 21, 23][index], -26)
      .normalize();
    ambient.intensity = night ? 0.72 : 0.91;
    ambient.color.set(night ? "#a6b6f1" : "#ccdfff");
    ambient.groundColor.set(night ? "#995335" : "#c88d67");
    bounce.color.set(night ? "#c3d5ff" : "#d3e6ff");
    if (night) {
      sun.color.set("#ff944c");
      sun.intensity = 5.31;
      rim.intensity = 1.91;
      rim.color.set("#ffad5e");
      scene.environmentIntensity = 0.36;
      return;
    }
    sun.color.set([0xffdfaf, 0xfff1dd, 0xffefbd][index]);
    sun.intensity = [4.26, 3.04, 4.05][index];
    rim.intensity = [1.34, 1.04, 1.33][index];
    rim.color.set([0xffc987, 0xaddcff, 0xdbffa1][index]);
    scene.environmentIntensity = [0.65, 0.68, 0.52][index];
  }
  lighting(initialMap);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    top: 23,
    left: -23,
    right: 23,
    bottom: -23,
    near: 0.1,
    far: 88,
  });
  sun.shadow.normalBias = 0.014;
  sun.shadow.radius = 2.2;
  sun.shadow.bias = -0.00034;
  const setQuality = (n: number) => {
    lens.setQuality(n);
    const size = [1024, 1536, 2048, 3072][lens.quality()];
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.needsUpdate = true;
    }
  };
  const saved =
    new URLSearchParams(location.search).get("quality") ??
    localStorage.getItem("war-quality");
  setQuality(saved === null ? lens.quality() : Number(saved));
  const controls = new OrbitControls(camera, canvas);
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.minDistance = 0.69;
  controls.maxDistance = 430;
  controls.enableDamping = true;
  controls.dampingFactor = 0.114;
  controls.screenSpacePanning = false;
  controls.target.set(0, 1.65, 0);
  let units: Fighter[] = [],
    actors = armyMeshes(units, scene),
    terrain = landscape(initialMap, scene, lens.dusk, lens.solar);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.11;
  const flags = [standard(0), standard(1)];
  flags.forEach((f) => scene.add(f.root));
  let biome = initialMap,
    buildings = ruins(scene, biome, units),
    objects = scatter(scene, units, biome);
  const slipstream = wakes(scene, camera);
  const updateFx = effects(scene, camera);
  const keys = new Set<string>(),
    dir = new T.Vector3();
  window.addEventListener("keydown", (e) => {
    if (!(e.target instanceof HTMLInputElement)) keys.add(e.key.toLowerCase());
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  let rail: ReturnType<typeof direct> | undefined;
  const auto = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let featured: Replay["exchanges"][number] | undefined;
  let finishing: Strike | undefined;
  function cinema(
    replay?: Replay,
    selected?: Replay["exchanges"][number],
    finish?: Strike,
  ) {
    finishing = finish;
    featured = selected;
    if (!replay) {
      rail = undefined;
      return;
    }
    home();
    rail = direct(
      replay,
      units,
      camera.position,
      controls.target,
      camera.aspect,
      selected,
      finish,
    );
  }
  controls.addEventListener("start", () => {
    rail = undefined;
  });
  let close = false;
  let moveTarget = -1;
  let follow = -1,
    rendered: Replay | undefined,
    current = 0;
  function coordinates(i: number) {
    const u = units[i],
      index = Math.floor(current * hz),
      f = rendered?.frames[index],
      next = rendered?.frames[index + 1] || f;
    const read = (j: number) =>
      f && next ? f[j] + (next[j] - f[j]) * (current * hz - index) : 0;
    const spec = hero(u.kind);
    if (rendered && humanoid(u.kind)) return actors.track(i, current, rendered);
    return new T.Vector3(
      f ? read(i * stride) : u.x,
      read(i * stride + 9) +
        (spec
          ? spec.height * 0.65 + spec.flight * (f ? read(i * stride + 8) : 0.27)
          : u.kind === 10
            ? 5 - 2.19 * read(i * stride + 8)
            : u.kind === 4 || u.kind === 5
              ? 1.95
              : 1.13),
      f ? read(i * stride + 1) : u.z,
    );
  }
  function focus(
    i = -1,
    shot?: { at: number; replay: Replay; target: number },
  ) {
    moveTarget = shot?.target ?? -1;
    if (shot) {
      current = shot.at;
      rendered = shot.replay;
    }
    const living = units
      .map((_, i) => i)
      .filter((i) => current < (rendered?.deaths[i] ?? Infinity));
    if (i < 0) {
      const shuffled = living.filter((j) => j !== follow);
      i =
        shuffled[Math.floor(Math.random() * shuffled.length)] ??
        living[0] ??
        -1;
    }
    if (i < 0) return;
    rail = undefined;
    close = false;
    follow = i;
    const u = units[i],
      r = types[u.kind].r;
    controls.target.copy(coordinates(i));
    if (shot) {
      const axis = coordinates(shot.target).sub(controls.target);
      const span = axis.length();
      const near = span < 6.4;
      const radius = Math.max(
        1.36,
        r * 1.66,
        (hero(u.kind)?.height ?? 1.8) * 0.77,
        near ? (hero(units[shot.target].kind)?.height ?? 1.8) * 0.67 : 0,
      );
      const dist = Math.max(
        radius * 3.12,
        near
          ? (span + radius * 1.48) / (0.79 * camera.aspect)
          : (radius * 1.84) / camera.aspect,
      );
      controls.target.copy(moveCenter(i));
      axis.y = 0;
      if (axis.lengthSq() < 0.0001) axis.x = 1;
      axis.normalize();
      camera.position
        .copy(controls.target)
        .addScaledVector(axis, near ? 0.25 * radius : 0.96 * radius);
      camera.position.add(
        new T.Vector3(-axis.z, 0.21, axis.x).multiplyScalar(dist),
      );
      controls.update();
      return;
    }
    camera.position
      .copy(controls.target)
      .add(
        new T.Vector3((u.side ? 1 : -1) * 2, 1.28 + r * 0.7, 4.37 + r * 2.68),
      );
    controls.update();
  }

  function portrait(i: number) {
    const spec = hero(units[i].kind);
    if (!spec || !rendered) return coordinates(i);
    return actors.track(i, current, rendered, true);
  }
  // Set an initial three-quarter angle, then let the player orbit freely.
  function moveCenter(i: number) {
    const p = coordinates(i);
    if (moveTarget < 0) return p;
    const d = coordinates(moveTarget).sub(p);
    // Share the frame up close, but keep the shooter legible across the map.
    return p.addScaledVector(
      d,
      Math.min(0.48, 1.35 / Math.max(0.01, d.length())),
    );
  }
  function inspect() {
    moveTarget = -1;
    if (!rendered) return;
    const alive = units
      .map((_, i) => i)
      .filter((i) => current < rendered!.deaths[i]);
    if (!alive.length) return;
    const row = rendered.frames[Math.floor(current * hz)];
    if (follow < 0 || close || !alive.includes(follow)) {
      follow = alive[(alive.indexOf(follow) + 1) % alive.length];
    }
    close = true;
    rail = undefined;
    const id = units[follow].kind;
    const h =
      hero(id)?.height ??
      (id === 10 ? 8 : id === 5 ? 6 : id === 4 ? 3.58 : 2.8);
    const facing = row[follow * stride + 2];
    controls.target.copy(portrait(follow));
    const distance = h * (camera.aspect < 0.87 ? 1.04 : 0.698);
    // Pick a clear side once on entering inspect. Never steer against a
    // player's orbit or flip shoulders automatically during a clinch.
    const blockers = alive
      .filter((j) => j !== follow)
      .map((j) => ({
        delta: coordinates(j).sub(controls.target),
        height: stature(units[j].kind),
      }))
      .filter(({ delta, height }) => delta.length() < distance + height);
    let best = Infinity;
    for (const turn of [
      0.52, -0.52, 1, -1, 1.44, -1.44, 1.91, -1.91, 2.4, -2.4,
    ]) {
      const angle = facing + turn;
      const eye = new T.Vector3(
        Math.sin(angle) * distance,
        0.07 * h,
        Math.cos(angle) * distance,
      );
      let cost = Math.abs(turn) * 0.055;
      for (const { delta, height } of blockers) {
        const u = T.MathUtils.clamp(
          (delta.x * eye.x + delta.z * eye.z) / (distance * distance),
          0.15,
          1,
        );
        const clearance = Math.hypot(
          delta.x - eye.x * u,
          delta.z - eye.z * u,
          Math.max(0, Math.abs(delta.y - eye.y * u) - 0.34 * height),
        );
        cost += Math.max(0, 1 - clearance / (0.29 * height + 0.11 * h)) ** 2;
      }
      if (cost < best) {
        best = cost;
        camera.position.copy(eye).add(controls.target);
      }
    }
    controls.update();
  }
  canvas.addEventListener("dblclick", (event) => {
    let best = 0.09,
      selected = -1;
    units.forEach((_, i) => {
      const p = coordinates(i).project(camera);
      if (p.z > 1 || p.z < 0 || current >= (rendered?.deaths[i] ?? Infinity))
        return;
      const d = Math.hypot(
        p.x - ((2 * event.clientX) / innerWidth - 1),
        p.y - (1 - (2 * event.clientY) / innerHeight),
      );
      if (d < best) {
        best = d;
        selected = i;
      }
    });
    if (selected >= 0) focus(selected);
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button === 2) follow = -1;
  });
  function home() {
    rail = undefined;
    close = false;
    follow = -1;
    const portrait = camera.aspect < 0.83;
    const panelSpace =
      innerWidth <= 950 || innerHeight <= 590
        ? 0
        : Math.min(314, Math.max(255, innerWidth * 0.21)) + innerWidth * 0.02;
    const factor = 2.81 / (1 - (2 * panelSpace) / innerWidth);
    let distance = 21;
    for (const u of units)
      distance = Math.max(
        distance,
        ((Math.abs(u.x) + types[u.kind].r) * factor) / camera.aspect +
          u.z +
          0.5,
        u.z * 1.6 + 12,
      );
    if (portrait) {
      distance = 25;
      for (const u of units)
        distance = Math.max(
          distance,
          (Math.abs(u.x) + 2) * 2.5,
          ((Math.abs(u.z) + types[u.kind].r) * 2.92) / camera.aspect +
            u.x * 0.49,
        );
    }
    controls.target.set(0, innerWidth < 800 ? 1 : 2.12, 0);
    if (portrait) camera.position.set(distance * 0.71, distance * 0.87, 0);
    else camera.position.set(0, distance * 0.338 + 1.35, distance);
    controls.update();
  }
  function resize() {
    lens.resize();
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (!rendered) home();
    else if (rail) cinema(rendered, featured, finishing);
  }
  window.addEventListener("resize", resize);
  resize();
  function arrange(list: Fighter[]) {
    terrain.fit(Math.max(14, ...list.map((u) => Math.hypot(u.x, u.z) + 1)));
    actors.dispose();
    buildings.dispose();
    objects.dispose();
    buildings = ruins(scene, biome, list);
    objects = scatter(scene, list, biome);
    units = list;
    actors = armyMeshes(units, scene);
    flags.forEach(({ root }, s) => {
      const rows = units.filter((u) => u.side === s);
      root.visible = rows.length > 0;
      root.position.set(
        (s ? 1 : -1) * 8.93,
        0,
        Math.min(-4, ...rows.filter((u) => u.kind !== 10).map((u) => u.z)) - 1,
      );
    });
    home();
  }
  function render(time: number, replay: Replay | undefined, delta: number) {
    rendered = replay;
    current = replay ? time : 0;
    if (follow >= 0) {
      const target = close ? portrait(follow) : moveCenter(follow);
      if (replay && !humanoid(units[follow].kind)) {
        const age = time - replay.deaths[follow];
        target.y = T.MathUtils.lerp(
          target.y,
          0.48,
          T.MathUtils.smoothstep(age, 0, 0.56),
        );
      }
      camera.position.add(target.clone().sub(controls.target));
      controls.target.copy(target);
    }
    const speed = Math.min(1, delta * controls.getDistance() * 0.58);
    const x = Number(keys.has("d")) - Number(keys.has("a")),
      z = Number(keys.has("s")) - Number(keys.has("w"));
    if (x || z) {
      rail = undefined;
      close = false;
      follow = -1;
    }
    if (rail && replay) rail(time, camera, controls.target);
    dir
      .set(x, 0, z)
      .applyAxisAngle(T.Object3D.DEFAULT_UP, controls.getAzimuthalAngle())
      .multiplyScalar(speed);
    controls.target.add(dir);
    camera.position.add(dir);
    controls.target.clamp(
      new T.Vector3(-86, 0.15, -86),
      new T.Vector3(86, 17, 86),
    );
    controls.update();
    if (scene.fog instanceof T.Fog) {
      const limit = Math.max(0, controls.getDistance() - 26);
      scene.fog.color.set(
        lens.dusk.value ? "#695064" : ["#edc49d", "#c9d5dc", "#b4be9e"][biome],
      );
      scene.fog.near = 31 + limit;
      scene.fog.far = 128 + limit;
    }
    const totals = actors.pose(time, replay, camera);
    updateFx(time, replay, units, biome, actors.weapon);
    slipstream(time, replay, units);
    lens.shock(
      time,
      replay && auto() ? score(replay, units).events : undefined,
    );
    terrain.animate(
      time,
      replay,
      lens.quality(),
      camera.position,
      controls.target,
    );
    buildings.update(time, replay, camera, controls.target);
    objects.update(time, replay, camera, controls.target);
    flags.forEach((f, s) => {
      const banner = f.root.position.clone();
      banner.x += s ? 1.26 : -1.26;
      banner.y += 4.65;
      const blocked =
        rail &&
        new T.Line3(camera.position, controls.target)
          .closestPointToPoint(banner, true, new T.Vector3())
          .distanceTo(banner) < 4.1;
      f.root.visible =
        !blocked &&
        units.some((u) => u.side === s) &&
        (!replay ||
          (camera.position.distanceTo(f.root.position) > 10 &&
            controls.target.distanceTo(f.root.position) > 6));
      f.wave(time);
    });
    // Snap the shadow projection to a light-space texel so camera movement
    // doesn't make shadows crawl over faces and small armor details.
    const radius = Math.min(
      39,
      Math.max(close ? 3 : 6, Math.ceil(controls.getDistance() * 0.89)),
    );
    const sh = sun.shadow.camera;
    if (sh.right !== radius) {
      sh.left = sh.bottom = -radius;
      sh.right = sh.top = radius;
      sh.updateProjectionMatrix();
    }
    const unit = (radius * 2) / sun.shadow.mapSize.x;
    sun.target.position
      .copy(controls.target)
      .divideScalar(unit)
      .round()
      .multiplyScalar(unit);
    sun.position
      .copy(lens.solar.value)
      .multiplyScalar(39)
      .add(sun.target.position);
    // A broad cool return from the camera side preserves eye detail
    // against the warm sky. Fade it out above the melee.
    const fill = 1 - T.MathUtils.smoothstep(controls.getDistance(), 3, 16);
    bounce.intensity = fill * (lens.dusk.value ? 1.62 : 0.93);
    bounce.target.position.copy(controls.target);
    bounce.position.copy(camera.position).add(new T.Vector3(-1.35, 1.35, 1.2));
    rim.target.position.copy(controls.target);
    if (lens.dusk.value)
      rim.position
        .copy(controls.target)
        .addScaledVector(
          camera.position.clone().sub(controls.target).normalize(),
          -8,
        )
        .add(new T.Vector3(4, 5, 0));
    else rim.position.copy(controls.target).add(new T.Vector3(10, 9, -20));
    lens.draw(scene, delta, controls.getDistance(), biome, sun, time, replay);
    return totals;
  }
  return {
    auto,
    setQuality,
    quality: lens.quality,
    hdr: lens.hdr,
    aperture: lens.aperture,
    stops: lens.stops,
    dusk: lens.dusk,
    changeLight(dusk: boolean) {
      lens.dusk.value = Number(dusk);
      lighting(biome);
    },
    capture() {
      return lens.photo(() =>
        lens.draw(
          scene,
          0,
          controls.getDistance(),
          biome,
          sun,
          current,
          rendered,
        ),
      );
    },
    cinema,
    cinematic: () => !!rail,
    camera,
    home,
    focus,
    impact(point: { x: number; y: number; z: number }) {
      rail = undefined;
      close = false;
      follow = -1;
      controls.target.set(point.x, Math.max(1.15, point.y * 0.68), point.z);
      const factor = camera.aspect < 0.84 ? 1.56 : 1;
      camera.position
        .copy(controls.target)
        .add(
          new T.Vector3(
            -Math.sign(point.x || 1) * 5.9,
            3.91,
            7.48,
          ).multiplyScalar(factor),
        );
      controls.update();
    },
    inspect,
    close: () => close,
    tracked: () => follow,
    ready: () => Promise.all([terrain.ready, actors.ready, objects.ready]),
    arrange,
    render,
    map(i: number) {
      biome = i;
      lighting(i);
      terrain.dispose();
      buildings.dispose();
      objects.dispose();
      buildings = ruins(scene, biome, units);
      objects = scatter(scene, units, biome);
      terrain = landscape(i, scene, lens.dusk, lens.solar);
      terrain.fit(Math.max(14, ...units.map((u) => Math.hypot(u.x, u.z) + 1)));
      home();
    },
  };
}
