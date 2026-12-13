# Build log — Golden Hour Reel

Built in one session after the bounty opened (13 Dec 2026, 19:00 WIB), starting
from the official make.fun game starter kit.

- Chose a cross-section lake (sky + visible underwater world in one frame) so
  every screenshot shows the angler, the line, the fish and the HUD at once.
- Wrote the game as 14 single-purpose ES modules under `game/src/` (~108 KB of
  source, inside the dossier text cap): species data, day/weather palette
  keyframes, fish behaviour AI (schooling / bottom / predator / loner), cast
  physics with oscillating angle + power meter, a tension-meter reel fight with
  telegraphed surges, journal/shop/quest economy with localStorage, and fully
  procedural WebAudio.
- Nine hand-drawn species silhouettes on canvas (bars, rainbow band, koi
  patches, pike teeth, sturgeon scutes, golden scales, glowing moon eel).
- Staged four deterministic `?shot=` scenes (golden carp leap at sunset, pike
  surge on a red tension meter, journal + shop on a rainy night, full-power
  dawn cast in fog) and captured them with headless Chrome at 1280×720,
  iterating on layout overlaps and readability at thumbnail size.
- Verified: `node --check` on every module, zero console/page errors across the
  four shot scenes and live play (scripted cast → wait → reel-in via CDP),
  dossier built with `node main.ts` inside all caps.

## v2 — storm, boss, combo, tournament (14 Dec 2026)

Round 1 placed mid-field, so v2 adds the big moments the cover was missing,
all in a new `events` module wired through the existing loop:

- **Storm weather** joins clear/cloudy/rain: darkened palette, forked seeded
  lightning with sky flash and procedural thunder, slanted heavy rain,
  wind-blown spray, taller surface waves, bolder fish.
- **Emberback Leviathan boss**: only surfaces during a storm, cruises deep
  and obvious, charges almost any bait, and fights in three enraging phases
  (surges quicken as its ember health bar drains). Ember dorsal spikes,
  glowing flank cracks and a furious eye are drawn over the sturgeon body.
- **Perfect-hook combo**: hook strikes are graded PERFECT / GREAT / GOOD by
  where they land in the bite window; perfects stack a streak that
  multiplies coin payouts up to ×3, shown in a HUD pill and a grade flash.
- **Daily tournament**: four named rival anglers score on their own clocks;
  catches earn points for weight and rarity (boss = bonus), standings show
  in the HUD and under the journal, and the day summary reports final rank.
- Screenshots restaged around the new systems: the boss breaching at stormy
  golden hour on a perfect-hook streak (cover), a pike surge under lightning,
  journal + shop with the tournament board, and the dawn cast. Recaptured
  with headless Chrome at 1280×720, re-verified with `node --check`, a
  console-error sweep of all four scenes plus live play, and a dossier
  rebuild inside the kit caps.
