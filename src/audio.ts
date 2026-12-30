// Short synthesised effects. No network requests, samples or music.
let ctx: AudioContext | undefined,
  noise: AudioBuffer,
  enabled = true;
export function soundOn() {
  return enabled;
}
export function toggle() {
  enabled = !enabled;
  if (!enabled) ctx?.suspend();
  else unlock();
}
export function unlock() {
  if (!enabled || !window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
}
export function sfx(k: number) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime,
    heavy = [5, 11, 10, 4, -1].includes(k),
    click = k === -2;
  const len = click ? 0.066 : heavy ? 0.71 : 0.14 + Math.random() * 0.09;
  const env = ctx.createGain();
  env.gain.setValueAtTime(click ? 0.065 : heavy ? 0.136 : 0.034, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + len);
  env.connect(ctx.destination);
  const tone = ctx.createOscillator();
  tone.frequency.setValueAtTime(
    click
      ? 451
      : heavy
        ? 113
        : [6, 7, 12].includes(k)
          ? 175
          : k === 2
            ? 649
            : 965 + Math.random() * 402,
    t,
  );
  tone.frequency.exponentialRampToValueAtTime(
    click ? 232 : heavy ? 29 : 84,
    t + len * 0.71,
  );
  tone.connect(env);
  tone.start();
  tone.stop(t + len);
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  source.buffer = noise;
  filter.type = "lowpass";
  filter.frequency.value = heavy ? 878 : 4274;
  source.connect(filter);
  filter.connect(env);
  source.start();
  source.stop(t + len);
}
