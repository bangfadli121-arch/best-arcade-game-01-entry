# Lumen Drift — Lantern Keeper

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/bangfadli121-arch/best-arcade-game-01-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/bangfadli121-arch/best-arcade-game-01-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Keep the last sky lantern lit. Drift it with the mouse or arrow keys, catch
the falling fireflies for points and light, dodge the storm moths (each hit
costs one flame), and gather star shards — every three shards relights a lost
flame. The waves grow faster and denser the longer you survive.

## How to play

- **Move:** mouse or arrow keys / WASD
- **Catch:** fireflies (+10, combo bonus), star shards (+50)
- **Avoid:** storm moths (−1 life, brief invulnerability after a hit)
- **Goal:** survive the waves, chase the best score
- **Restart:** R or click on the game-over screen; M mutes the synth sounds

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only (`game/`), no network requests, no build step. All art is
vector drawn on canvas; all sound is synthesised live with WebAudio.

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` and writes `dossier.json`
- `game/index.html` — the page
- `game/src/config.js` — every tunable number
- `game/src/random.js` — seeded random source
- `game/src/world.js` — spawning, falling, catching, waves
- `game/src/render.js` — the night sky, lantern, fireflies, moths, HUD
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/main.js` — bootstrap and frame loop
- `screenshots/` — 4 real renders of the game (1280x480)
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see [LICENSE](LICENSE).
