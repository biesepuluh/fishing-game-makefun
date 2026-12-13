[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/biesepuluh/fishing-game-makefun/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/biesepuluh/fishing-game-makefun/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Golden Hour Reel

A cozy cross-section fishing game for the browser, built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).
You fish from a wooden dock while the whole lake is visible at once: sunset sky,
mountains and pine shore above the waterline; god rays, swaying plants, coral and
nine species of fish below it. Plain canvas 2D and ES modules — no libraries, no
network, works fully offline.

## How to play

- **Cast** — the aim angle swings on its own; hold `SPACE` (or click/tap) to charge
  the power meter, release to launch the bait on a parabola. A dotted arc previews
  the flight.
- **Set the depth** — once the bait splashes down it sinks to a target depth;
  `W`/`S` (or arrow keys) raise and lower it between 0.4 m and 9 m. Different
  species live at different depths.
- **Hook** — a tempted fish swims over, nibbles (watch the bobber dip), then bites
  with a `!` and a shrinking timing ring. Press `SPACE` inside the window.
- **Reel** — hold `SPACE` to wind the fish in while the tension meter climbs.
  When the fish telegraphs and **surges**, release or the line snaps; let the line
  go slack too long and the hook shakes free. Strong fish leap out of the water
  near the surface.
- **Panels & keys** — `J` catch journal, `B` tackle shop, `M` mute, `P`/`Esc`
  pause, `R` restart the day.

## What's in the lake

- **9 species** with distinct silhouettes, markings and behaviour: schooling
  Bluegill and Rainbow Trout, bottom-hugging Catfish and armoured Sturgeon,
  patched Koi, torpedo Northern Pike, the sunset-only **Golden Carp**, and the
  glowing night-only **Moon Eel**. Each has a rarity tier, weight range, coin
  value, depth band and active hours.
- **A living day** — dawn, noon, golden hour and a starry night roll by in about
  six minutes; weather shifts between clear, cloudy and light rain (rain makes
  perch bold and dimples the surface). Morning fog drifts over the water.
- **Economy** — catches pay coins by species and weight. Spend them in the shop
  on better bait (Earthworm → Golden Lure), a stronger rod, tougher line, and a
  night lamp that draws nocturnal fish. The journal records counts and personal
  best weights; a daily quest pays a bonus; the day ends with a summary of the
  day's worth. Progress persists in `localStorage`.
- **Procedural sound** — WebAudio-synthesised water ambience, cast whoosh,
  splashes, nibble and bite dings, reel clicks, line snap and catch arpeggios.
  No audio files.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot scenes are deterministic: `?shot=catch|reel|journal|cast&seed=1`.

## Layout

`game/src/` is split into single-purpose modules: `config`, `species`, `world`
(time/weather/palette), `fish` (behaviour AI), `cast` (aim/charge/bait/particles),
`reel` (the tension fight), `economy` (journal/shop/quests/save), `audio`,
`input`, `render-sky`, `render-water`, `render-fish`, `hud`, `shots`, `main`.
