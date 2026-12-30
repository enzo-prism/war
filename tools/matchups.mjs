// The same operators as the in-game worker. No browser or GPU is needed.
import { formation, simulate, types } from "../src/battle.ts";
import { faction, factions } from "../src/cast.ts";
const [blue, red, count = "100"] = process.argv.slice(2);
const n = Number(count);
if (!Number.isSafeInteger(n) || n < 1)
  throw new Error("Supply a positive number of battles");
function row(name) {
  const id = factions.indexOf(name);
  const units = types.map((u, k) =>
    Number(id > 0 ? faction(k) === id : u.name === name.replace(/^unit=/, "")),
  );
  if (!units.some(Boolean))
    throw new Error("Unknown fighter or faction " + name);
  return units;
}
function run(a, b) {
  const units = formation([row(a), row(b)]);
  let left = 0,
    right = 0,
    seconds = 0;
  const effects = new Set();
  for (let i = 0; i < n; i++) {
    const r = simulate(units, 1471 + i * 9137);
    seconds += r.duration;
    const living = new Set(
      units.filter((_, j) => !Number.isFinite(r.deaths[j])).map((u) => u.side),
    );
    if (living.size === 1) {
      if (living.has(0)) left++;
      else right++;
    }
    for (const h of r.hits)
      if (h.applied !== undefined && h.combo) effects.add(h.combo);
  }
  return {
    blue: a,
    red: b,
    blueWins: left,
    redWins: right,
    draws: n - left - right,
    meanSeconds: +(seconds / n).toFixed(1),
    combos: [...effects].sort(),
  };
}
if (blue && red) console.log(run(blue, red));
else
  console.table(
    [
      [1, 2],
      [3, 4],
      [5, 6],
      [1, 6],
      [4, 5],
      [3, 2],
      [7, 4],
    ].map(([a, b]) => {
      const { combos, ...stats } = run(factions[a], factions[b]);
      return stats;
    }),
  );
