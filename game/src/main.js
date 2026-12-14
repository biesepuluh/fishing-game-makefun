// Golden Hour Reel — boot, game state, the main loop and phase
// orchestration: aim, charge, cast, wait, bite, fight, caught, plus
// the treasure winch. F lights the Lantern Night Festival.
// ?shot=catch|reel|journal|cast&seed=1 stages a deterministic scene
// for screenshots instead of running live play.

import { clamp, makeRng, rand, rnd, SURFACE_Y, W, H } from './config.js';
import { advanceWorld, paletteAt } from './world.js';
import { maintainPopulation, scareFish, spawnFish, updateFish } from './fish.js';
import {
  aimAngleDeg, reelInBait, releaseCast, rodTip, spawnRipple, spawnSparkles,
  spawnSplash, startCharge, trajectoryPoints, updateBaitDepth, updateCastFlight,
  updateCharge, updateParticles,
} from './cast.js';
import { startFight, tensionFraction, updateFight } from './reel.js';
import { buyUpgrade, loadProgress, newQuest, recordCatch, saveProgress } from './economy.js';
import { initAudio, isMuted, playBossSting, playCatch, playCoin, playEscape, playPerfectHook, playSnap, playSplash, setMuted } from './audio.js';
import {
  awardTournamentCatch, breakCombo, checkTreasureSnag, comboMultiplier,
  ensureEventState, gradeHookStrike, isFestival, noteBossDefeated,
  noteBossEscaped, openTreasure, resetTournament, startFestival,
  updateEvents, updateTreasureFight,
} from './events.js';
import { attachInput } from './input.js';
import { drawDanglingBait, drawDockAndAngler, drawSky } from './render-sky.js';
import {
  drawBobberAndBait, drawFog, drawParticles, drawRain, drawSurface, drawUnderwater,
} from './render-water.js';
import { drawFish } from './render-fish.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - H * scale) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function createGame() {
  const scenery = makeRng(777);
  return {
    t: 0,
    shotMode: Boolean(shotName),
    day: 1,
    hour: 8.2,
    weather: 'clear',
    weatherT: 70,
    phase: 'idle',
    paused: false,
    panel: null,
    holding: false,
    power: 52,
    powerDir: 1,
    lockedAngle: 44,
    bait: { x: 0, y: 0, vx: 0, vy: 0, inWater: false, targetDepthM: 3.2 },
    bobberDip: 0,
    fishes: [],
    hooked: null,
    biteFish: null,
    biteWindow: 0,
    fight: null,
    caughtFish: null,
    caughtT: 0,
    rodBend: 0,
    bendTarget: null,
    particles: [],
    ripples: [],
    banner: null,
    toast: null,
    buttons: [],
    coins: 60,
    caught: 0,
    journal: {},
    upgrades: { bait: 0, rod: 0, line: 0, lamp: 0 },
    quest: newQuest(),
    dayCoins: 0,
    dayCaught: 0,
    dayBest: null,
    stars: Array.from({ length: 150 }, () => ({
      x: scenery() * W, y: scenery() * (SURFACE_Y - 30),
      r: 0.7 + scenery() * 1.5, tw: 1 + scenery() * 3,
    })),
    clouds: Array.from({ length: 11 }, (_, i) => ({
      x: scenery() * (W + 300), y: 36 + scenery() * 130,
      s: 0.7 + scenery() * 0.9, speed: 4 + i * 0.7,
    })),
  };
}

const G = createGame();
ensureEventState(G);
loadProgress(G);
for (let i = 0; i < 15; i++) spawnFish(G);

// --- actions ---------------------------------------------------------------

function announce(message) {
  status.textContent = message;
}

function pressAction() {
  initAudio();
  if (G.paused || G.panel) return;
  G.holding = true;
  if (G.phase === 'idle') startCharge(G);
  else if (G.phase === 'bite') hookFish();
  else if (G.phase === 'wait') {
    reelInBait(G);
    G.toast = { text: 'Reeled in — cast again!', until: G.t + 1.8 };
  }
}

function releaseAction() {
  const wasHolding = G.holding;
  G.holding = false;
  if (wasHolding && G.phase === 'charge' && !G.paused && !G.panel) releaseCast(G);
}

function hookFish() {
  const fish = G.biteFish;
  G.biteFish = null;
  if (fish) {
    const grade = gradeHookStrike(G);
    startFight(G, fish);
    if (grade === 'PERFECT') playPerfectHook();
    if (fish.boss) playBossSting();
    announce(`${grade} hook on a ${fish.sp.name}! Hold to reel, release when it surges.`);
  }
}

function landFish() {
  const fish = G.hooked;
  const weightKg = Math.round((fish.sp.weightKg[0] +
    Math.pow(rnd(), 1.4) * (fish.sp.weightKg[1] - fish.sp.weightKg[0])) * 10) / 10;
  const result = recordCatch(G, fish.sp, weightKg);
  // The perfect-hook streak pays out here, and the tournament board
  // scores the catch against the four rival anglers.
  const mult = comboMultiplier(G);
  const comboBonus = Math.round(result.coins * (mult - 1));
  if (comboBonus > 0) {
    G.coins += comboBonus;
    G.dayCoins += comboBonus;
  }
  const tourney = awardTournamentCatch(G, fish.sp, weightKg, Boolean(fish.boss));
  if (fish.boss) noteBossDefeated(G);
  // Festival lanterns pay half again on every catch landed under them.
  const festivalBonus = isFestival(G) ? Math.round((result.coins + comboBonus) * 0.5) : 0;
  if (festivalBonus > 0) {
    G.coins += festivalBonus;
    G.dayCoins += festivalBonus;
  }
  const totalCoins = result.coins + comboBonus + festivalBonus;
  G.phase = 'caught';
  G.caughtFish = fish;
  G.caughtT = 0;
  fish.state = 'caught';
  fish.leap = { t: 0, dur: 1.15, fromX: fish.x, fromY: fish.y };
  G.banner = {
    title: fish.boss ? '⚡ BOSS LANDED!' : fish.sp.id === 'goldenkoi' ? '🏮 GOLDEN KOI!' : `${fish.sp.name.toUpperCase()}!`,
    sub: `${weightKg.toFixed(1)} kg · +${totalCoins} coins` +
      (festivalBonus > 0 ? ' (festival +50%)' : comboBonus > 0 ? ` (combo x${mult.toFixed(2)})` : '') +
      ` · ${fish.sp.rarity} · 🏆 +${tourney.points} pts (#${tourney.rank})` +
      (result.isNew && !fish.boss ? ' · NEW in journal!' : result.isRecord && !fish.boss ? ' · personal best!' : ''),
    color: fish.boss ? '#ffb36b' : ['#dff2ff', '#9fe8a8', '#8fd0ff', '#d8a8ff', '#ffc93c', '#9fe8ff'][fish.sp.rarityTier],
    start: G.t,
    until: G.t + 3.4,
  };
  spawnSplash(G, fish.x, SURFACE_Y, 1.15);
  spawnSparkles(G, fish.x, SURFACE_Y - 60, 26);
  playSplash(true);
  playCatch(fish.sp.rarityTier >= 2);
  setTimeout(() => playCoin(), 350);
  announce(`Caught a ${fish.sp.name}, ${weightKg.toFixed(1)} kilograms, worth ${totalCoins} coins. Tournament rank ${tourney.rank}.`);
}

function loseFish(reason) {
  const fish = G.hooked;
  breakCombo(G);
  if (fish && fish.boss) noteBossEscaped(G);
  G.hooked = null;
  G.fight = null;
  G.phase = 'idle';
  scareFish(G, fish);
  if (reason === 'snapped') {
    playSnap();
    G.toast = { text: 'The line snapped! Ease off during surges.', until: G.t + 3.4 };
    announce('The line snapped.');
  } else {
    playEscape();
    G.toast = { text: 'It shook the hook — keep some tension on!', until: G.t + 3.4 };
    announce('The fish escaped.');
  }
}

function treasureOutcome(outcome) {
  if (outcome === 'opened') {
    const result = openTreasure(G);
    G.phase = 'idle';
    G.banner = {
      title: `💎 ${result.name.toUpperCase()} OPENED!`,
      sub: `+${result.coins} coins${result.festival ? ' (festival +50%)' : ''} · 🏆 +120 pts (#${result.rank}) · new relic soon`,
      color: '#ffd65a',
      start: G.t,
      until: G.t + 3.6,
    };
    spawnSplash(G, 452, SURFACE_Y, 1.5);
    spawnSparkles(G, 452, SURFACE_Y - 70, 36);
    playSplash(true);
    playCatch(true);
    setTimeout(() => playCoin(), 300);
    announce(`You winched up the ${result.name} for ${result.coins} coins.`);
  } else if (outcome === 'dropped') {
    G.phase = 'idle';
    playSnap();
    G.toast = { text: '💎 The relic crashed back to the lake bed — cast deep and try again!', until: G.t + 3.6 };
    announce('The relic dropped back to the lake bed.');
  }
}

function endOfDay() {
  const best = G.dayBest ? `${G.dayBest.weightKg.toFixed(1)} kg best catch` : 'no catches';
  G.banner = {
    title: `DAY ${G.day} COMPLETE`,
    sub: `${G.dayCaught} fish · ${G.dayCoins} coins · ${best} · 🏆 tournament #${G.tournament.rank} (${G.tournament.points} pts)`,
    color: '#ffd98a',
    start: G.t,
    until: G.t + 4.5,
  };
  resetTournament(G);
  breakCombo(G);
  G.day += 1;
  G.dayCoins = 0;
  G.dayCaught = 0;
  G.dayBest = null;
  G.quest = newQuest();
  saveProgress(G);
  announce(`Day ${G.day} begins. New quest: ${G.quest.text}.`);
}

function restartDay() {
  if (G.hooked) scareFish(G, G.hooked);
  G.hooked = null;
  G.fight = null;
  G.phase = 'idle';
  G.hour = 7;
  G.dayCoins = 0;
  G.dayCaught = 0;
  G.dayBest = null;
  G.quest = newQuest();
  resetTournament(G);
  breakCombo(G);
  G.toast = { text: 'A fresh morning on the lake.', until: G.t + 2.6 };
}

function handleButton(action) {
  initAudio();
  if (action === 'journal') G.panel = G.panel === 'journal' ? null : 'journal';
  else if (action === 'shop') G.panel = G.panel === 'shop' ? null : 'shop';
  else if (action === 'close-panel') G.panel = null;
  else if (action === 'mute') setMuted(!isMuted());
  else if (action === 'pause') G.paused = !G.paused;
  else if (action.startsWith('buy:')) buyUpgrade(G, action.slice(4));
}

const input = attachInput(canvas, {
  onPress: pressAction,
  onRelease: releaseAction,
  onPointerDown(x, y) {
    const button = G.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) handleButton(button.action);
    else pressAction();
  },
  onKey(code) {
    initAudio();
    if (code === 'KeyF') {
      if (startFestival(G, true)) announce('Lantern Night Festival! The Golden Koi is swimming and coins pay +50%.');
    }
    else if (code === 'KeyJ') handleButton('journal');
    else if (code === 'KeyB') handleButton('shop');
    else if (code === 'KeyM') handleButton('mute');
    else if (code === 'KeyP') handleButton('pause');
    else if (code === 'Escape') { if (G.panel) G.panel = null; else G.paused = !G.paused; }
    else if (code === 'KeyR') restartDay();
  },
});

// --- update ------------------------------------------------------------------

function update(dt) {
  G.t += dt;
  if (G.paused) return;
  updateParticles(G, dt);
  G.bobberDip = Math.max(0, (G.bobberDip || 0) - dt * 1.8);
  if (G.panel) return; // the lake waits while you read the journal

  if (advanceWorld(G, dt) === 'newday') endOfDay();
  updateEvents(G, dt);
  maintainPopulation(G);
  updateFish(G, dt);

  if (G.phase === 'idle') {
    G.lockedAngle = aimAngleDeg(G);
    G.power = 52; // preview arc strength
  } else if (G.phase === 'charge') {
    updateCharge(G, dt);
  } else if (G.phase === 'cast') {
    updateCastFlight(G, dt);
  } else if (G.phase === 'wait') {
    updateBaitDepth(G, dt, input.depthInput());
    if (rnd() < dt * 0.5) spawnRipple(G, G.bait.x);
    // A deep bait over the relic's glow snags the chest instead.
    if (checkTreasureSnag(G, dt)) {
      playHook();
      announce(`Hooked the ${G.treasure.name}! Hold to winch, release when it snags.`);
    }
  } else if (G.phase === 'treasure') {
    const outcome = updateTreasureFight(G, dt, G.holding);
    if (outcome) treasureOutcome(outcome);
    else if (rnd() < dt * 5) spawnRipple(G, G.treasure.x);
  } else if (G.phase === 'bite') {
    G.biteWindow -= dt;
    if (G.biteWindow <= 0) {
      breakCombo(G);
      scareFish(G, G.biteFish);
      G.biteFish = null;
      G.phase = 'wait';
      G.toast = { text: 'Too slow — it stole the bait! Wait for another bite.', until: G.t + 3 };
      playEscape();
    }
  } else if (G.phase === 'fight') {
    const outcome = updateFight(G, dt, G.holding);
    if (outcome === 'caught') landFish();
    else if (outcome) loseFish(outcome);
  } else if (G.phase === 'caught') {
    updateCaughtSequence(dt);
  }

  updateRodBend(dt);
}

function updateCaughtSequence(dt) {
  const fish = G.caughtFish;
  G.caughtT += dt;
  if (fish && fish.leap) {
    fish.leap.t += dt;
    const k = clamp(fish.leap.t / fish.leap.dur, 0, 1);
    fish.x = fish.leap.fromX + (372 - fish.leap.fromX) * k;
    fish.y = fish.leap.fromY + (SURFACE_Y - 74 - fish.leap.fromY) * k - Math.sin(k * Math.PI) * 128;
    fish.leapAngle = -0.65 + k * 1.35;
    fish.phase += dt * 14;
    if (k >= 1) {
      fish.leap = null;
      spawnSparkles(G, fish.x, fish.y, 14);
    }
  }
  if (G.caughtT > 3.2) {
    G.fishes = G.fishes.filter((f) => f !== fish);
    G.caughtFish = null;
    G.hooked = null;
    G.fight = null;
    G.phase = 'idle';
    spawnFish(G);
  }
}

function updateRodBend(dt) {
  let target = 0;
  if (G.phase === 'fight' && G.hooked) {
    target = 0.35 + tensionFraction(G) * 0.75;
    G.bendTarget = G.hooked;
  } else if (G.phase === 'treasure' && G.treasure) {
    target = 0.4 + (G.treasure.tension / 100) * 0.65;
    G.bendTarget = G.treasure;
  } else if (G.phase === 'caught' && G.caughtFish) {
    target = 0.55;
    G.bendTarget = G.caughtFish;
  } else if (G.phase === 'bite') {
    target = 0.3;
    G.bendTarget = G.bait;
  }
  G.rodBend += (clamp(target, 0, 1.1) - G.rodBend) * Math.min(1, dt * 5);
}

// --- render --------------------------------------------------------------------

function render() {
  const pal = paletteAt(G.hour, G.weather);
  drawSky(ctx, G, pal);
  drawUnderwater(ctx, G, pal);
  // Fish, far to near by size so big ones read in front.
  const sorted = [...G.fishes].sort((a, b) => a.scale - b.scale);
  for (const fish of sorted) {
    if (fish.state !== 'caught') drawFish(ctx, fish, G.t);
  }
  drawSurface(ctx, G, pal);
  drawBobberAndBait(ctx, G);
  drawDockAndAngler(ctx, G, pal);
  drawDanglingBait(ctx, G);
  if (G.caughtFish) drawFish(ctx, G.caughtFish, G.t);
  drawTrajectoryPreview();
  drawRain(ctx, G);
  drawFog(ctx, G);
  drawParticles(ctx, G);
  if (pal.dark > 0.02) {
    ctx.fillStyle = `rgba(4,10,24,${(pal.dark * 0.34).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  drawHud(ctx, G);
}

function drawTrajectoryPreview() {
  if (G.phase !== 'idle' && G.phase !== 'charge') return;
  if (G.panel) return;
  const points = trajectoryPoints(G);
  points.forEach((point, i) => {
    const a = (G.phase === 'charge' ? 1 : 0.45) * (1 - i / (points.length + 6));
    ctx.fillStyle = `rgba(255,122,60,${a.toFixed(3)})`;
    ctx.strokeStyle = `rgba(255,255,255,${(a * 0.9).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(point.x, point.y, G.phase === 'charge' ? 5.6 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  const tip = rodTip(G);
  void tip;
}

// --- boot ------------------------------------------------------------------------

if (shotName) {
  rand.fn = makeRng(seed);
  G.fishes = [];
  stageShot(G, shotName);
  let painted = 0;
  const paint = () => {
    render();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  announce('Golden Hour Reel. Hold Space to charge your cast, release to throw. Press F for the Lantern Night Festival, J for the journal.');
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    update(dt);
    render();
  };
  requestAnimationFrame(frame);
}
