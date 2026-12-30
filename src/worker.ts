import { simulate } from "./battle.ts";
self.onmessage = ({ data }) => {
  const replay = simulate(data.units, data.seed);
  self.postMessage(replay, {
    transfer: [
      ...replay.frames.map((f) => f.buffer),
      ...replay.ragdolls.flatMap((r) => (r ? [r.buffer] : [])),
    ],
  });
};
