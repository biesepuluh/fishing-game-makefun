// Deterministic screenshot scenes behind ?shot=catch|reel|journal|cast.
// Each one stages a real game state — same renderer, same HUD — posed
// at the exact moment that tells the story: the golden carp bursting
// from the sunset water, a pike surging against a red tension meter,
// the journal and shop on a rainy night, and a full-power dawn cast.

import { SURFACE_Y } from './config.js';
import { spawnFish } from './fish.js';
import { spawnBubbles, spawnRipple, spawnSparkles, spawnSplash } from './cast.js';
import { maxTension } from './economy.js';

function place(G, speciesId, x, y, dir, scale, phase) {
  const fish = spawnFish(G, speciesId, x);
  fish.x = x;
  fish.y = y;
  fish.dir = dir;
  fish.scale = scale;
  fish.phase = phase;
  fish.state = 'swim';
  return fish;
}

function baseState(G) {
  G.t = 14.35;
  G.day = 3;
  G.coins = 1240;
  G.caught = 12;
  G.dayCoins = 486;
  G.dayCaught = 7;
  G.dayBest = { speciesId: 'goldencarp', weightKg: 8.4 };
  G.upgrades = { bait: 2, rod: 1, line: 2, lamp: 1 };
  G.quest = { kind: 'species', speciesId: 'trout', need: 3, reward: 150, text: 'Catch 3 Rainbow Trout', progress: 2, done: false };
  G.journal = {
    bluegill: { count: 14, best: 0.8 },
    perch: { count: 9, best: 1.3 },
    trout: { count: 6, best: 3.0 },
    catfish: { count: 3, best: 7.4 },
    koi: { count: 2, best: 4.6 },
    pike: { count: 1, best: 9.8 },
    goldencarp: { count: 1, best: 8.4 },
  };
}

function stageCatch(G) {
  G.hour = 17.55;
  G.weather = 'clear';
  place(G, 'koi', 560, 430, 1, 1.05, 2.1);
  place(G, 'trout', 980, 392, -1, 0.95, 4.0);
  place(G, 'trout', 1064, 428, -1, 0.85, 5.2);
  place(G, 'bluegill', 700, 512, 1, 0.95, 1.3);
  place(G, 'bluegill', 772, 548, 1, 0.85, 3.4);
  place(G, 'catfish', 1010, 624, -1, 1.1, 0.6);
  place(G, 'perch', 470, 560, 1, 0.9, 2.8);

  const carp = place(G, 'goldencarp', 882, 266, -1, 1.55, 3.1);
  carp.state = 'hooked';
  carp.struggle = 0.8;
  carp.leap = { t: 0.34, dur: 0.72, fromX: 884, fromY: 336 };
  carp.leapAngle = -0.22;
  G.hooked = carp;
  G.phase = 'fight';
  G.fight = {
    progress: 0.78, tension: maxTension(G) * 0.52, slackT: 0,
    surgeState: 'calm', surgeT: 2, startX: 980, startY: 420,
    clickT: 0, leapT: 2, elapsed: 6,
  };
  G.rodBend = 0.92;
  G.bendTarget = carp;
  G.banner = {
    title: 'GOLDEN CARP!',
    sub: '8.4 kg · +612 coins · Legendary',
    color: '#ffc93c',
    start: G.t - 0.6,
    until: G.t + 99,
  };
  spawnSplash(G, 902, SURFACE_Y, 1.5);
  spawnSplash(G, 846, SURFACE_Y, 0.9);
  spawnRipple(G, 882, true);
  spawnRipple(G, 882, false);
  spawnSparkles(G, 882, 260, 22);
  // Freeze the droplets mid-flight, arcing off the carp's body.
  for (const p of G.particles) {
    if (p.color === '210,240,255') {
      p.x += p.vx * 0.34;
      p.y += p.vy * 0.34 + 44;
      p.life = p.maxLife * 0.4;
    }
  }
}

function stageReel(G) {
  G.hour = 19.55;
  G.weather = 'cloudy';
  G.coins = 860;
  G.caught = 9;
  place(G, 'sturgeon', 548, 596, 1, 1.08, 1.1);
  place(G, 'catfish', 1010, 624, -1, 1.05, 2.4);
  place(G, 'trout', 520, 404, 1, 0.95, 3.3);
  place(G, 'perch', 1040, 452, -1, 0.9, 0.8);
  place(G, 'perch', 1124, 492, -1, 0.82, 2.0);
  place(G, 'koi', 700, 512, 1, 1.0, 4.4);
  place(G, 'bluegill', 470, 486, 1, 0.9, 1.7);

  const pike = place(G, 'pike', 892, 466, -1, 1.22, 5.0);
  pike.state = 'hooked';
  pike.struggle = 1;
  G.hooked = pike;
  G.phase = 'fight';
  G.fight = {
    progress: 0.34, tension: maxTension(G) * 0.88, slackT: 0,
    surgeState: 'surge', surgeT: 1, startX: 1020, startY: 500,
    clickT: 0, leapT: 2, elapsed: 4,
  };
  G.rodBend = 1.05;
  G.bendTarget = pike;
  spawnBubbles(G, 850, 466, 22);
  spawnBubbles(G, 940, 440, 12);
  for (const p of G.particles) {
    p.x += p.vx * 0.5;
    p.y += p.vy * 0.5;
    p.life = p.maxLife * 0.35;
  }
}

function stageJournal(G) {
  G.hour = 21.6;
  G.weather = 'rain';
  place(G, 'mooneel', 880, 540, -1, 1.15, 2.6);
  place(G, 'catfish', 560, 626, 1, 1.1, 1.2);
  place(G, 'bluegill', 700, 440, 1, 0.9, 3.0);
  G.phase = 'idle';
  G.panel = 'journal';
}

function stageCast(G) {
  G.hour = 7.05;
  G.weather = 'clear';
  G.coins = 340;
  G.caught = 5;
  G.day = 2;
  G.dayCoins = 128;
  G.dayCaught = 3;
  G.dayBest = { speciesId: 'trout', weightKg: 2.6 };
  G.quest = { kind: 'count', need: 6, reward: 130, text: 'Catch 6 fish today', progress: 3, done: false };
  place(G, 'trout', 820, 420, -1, 1.0, 2.2);
  place(G, 'trout', 912, 456, -1, 0.88, 3.6);
  place(G, 'bluegill', 640, 500, 1, 0.95, 1.0);
  place(G, 'bluegill', 716, 536, 1, 0.85, 4.1);
  place(G, 'koi', 1046, 520, -1, 1.05, 5.0);
  place(G, 'perch', 520, 580, 1, 0.9, 0.4);
  place(G, 'catfish', 1046, 640, -1, 1.08, 2.9);
  G.phase = 'charge';
  G.power = 92;
  G.lockedAngle = 29;
  spawnRipple(G, 560);
  spawnRipple(G, 980);
}

export function stageShot(G, name) {
  baseState(G);
  if (name === 'reel') stageReel(G);
  else if (name === 'journal') stageJournal(G);
  else if (name === 'cast') stageCast(G);
  else stageCatch(G);
}
