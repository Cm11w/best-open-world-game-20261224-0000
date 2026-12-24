# Beaconfall Atlas — every beacon you relight raises a sunken road: 9 districts, 27 landmarks, 18 beacons, 54 errands, 4 ways to travel

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Cm11w/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Cm11w/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An isometric open-world atlas that runs offline in a desktop browser from
static files — no build step, no network request, no external assets. Every
sprite, sound and tile is drawn or synthesised by the game's own code.

The lakes and rivers of the atlas drowned its old roads. Eighteen beacons
still stand on the shores, and each one guards a sunken road: **relight a
beacon and its road rises out of the water, tile by tile, foam and all**,
opening a dry crossing that shortens every errand across the map. Four
beacons already burn when you arrive, so the first lake you meet already has
a raised road across it — the other fourteen are yours to wake.

## The world

- **9 districts** in a 3×3 atlas, each its own biome: Snowcap, Pinewood,
  Basalt Reach, Sunstep Terraces, Bellflower Meadow, Pear Orchard,
  Reedlight Marsh, Gullwing Harbor and Ember Dunes.
- **27 named landmarks**, three per district — the Windmill of Low Clouds,
  the Giant Storytree, the Beaconfall Lighthouse, the Frog King Statue, the
  Sailcart Depot and 22 more, each drawn as its own building.
- **18 beacons**, two per district, each owning one sunken road across a
  lake, river, marsh pool, oasis or the harbour bay.
- **54 errands** — parcels, letters, herbs, photographs, tools, seeds,
  medicine, atlas pages and honey cakes, carried between landmarks for
  coins and stamps.
- **4 ways to travel**: on foot (Shift to run, stamina permitting), by
  bicycle (fast on roads, bell included), by boat (water only, including
  over still-sunken roads) and by sail-cart (fastest on roads and flats).
  Vehicles wait in the world where you leave them.
- A living atlas: villagers stroll their districts, sheep graze, deer watch
  from the pinewood, gulls circle the harbour, a full day–dusk–night cycle
  turns the sky and makes lit beacons throw light columns, and rain and sea
  fog roll through. Procedural WebAudio adds footsteps, splashes, a bicycle
  bell, the beacon chord and wind ambience. Progress saves locally.

## How to play

Serve the game folder with any static server and open it in desktop Chrome:

```sh
node serve.ts        # then open http://localhost:8080
```

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move (screen-relative) |
| Shift | Run (drains stamina) |
| Mouse click | Set a route — dashed on the world and the minimap; click a landmark or beacon to target it |
| Mouse wheel | Zoom the camera |
| E | Relight a beacon, complete an errand, inspect a landmark, talk |
| F | Mount / leave a bicycle, boat or sail-cart |
| B | Ring the bicycle bell |
| M | Full atlas map (click it to route) |
| Tab | Errand journal |
| P | Pause |
| Esc | Close overlay / unpause |

Routes are priced by travel mode: feet and wheels prefer roads and raised
sunken roads, boats stay on the water. When no dry route exists the game
tells you why — that lake is waiting for its beacon, or for a boat.

Screenshot setups are deterministic: `?shot=cover`, `?shot=map`,
`?shot=vehicle` and `?shot=beacon` (see `shots.json`).

## Structure

One job per file, so the outline reads like the game:

- `game/index.html` — the page, canvas and letterboxing.
- `game/src/config.js` — sizes, speeds, palette, the mechanic sentence.
- `game/src/random.js` — seeded randomness and value noise.
- `game/src/districts.js` — the 9 biomes and their colours.
- `game/src/landmarks.js` — the 27 landmarks and 18 beacons with their roads.
- `game/src/world.js` — terrain, water, roads, sunken roads, props, passability.
- `game/src/pathfind.js` — A* routes priced by travel mode.
- `game/src/quests.js` — the 54 errands.
- `game/src/player.js` — the courier: stamina and route following.
- `game/src/vehicles.js` — bicycle, boat and sail-cart rules.
- `game/src/npcs.js` — villagers and animals.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render-terrain.js` — sky, horizon, isometric terrain, route line.
- `game/src/render-sprites.js` — landmarks, beacons, vehicles, people, animals.
- `game/src/hud.js` — title strip, errand card, minimap, compass, progress.
- `game/src/map.js` — full atlas map and errand journal.
- `game/src/audio.js` — procedural WebAudio.
- `game/src/shots.js` — deterministic screenshot setups.
- `game/src/main.js` — state, game loop, interactions, saving.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the vendored make.fun library.
- `serve.ts` — a tiny static server for local play.
- `tests/beaconfall.test.mjs` — node tests (`node --test tests/`): world
  counts, sunken-road raising, pathfinding, vehicles and errands.
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged.

## License

MIT — see `LICENSE`.
