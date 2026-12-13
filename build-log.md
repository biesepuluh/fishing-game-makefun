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
