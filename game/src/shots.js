// Deterministic screenshot scenes behind ?shot=catch|reel|journal|cast.
// Each one stages a real game state — same renderer, same HUD — posed
// at the exact moment that tells the story: the Golden Koi bursting
// from lantern-lit festival water under fireworks (the cover), the
// sunken relic being winched up against a red tension meter, the
// journal and shop on a rainy night, and a full-power dawn cast.

import { SURFACE_Y } from './config.js';
import { spawnFish } from './fish.js';
import { spawnBubbles, spawnRipple, spawnSparkles, spawnSplash } from './cast.js';
import { maxTension } from './economy.js';
import { ensureEventState } from './events.js';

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
  ensureEventState(G);
  G.combo = { streak: 3, best: 5, lastGrade: 'PERFECT', gradeT: G.t - 0.35 };
  G.tournament = {
    points: 1315,
    rank: 1,
    rivals: [
      { name: 'Mara the Patient', points: 1180, pace: 0.55 },
      { name: 'Old Finn', points: 1045, pace: 0.77 },
      { name: 'Suki Castsfar', points: 920, pace: 0.99 },
      { name: 'Bram Bottomline', points: 760, pace: 1.21 },
    ],
  };
  G.storm = { flash: 0, boltX: 1120, boltSeed: 424242, nextBoltT: 99 };
  G.boss = { fishId: null, defeated: 0, nextAt: 0, announced: false };
  G.festival = { active: false, until: 0, cooldownUntil: 0, lastAutoDay: -1, fireworks: [], nextFireworkT: 99, koiTimer: 99 };
  G.treasure = {
    x: 1046, y: 676, state: 'sunk', name: 'Sunken Crown', value: 750, opened: 0,
    respawnAt: 0, snagT: 0, startX: 1046, progress: 0, tension: 0, slackT: 0,
    surgeState: 'calm', surgeT: 99,
  };
}

function lightFestival(G, secondsLeft) {
  G.festival.active = true;
  G.festival.until = G.t + secondsLeft;
  G.festival.fireworks = [
    { x: 1148, y: 146, t: 0.42, dur: 1.15, color: '#ff7a9c', seed: 0.4 },
    { x: 452, y: 122, t: 0.68, dur: 1.25, color: '#7fe8ff', seed: 1.7 },
    { x: 876, y: 82, t: 0.24, dur: 1.05, color: '#ffd65a', seed: 3.1 },
  ];
}

function stageCatch(G) {
  // The cover: Lantern Night Festival at dusk — lantern strings and
  // fireworks over the shore, floating lanterns on the water, the
  // legendary Golden Koi breaching on the line mid perfect-hook
  // streak, and the Sunken Crown glowing on the lake bed below.
  G.hour = 19.85;
  G.weather = 'clear';
  G.coins = 2480;
  G.caught = 13;
  lightFestival(G, 64);
  G.quest = { kind: 'species', speciesId: 'trout', need: 3, reward: 150, text: 'Catch 3 Trout', progress: 2, done: false };
  place(G, 'koi', 560, 438, 1, 1.05, 2.1);
  place(G, 'mooneel', 700, 540, 1, 1.0, 2.6);
  place(G, 'trout', 600, 392, -1, 0.9, 4.0);
  place(G, 'bluegill', 760, 500, 1, 0.95, 1.3);
  place(G, 'bluegill', 828, 536, 1, 0.85, 3.4);
  place(G, 'catfish', 620, 626, -1, 1.05, 0.6);
  place(G, 'perch', 470, 560, 1, 0.9, 2.8);

  const koi = place(G, 'goldenkoi', 946, 252, -1, 1.85, 3.1);
  koi.state = 'hooked';
  koi.struggle = 1;
  koi.leap = { t: 0.36, dur: 0.8, fromX: 980, fromY: 348 };
  koi.leapAngle = -0.42;
  G.hooked = koi;
  G.phase = 'fight';
  G.fight = {
    progress: 0.68, tension: maxTension(G) * 0.72, slackT: 0,
    surgeState: 'telegraph', surgeT: 0.4, startX: 1040, startY: 470,
    clickT: 0, leapT: 2, elapsed: 9,
  };
  G.rodBend = 1.05;
  G.bendTarget = koi;
  G.banner = {
    title: '🏮 LANTERN NIGHT FESTIVAL!',
    sub: 'GOLDEN KOI 9.8 kg · coins +50% · 💎 Sunken Crown below!',
    color: '#ffb36b',
    x: 752, y: 122, w: 620,
    start: G.t - 0.6,
    until: G.t + 99,
  };
  spawnSplash(G, 990, SURFACE_Y, 1.9);
  spawnSplash(G, 900, SURFACE_Y, 1.2);
  spawnRipple(G, 946, true);
  spawnRipple(G, 946, false);
  spawnSparkles(G, 946, 240, 30);
  // Freeze the droplets mid-flight, arcing off the koi's body.
  for (const p of G.particles) {
    if (p.color === '210,240,255') {
      p.x += p.vx * 0.34;
      p.y += p.vy * 0.34 + 44;
      p.life = p.maxLife * 0.4;
    }
  }
}

function stageReel(G) {
  // The relic winch: the Sunken Crown halfway up the water column,
  // snagged on the rocks with the tension meter in the red, festival
  // lanterns still burning overhead.
  G.hour = 20.4;
  G.weather = 'clear';
  lightFestival(G, 38);
  G.combo.streak = 2;
  G.combo.gradeT = -99;
  G.tournament.points = 980;
  G.tournament.rank = 2;
  G.coins = 860;
  G.caught = 9;
  place(G, 'sturgeon', 548, 596, 1, 1.08, 1.1);
  place(G, 'catfish', 1080, 624, -1, 1.05, 2.4);
  place(G, 'mooneel', 1020, 470, -1, 1.05, 2.6);
  place(G, 'perch', 1040, 420, -1, 0.9, 0.8);
  place(G, 'koi', 560, 452, 1, 1.0, 4.4);
  place(G, 'bluegill', 470, 500, 1, 0.9, 1.7);
  place(G, 'goldenkoi', 1140, 540, -1, 1.15, 5.0);

  G.phase = 'treasure';
  G.treasure = {
    x: 800, y: 492, state: 'hooked', name: 'Sunken Crown', value: 750, opened: 0,
    respawnAt: 0, snagT: 0, startX: 1046, progress: 0.46, tension: 86, slackT: 0,
    surgeState: 'snag', surgeT: 0.8,
  };
  G.bait = { x: 800, y: 492, vx: 0, vy: 0, inWater: true, targetDepthM: 8.4 };
  G.rodBend = 1.08;
  G.bendTarget = G.treasure;
  spawnBubbles(G, 770, 480, 22);
  spawnBubbles(G, 840, 520, 14);
  spawnRipple(G, 800, true);
  for (const p of G.particles) {
    p.x += p.vx * 0.5;
    p.y += p.vy * 0.5;
    p.life = p.maxLife * 0.35;
  }
}

function stageJournal(G) {
  G.hour = 21.6;
  G.weather = 'rain';
  G.journal.sturgeon = { count: 1, best: 24.6 };
  G.journal.goldenkoi = { count: 1, best: 9.8 };
  G.dayBest = { speciesId: 'goldenkoi', weightKg: 9.8 };
  place(G, 'mooneel', 880, 540, -1, 1.15, 2.6);
  place(G, 'catfish', 560, 626, 1, 1.1, 1.2);
  place(G, 'bluegill', 700, 440, 1, 0.9, 3.0);
  G.phase = 'idle';
  G.panel = 'journal';
}

function stageCast(G) {
  G.hour = 7.05;
  G.weather = 'clear';
  G.combo.streak = 1;
  G.combo.gradeT = -99;
  G.tournament.points = 640;
  G.tournament.rank = 3;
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
  place(G, 'catfish', 690, 640, -1, 1.08, 2.9);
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
