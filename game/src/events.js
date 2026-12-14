// The lake's big moments, layered over the everyday cast-and-reel loop:
// a storm front that rolls in with lightning, the Emberback Leviathan
// boss that only hunts while the sky is angry, a perfect-hook combo
// streak that multiplies coin payouts, a daily tournament against four
// rival anglers, the Lantern Night Festival (lanterns, fireworks, the
// legendary Golden Koi and +50% coins) and a sunken relic on the lake
// bed that deep casts can snag and winch up for a treasure payout.

import { clamp, rnd, yToDepth } from './config.js';
import { spawnFish } from './fish.js';
import { playThunder } from './audio.js';

export const BOSS_NAME = 'Emberback Leviathan';
const RIVAL_NAMES = ['Mara the Patient', 'Old Finn', 'Suki Castsfar', 'Bram Bottomline'];

// Every event system keeps its state in one place on G, created lazily
// so older saves and the screenshot scenes can adopt it without fuss.
export function ensureEventState(G) {
  if (!G.combo) G.combo = { streak: 0, best: 0, lastGrade: null, gradeT: -99 };
  if (!G.tournament) G.tournament = freshTournament();
  if (!G.storm) G.storm = { flash: 0, boltX: 900, boltSeed: 1, nextBoltT: 2.5 };
  if (!G.boss) G.boss = { fishId: null, defeated: 0, nextAt: 55, announced: false };
  if (!G.festival) {
    G.festival = { active: false, until: 0, cooldownUntil: 0, lastAutoDay: -1, fireworks: [], nextFireworkT: 0, koiTimer: 0 };
  }
  if (!G.treasure) G.treasure = freshTreasure(1020);
  return G;
}

function freshTournament() {
  return {
    points: 0,
    rank: 5,
    rivals: RIVAL_NAMES.map((name, i) => ({
      name,
      points: 40 + i * 35,
      pace: 0.55 + i * 0.22, // points per second of fishing, roughly
    })),
  };
}

export function resetTournament(G) {
  ensureEventState(G);
  G.tournament = freshTournament();
}

// --- perfect-hook combo --------------------------------------------------

// The bite window shrinks from full to empty; where the hook lands in
// that window grades the strike. Fast hands build the streak, and the
// streak is what the coin payout multiplies by.
export function gradeHookStrike(G) {
  ensureEventState(G);
  const windowFrac = clamp(G.biteWindow / 1.05, 0, 1);
  let grade = 'GOOD';
  if (windowFrac > 0.68) grade = 'PERFECT';
  else if (windowFrac > 0.4) grade = 'GREAT';
  if (grade === 'PERFECT') G.combo.streak += 1;
  else if (grade === 'GOOD') G.combo.streak = 0;
  // GREAT holds the streak where it is: close, but not clean.
  G.combo.best = Math.max(G.combo.best, G.combo.streak);
  G.combo.lastGrade = grade;
  G.combo.gradeT = G.t;
  return grade;
}

export function comboMultiplier(G) {
  ensureEventState(G);
  return 1 + Math.min(G.combo.streak, 8) * 0.25; // caps at x3.00
}

export function breakCombo(G) {
  ensureEventState(G);
  G.combo.streak = 0;
}

// --- daily tournament ------------------------------------------------------

// Weight is the honest currency, rarity is the spice, and landing the
// boss is worth a headline. Rivals score on their own clocks, so the
// board moves even between your catches.
export function tournamentPointsFor(sp, weightKg, isBoss) {
  return Math.round(weightKg * 12 + sp.rarityTier * 30 + (isBoss ? 250 : 0));
}

export function awardTournamentCatch(G, sp, weightKg, isBoss) {
  ensureEventState(G);
  const points = tournamentPointsFor(sp, weightKg, isBoss);
  G.tournament.points += points;
  refreshTournamentRank(G);
  return { points, rank: G.tournament.rank };
}

export function refreshTournamentRank(G) {
  const ahead = G.tournament.rivals.filter((r) => r.points > G.tournament.points).length;
  G.tournament.rank = ahead + 1;
  return G.tournament.rank;
}

export function tournamentStandings(G) {
  ensureEventState(G);
  const rows = G.tournament.rivals.map((r) => ({ name: r.name, points: Math.round(r.points), you: false }));
  rows.push({ name: 'You', points: G.tournament.points, you: true });
  return rows.sort((a, b) => b.points - a.points);
}

// --- storm front and the boss ----------------------------------------------

export function isStorm(G) {
  return G.weather === 'storm';
}

// One tick for every event system: lightning while the storm lasts,
// rivals quietly scoring, and the boss deciding whether tonight is
// the night it comes up from the trench.
export function updateEvents(G, dt) {
  ensureEventState(G);

  for (const rival of G.tournament.rivals) rival.points += rival.pace * dt * rnd(0.4, 1.6);
  refreshTournamentRank(G);

  G.storm.flash = Math.max(0, G.storm.flash - dt * 3.2);
  if (isStorm(G)) {
    G.storm.nextBoltT -= dt;
    if (G.storm.nextBoltT <= 0) {
      G.storm.nextBoltT = rnd(2.2, 5.5);
      G.storm.boltX = rnd(520, 1180);
      G.storm.boltSeed = Math.floor(rnd(1, 99999));
      G.storm.flash = 1;
      playThunder();
    }
  }

  maybeSummonBoss(G);
  updateFestival(G, dt);
  updateTreasureRespawn(G);
}

function bossAlreadyOut(G) {
  return G.fishes.some((f) => f.boss);
}

// The Emberback only surfaces in a storm, and only once the lake has
// had time to forget the last time. It cruises deep and obvious: a
// huge ember-backed shape the whole dock can see coming.
export function maybeSummonBoss(G) {
  ensureEventState(G);
  if (!isStorm(G) || bossAlreadyOut(G) || G.t < G.boss.nextAt) return null;
  if (G.phase === 'fight' || G.phase === 'caught') return null;
  const boss = spawnFish(G, 'sturgeon', 1080);
  boss.boss = true;
  boss.scale = 2.05;
  boss.dir = -1;
  boss.speed = 26;
  boss.homeDepthM = 6.4;
  boss.y = 560;
  boss.sp = {
    ...boss.sp,
    name: BOSS_NAME,
    rarity: 'BOSS',
    rarityTier: 4,
    len: 168,
    tall: 0.34,
    weightKg: [18, 34],
    coins: 1500,
    strength: 1.85,
    depthM: [2.2, 8.6],
    body: '#a8542f',
    belly: '#ffd9a0',
    fin: '#5d2a14',
    accent: '#ffb36b',
    blurb: 'It only hunts when the sky is angry.',
  };
  G.boss.fishId = boss.id;
  G.boss.announced = true;
  G.toast = { text: '⚡ The Emberback Leviathan is hunting in the storm!', until: G.t + 4.5 };
  return boss;
}

export function noteBossDefeated(G) {
  ensureEventState(G);
  G.boss.defeated += 1;
  G.boss.fishId = null;
  G.boss.nextAt = G.t + 240; // the trench keeps it for a while
}

export function noteBossEscaped(G) {
  ensureEventState(G);
  G.boss.fishId = null;
  G.boss.nextAt = G.t + 90;
}

// --- Lantern Night Festival --------------------------------------------------
// Press F (or wait for dusk): strings of lanterns light the shore,
// fireworks pop over the mountains, floating lanterns drift on the
// water, every catch pays +50% coins, fish bite bolder — and the
// legendary Golden Koi rises to swim under the lights. Ninety seconds
// of festival, then a cooldown before the lanterns can be lit again.

export const FESTIVAL_SECONDS = 90;
export const isFestival = (G) => Boolean(G.festival?.active);

export function festivalSecondsLeft(G) {
  return isFestival(G) ? Math.max(0, G.festival.until - G.t) : 0;
}

export function startFestival(G, manual = false) {
  ensureEventState(G);
  const fest = G.festival;
  if (fest.active) {
    if (manual) G.toast = { text: `🏮 Festival already lit — ${Math.ceil(festivalSecondsLeft(G))}s left!`, until: G.t + 2.4 };
    return false;
  }
  if (manual && G.t < fest.cooldownUntil) {
    G.toast = { text: `🏮 Lanterns are cooling down — ${Math.ceil(fest.cooldownUntil - G.t)}s`, until: G.t + 2.4 };
    return false;
  }
  fest.active = true;
  fest.until = G.t + FESTIVAL_SECONDS;
  fest.nextFireworkT = 0.2;
  fest.koiTimer = 0;
  G.banner = {
    title: '🏮 LANTERN NIGHT FESTIVAL!',
    sub: 'Golden Koi is swimming · coins +50% · fish bite bolder',
    color: '#ffb36b',
    start: G.t,
    until: G.t + 3.2,
  };
  summonGoldenKoi(G);
  return true;
}

function summonGoldenKoi(G) {
  if (G.fishes.some((f) => f.sp.id === 'goldenkoi')) return null;
  const koi = spawnFish(G, 'goldenkoi', 980);
  koi.scale = 1.3;
  koi.dir = -1;
  koi.homeDepthM = 1.6;
  return koi;
}

function updateFestival(G, dt) {
  const fest = G.festival;
  // The festival lights itself at dusk, once per day.
  if (!fest.active && G.hour >= 19.6 && G.hour < 23.4 && fest.lastAutoDay !== G.day) {
    fest.lastAutoDay = G.day;
    startFestival(G);
  }
  if (!fest.active) return;
  if (G.t >= fest.until) {
    fest.active = false;
    fest.cooldownUntil = G.t + 60;
    fest.fireworks = [];
    G.toast = { text: '🏮 The lanterns dim — the Golden Koi slips away.', until: G.t + 3.2 };
    return;
  }
  // Fireworks over the far shore while the festival burns.
  fest.nextFireworkT -= dt;
  if (fest.nextFireworkT <= 0) {
    fest.nextFireworkT = rnd(1.1, 2.1);
    fest.fireworks.push({
      x: rnd(480, 1200), y: rnd(78, 190), t: 0, dur: rnd(0.9, 1.4),
      color: ['#ffd65a', '#ff7a9c', '#7fe8ff', '#9fe8a8', '#ffb36b'][Math.floor(rnd(0, 5))],
      seed: rnd(0, Math.PI * 2),
    });
  }
  for (const fw of fest.fireworks) fw.t += dt;
  fest.fireworks = fest.fireworks.filter((fw) => fw.t < fw.dur);
  // If the koi was landed (or fled), another circles back in.
  fest.koiTimer -= dt;
  if (fest.koiTimer <= 0) {
    fest.koiTimer = 18;
    if (G.phase !== 'fight' && G.phase !== 'caught') summonGoldenKoi(G);
  }
}

// --- sunken relic treasure -----------------------------------------------------
// A glowing chest rests on the lake bed. Cast deep (past ~7.5 m) right
// over its glow and the hook snags it: then winch it up by holding to
// reel, easing off when it snags on the rocks, until it breaks the
// surface and opens for coins and tournament points. Let the tension
// max out — or go slack — and it crashes back to the bed.

const RELICS = [
  { name: 'Sunken Crown', value: 750 },
  { name: 'Pirate Chest', value: 550 },
  { name: 'Jade Relic', value: 650 },
  { name: 'Pearl Vault', value: 850 },
  { name: 'Golden Idol', value: 950 },
];

function freshTreasure(x, opened = 0) {
  const relic = RELICS[opened % RELICS.length];
  return {
    x, y: 676, state: 'sunk', // sunk | hooked | opened
    name: relic.name, value: relic.value, opened,
    respawnAt: 0, snagT: 0, startX: x,
    progress: 0, tension: 0, slackT: 0,
    surgeState: 'calm', surgeT: 2,
  };
}

function updateTreasureRespawn(G) {
  const tr = G.treasure;
  if (tr.state === 'opened' && G.t >= tr.respawnAt) {
    G.treasure = freshTreasure(Math.round(rnd(580, 1170)), tr.opened);
    G.toast = { text: `💎 A new relic glints on the lake bed: ${G.treasure.name}!`, until: G.t + 3.4 };
  }
}

// Called while the bait is down: a deep bait hovering over the chest
// snags it after a short, visible wind-up. Returns true on the snag.
export function checkTreasureSnag(G, dt) {
  ensureEventState(G);
  const tr = G.treasure;
  if (tr.state !== 'sunk' || G.phase !== 'wait' || !G.bait.inWater) return false;
  const overChest = Math.abs(G.bait.x - tr.x) < 58 && yToDepth(G.bait.y) > 7.2;
  tr.snagT = overChest ? tr.snagT + dt : Math.max(0, tr.snagT - dt * 2);
  if (tr.snagT < 0.7) return false;
  tr.state = 'hooked';
  tr.startX = tr.x;
  tr.progress = 0;
  tr.tension = 34;
  tr.slackT = 0;
  tr.surgeState = 'calm';
  tr.surgeT = rnd(1.6, 2.4);
  tr.snagT = 0;
  for (const f of G.fishes) if (f.state === 'approach' || f.state === 'nibble') f.state = 'swim';
  G.phase = 'treasure';
  G.toast = { text: `💎 Hooked the ${tr.name}! Hold to winch — ease off when it SNAGS!`, until: G.t + 3.6 };
  return true;
}

// The winch fight. Returns 'opened', 'dropped' or null.
export function updateTreasureFight(G, dt, holding) {
  const tr = G.treasure;
  tr.surgeT -= dt;
  if (tr.surgeT <= 0) {
    if (tr.surgeState === 'calm') { tr.surgeState = 'telegraph'; tr.surgeT = 0.55; }
    else if (tr.surgeState === 'telegraph') { tr.surgeState = 'snag'; tr.surgeT = rnd(0.8, 1.2); }
    else { tr.surgeState = 'calm'; tr.surgeT = rnd(1.7, 2.9); }
  }
  const snagging = tr.surgeState === 'snag';
  if (holding) {
    tr.tension += (snagging ? 58 : 21) * dt;
    if (tr.tension < 94) tr.progress += dt * (0.105 + G.upgrades.rod * 0.018) * (snagging ? 0.25 : 1);
  } else {
    tr.tension -= 52 * dt;
    if (snagging) tr.progress -= dt * 0.02;
  }
  tr.tension = clamp(tr.tension, 0, 104);
  tr.progress = clamp(tr.progress, 0, 1);
  if (tr.tension < 7) tr.slackT += dt;
  else tr.slackT = Math.max(0, tr.slackT - dt * 2);
  // The chest swings toward the dock and rises as you winch.
  tr.x = tr.startX + (452 - tr.startX) * tr.progress;
  tr.y = 676 + (336 - 676) * Math.pow(tr.progress, 1.15);
  if (tr.progress >= 1) return 'opened';
  if (tr.tension >= 100 || tr.slackT > 2.4) {
    tr.state = 'sunk';
    tr.x = clamp(Math.round(tr.x), 480, 1200);
    tr.y = 676;
    tr.progress = 0;
    tr.tension = 0;
    return 'dropped';
  }
  return null;
}

export function openTreasure(G) {
  ensureEventState(G);
  const tr = G.treasure;
  const coins = tr.value + (isFestival(G) ? Math.round(tr.value * 0.5) : 0);
  G.coins += coins;
  G.dayCoins += coins;
  G.tournament.points += 120;
  refreshTournamentRank(G);
  const result = { name: tr.name, coins, rank: G.tournament.rank, festival: isFestival(G) };
  tr.state = 'opened';
  tr.opened += 1;
  tr.respawnAt = G.t + 45;
  return result;
}

export const treasureDepthM = (G) => yToDepth(G.treasure.y).toFixed(1);
