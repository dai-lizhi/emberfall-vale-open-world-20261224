# Emberfall Vale

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/dai-lizhi/emberfall-vale-open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/dai-lizhi/emberfall-vale-open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open-world courier game that runs offline in a desktop browser
from static files. You are the Lantern Courier of Emberfall Vale: a whole
3600×2400 vale to cross **on foot or by brass buggy** — clocktower town,
Pinewatch Camp, Windmill Hill, Snowpeak Observatory, Crystal Cave, Sky
Shrine, Lake Miren, Gull Harbour, Lighthouse Point and the Sunbaked Ruins,
joined by dirt roads with a golden quest route always drawn to your task.

The story is a six-quest chain: take Elder Bram's commission, gather three
ember shards from the far corners of the vale, have Mira forge the lantern
at the windmill, drive the coast road to wake the lighthouse beacon, ring
the Sky Bell, and come home for the Festival of First Light. Along the way:
a full parchment map (M) and minimap, eight talking villagers, deer,
rabbits and ducks, ember sprites to scatter with your lantern swing, coins
and hearts along the roads, stamina sprinting, landmark discovery, levels,
and a WebAudio synth score — no audio or image files, everything is code.

## Play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080.

- Walk / drive: WASD or arrow keys, or hold the mouse to head for the pointer
- Sprint / boost: Shift · Interact, talk, get in/out of the buggy: E
- Swing lantern / honk: Space or click · Full map: M · Zoom: mouse wheel

## Layout

- `game/index.html` plus `game/src/*.js` — the whole game, no network
  requests (`world.js` landmarks/roads/quests, `render.js` the painted
  vale, `hud.js` quest tracker/minimap/full map, `main.js` rules,
  `input.js`, `audio.js` WebAudio synth)
- `main.ts` — Node 22 hand-in program: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (town, map, buggy, shrine)
- `serve.ts` — local play-test server

Entered in the make.fun bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).
MIT licensed.
