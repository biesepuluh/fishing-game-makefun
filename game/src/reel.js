// The fight: hold to reel the fish in, but ease off when it surges or
// the tension meter climbs into the red and the line snaps. Let the
// line go slack for too long and the fish shakes the hook free.

import { clamp, rnd, SURFACE_Y } from './config.js';
import { maxTension, reelPower } from './economy.js';
import { spawnBubbles, spawnRipple, spawnSplash } from './cast.js';
import { playHook, playReelClick, playSplash } from './audio.js';

export function startFight(G, fish) {
  fish.state = 'hooked';
  G.hooked = fish;
  G.phase = 'fight';
  G.fight = {
    progress: 0.04,
    tension: maxTension(G) * 0.34,
    slackT: 0,
    surgeState: 'calm', // calm | telegraph | surge
    surgeT: rnd(1.4, 2.4),
    startX: fish.x,
    startY: fish.y,
    clickT: 0,
    leapT: rnd(1.2, 2.2),
    elapsed: 0,
  };
  G.bait.inWater = false;
  playHook();
  spawnBubbles(G, fish.x, fish.y, 12);
}

// Returns 'caught', 'snapped', 'escaped' or null while the fight runs.
export function updateFight(G, dt, holding) {
  const fish = G.hooked;
  const fight = G.fight;
  const cap = maxTension(G);
  const strength = fish.sp.strength;
  fight.elapsed += dt;

  updateSurgeCycle(G, dt);

  const surging = fight.surgeState === 'surge';
  if (holding) {
    const rise = (24 + strength * 21 + (surging ? 62 + strength * 30 : 0)) * (100 / cap);
    fight.tension += rise * dt * (cap / 100);
    fight.clickT -= dt;
    if (fight.clickT <= 0) { fight.clickT = 0.09; playReelClick(); }
    if (fight.tension < cap * 0.94) {
      fight.progress += (dt * 0.155 * reelPower(G)) / (0.55 + strength * 0.75);
    }
  } else {
    fight.tension -= 58 * dt;
    if (surging) fight.progress -= dt * 0.045 * strength;
  }
  fight.tension = clamp(fight.tension, 0, cap * 1.05);
  fight.progress = clamp(fight.progress, 0, 1);

  // Slack line: the hook works loose.
  if (fight.tension < cap * 0.09 && fight.elapsed > 1) fight.slackT += dt;
  else fight.slackT = Math.max(0, fight.slackT - dt * 2);
  if (fight.slackT > 2.6) return 'escaped';
  if (fight.tension >= cap) return 'snapped';
  if (fight.progress >= 1) return 'caught';

  positionFightingFish(G, dt, holding);
  return null;
}

// The Emberback fights in three tempers. Each third of its stamina
// you burn makes the next phase surge sooner and harder, announced
// so the player can feel the fight change gears.
function updateBossPhase(G) {
  const fish = G.hooked;
  if (!fish || !fish.boss) return 1;
  const phase = G.fight.progress > 0.66 ? 3 : G.fight.progress > 0.33 ? 2 : 1;
  if (phase !== (G.fight.bossPhase || 1)) {
    G.fight.bossPhase = phase;
    G.toast = {
      text: phase === 2 ? '🔥 The Emberback ENRAGES — surges come faster!' : '🔥 FINAL PHASE — hold on, it is nearly yours!',
      until: G.t + 3.2,
    };
    spawnBubbles(G, fish.x, fish.y, 26);
  }
  return phase;
}

function updateSurgeCycle(G, dt) {
  const fight = G.fight;
  const bossPhase = updateBossPhase(G);
  fight.surgeT -= dt * (1 + (bossPhase - 1) * 0.45);
  if (fight.surgeT > 0) return;
  if (fight.surgeState === 'calm') {
    fight.surgeState = 'telegraph';
    fight.surgeT = 0.55;
  } else if (fight.surgeState === 'telegraph') {
    fight.surgeState = 'surge';
    fight.surgeT = rnd(0.85, 1.35);
    spawnBubbles(G, G.hooked.x, G.hooked.y, 10);
  } else {
    fight.surgeState = 'calm';
    fight.surgeT = rnd(1.5, 2.8) / (0.7 + G.hooked.sp.strength * 0.4);
  }
}

function positionFightingFish(G, dt, holding) {
  const fish = G.hooked;
  const fight = G.fight;
  const surging = fight.surgeState === 'surge';
  const pullback = surging ? 46 + fish.sp.strength * 26 : 0;
  const targetX = fight.startX + (452 - fight.startX) * fight.progress + pullback;
  const targetY = fight.startY + (SURFACE_Y + 52 - fight.startY) * Math.pow(fight.progress, 1.25);
  fish.x += (targetX - fish.x) * Math.min(1, dt * 3.2);
  fish.y += (targetY - fish.y) * Math.min(1, dt * 3.2);
  fish.dir = -1; // facing the dock, fighting toward open water
  fish.phase += dt * (surging ? 16 : holding ? 10 : 6);
  fish.struggle = surging ? 1 : holding ? 0.55 : 0.25;

  if (rnd() < dt * 6) spawnBubbles(G, fish.x - 30, fish.y, 2);

  // Near the surface a strong fish bursts out of the water.
  fight.leapT -= dt;
  if (fight.progress > 0.62 && fight.leapT <= 0 && fish.y < SURFACE_Y + 120) {
    fight.leapT = rnd(1.6, 3);
    fish.leap = { t: 0, dur: 0.72, fromX: fish.x, fromY: fish.y };
    spawnSplash(G, fish.x, SURFACE_Y, 0.9);
    spawnRipple(G, fish.x, true);
    playSplash(true);
  }
  if (fish.leap) {
    fish.leap.t += dt;
    const k = fish.leap.t / fish.leap.dur;
    if (k >= 1) {
      fish.leap = null;
      spawnSplash(G, fish.x, SURFACE_Y, 0.8);
      spawnRipple(G, fish.x, true);
    } else {
      fish.x = fish.leap.fromX + Math.sin(k * Math.PI) * -34;
      fish.y = SURFACE_Y + 30 - Math.sin(k * Math.PI) * 118;
      fish.leapAngle = -0.7 + k * 1.5;
    }
  }
}

export const tensionFraction = (G) => (G.fight ? G.fight.tension / maxTension(G) : 0);
export const fishStamina = (G) => (G.fight ? 1 - G.fight.progress : 1);
