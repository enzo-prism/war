# Art and sound credits

## Character adaptations

The Invincible universe, X-Men, Avengers, Transformers, Justice League, Star Wars, Mercenaries and Ben 10 fighters are unofficial fan adaptations based on user-supplied visual material. The game builds the meshes in code. The 228 WebP thumbnails in `public/portraits` are derived from artwork in the user-supplied Figma references. Only reduced gallery images ship here. The full reference sheets and original files remain outside this repository. The 17 Classic units use rendered portraits. All rights to the underlying characters and designs remain with their respective owners. Neither the MIT code license nor the CC0 asset credits below cover those characters or the derived gallery images.

## Faces

The close-up mesh in `public/head.bin` uses the facial region of the [MakeHuman base mesh and morph targets](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) under CC0. The build registers six age and facial variants at the eyes, remaps UVs and packs the shared quads with compressed eyelid and expression displacements. War adds character-specific proportions, eyes, hair and material effects.

The four tiles in `public/complexion.webp` are cropped and resized CC0 skin textures from the MakeHuman community [skin pack 1](https://static.makehumancommunity.org/assets/assetpacks/skins01.html) and [skin pack 2](https://static.makehumancommunity.org/assets/assetpacks/skins02.html). The top row uses Toigo’s `toigo_light_skin_male_bronze` and `toigo_light_skin_female_bronze`. The lower row uses Mindfront’s `mindfront_skin_male_african_middleage` and OnlyTheGhosts’ `onlytheghosts_old_eurasian_male`.

## 3D models

Mint distributes the following original GLBs under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The local versions have simplified meshes and WebP textures. War adds scale, gear, movement, faction colors and generated portraits. Some roles use stand-ins, including the modified WWI infantry model for the Civil War soldier and a trebuchet for the catapult.

- [african-lion](https://mint.gg/free-3d-models/african-lion)
- [agave-plant](https://mint.gg/free-3d-models/agave-plant)
- [black-ninja-character](https://mint.gg/free-3d-models/black-ninja-character)
- [brown-horse](https://mint.gg/free-3d-models/brown-horse)
- [brown-karoo-boulder](https://mint.gg/free-3d-models/brown-karoo-boulder)
- [coconut-palm-tree](https://mint.gg/free-3d-models/coconut-palm-tree)
- [desert-saguaro-cactus](https://mint.gg/free-3d-models/desert-saguaro-cactus)
- [fantasy-giant-with-club](https://mint.gg/free-3d-models/fantasy-giant-with-club)
- [fern-bush](https://mint.gg/free-3d-models/fern-bush)
- [flying-dragon](https://mint.gg/free-3d-models/flying-dragon)
- [granite-cliff-rock](https://mint.gg/free-3d-models/granite-cliff-rock)
- [knight-on-horseback](https://mint.gg/free-3d-models/knight-on-horseback)
- [medieval-archer-character](https://mint.gg/free-3d-models/medieval-archer-character)
- [medieval-knight-character](https://mint.gg/free-3d-models/medieval-knight-character)
- [medieval-trebuchet](https://mint.gg/free-3d-models/medieval-trebuchet)
- [mossy-boulder](https://mint.gg/free-3d-models/mossy-boulder)
- [roman-legionary-soldier](https://mint.gg/free-3d-models/roman-legionary-soldier)
- [roman-war-chariot](https://mint.gg/free-3d-models/roman-war-chariot)
- [samurai-warrior-character](https://mint.gg/free-3d-models/samurai-warrior-character)
- [silverback-gorilla](https://mint.gg/free-3d-models/silverback-gorilla)
- [snow-covered-pine-tree](https://mint.gg/free-3d-models/snow-covered-pine-tree)
- [soldier-in-camouflage-uniform](https://mint.gg/free-3d-models/soldier-in-camouflage-uniform)
- [spartan-hoplite-warrior](https://mint.gg/free-3d-models/spartan-hoplite-warrior)
- [special-forces-soldier](https://mint.gg/free-3d-models/special-forces-soldier)
- [vintage-world-war-tank](https://mint.gg/free-3d-models/vintage-world-war-tank)
- [world-war-i-soldier](https://mint.gg/free-3d-models/world-war-i-soldier)

## Environments

[Poly Haven](https://polyhaven.com/license) distributes these textures and skies under CC0. They are converted to WebP and served locally. Map thumbnails are rendered from the scenes.

- [red_sand](https://polyhaven.com/a/red_sand)
- [snow_03](https://polyhaven.com/a/snow_03)
- [forest_ground_04](https://polyhaven.com/a/forest_ground_04)
- [plains_sunset](https://polyhaven.com/a/plains_sunset)
- [snowy_hillside](https://polyhaven.com/a/snowy_hillside)
- [rainforest_trail](https://polyhaven.com/a/rainforest_trail)
- [dry_ground_rocks](https://polyhaven.com/a/dry_ground_rocks)
- [snow_05](https://polyhaven.com/a/snow_05)
- [forest_leaves_02](https://polyhaven.com/a/forest_leaves_02)
- [rock_face_04](https://polyhaven.com/a/rock_face_04)
- [rock_boulder_dry](https://polyhaven.com/a/rock_boulder_dry)
- [rock_pitted_mossy](https://polyhaven.com/a/rock_pitted_mossy)

## Interface and sound

Icons come from Lucide. Anton, Barlow and Barlow Condensed are bundled through Fontsource. See [license notices](public/licenses).
The 12 processed sound effects in `public/sfx` were generated for War with OpenAI Sound. “Afterburn Horizon” (`afterburn.mp3`) is an original instrumental generated for this project with Suno. The game trims and encodes these assets for playback and uses Web Audio to mix them. The MIT license covers the code. It does not grant a separate license to redistribute the audio assets.
