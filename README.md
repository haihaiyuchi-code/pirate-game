# Tide of Treasure — a pirate game

[![Make.fun bounty](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Rank](https://make.fun/badge/best-pirate-game-20261130-1000/haihaiyuchi-code/pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Reward](https://make.fun/badge/best-pirate-game-20261130-1000/haihaiyuchi-code/pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

**Tide of Treasure** is a complete, original, top-down pirate game that runs entirely
offline in a desktop browser — no network requests, no downloads, no libraries. Open
`game/index.html` and play.

You are **Captain Mara Vane** of the sloop **The Gilded Gull**, sailing a charted sea for
**1000 gold** — or sink all **5 waves** of enemy sloops — to become a Pirate Legend.

## How to play

| Control | Action |
| --- | --- |
| ← → or A / D | Steer the rudder |
| ↑ ↓ or W / S | Work the sails (speed) |
| Space or mouse click | Fire cannons at the aim point |
| P | Pause |
| M | Mute |
| R or Enter | Sail again after the game ends |

- **Sink enemy sloops** with cannon fire (3 hits each; the dashed arc on the water shows
  your firing cone, 300 px ahead of the bow).
- **Dig up the golden X** on the chart — sail over it for gold.
- **Salvage barrels** for cannonballs and an extra crew hand.
- **Mind the rocks and whirlpools**: rocks cost hull and crew, whirlpools drag you in.
- Sinking 3 ships recruits a crew hand (up to 16). Clearing a wave pays a bonus and
  brings tougher sails on the horizon. Your best score is kept in the browser.

## Screenshots

![Title](screenshots/1-start.jpg)
![Sailing and fighting](screenshots/2-play.jpg)
![Mid-broadside, wave 5](screenshots/3-battle.jpg)
![Sunk to the deep](screenshots/4-end.jpg)

The screenshots are staged frames of real play: `game/src/shots.js` sails the same rules
with an autopilot from a fixed seed (`?shot=start|play|battle|end&seed=1` reproduces them).

## Files

- `game/index.html` — the entry point; open it in any desktop browser.
- `game/src/` — the game itself, plain ES modules: `config.js` (all the numbers),
  `random.js` (seeded random), `world.js` (rules), `render.js` (the chart, drawn on one
  canvas), `input.js`, `audio.js` (synthesized sound effects, no audio files),
  `shots.js` (the screenshot scenes), `main.js` (the loop).
- `screenshots/` — the four bounty screenshots.
- `shots.json` — which scene each screenshot is.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json`.
- `serve.ts` — a tiny local server for development (`node serve.ts`, then
  http://localhost:8080).
- `LICENSE` — MIT.

## Development

```sh
node serve.ts            # play at http://localhost:8080
# reproduce a screenshot frame:
#   http://localhost:8080/?shot=play&seed=1
```

## License

MIT — see [LICENSE](LICENSE).
