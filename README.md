# CREASEBOUND — fold the paper continent so far cities touch: 12 paper districts, 36 landmarks, 24 crease gates, 72 deliveries, 4 ways to travel

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Cm11w/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Cm11w/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world paper continent that runs offline in a desktop browser from
static files — no build step, no network request, no external assets. Every
sprite, sound and sheet of paper is drawn or synthesised by the game's own
code.

The continent is one great sheet of pop-up paper, and its far cities are a
long walk apart — until you fold it. **Press F at a crease gate and its two
districts fold together until they touch**: the lifted flap carries its
little pop-up city across the sheet, a red crease line joins gate to gate,
and stepping through (E) crosses the continent in one stride. But paper
keeps its bargains: **every fold seals one ordinary road shut** behind a red
stitched wall, so each shortcut is a real trade-off the route planner
recomputes around.

## The world

- **12 paper districts** in a 4×3 sheet, each its own coloured paper:
  Mustard Fields, Rust Roofs, Teal Ink Flats, Plum Press, Sage Postcards,
  Cream Envelope, Coral Origami, Slate Graph, Olive Margin, Rose Carbon,
  Indigo Stamp and Amber Ledger — ink contours, graph ruling, folded corners
  and pop-up houses on every sheet.
- **36 named landmarks**, three per district — the Giant Pencil, Stamp Arch,
  Inkwell Dome, Scissor Gate, Ruler Bridge, Envelope Hall, Compass Rose
  Plaza, Thread Spool Tower and 28 more, each drawn as its own pop-up card.
- **24 crease gates** in 12 fold pairs. Folding rewrites the route graph:
  a fold edge makes far districts adjacent (a 5-step trek becomes 0.35),
  while its sealed trade-off edge disappears and blocks ground travel.
- **72 deliveries** — wax-sealed letters, ink bottles, stamp albums, paper
  kites and more, carried landmark to landmark for stamps, with a bonus for
  every fold you actually use on the way.
- **4 ways to travel**: on foot (red scarf flying), by paper crane glider
  (soars over sealed creases), by ink cart (fast, splashing ink) and by
  compass wheel (needle hunting north). Vehicles wait where you leave them.
- A living sheet: NPC couriers stroll between landmarks, pigeons circle with
  tiny letters under their wings, a paper day cycle turns morning gold to
  dusk amber to indigo night, and procedural WebAudio rustles, whooshes and
  chimes. Progress saves locally.

## How to play

Serve the game folder with any static server and open it in desktop Chrome:

```sh
node serve.ts        # then open http://localhost:8080
```

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Mouse click | Set a route — dotted on the world and the minimap |
| Mouse wheel | Zoom the camera |
| F | Fold / unfold at a crease gate |
| E | Step through a touching gate, collect or deliver a parcel, inspect |
| 1 / 2 / 3 / 4 | Travel: foot, paper crane glider, ink cart, compass wheel |
| M | Full paper map (all districts, creases, route, legend) |
| Esc | Close the map |

The minimap and task card are always on screen: the dotted route is planned
by Dijkstra over the district graph and **recomputed after every fold**, so
you watch a cross-continent delivery collapse into one crease-step — or
detour around the road your fold just sealed.

Screenshot setups are deterministic: `?shot=cover`, `?shot=map`,
`?shot=travel` and `?shot=fold` (see `shots.json`).

## Structure

One job per file, so the outline reads like the game:

- `game/index.html` — the page and canvas.
- `game/src/districts.js` — the 12 paper districts and sheet geometry.
- `game/src/landmarks.js` — the 36 named pop-up landmarks.
- `game/src/folds.js` — 12 fold pairs, 24 crease gates, sealed trade-offs, graph.
- `game/src/route.js` — Dijkstra route planner that recomputes after folds.
- `game/src/deliveries.js` — the 72 deterministic deliveries and fold bonus.
- `game/src/travel.js` — the 4 ways to travel.
- `game/src/render-paper.js` — district sheets, roads, houses, creases, fold flap.
- `game/src/render-sprites.js` — landmark kinds, courier, crane, cart, wheel, pigeons.
- `game/src/hud.js` — title strip, task card, minimap, travel pills, purse.
- `game/src/labels.js` — priority name pills, culled under HUD and flap.
- `game/src/map.js` — the full paper map with legend.
- `game/src/audio.js` — procedural WebAudio paper sounds.
- `game/src/main.js` — state, input, game loop, interactions, saving, shots.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the vendored make.fun library.
- `serve.ts` — a tiny static server for local play.
- `tests/creasebound.test.mjs` — node tests (`node --test tests/*.test.mjs`):
  counts, fold adjacency, sealed trade-off, route shortening, deliveries.
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged.

## License

MIT — see `LICENSE`.
