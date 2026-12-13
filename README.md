# Nuomici Maze 🍡

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/honeyboo7/nuomici-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/honeyboo7/nuomici-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A pink mochi maze adventure for the make.fun best-maze-game competition.

MOCHI'S STARFOG MAZE · A LITTLE GUIDE THROUGH THE MIST — the little pink
mochi leaves a bright trail as it walks the fog, and three stars open the
glowing exit.

Walk the little pink mochi through the fog: WASD / arrow keys (or click a
cell to walk there). Each of the 3 levels (12×12 Garden, 18×18 Blossom,
24×24 Midnight) hides 3 stars in different corners and side branches —
collect all 3 and the golden exit unlocks. The minimap fills in as you explore; the clock and step
count keep the run honest.

- Play: `node serve.ts`, then open http://localhost:8080
- Screenshots: `node shoot.mjs` (staged from real gameplay, 1280×720)
- Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

No libraries, no network requests, no external assets — everything is
canvas-drawn and Web-Audio-synthesized in `game/`.
