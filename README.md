# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/lwyWei/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/lwyWei/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

VOID SALVAGE — a neon arcade game. Pilot a salvage skiff through an asteroid field: blast rocks, mines and drones, grab salvage orbs, chain combos for big scores, and survive wave after wave as the field gets faster. Keyboard + mouse, runs offline in any desktop browser, synthesized sound, no downloads.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

## How to play

- **WASD / arrow keys** — fly the skiff
- **Mouse** — aim the blaster
- **Hold click** — fire
- **P** — pause · **R** — restart after game over · **M** — mute

Score is at the top, lives in the top-left corner, the wave number in the top-right. Clearing a wave pays a bonus; near misses pay for risk; mines explode and hurt nearby enemies, so chain them. Powerups drop from destroyed enemies: shield, rapid fire, spread shot, and an extra life.

## Layout

- `game/` — the game itself: `index.html` plus one-job ES modules under `game/src/` (score, waves, lives, difficulty, powerups, enemies, particles, sound)
- `screenshots/` — 1-play.jpg (cover), 2-title.jpg, 3-gameover.jpg
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=08qhw512&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
