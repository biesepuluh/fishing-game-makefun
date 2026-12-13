// The lake's big moments, layered over the everyday cast-and-reel loop:
// a storm front that rolls in with lightning, the Emberback Leviathan
// boss that only hunts while the sky is angry, a perfect-hook combo
// streak that multiplies coin payouts, and a daily tournament against
// four rival anglers who keep catching fish while you fish.

import { clamp, rnd } from './config.js';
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
