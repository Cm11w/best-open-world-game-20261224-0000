# TITANSTEP — wake the stone giants and ride their stride so the towns on their backs meet: 14 giant towns, 42 landmarks, 28 hand-bridges, 84 errands, 4 ways to travel

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![make.fun leaderboard · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![make.fun reward · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

Fourteen stone giants walk a misty plain, and every giant carries a whole town
on its back: houses with lit windows, a clock tower, a windmill, townsfolk
strolling the shoulder platform. You are the courier between those towns.

The one big mechanic: **wake a giant** (F) and it shifts its stride pose —
kneeling, standing, mid-stride. Its town rides to a new place, and the
hand-bridges change with it. Two giants can clasp hands only when both hold
the pose that bridge was built for, so a wake can open a bridge on one side
while breaking a bridge on the other; some wakes only close roads, and a
full kneel can be what a long chord clasp was waiting for. The route
planner (Dijkstra over the town graph) re-plans after every wake, and
errands pay a bonus when your route crosses a clasped hand-bridge.

## What is in the world

- **14 giant towns** — Kettlebrow on Bramkar, Mossgate on Ossuma, Fenwick on
  Huldrin, and eleven more, each with its own stone, roof colour and pose.
- **42 landmarks** — three named places in every town (bell towers, forges,
  observatory domes, apiaries, kiln arches and more).
- **28 hand-bridges** — 14 ring bridges between neighbouring giants plus 14
  long chord clasps that skip a town; each needs a matching pair of stride
  poses, so the graph is a puzzle you re-deal by waking giants.
- **84 errands** — every landmark sends two parcels to landmarks in other
  towns; all 84 runs are unique, none delivers to itself, and crossing a
  hand-bridge on the way earns a bonus.
- **4 ways to travel** — on foot, sail-glider launched from a giant shoulder,
  arm-rail cart that runs only on a clasped hand-bridge, and a small hot-air
  balloon that climbs anywhere.

## How to play

- **WASD / arrows** move and fly; **wheel** zooms.
- **E** interact: climb to a town, collect or deliver a parcel at the marked
  landmark, cross a clasped hand-bridge from the platform edge, climb down.
- **F** wake the nearest giant: its pose cycles and the bridge graph changes.
- **1-4** choose foot, sail-glider, arm-rail cart or balloon.
- **M** opens the chart of the walking towns; click a town (or the minimap)
  to plan a route. **N** mutes the procedural WebAudio.

Progress (purse, deliveries, giant poses, current errand) is kept in
localStorage. The game is fully offline: plain HTML and ES modules under
`game/`, every sprite drawn with canvas paths, no assets and no network.

## Run it

```sh
node serve.ts            # serves game/ locally
node --test tests/titanstep.test.mjs  # logic tests: counts, trade-off, routes, errands
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Screenshots are deterministic scenes: `?shot=cover`, `?shot=map`,
`?shot=travel` and `?shot=stride` (see `shots.json`).

## Layout

- `game/src/giants.js` — the 14 giants, their towns and stride poses
- `game/src/landmarks.js` — the 42 named landmarks
- `game/src/bridges.js` — the 28 hand-bridges and the town graph
- `game/src/route.js` — Dijkstra route planner
- `game/src/errands.js` — the 84 parcel errands
- `game/src/travel.js` — the 4 travel modes and their rules
- `game/src/render-world.js` — sky, horizon, giants, back-towns, bridge decks
- `game/src/render-sprites.js` — courier, townsfolk, glider, cart, balloon
- `game/src/hud.js`, `game/src/labels.js`, `game/src/map.js` — quest card,
  minimap, title strip, anti-collision labels, full chart
- `game/src/audio.js` — procedural WebAudio wind, plucks and cues
- `game/src/main.js` — game state, input, update loop, screenshot staging
- `tests/titanstep.test.mjs` — the counts and mechanics, proven

MIT licensed; see `LICENSE`.
