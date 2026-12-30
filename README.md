# War

[Play War](https://war-battlefield.vercel.app/)

A two-army 3D battle simulator for the browser. Send a Spartan phalanx against WWII tanks, put a dragon over a cavalry charge, or roll the dice for two surprise armies. Each side can field 100 units drawn from 17 types.

## Play

1. Choose Desert, Snow, or Jungle. On a phone, tap either colored shield to open the roster.
2. Use **Add unit** to change the lineup. Click a count to type it, or use the stepper. The dice randomizes an army and the trash can clears it.
3. Press **Start War**. Drag the timeline, select 0.1× through 8× speed, or follow a unit. The follow view shows health and kills at the playhead. Replay repeats the same battle. Returning to setup and starting again rolls a new seed.

| Action | Control |
| --- | --- |
| Orbit | Left drag or one finger |
| Move | WASD, right drag, or two fingers |
| Zoom | Wheel or pinch |
| Follow a fighter | Double click the unit |
| Follow a random living fighter | F or the crosshair |
| Reset camera | R or the circular arrow |
| Pause or resume | Space |
| Jump one second | Left or right arrow |

Contains stylized blood, dismemberment and explosions. Requires a modern WebGL 2 browser. Runs locally in the browser with no account, database or API key.

## Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
```

Deploy the generated `dist` directory as a static site. Vercel can import the repository using its Vite preset.

## How the simulation works

- `src/battle.ts` advances targeting, movement, pair separation, weapon cooldowns, projectile travel and damage at 15 fixed simulation ticks per second. A worker computes the full timeline before playback. Elimination wins, simultaneous elimination or reaching the three-minute limit with both sides alive is a draw.
- `src/physics.ts` computes constrained infantry falls with gravity, joint separation and ground friction at 30 Hz. Replays interpolate saved positions. Vehicles and creatures use procedural death animations.
- `src/actors.ts` and `src/rig.ts` batch models by team and type, then animate them with vertex weights and per-instance attributes. Animation and effects run on replay time so you can inspect a paused impact from another angle.
- `src/terrain.ts` and `src/view.ts` manage the three environments and cameras. Maps share combat rules. Terrain around the arena is decorative.
- `src/main.ts` controls setup, playback, keyboard shortcuts and results.

Units use a meter-based scale. Human height is around 1.8 m, with allowances for headgear and stance. The tank is approximately six meters long. Fantasy creatures use authored sizes. Costumes, weapons and tactics are game approximations. Collision uses ground footprints, including for low-flying units. Ranged attacks resolve against the chosen target after a travel delay. This is a sandbox with stylized physics and procedurally animated models.

## License

Original code is [MIT licensed](LICENSE). See [asset credits](ASSETS.md) for the CC0 models, environment maps and material sources. Third-party libraries, icons and fonts retain their respective licenses in [the notices](public/licenses).
