// The heads-up display: coin and catch counters, clock and weather,
// quest tracker, cast power meter, the big tension meter during a
// fight, depth gauge, catch banners, and the journal + shop panel.

import { clamp, drawOutlinedText, drawText, lerp, roundRect, SURFACE_Y, W, yToDepth } from './config.js';
import { RARITY_COLORS, SPECIES } from './species.js';
import { formatClock, WEATHER_LABEL } from './world.js';
import { baitName, dayBestLabel, journalSummary, questProgressText, UPGRADES } from './economy.js';
import { drawFishIcon } from './render-fish.js';
import { fishStamina, tensionFraction } from './reel.js';
import { aimAngleDeg } from './cast.js';
import { isMuted } from './audio.js';

const PANEL_BG = 'rgba(10,22,38,0.78)';
const PANEL_EDGE = 'rgba(160,205,240,0.35)';

function pill(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = PANEL_BG;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

export function drawHud(ctx, G) {
  G.buttons = [];
  drawTopBar(ctx, G);
  drawQuestPill(ctx, G);
  drawHelpPanel(ctx, G);
  if (G.phase === 'idle') drawAimHint(ctx, G);
  if (G.phase === 'charge') drawPowerMeter(ctx, G);
  if (G.phase === 'wait' || G.phase === 'bite' || (G.phase === 'fight' && !G.banner)) drawDepthGauge(ctx, G);
  if (G.phase === 'bite') drawBiteAlert(ctx, G);
  if (G.phase === 'fight') drawFightMeters(ctx, G);
  if (G.banner && G.t < G.banner.until) drawBanner(ctx, G);
  if (G.toast && G.t < G.toast.until) drawToast(ctx, G);
  if (G.panel) drawJournalShopPanel(ctx, G);
  if (G.paused) drawPauseOverlay(ctx);
}

function drawCoinIcon(ctx, x, y, r = 11) {
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  drawText(ctx, '$', x, y + 1, r * 1.25, '#8a5f00', 'center', 900);
}

function drawTopBar(ctx, G) {
  pill(ctx, 14, 12, 228, 46);
  drawOutlinedText(ctx, 'GOLDEN HOUR REEL', 128, 36, 20, '#ffd98a');

  pill(ctx, 250, 12, 132, 46);
  drawCoinIcon(ctx, 274, 35);
  drawText(ctx, G.coins.toLocaleString('en-US'), 292, 36, 22, '#ffe9a8');

  pill(ctx, 390, 12, 156, 46);
  drawFishIcon(ctx, SPECIES[2], 418, 35, 0.52, true);
  drawText(ctx, `${G.caught} caught`, 448, 36, 20, '#dff2ff');

  pill(ctx, 554, 12, 252, 46);
  drawText(ctx, `Day ${G.day} · ${formatClock(G.hour)} · ${WEATHER_LABEL[G.weather]}`, 680, 36, 18, '#dff2ff', 'center');

  const buttons = [
    ['journal', 'Journal [J]'],
    ['shop', 'Shop [B]'],
    ['mute', isMuted() ? 'Sound off [M]' : 'Sound [M]'],
    ['pause', 'Pause [P]'],
  ];
  let x = W - 14;
  for (let i = buttons.length - 1; i >= 0; i--) {
    const [action, label] = buttons[i];
    const wdt = label.length * 8.8 + 20;
    x -= wdt;
    pill(ctx, x, 12, wdt, 46);
    drawText(ctx, label, x + wdt / 2, 36, 17, '#cfe8ff', 'center');
    G.buttons.push({ x, y: 12, w: wdt, h: 46, action });
    x -= 8;
  }
}

function drawQuestPill(ctx, G) {
  if (!G.quest) return;
  const text = `Quest: ${questProgressText(G.quest)}  ·  reward ${G.quest.reward}`;
  const wdt = text.length * 9.6 + 36;
  pill(ctx, 14, 66, wdt, 38);
  drawText(ctx, '★', 36, 86, 19, '#ffd65a', 'center');
  drawText(ctx, text, 54, 86, 18, G.quest.done ? '#9fe8a8' : '#eaf4ff');
}

function drawHelpPanel(ctx, G) {
  const lines = {
    idle: ['Hold SPACE / click — charge cast', 'J journal · B shop · M mute · P pause'],
    charge: ['Release to cast!'],
    cast: ['Nice arc…'],
    wait: ['W/S — bait depth', 'SPACE — reel in empty'],
    bite: ['NOW! Press SPACE to hook!'],
    fight: ['Hold SPACE — reel in', 'Release when it SURGES!'],
    caught: ['What a catch!'],
  }[G.phase] || [];
  if (!lines.length || G.panel) return;
  const wdt = 300;
  const hgt = 26 + lines.length * 24;
  roundRect(ctx, 14, 720 - hgt - 14, wdt, hgt, 12);
  ctx.fillStyle = 'rgba(10,22,38,0.62)';
  ctx.fill();
  lines.forEach((line, i) => drawText(ctx, line, 30, 720 - hgt + 16 + i * 24, 17, '#d8ecff'));
}

function drawAimHint(ctx, G) {
  if (G.panel) return;
  const angle = Math.round(aimAngleDeg(G));
  pill(ctx, W / 2 - 252, 640, 504, 48);
  drawText(ctx, `Hold SPACE to cast   ·   angle ${angle}°   ·   bait: ${baitName(G)}`, W / 2, 665, 21, '#ffffff', 'center');
}

function drawPowerMeter(ctx, G) {
  const x = W / 2 - 260;
  const y = 632;
  const wdt = 520;
  drawOutlinedText(ctx, `CAST POWER  ${Math.round(G.power)}%`, W / 2, y - 24, 26, '#ffffff');
  roundRect(ctx, x, y, wdt, 30, 15);
  ctx.fillStyle = 'rgba(10,22,38,0.8)';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + wdt, 0);
  grad.addColorStop(0, '#4ac86a');
  grad.addColorStop(0.6, '#f2c94c');
  grad.addColorStop(1, '#e03a30');
  roundRect(ctx, x + 3, y + 3, (wdt - 6) * (G.power / 100), 24, 12);
  ctx.fillStyle = grad;
  ctx.fill();
  drawText(ctx, `angle ${Math.round(G.lockedAngle)}° — release to cast!`, W / 2, y + 52, 19, '#eaf4ff', 'center');
}

function drawDepthGauge(ctx, G) {
  const x = W - 98;
  const top = SURFACE_Y + 26;
  const bottom = 676;
  roundRect(ctx, x, top - 34, 86, bottom - top + 52, 12);
  ctx.fillStyle = 'rgba(10,22,38,0.66)';
  ctx.fill();
  drawText(ctx, 'DEPTH', x + 43, top - 16, 15, '#9fc8e8', 'center');
  ctx.fillStyle = 'rgba(120,190,240,0.35)';
  roundRect(ctx, x + 37, top, 12, bottom - top, 6);
  ctx.fill();
  const focusY = G.phase === 'fight' && G.hooked ? G.hooked.y : G.bait.y;
  const frac = clamp(yToDepth(focusY) / 9, 0, 1);
  const markerY = top + frac * (bottom - top);
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.arc(x + 43, markerY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5f00';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, `${yToDepth(focusY).toFixed(1)} m`, x + 43, bottom + 8, 18, '#ffffff', 'center');
  if (G.phase !== 'fight') {
    pill(ctx, W / 2 - 230, 640, 460, 48);
    drawText(ctx, `${baitName(G)} at ${G.bait.targetDepthM.toFixed(1)} m — W/S to adjust`, W / 2, 665, 20, '#ffffff', 'center');
  } else {
    drawText(ctx, baitName(G), x + 43, top - 52, 15, '#ffe9a8', 'center');
  }
}

function drawBiteAlert(ctx, G) {
  const fish = G.biteFish;
  if (!fish) return;
  const bounce = Math.abs(Math.sin(G.t * 10)) * 12;
  drawOutlinedText(ctx, '!', fish.x, fish.y - 64 - bounce, 64, '#ffd65a');
  // Shrinking timing ring around the bobber.
  const frac = clamp(G.biteWindow / 1.05, 0, 1);
  ctx.strokeStyle = frac > 0.35 ? '#7fe88a' : '#ff5a4a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(G.bait.x, SURFACE_Y - 4, 26, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  drawOutlinedText(ctx, 'BITE! Press SPACE!', W / 2, 150, 40, '#ffd65a');
}

function drawFightMeters(ctx, G) {
  const fish = G.hooked;
  const fight = G.fight;
  const frac = clamp(tensionFraction(G), 0, 1);
  const x = W / 2 - 280;
  const wdt = 560;

  // Fish name + stamina.
  drawOutlinedText(ctx, `${fish.sp.name}  ·  stamina`, W / 2, 592, 24, '#ffffff');
  roundRect(ctx, x, 608, wdt, 16, 8);
  ctx.fillStyle = 'rgba(10,22,38,0.8)';
  ctx.fill();
  roundRect(ctx, x + 2, 610, (wdt - 4) * fishStamina(G), 12, 6);
  ctx.fillStyle = '#5ab0f0';
  ctx.fill();

  // Tension meter with green / amber / red zones.
  const y = 638;
  roundRect(ctx, x, y, wdt, 34, 17);
  ctx.fillStyle = 'rgba(10,22,38,0.85)';
  ctx.fill();
  const zones = [[0, 0.55, '#3fae5a'], [0.55, 0.8, '#f2c94c'], [0.8, 1, '#e03a30']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x + 4 + (wdt - 8) * a, y + 4, (wdt - 8) * (b - a), 26);
    ctx.globalAlpha = 1;
  }
  roundRect(ctx, x + 4, y + 4, (wdt - 8) * frac, 26, 13);
  ctx.fillStyle = frac < 0.55 ? '#57d977' : frac < 0.8 ? '#ffd65a' : '#ff5a4a';
  ctx.fill();
  drawText(ctx, 'TENSION', x + 18, y + 18, 18, '#0a1626', 'left', 900);
  if (frac > 0.8) drawText(ctx, 'LINE ABOUT TO SNAP!', x + wdt - 18, y + 18, 18, '#ffffff', 'right', 900);
  else if (fight.slackT > 0.7) drawText(ctx, 'TOO SLACK — REEL!', x + wdt - 18, y + 18, 18, '#ffffff', 'right', 900);

  if (G.banner && G.t < G.banner.until) {
    // The catch banner owns the centre of the screen.
  } else if (fight.surgeState === 'telegraph') {
    drawOutlinedText(ctx, 'It is about to surge…', W / 2, 150, 34, '#ffb36b');
  } else if (fight.surgeState === 'surge') {
    const flash = Math.sin(G.t * 14) > 0;
    drawOutlinedText(ctx, 'SURGE! RELEASE!', W / 2, 150, 44, flash ? '#ff5a4a' : '#ffd65a');
  } else {
    drawOutlinedText(ctx, 'Hold SPACE to reel', W / 2, 150, 30, 'rgba(255,255,255,0.92)');
  }
}

function drawBanner(ctx, G) {
  const banner = G.banner;
  const age = G.t - banner.start;
  const scale = age < 0.22 ? lerp(0.6, 1.08, age / 0.22) : age < 0.34 ? lerp(1.08, 1, (age - 0.22) / 0.12) : 1;
  ctx.save();
  ctx.translate(W / 2, 162);
  ctx.scale(scale, scale);
  roundRect(ctx, -330, -54, 660, 108, 20);
  ctx.fillStyle = 'rgba(10,22,38,0.72)';
  ctx.fill();
  ctx.strokeStyle = banner.color;
  ctx.lineWidth = 3;
  ctx.stroke();
  drawOutlinedText(ctx, banner.title, 0, -22, 46, banner.color);
  drawText(ctx, banner.sub, 0, 28, 25, '#ffffff', 'center');
  ctx.restore();
}

function drawToast(ctx, G) {
  const text = G.toast.text;
  const wdt = text.length * 10.4 + 44;
  pill(ctx, W / 2 - wdt / 2, 112, wdt, 44);
  drawText(ctx, text, W / 2, 135, 20, '#ffe9a8', 'center');
}

function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(6,12,24,0.55)';
  ctx.fillRect(0, 0, W, 720);
  drawOutlinedText(ctx, 'PAUSED', W / 2, 320, 64, '#ffffff');
  drawText(ctx, 'Press P or click Pause to keep fishing', W / 2, 378, 24, '#d8ecff', 'center');
}

// --- journal + shop panel --------------------------------------------------

export function drawJournalShopPanel(ctx, G) {
  ctx.fillStyle = 'rgba(6,14,28,0.45)';
  ctx.fillRect(0, 0, W, 720);
  const x = 118;
  const y = 66;
  const wdt = W - 236;
  const hgt = 592;
  roundRect(ctx, x, y, wdt, hgt, 22);
  ctx.fillStyle = 'rgba(12,28,48,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,245,0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const summary = journalSummary(G);
  drawOutlinedText(ctx, `Catch Journal  ${summary.found}/${summary.total}`, x + 34, y + 42, 34, '#ffd98a', 'left');
  drawCoinIcon(ctx, x + wdt - 300, y + 42, 14);
  drawText(ctx, `${G.coins.toLocaleString('en-US')} coins`, x + wdt - 278, y + 43, 25, '#ffe9a8');
  drawText(ctx, `Day's worth: ${G.dayCoins} coins · best ${dayBestLabel(G)}`, x + 34, y + 80, 19, '#bfe0f8');

  // Close button.
  roundRect(ctx, x + wdt - 52, y + 18, 38, 38, 10);
  ctx.fillStyle = 'rgba(224,58,48,0.85)';
  ctx.fill();
  drawText(ctx, '×', x + wdt - 33, y + 38, 28, '#ffffff', 'center', 900);
  G.buttons.push({ x: x + wdt - 52, y: y + 18, w: 38, h: 38, action: 'close-panel' });

  drawJournalRows(ctx, G, x + 30, y + 104, 500);
  drawShopRows(ctx, G, x + 566, y + 104, wdt - 596);
  drawText(ctx, 'Golden Carp bites only at sunset · Moon Eel only at night with a lamp · J/B/Esc to close', W / 2, y + hgt - 24, 17, '#8fb8d8', 'center');
}

function drawJournalRows(ctx, G, x, y, wdt) {
  SPECIES.forEach((sp, i) => {
    const rowY = y + i * 50;
    const entry = G.journal[sp.id];
    const found = entry && entry.count > 0;
    roundRect(ctx, x, rowY, wdt, 44, 10);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.09)';
    ctx.fill();
    drawFishIcon(ctx, sp, x + 58, rowY + 22, Math.min(0.62, 92 / sp.len), found);
    drawText(ctx, found ? sp.name : '???', x + 122, rowY + 15, 20, found ? '#ffffff' : '#7a94ac');
    drawText(ctx, sp.rarity, x + 122, rowY + 33, 15, RARITY_COLORS[sp.rarityTier]);
    if (found) {
      drawText(ctx, `×${entry.count}`, x + wdt - 146, rowY + 22, 20, '#dff2ff', 'right');
      drawText(ctx, `best ${entry.best.toFixed(1)} kg`, x + wdt - 16, rowY + 22, 18, '#ffe9a8', 'right');
    } else {
      drawText(ctx, '?', x + 58, rowY + 22, 24, '#5a7a96', 'center', 900);
      drawText(ctx, sp.blurb, x + 196, rowY + 22, 13.5, '#8fb8d8');
    }
  });
}

function drawShopRows(ctx, G, x, y, wdt) {
  drawText(ctx, 'Tackle Shop', x, y - 14, 24, '#ffd98a');
  UPGRADES.forEach((up, i) => {
    const rowY = y + 8 + i * 92;
    const level = G.upgrades[up.id];
    const maxed = level >= up.levels.length - 1;
    roundRect(ctx, x, rowY, wdt, 84, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    drawText(ctx, up.name, x + 16, rowY + 20, 20, '#9fc8e8');
    drawText(ctx, up.levels[level], x + 16, rowY + 46, 22, '#ffffff');
    drawText(ctx, up.desc, x + 16, rowY + 69, 15, '#8fb8d8');
    // Level pips, beside the equipped item's name.
    for (let p = 0; p < up.levels.length; p++) {
      ctx.fillStyle = p <= level ? '#ffd65a' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(x + 218 + p * 20, rowY + 46, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (maxed) {
      drawText(ctx, 'MAX', x + wdt - 16, rowY + 52, 21, '#9fe8a8', 'right', 900);
    } else {
      const price = up.prices[level + 1];
      const afford = G.coins >= price;
      const bx = x + wdt - 148;
      const by = rowY + 36;
      drawText(ctx, `next: ${up.levels[level + 1]}`, x + wdt - 16, rowY + 20, 15, '#bfe0f8', 'right');
      roundRect(ctx, bx, by, 132, 38, 10);
      ctx.fillStyle = afford ? '#3fae5a' : 'rgba(120,130,145,0.55)';
      ctx.fill();
      drawCoinIcon(ctx, bx + 20, by + 19, 9);
      drawText(ctx, `${price}`, bx + 34, by + 20, 20, '#ffffff');
      drawText(ctx, 'BUY', bx + 120, by + 20, 18, '#ffffff', 'right', 900);
      G.buttons.push({ x: bx, y: by, w: 132, h: 38, action: `buy:${up.id}` });
    }
  });
  const questY = y + 8 + UPGRADES.length * 92 + 6;
  roundRect(ctx, x, questY, wdt, 52, 12);
  ctx.fillStyle = 'rgba(255,214,90,0.13)';
  ctx.fill();
  drawText(ctx, `★ ${questProgressText(G.quest)}`, x + 16, questY + 17, 18, '#ffe9a8');
  drawText(ctx, `Reward ${G.quest.reward} coins · new quest tomorrow`, x + 16, questY + 38, 15, '#bfe0f8');
}
