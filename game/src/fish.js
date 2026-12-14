// Fish entities and their behaviour: bluegill and trout school together,
// catfish and sturgeon hug the bottom, pike patrol like torpedoes, and
// the rare loners drift in only at their special hour. When the bait is
// down, the most tempted fish swims over, nibbles, then bites.

import { clamp, depthToY, dist, rnd, SURFACE_Y, W, yToDepth } from './config.js';
import { SPECIES, speciesActiveAt } from './species.js';
import { isNight } from './world.js';
import { playBite, playNibble } from './audio.js';

let nextFishId = 1;

export function spawnFish(G, speciesId = null, atX = null) {
  // The Golden Koi never spawns by chance — the festival summons it.
  const active = SPECIES.filter((s) => s.id !== 'goldenkoi' && speciesActiveAt(s, G.hour));
  const sp = speciesId
    ? SPECIES.find((s) => s.id === speciesId)
    : weightedPick(active, G);
  const depthM = rnd(sp.depthM[0], sp.depthM[1]);
  const fish = {
    id: nextFishId++,
    sp,
    x: atX ?? rnd(430, W - 90),
    y: depthToY(depthM),
    dir: rnd() < 0.5 ? -1 : 1,
    speed: rnd(16, 34) * (sp.behaviour === 'bottom' ? 0.45 : 1),
    homeDepthM: depthM,
    phase: rnd(0, Math.PI * 2),
    state: 'swim', // swim | approach | nibble | bite | hooked | flee | caught
    interest: 0,
    nibbleT: 0,
    fleeT: 0,
    scale: rnd(0.82, 1.18),
    turnT: rnd(2, 7),
  };
  G.fishes.push(fish);
  return fish;
}

function weightedPick(active, G) {
  // Common fish dominate; better bait and a night lamp tilt the odds.
  const weights = active.map((s) => {
    let w = [26, 9, 3.2, 1.1, 0.55, 0.4][s.rarityTier];
    w *= 1 + G.upgrades.bait * 0.55 * s.rarityTier;
    if (isNight(G.hour)) w *= 1 + G.upgrades.lamp * 0.5;
    if (G.weather === 'rain' && s.id === 'perch') w *= 2.4;
    if (G.weather === 'rain' && s.id === 'catfish') w *= 1.7;
    return w;
  });
  let roll = rnd(0, weights.reduce((a, b) => a + b, 0));
  for (let i = 0; i < active.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return active[i];
  }
  return active[0];
}

export function maintainPopulation(G) {
  const target = 15;
  // Fish whose hour has passed drift away and despawn off-screen.
  G.fishes = G.fishes.filter((f) =>
    f.state === 'hooked' || f.state === 'caught' ||
    ((speciesActiveAt(f.sp, G.hour) || (f.sp.id === 'goldenkoi' && G.festival?.active)) &&
      f.x > 330 && f.x < W + 60));
  let guard = 0;
  while (G.fishes.length < target && guard++ < 20) spawnFish(G);
}

// How tempted a fish is by the current bait: depth match, bait quality
// versus rarity, lamp light at night, rain boldness.
function temptation(G, fish) {
  const baitDepth = yToDepth(G.bait.y);
  const [lo, hi] = fish.sp.depthM;
  const depthFit = baitDepth >= lo - 0.7 && baitDepth <= hi + 0.7 ? 1 : 0.12;
  const baitFit = clamp(1.15 - fish.sp.rarityTier * 0.32 + G.upgrades.bait * 0.34, 0.06, 1.3);
  const lampFit = isNight(G.hour) ? 0.45 + G.upgrades.lamp * 0.4 : 1;
  const rainFit = G.weather === 'storm' ? 1.7 : G.weather === 'rain' ? 1.35 : 1;
  const nearFit = clamp(1.25 - dist(fish.x, fish.y, G.bait.x, G.bait.y) / 900, 0.25, 1.2);
  // The boss is not tempted like other fish: in its storm it charges
  // almost any bait that lands in open water, depth be damned.
  if (fish.boss) return 2.6 * nearFit;
  // Festival lanterns make the whole lake bold, and the Golden Koi
  // circles the light looking for exactly your bait.
  const festivalFit = G.festival?.active ? 1.4 : 1;
  if (fish.sp.id === 'goldenkoi') return 2.2 * nearFit * festivalFit;
  return depthFit * baitFit * lampFit * rainFit * nearFit * festivalFit;
}

export function updateFish(G, dt) {
  const baitDown = G.phase === 'wait' && G.bait.inWater;
  let champion = null;
  let championScore = 0.34; // minimum temptation before anyone commits

  for (const fish of G.fishes) {
    fish.phase += dt * (2.2 + fish.speed * 0.05);
    if (fish.state === 'hooked' || fish.state === 'caught') continue;

    if (fish.state === 'flee') {
      fish.fleeT -= dt;
      fish.x += fish.dir * 230 * dt;
      fish.y += Math.sin(fish.phase * 3) * 30 * dt;
      if (fish.fleeT <= 0) fish.state = 'swim';
      continue;
    }

    if (baitDown && fish.state === 'swim') {
      const score = temptation(G, fish);
      if (score > championScore) { championScore = score; champion = fish; }
    }

    if (fish.state === 'approach' || fish.state === 'nibble') {
      if (!baitDown) { fish.state = 'swim'; continue; }
      approachBait(G, fish, dt);
      continue;
    }

    swimWander(G, fish, dt);
  }

  if (champion && !G.fishes.some((f) => f.state === 'approach' || f.state === 'nibble')) {
    champion.state = 'approach';
    champion.interest = 0;
  }
}

function swimWander(G, fish, dt) {
  fish.turnT -= dt;
  if (fish.turnT <= 0) {
    fish.turnT = rnd(2.5, 8);
    if (rnd() < 0.55) fish.dir *= -1;
    fish.homeDepthM = clamp(fish.homeDepthM + rnd(-0.9, 0.9), fish.sp.depthM[0], fish.sp.depthM[1]);
  }
  // Schooling fish loosely follow the nearest schoolmate of their species.
  if (fish.sp.behaviour === 'school') {
    const mate = G.fishes.find((f) => f !== fish && f.sp.id === fish.sp.id && f.state === 'swim');
    if (mate && dist(fish.x, fish.y, mate.x, mate.y) > 130) {
      fish.dir = mate.x > fish.x ? 1 : -1;
      fish.homeDepthM = clamp(yToDepth(mate.y) + rnd(-0.4, 0.4), fish.sp.depthM[0], fish.sp.depthM[1]);
    }
  }
  fish.x += fish.dir * fish.speed * dt;
  const targetY = depthToY(fish.homeDepthM) + Math.sin(fish.phase * 0.7) * 7;
  fish.y += (targetY - fish.y) * Math.min(1, dt * 1.4);
  if (fish.x < 400) { fish.x = 400; fish.dir = 1; }
  if (fish.x > W - 70) { fish.x = W - 70; fish.dir = -1; }
  fish.y = clamp(fish.y, SURFACE_Y + 26, depthToY(8.9));
}

function approachBait(G, fish, dt) {
  const bait = G.bait;
  const mouthX = fish.x + fish.dir * fish.sp.len * 0.42 * fish.scale;
  const d = dist(mouthX, fish.y, bait.x, bait.y);
  fish.dir = bait.x >= fish.x ? 1 : -1;

  if (fish.state === 'approach') {
    const speed = 88 + fish.sp.strength * 30;
    fish.x += clamp(bait.x - fish.dir * fish.sp.len * 0.42 * fish.scale - fish.x, -speed * dt, speed * dt);
    fish.y += clamp(bait.y - fish.y, -speed * 0.75 * dt, speed * 0.75 * dt);
    if (d < 26) {
      fish.state = 'nibble';
      fish.nibbleT = rnd(0.7, 1.6) / (0.7 + G.upgrades.bait * 0.25);
      G.bobberDip = 0.35;
      playNibble();
    }
    return;
  }

  // Nibbling: hover at the bait, dip the bobber, then commit to a bite.
  fish.x += Math.sin(G.t * 7 + fish.phase) * 6 * dt;
  fish.y += (bait.y - fish.y) * Math.min(1, dt * 5);
  fish.nibbleT -= dt;
  if (rnd() < dt * 2.2) { G.bobberDip = 0.5; playNibble(); }
  if (fish.nibbleT <= 0) {
    fish.state = 'bite';
    G.phase = 'bite';
    G.biteFish = fish;
    G.biteWindow = Math.max(0.65, 1.05 - fish.sp.rarityTier * 0.07);
    G.bobberDip = 1;
    playBite();
  }
}

export function scareFish(G, fish) {
  if (!fish) return;
  fish.state = 'flee';
  fish.fleeT = rnd(1.2, 2.2);
  fish.dir = fish.x > 640 ? 1 : -1;
}
