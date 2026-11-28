# turkey-run-game-01-entry

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Butss20/turkey-run-game-01-entry/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Butss20/turkey-run-game-01-entry/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

The Last Gobble — a turkey's Thanksgiving escape: outrun the farmer from the farmyard, through the barn and the kitchen, to the forest gate. Jump fences, bales and ovens, dodge falling and swinging carving knives, hide in haystacks, collect corn and feathers. Keyboard + mouse, procedural sound, fully offline.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network: the game is static files under `game/`.

### How to play

- **Move:** Arrow keys or WASD — Right hurries, Left dawdles. The farmer gains on you whenever you slow down.
- **Jump:** Space (hold for a higher jump). Click also jumps.
- **Hide:** hold Down inside a haystack to break the farmer's line of sight — he searches, then loses ground.
- **Pause / mute:** P / M.
- **Goal:** reach the forest gate at 2600 m. Get caught by the farmer, or lose all 3 lives to ovens and knives, and dinner is served.
- **Scoring:** distance + corn (10), golden feathers (50); chilli peppers give a speed boost. Your best score is kept in the browser.

### What is inside

- `game/index.html` — the page; `game/src/` — one job per file: `config.js` (tuning, stages, palette), `random.js` (seeded RNG), `audio.js` (procedural WebAudio: gobble, footsteps, alarm sting, win jingle), `input.js` (keyboard + mouse), `world.js` (rules, farmer AI, spawning, events), `render.js` (all canvas drawing), `shots.js` (the `?shot=` scenes), `main.js` (boot and game loop).
- `screenshots/` — four real renders of the game: title, a farmyard chase, the kitchen, and the caught end screen.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — a tiny Node standard-library static server for local play.

---

<sub>Entered on [make.fun](https://make.fun/?ref=1q9chnpq&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
