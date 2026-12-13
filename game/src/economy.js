// Coins, the collection journal, the upgrade shop, daily quests and
// localStorage persistence. A catch pays coins by species and weight;
// coins buy better bait, a stronger rod and line, and a night lamp.

import { pick, rnd } from './config.js';
import { SPECIES, speciesById } from './species.js';
import { playBuy, playQuestDone } from './audio.js';

export const UPGRADES = [
  {
    id: 'bait', name: 'Bait', icon: 'worm',
    levels: ['Earthworm', 'Shrimp', 'Glow Lure', 'Golden Lure'],
    prices: [0, 120, 350, 900],
    desc: 'Rarer fish bite sooner',
  },
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    levels: ['Bamboo Rod', 'Fibreglass', 'Carbon Rod', 'Golden Rod'],
    prices: [0, 150, 420, 1000],
    desc: 'Reel faster, tire fish quicker',
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    levels: ['Nylon Line', 'Braided', 'Titanium', 'Dragon Silk'],
    prices: [0, 100, 300, 800],
    desc: 'Survives higher tension',
  },
  {
    id: 'lamp', name: 'Night Lamp', icon: 'lamp',
    levels: ['No Lamp', 'Lantern', 'Bright Lantern', 'Moon Lamp'],
    prices: [0, 180, 450, 1100],
    desc: 'Night fish gather to the light',
  },
];

export const baitName = (G) => UPGRADES[0].levels[G.upgrades.bait];
export const maxTension = (G) => 100 + G.upgrades.line * 22;
export const reelPower = (G) => 1 + G.upgrades.rod * 0.35;

export function rollWeight(sp) {
  // Skew toward the small end; a true monster is a story, not a routine.
  const t = Math.pow(rnd(), 1.5);
  return Math.round((sp.weightKg[0] + t * (sp.weightKg[1] - sp.weightKg[0])) * 10) / 10;
}

export function coinValue(sp, weightKg) {
  const mid = (sp.weightKg[0] + sp.weightKg[1]) / 2;
  return Math.max(3, Math.round(sp.coins * (0.55 + (weightKg / mid) * 0.65)));
}

const QUEST_TEMPLATES = [
  () => ({ kind: 'species', speciesId: 'trout', need: 3, reward: 150, text: 'Catch 3 Rainbow Trout' }),
  () => ({ kind: 'species', speciesId: 'bluegill', need: 5, reward: 90, text: 'Catch 5 Bluegill' }),
  () => ({ kind: 'species', speciesId: 'perch', need: 4, reward: 110, text: 'Catch 4 Yellow Perch' }),
  () => ({ kind: 'weight', need: 5, reward: 200, text: 'Catch a fish over 5 kg' }),
  () => ({ kind: 'weight', need: 10, reward: 450, text: 'Catch a fish over 10 kg' }),
  () => ({ kind: 'count', need: 6, reward: 130, text: 'Catch 6 fish today' }),
  () => ({ kind: 'species', speciesId: 'catfish', need: 2, reward: 220, text: 'Catch 2 Catfish' }),
  () => ({ kind: 'rare', need: 1, reward: 300, text: 'Catch a Rare-or-better fish' }),
];

export function newQuest() {
  const q = pick(QUEST_TEMPLATES)();
  return { ...q, progress: 0, done: false };
}

export function questProgressText(q) {
  if (q.done) return 'Quest complete!';
  if (q.kind === 'weight') return q.text;
  return `${q.text}  (${q.progress}/${q.need})`;
}

// Record a landed fish: journal, coins, quest, day totals. Returns the
// coin payout and whether this species is a brand-new journal entry.
export function recordCatch(G, sp, weightKg) {
  const coins = coinValue(sp, weightKg);
  const entry = G.journal[sp.id] || { count: 0, best: 0 };
  const isNew = entry.count === 0;
  const isRecord = weightKg > entry.best;
  entry.count += 1;
  entry.best = Math.max(entry.best, weightKg);
  G.journal[sp.id] = entry;
  G.coins += coins;
  G.caught += 1;
  G.dayCoins += coins;
  G.dayCaught += 1;
  if (!G.dayBest || weightKg > G.dayBest.weightKg) G.dayBest = { speciesId: sp.id, weightKg };
  advanceQuest(G, sp, weightKg);
  saveProgress(G);
  return { coins, isNew, isRecord };
}

function advanceQuest(G, sp, weightKg) {
  const q = G.quest;
  if (!q || q.done) return;
  let hit = false;
  if (q.kind === 'species' && sp.id === q.speciesId) { q.progress += 1; hit = q.progress >= q.need; }
  else if (q.kind === 'count') { q.progress += 1; hit = q.progress >= q.need; }
  else if (q.kind === 'weight') { hit = weightKg >= q.need; if (hit) q.progress = 1; }
  else if (q.kind === 'rare') { hit = sp.rarityTier >= 2; if (hit) q.progress = 1; }
  if (hit) {
    q.done = true;
    G.coins += q.reward;
    G.dayCoins += q.reward;
    G.toast = { text: `Quest complete!  +${q.reward} coins`, until: G.t + 4 };
    playQuestDone();
  }
}

export function buyUpgrade(G, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  const level = G.upgrades[upgradeId];
  if (!up || level >= up.levels.length - 1) return false;
  const price = up.prices[level + 1];
  if (G.coins < price) {
    G.toast = { text: `Need ${price - G.coins} more coins for ${up.levels[level + 1]}`, until: G.t + 2.5 };
    return false;
  }
  G.coins -= price;
  G.upgrades[upgradeId] = level + 1;
  G.toast = { text: `${up.levels[level + 1]} equipped!`, until: G.t + 3 };
  playBuy();
  saveProgress(G);
  return true;
}

export function journalSummary(G) {
  const found = SPECIES.filter((s) => G.journal[s.id]?.count > 0).length;
  return { found, total: SPECIES.length };
}

const SAVE_KEY = 'golden-hour-reel.save.v1';

export function saveProgress(G) {
  if (G.shotMode) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: G.coins, caught: G.caught, journal: G.journal,
      upgrades: G.upgrades, day: G.day,
    }));
  } catch { /* private window: progress lasts this visit only */ }
}

export function loadProgress(G) {
  if (G.shotMode) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    G.coins = data.coins ?? G.coins;
    G.caught = data.caught ?? 0;
    G.journal = data.journal ?? {};
    G.upgrades = { ...G.upgrades, ...(data.upgrades ?? {}) };
    G.day = data.day ?? 1;
  } catch { /* corrupted save: start fresh */ }
}

export const dayBestLabel = (G) => (G.dayBest ? `${speciesById(G.dayBest.speciesId).name} ${G.dayBest.weightKg.toFixed(1)} kg` : '—');
