# War combat guide

Use **Matchups** to preview a duel. Use **Add unit** to combine characters across universes. The list below describes combat in this game. Crossovers have no common official rating. All numbers, timers, alliances and outcomes are game design choices.

## What the game compares

Each fighter enters with their familiar equipment and baseline powers. The game excludes outside preparation, rare artifacts and exceptional events like a full Phoenix takeover. The young Invincible fights in his familiar suit. The simulation compresses speed, reach and destructive scale so you can follow the action at battlefield distances. The win condition is incapacitation. Regeneration has a finite reserve. Comic immortality and time travel cannot extend a match past the simulation limit.

A unit chooses a target using distance and role, moves into reach and commits to a strike. The damage calculation considers the chosen technique, team positioning, target traits, ongoing effects and a seeded variation. A fighter can avoid a direct attack, absorb some damage or finish a counter. A shot already in flight survives the shooter. A melee attack from a fighter who fell before contact is canceled. The simulation records the result for the replay. Ground footprints resolve collisions even for flying units. The alternate vehicle and dinosaur forms are choreographed states rather than separately driven units.

## Reading a fight

- **Magnetism and contact.** Magneto can catch Wolverine’s skeleton, a tank or an armored Cybertronian. Wolverine still counts as a living target for Rogue. Her contact drain cannot extract vitality from a machine. A helmet protects Magneto against the mental part of Jean’s attack.
- **Setup and payoff.** Cyclops, Bumblebee, Soundwave and Hawkeye expose targets. Webs, constructs and pinning arrows hinder movement and stop evasion. Batman and Gambit exploit openings. A pin also brings flyers down. A speedster has a much better chance against aimed shots than an area attack.
- **Technology.** Iron Man, Vision and Black Widow can leave a machine vulnerable to follow-up energy attacks. Electrical hits exploit wet targets after Storm or Aquaman attacks. Starscream can cancel Tony’s charge. Thor can overcharge a nearby Iron Man.
- **Defense.** Green Lantern, Atom Eve and Argall protect nearby allies. Hawkgirl’s mace can bypass the construct fields. Steve and Diana counter incoming projectiles. Black Panther stores a share of incoming physical force for the next melee hit.
- **Strength and recovery.** Hulk gains speed and power while wounded. Wolverine regenerates until his healing reserve runs out. Allen gains resistance with successive hits. The Immortal gets a single return. Conventional infantry struggle to damage a Kryptonian. Magic bypasses physical protection. Fire breaks through Martian resistance. Sonic attacks interfere with Viltrumite flight.
- **Teamwork.** Colossus enables a fast opening throw for Wolverine. Cyclops supports Jean, Robot assists Tech Jacket, and Captain America creates firing opportunities for Black Widow and Hawkeye. Optimus supports nearby Autobots. These bonuses depend on the partner being alive and within range.

## Design references

The private user-supplied visual atlas informed costumes, equipment and movement. No source boards ship in the game. The following public references informed the choice of combat traits. They supply qualitative context only.

- Marvel’s [X-Men ’97 character profiles](https://cdn.marvel.com/u/prod/marvel/i/pdf/MMRPG_XMen97_20240517.pdf) distinguish movement, healing, energy control and absorption. The [Vision reading guide](https://share.marvel.com/comics/discover/194/vision) and [Avengers character summaries](https://comicbookmovie.com/avengers/the-avengers-disney-releases-official-character-descriptions-a50484) give context for the Avengers’ different roles.
- DC describes [Superman’s powers](https://www.dc.com/characters/superman), [Wonder Woman’s combat training](https://www.dc.com/characters/wonder-woman), [John Stewart](https://www.dc.com/characters/john-stewart), [Martian Manhunter](https://www.dc.com/characters/martian-manhunter), [Flash](https://www.dc.com/characters/the-flash) and [Nth metal](https://www.dc.com/blog/2025/04/09/what-exactly-does-nth-metal-do). The game uses the animated lineup from the reference sheets, with John Stewart as Green Lantern.
- Classic profiles for [Optimus Prime](https://www.transformerland.com/g1/optimusprime.html), [Megatron](https://tfu.info/1984/Decepticon/Megatron/megatron.htm), [Ironhide](https://tfu.info/1984/Autobot/Ironhide/ironhide.htm), [Bumblebee](https://tfu.info/1984/Autobot/Bumblebee/bumblebee.htm) and [Soundwave](https://tfu.info/1984/Decepticon/Soundwave/soundwave.htm) distinguish scouting, firepower, defense and communications.
- [Skybound’s Viltrumite War](https://www.skybound.com/comic-issues/invincible/issue-74), [Amazon’s series overview](https://www.aboutamazon.com/news/entertainment/invincible-season-3-prime-video) and [Slashfilm’s comparison of Viltrumites](https://www.slashfilm.com/1813442/invincible-most-powerful-viltrumites/) informed the hierarchy. The comparison represents an interpretation. Characters with limited depicted combat, including Argall, have more speculative abilities.

## Reproduce the trials

Run with Node 24. The first command simulates all six presets over the same 100 seeds each. The second and third accept any faction or unit and an optional number of trials. Use `unit=Invincible` for Mark alone since the team shares that name.

```sh
node --experimental-strip-types tools/matchups.mjs
node --experimental-strip-types tools/matchups.mjs "Magneto" "Optimus Prime" 100
node --experimental-strip-types tools/matchups.mjs "unit=Invincible" "Omni-Man" 100
```

Keep each side in the same order for comparisons. Change the roster or add support to test a counter. Results describe these lineups and seeds, with no promise of an even split.
