import { finishes } from "./finish";
import { footwork } from "./clash";
import { hero } from "./cast";
import type { PerspectiveCamera } from "three";
import type { Fighter, Replay } from "./battle";
import { score, melee, type Strike } from "./motion";

const names = [
  "blast",
  "bow",
  "steel",
  "cut",
  "shot",
  "flame",
  "thud",
  "rubble",
  "beast",
  "mass",
  "hooves",
  "growl",
] as const;
type Sample = (typeof names)[number];
const buffers = new Map<Sample, AudioBuffer>();
const active = new Set<AudioBufferSourceNode>();
const latest = new Map<Sample, number>();
let ctx: AudioContext | undefined,
  master: GainNode,
  music: GainNode,
  room: ConvolverNode,
  track: HTMLAudioElement;
let enabled = localStorage.getItem("war-audio") !== "off",
  songs = localStorage.getItem("war-music") !== "off",
  live = false;
export const soundOn = () => enabled;
export const musicOn = () => songs;

function sync() {
  if (!ctx) return;
  master.gain.setTargetAtTime(enabled ? 0.84 : 0, ctx.currentTime, 0.018);
  if (enabled && songs && !document.hidden) {
    if (track.paused) void track.play().catch(() => {});
  } else track.pause();
}
export function toggle() {
  enabled = !enabled;
  localStorage.setItem("war-audio", enabled ? "on" : "off");
  if (enabled) unlock();
  else {
    clearVoices();
    sync();
  }
}
export function toggleMusic() {
  songs = !songs;
  localStorage.setItem("war-music", songs ? "on" : "off");
  if (songs && !enabled) toggle();
  else sync();
}
function clearVoices() {
  for (const voice of active) voice.stop();
  active.clear();
  latest.clear();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearVoices();
  sync();
});
export function unlock() {
  if (!enabled || !window.AudioContext) return;
  if (!ctx) {
    const ac = (ctx = new AudioContext());
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 12;
    limiter.attack.value = 0.004;
    limiter.ratio.value = 6;
    limiter.release.value = 0.19;
    master = ac.createGain();
    master.connect(limiter).connect(ac.destination);
    music = ac.createGain();
    music.gain.value = 0.31;
    music.connect(master);
    track = new Audio("/sfx/afterburn.mp3");
    track.loop = true;
    ac.createMediaElementSource(track).connect(music);
    room = ac.createConvolver();
    const impulse = ac.createBuffer(
      2,
      Math.floor(ac.sampleRate * 0.85),
      ac.sampleRate,
    );
    for (let i = 0; i < 2; i++) {
      const d = impulse.getChannelData(i);
      for (let j = 0; j < d.length; j++)
        d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 4);
    }
    room.buffer = impulse;
    const wet = ac.createGain();
    wet.gain.value = 0.16;
    room.connect(wet).connect(master);
    for (const name of names)
      void fetch("/sfx/" + name + ".mp3")
        .then((r) => r.arrayBuffer())
        .then((data) => ac.decodeAudioData(data))
        .then((buf) => buffers.set(name, buf))
        .catch(() => {});
  }
  if (ctx.state === "suspended") void ctx.resume();
  sync();
}
function voice(
  name: Sample,
  level: number,
  rate = 1,
  pan = 0,
  delay = 0,
  length = 10,
) {
  const ac = ctx,
    buf = buffers.get(name);
  if (!ac || !buf || !enabled || document.hidden || active.size >= 36) return;
  const t = ac.currentTime + delay,
    gate =
      name === "mass" || name === "beast"
        ? 1.8
        : name === "flame" || name === "growl"
          ? 0.75
          : name === "hooves"
            ? 0.95
            : name === "steel"
              ? 0.126
              : name === "thud"
                ? 0.097
                : name === "cut"
                  ? 0.115
                  : 0.054;
  if (t - (latest.get(name) ?? -10) < gate) return;
  latest.set(name, t);
  const node = ac.createBufferSource(),
    stereo = ac.createStereoPanner(),
    gain = ac.createGain();
  node.buffer = buf;
  node.playbackRate.value = rate;
  stereo.pan.value = pan;
  gain.gain.value = level;
  node.connect(gain).connect(stereo).connect(master);
  if (name !== "mass") stereo.connect(room);
  active.add(node);
  node.onended = () => active.delete(node);
  node.start(t);
  if (length < buf.duration / rate) {
    gain.gain.setValueAtTime(level, t + length * 0.71);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    node.stop(t + length);
  }
}
export function sfx(k: number) {
  if (k === -1) {
    voice("mass", 0.186);
    voice("blast", 0.31, 0.84);
  } else voice("thud", 0.081, 1.79, 0, 0, 0.074);
}
function playCue(
  a: Strike,
  camera: PerspectiveCamera,
  speed: number,
  windup: boolean,
  units: Fighter[],
) {
  const { kind: k, hit, guarded, fatal, variant } = a;
  const dx = (windup ? hit.x : a.x) - camera.position.x,
    dz = (windup ? hit.z : a.z) - camera.position.z;
  const distance = Math.hypot(dx, dz, camera.position.y - a.y);
  const m = camera.matrixWorld.elements;
  const pan = Math.max(
    -0.94,
    Math.min(0.94, (2.27 * (m[0] * dx + m[2] * dz)) / Math.max(1, distance)),
  );
  const volume = 0.84 / (1 + distance * 0.029),
    pitch =
      (0.865 + 0.075 * variant + (hit.to % 5) * 0.033) *
      Math.min(1.11, speed ** 0.25);
  function play(name: Sample, lvl: number, p = 1, delay = 0, length = 10) {
    voice(name, lvl * volume, pitch * p, pan, delay, length);
  }
  const spec = hero(k);
  if (hit.finish && !windup) {
    const { impact, cue } = finishes[hit.finish];
    if (cue === "clamp" || cue === "bite")
      play("rubble", 0.23, 0.61, 0.036, 0.19);
    if (cue === "flurry" || cue === "volley")
      play("thud", 0.22, 1.39, 0.067, 0.18);
    if (cue === "web" || cue === "tether") play("bow", 0.38, 0.69, 0.014, 0.27);
    if (cue === "storm" || cue === "quake")
      play("blast", 0.26, 0.53, 0.15, 0.74);
    if (cue === "cross" || cue === "claw") play("cut", 0.29, 1.53, 0.074, 0.19);
    play("thud", 0.46, 0.57, 0, 0.48);
    if (impact === "edge" || impact === "rend" || impact === "skewer") {
      play("cut", 0.45, 0.73, 0, 0.31);
      play("steel", 0.27, 1.63, 0.04, 0.28);
    } else if (impact === "shock" || impact === "frost" || impact === "void") {
      play("steel", 0.39, 1.77, 0, 0.51);
      play("flame", 0.31, 0.72, 0.06, 0.52);
    } else if (impact === "slam" || impact === "smash" || impact === "launch") {
      play("blast", 0.32, 0.66, 0, 0.35);
      play("rubble", 0.32, 0.88, 0.14, 0.57);
    } else play("mass", 0.22, 0.8, 0, 0.32);
  }
  if (k >= 77 && k <= 88 && k !== 80 && k !== 82) {
    if (windup) {
      play("cut", 0.33, k === 77 ? 0.66 : k === 85 ? 1.54 : 1.04);
      if (k < 87) play("flame", 0.16, 1.61, 0, 0.22);
    } else {
      play("steel", 0.36, k < 87 ? 1.63 : 1.08, 0, 0.34);
      play("thud", 0.26, 0.84, 0.015);
    }
    return;
  }
  if (windup && spec) {
    switch (spec.id) {
      case "clint":
      case "ollie":
      case "spidey":
        play("bow", 0.42, k === 56 ? 1.6 : 1.08);
        break;
      case "storm":
      case "thor":
        play("steel", 0.25, 1.7, 0, 0.32);
        play("blast", 0.51, 0.76, 0.09);
        break;
      case "scott":
      case "tony":
      case "vision":
      case "shock":
      case "scream":
        play("flame", 0.36, 1.7, 0, 0.39);
        play("steel", 0.17, 1.81);
        break;
      case "hulk":
      case "grim":
        play("growl", 0.5, 0.7);
        play("rubble", 0.33, 0.83);
        break;
      case "prime":
      case "mega":
      case "ironhide":
        play("blast", 0.56, 1.04);
        play("steel", 0.38, 0.73);
        break;
      case "kurt":
      case "flash":
      case "panther":
        play("cut", 0.37, 1.45);
        break;
      case "logan":
      case "shayera":
      case "steve":
        play("steel", 0.39, 1.24);
        play("cut", 0.27, 0.82);
        break;
      case "wanda":
      case "jean":
      case "john":
      case "magneto":
        play("steel", 0.23, 1.81, 0, 0.51);
        play("bow", 0.27, 0.66);
        break;
      case "cecil":
        play("steel", 0.17, 1.89, 0, 0.31);
        break;
      case "eve":
        play("bow", 0.37, 1.41);
        play("steel", 0.15, 2.17, 0, 0.42);
        break;
      case "din":
      case "boba":
      case "robot":
        play("shot", 0.24, 1.73);
        play("shot", 0.19, 1.84, 0.072);
        break;
      case "tech":
        play("flame", 0.49, 1.92, 0, 0.48);
        play("cut", 0.32, 0.68);
        break;
      case "dark":
        play("cut", 0.32, 0.56);
        break;
      case "beast":
        play("growl", 0.51, 0.77);
        play("cut", 0.41, 0.65);
        break;
      case "thula":
        play("cut", 0.47, 1.57);
        break;
      default:
        play("cut", 0.26, 1.59 - a.strength * 0.8);
    }
    return;
  }
  if (windup) {
    if (k === 10) {
      play("beast", 0.52, 0.95, 0, 1.36);
      play("flame", 0.74, 1.1, 0, 1.25);
    } else if (k === 2) play("bow", 0.41);
    else if (k === 5) play("blast", 0.91, 0.87);
    else if (k === 11) {
      play("rubble", 0.54);
      play("cut", 0.43, 0.7);
    } else if (k === 6 || k === 7 || k === 12) {
      play("shot", 0.72, k === 12 ? 0.76 : k === 7 ? 0.87 : 1.08);
      if (k === 6) play("shot", 0.39, 1.15, 0.081);
      if (k !== 6) play("blast", 0.24, 1.36);
    } else {
      if (k === 9 || k === 8 || k === 4)
        play("growl", 0.53, k === 9 ? 1.2 : 0.72);
      play(
        "cut",
        k === 4 ? 0.48 : 0.27,
        k === 4 ? 0.58 : k === 14 ? 1.29 : 0.94,
      );
    }
  } else {
    if (hit.revived) {
      play("steel", 0.48, 1.54);
      play("mass", 0.32, 1.4);
    } else if (hit.ward) play("steel", 0.17, 1.67, 0, 0.18);
    if (spec && a.primary && melee(k) && spec.impulse >= 0.8) {
      play("blast", 0.29, 1.43, 0, 0.47);
      play("thud", 0.58, 0.62);
    }
    if (
      (spec?.id === "cecil" ||
        k === 5 ||
        k === 11 ||
        k === 4 ||
        k === 16 ||
        k === 10) &&
      a.primary
    ) {
      play("rubble", 0.6, k === 11 ? 0.72 : 1.21);
      play("blast", k === 4 ? 0.36 : 0.76, k === 5 ? 0.82 : 1.08);
      if (ctx) {
        const t = ctx.currentTime;
        music.gain.cancelScheduledValues(t);
        music.gain.setTargetAtTime(0.185, t, 0.04);
        music.gain.setTargetAtTime(0.36, t + 0.174, 0.19);
      }
    }
    if (
      guarded ||
      [5, 0, 15, 1, 3, 29, 33].includes(units[hit.to].kind) ||
      ([13, 0, 15].includes(k) && !fatal)
    )
      play(
        "steel",
        guarded ? 0.38 : 0.215,
        guarded ? 1.17 : variant === 1 ? 0.74 : 0.93,
      );
    play("thud", fatal ? 0.54 : 0.28, fatal ? 0.65 : 0.88);
  }
}
// Only dispatch sounds for the small interval actually played this frame.
// A seek doesn't constitute playback, even when going forwards.
export function mix(
  replay: Replay | undefined,
  units: Fighter[],
  before: number,
  time: number,
  speed: number,
  camera: PerspectiveCamera,
  playing: boolean,
) {
  if (!ctx || !enabled) return;
  if (live !== playing) {
    live = playing;
    if (!live) clearVoices();
    music.gain.cancelScheduledValues(ctx.currentTime);
    music.gain.setTargetAtTime(live ? 0.36 : 0.31, ctx.currentTime, 0.26);
  }
  if (!playing || !replay || time <= before || document.hidden) return;
  if (
    before < 0.6 &&
    time >= 0.6 &&
    units.some((u) => u.kind === 3 || u.kind === 16)
  )
    voice("hooves", 0.24, 0.98);
  if (before < 1 && time >= 1 && units.length > 12) voice("mass", 0.175, 0.96);
  for (const b of replay.failures) {
    const cue = b.time + (b.kind === "tree" ? 0.67 : 0);
    if (cue <= before || cue > time) continue;
    const d = Math.hypot(b.x - camera.position.x, b.z - camera.position.z),
      vol = Math.min(1, 13 / (d + 1));
    if (b.kind === "fuel") {
      voice("blast", vol * 0.6, 0.87);
      voice("flame", vol * 0.31, 1.1, 0, 0.17, 1.76);
    } else if (b.kind === "tree") voice("thud", vol * 0.27, 0.55);
    else voice("rubble", vol * 0.29, 1.23);
  }
  for (const w of replay.wrecks) {
    if (before < w.time && time >= w.time) {
      const stereo = Math.sin(
        Math.atan2(w.x - camera.position.x, w.z - camera.position.z) -
          camera.rotation.y,
      );
      voice("rubble", 0.52, 0.69, stereo * 0.55);
      voice("blast", 0.32, 0.67, stereo * 0.51, 0.042, 0.56);
    }
  }
  for (const e of replay.exchanges) {
    const cue = e.start + (e.end - e.start) * (e.kind === "hurl" ? 0.42 : 0.65);
    if (before < cue && time >= cue)
      voice("cut", 0.34, e.kind === "riposte" ? 1.32 : 0.62);
    if (
      before < e.end &&
      time >= e.end &&
      !e.abort &&
      !footwork(e.kind) &&
      e.kind !== "riposte"
    )
      voice("thud", 0.63, 0.57);
  }
  for (const a of score(replay, units).events) {
    if (a.start > time + 1) break;
    const strike = melee(a.kind) ? a.release - 0.118 : a.release;
    if (a.primary && before < strike && strike <= time)
      playCue(a, camera, speed, true, units);
    if (a.hit.evade && before < a.contact && a.contact <= time)
      voice("cut", 0.16, 1.66);
    if (a.landed && before < a.contact && a.contact <= time)
      playCue(a, camera, speed, false, units);
  }
}
