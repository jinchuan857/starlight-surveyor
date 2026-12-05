# Starlight Surveyor

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jinchuan857/starlight-surveyor/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jinchuan857/starlight-surveyor/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A 2D canvas space exploration game for the make.fun bounty
"Make the best space exploration game".

Pilot a survey ship through a hand-built star system. Scan seven worlds,
harvest their resources, decode the Silent Beacon to reveal the hidden
world Nyx Veil, and bring the survey home before fuel and time run out.

## Play

```sh
node serve.ts
# open http://localhost:8080/
```

- WASD / Arrows — thrust
- Click a planet — autopilot there
- E — scan a nearby planet
- SPACE — harvest a scanned planet
- H — return to Hearthgate Station (dock to refuel)
- P — pause, R — restart

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

Screenshots are real renders of this game in a headless browser, staged with
`?shot=start|play|scan|end&seed=7`.
