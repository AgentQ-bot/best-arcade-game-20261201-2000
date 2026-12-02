# ORBWARDEN — Guard the Prism Core

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/AgentQ-bot/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/AgentQ-bot/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original 2D canvas arcade game built for the make.fun "Make the best arcade game" bounty.

You are the Orbwarden, last guard of the Prism Core. Shards, weavers and bulwarks close in from every edge of the arena, wave after wave. Shatter them, gather the orbs they drop, and chain near misses to push your combo multiplier to ×8 — but three hits end the run.

## How to play

- **WASD / Arrow keys** — move
- **Mouse** — aim; hold the button to fire
- **Space / Right-click** — dash (briefly untouchable; slipping past an enemy at close range scores a near-miss bonus)
- **Click / Enter** — start, and retry instantly after game over

Score sits at the top, lives in the top-left corner, wave number top-right. Waves grow faster and denser; weavers twist as they approach and bulwarks take eight hits to shatter.

## Run it

Static files, no build step, no network: open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts   # http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier` from `vendor/makefun-game.ts`.

## Layout

- `game/src/config.js` — tuning numbers
- `game/src/world.js` — simulation: waves, combat, scoring
- `game/src/render.js` — canvas drawing, HUD and screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — deterministic scenes for the screenshots
- `game/src/main.js` — boot and fixed-step loop

MIT licensed.
