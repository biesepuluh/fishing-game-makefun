[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/biesepuluh/fishing-game-makefun/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/biesepuluh/fishing-game-makefun/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Golden Hour Reel

A cozy cross-section fishing game for the browser, built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).
You fish from a wooden dock while the whole lake is visible at once: sunset sky,
mountains and pine shore above the waterline; god rays, swaying plants, coral and
ten species of fish below it. Plain canvas 2D and ES modules — no libraries, no
network, works fully offline.

## How to play

- **Cast** — the aim angle swings on its own; hold `SPACE` (or click/tap) to charge
  the power meter, release to launch the bait on a parabola. A dotted arc previews
  the flight.
- **Set the depth** — once the bait splashes down it sinks to a target depth;
  `W`/`S` (or arrow keys) raise and lower it between 0.4 m and 9 m. Different
  species live at different depths.
- **Hook** — a tempted fish swims over, nibbles (watch the bobber dip), then bites
  with a `!` and a shrinking timing ring. Press `SPACE` inside the window. Strike
  early in the window for a **PERFECT hook**: consecutive perfects build a combo
  streak that multiplies coin payouts up to ×3, while a late strike or a lost fish
  breaks the streak.
- **Reel** — hold `SPACE` to wind the fish in while the tension meter climbs.
  When the fish telegraphs and **surges**, release or the line snaps; let the line
  go slack too long and the hook shakes free. Strong fish leap out of the water
  near the surface.
- **Lantern Night Festival** — press `F` (it also lights itself at dusk):
  strings of glowing lanterns, fireworks over the mountains and floating
  lanterns on the water for 90 seconds. Every catch pays **+50% coins**, fish
  bite bolder, and the legendary **Golden Koi** rises to swim under the lights.
- **Sunken relic** — a glowing treasure chest (Sunken Crown, Pirate Chest,
  Jade Relic…) rests labelled on the lake bed. Cast deep, past ~7.5 m, right
  over its glow to snag it, then **winch it up**: hold `SPACE` to haul, release
  when it **snags** on the rocks or the tension maxes and it crashes back down.
  Open it for 550–950 coins and a tournament swing; a new relic glints soon after.
- **Panels & keys** — `F` festival, `J` catch journal, `B` tackle shop, `M` mute,
  `P`/`Esc` pause, `R` restart the day.

## What's in the lake

- **10 species** with distinct silhouettes, markings and behaviour: schooling
  Bluegill and Rainbow Trout, bottom-hugging Catfish and armoured Sturgeon,
  patched Koi, torpedo Northern Pike, the sunset-only **Golden Carp**, the
  glowing night-only **Moon Eel**, and the festival-only **Golden Koi** — gold
  with vermilion patches, pearl spots and streaming whiskers. Each has a rarity
  tier, weight range, coin value, depth band and active hours.
- **A living day** — dawn, noon, golden hour and a starry night roll by in about
  six minutes; weather shifts between clear, cloudy and light rain (rain makes
  perch bold and dimples the surface). Morning fog drifts over the water.
- **Storms and the boss** — now and then a storm front rolls over the lake:
  forked lightning, thunder, wind-blown spray and heavy waves, and every fish
  bites bolder. Storms are also when the **Emberback Leviathan** hunts — a huge
  ember-spiked boss fish (18–34 kg) that charges almost any bait and fights in
  three enraging phases, surging faster as its health bar drains. Land it for a
  headline payout and a tournament swing; lose it and the trench keeps it a while.
- **Daily tournament** — you fish against four rival anglers (Mara, Old Finn,
  Suki, Bram) who keep scoring while you fish. Every catch earns points for
  weight and rarity, the boss is worth a bonus, and the live standings ride in
  the HUD pill and under the catch journal. The day ends with your final rank.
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

Screenshot scenes are deterministic: `?shot=catch|reel|journal|cast&seed=1`
(cover = Golden Koi breaching at the Lantern Night Festival, relic glowing
below; reel = winching the Sunken Crown up against a red tension meter).

## Layout

`game/src/` is split into single-purpose modules: `config`, `species`, `world`
(time/weather/palette), `fish` (behaviour AI), `cast` (aim/charge/bait/particles),
`reel` (the tension fight and boss phases), `events` (storm lightning, the
Emberback boss, perfect-hook combo, daily tournament), `economy`
(journal/shop/quests/save), `audio`, `input`, `render-sky`, `render-water`,
`render-fish`, `hud`, `shots`, `main`. The `events` module also owns the
Lantern Night Festival and the sunken-relic winch fight.
