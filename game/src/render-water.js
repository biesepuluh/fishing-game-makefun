// Below (and on) the waterline: the underwater cross-section with god
// rays, swaying plants, coral and rocks, the wavy surface with sun
// glitter, the bobber and bait, rain rings, morning fog and particles.

import { clamp, css, drawOutlinedText, FLOOR_Y, H, makeRng, mixRgb, roundRect, SURFACE_Y, W } from './config.js';
import { moonPosition, sunPosition } from './world.js';
import { drawBaitWorm } from './render-sky.js';

// Fixed scenery, generated once from a seed so the lake bed is stable.
const sceneryRng = makeRng(20261213);
const PLANTS = Array.from({ length: 34 }, () => ({
  x: 350 + sceneryRng() * (W - 390),
  h: 46 + sceneryRng() * 130,
  blades: 3 + Math.floor(sceneryRng() * 4),
  hue: sceneryRng(),
  phase: sceneryRng() * Math.PI * 2,
}));
const ROCKS = Array.from({ length: 16 }, () => ({
  x: 340 + sceneryRng() * (W - 380),
  w: 34 + sceneryRng() * 86,
  h: 16 + sceneryRng() * 40,
}));
const CORALS = Array.from({ length: 9 }, () => ({
  x: 430 + sceneryRng() * (W - 500),
  s: 0.7 + sceneryRng() * 0.9,
  color: ['#e8734a', '#d95a7a', '#e8a03c'][Math.floor(sceneryRng() * 3)],
  phase: sceneryRng() * Math.PI * 2,
}));
const AMBIENT_BUBBLES = Array.from({ length: 42 }, () => ({
  x: 360 + sceneryRng() * (W - 400),
  speed: 14 + sceneryRng() * 30,
  r: 1.2 + sceneryRng() * 2.8,
  offset: sceneryRng() * 400,
}));

export function drawUnderwater(ctx, G, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, css(pal.water[0]));
  grad.addColorStop(1, css(pal.water[1]));
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  drawGodRays(ctx, G, pal);
  drawDistantSilhouettes(ctx, G, pal);
  drawLakeBed(ctx, G, pal);
  drawPlantsAndCoral(ctx, G, pal);
  drawAmbientBubbles(ctx, G);
  drawLampLight(ctx, G);
}

function drawGodRays(ctx, G, pal) {
  const sun = sunPosition(G.hour);
  const strength = (sun.up ? 0.16 : 0.05) * (G.weather === 'storm' ? 0.12 : G.weather === 'rain' ? 0.3 : G.weather === 'cloudy' ? 0.55 : 1);
  if (strength <= 0.01) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, SURFACE_Y, W, H - SURFACE_Y);
  ctx.clip();
  for (let i = 0; i < 7; i++) {
    const x = 420 + i * 128 + Math.sin(G.t * 0.24 + i * 1.7) * 26;
    const ray = ctx.createLinearGradient(x, SURFACE_Y, x + 90, FLOOR_Y);
    ray.addColorStop(0, css(pal.sun, strength));
    ray.addColorStop(1, css(pal.sun, 0));
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 44, SURFACE_Y);
    ctx.lineTo(x + 150, FLOOR_Y);
    ctx.lineTo(x + 60, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Faint far-off fish shapes drifting in the blue distance.
function drawDistantSilhouettes(ctx, G, pal) {
  ctx.fillStyle = css(mixRgb(pal.water[1], [0, 0, 0], 0.25), 0.4);
  for (let i = 0; i < 6; i++) {
    const speed = 9 + i * 3;
    const x = ((i * 271 + G.t * speed) % (W + 240)) - 120;
    const y = SURFACE_Y + 70 + ((i * 83) % 240);
    const s = 0.55 + (i % 3) * 0.22;
    ctx.save();
    ctx.translate(x, y + Math.sin(G.t * 0.8 + i * 2) * 6);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(-52, -13);
    ctx.lineTo(-52, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawLakeBed(ctx, G, pal) {
  const sand = mixRgb([196, 172, 120], pal.water[1], 0.45 + pal.dark * 0.3);
  ctx.fillStyle = css(sand);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, FLOOR_Y + 6);
  for (let x = 0; x <= W; x += 80) {
    ctx.quadraticCurveTo(x + 40, FLOOR_Y - 8 + Math.sin(x * 0.02) * 7, x + 80, FLOOR_Y + 4);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  // Pebbles and shells.
  ctx.fillStyle = css(mixRgb(sand, [90, 80, 70], 0.4));
  for (let i = 0; i < 40; i++) {
    const x = 340 + ((i * 197) % (W - 380));
    const y = FLOOR_Y + 8 + ((i * 31) % 10);
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + (i % 4) * 2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rocks.
  for (const rock of ROCKS) {
    const shade = mixRgb([104, 116, 128], pal.water[1], 0.35 + pal.dark * 0.3);
    ctx.fillStyle = css(shade);
    ctx.beginPath();
    ctx.ellipse(rock.x, FLOOR_Y + 8, rock.w / 2, rock.h / 2, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.ellipse(rock.x - rock.w * 0.16, FLOOR_Y + 8 - rock.h * 0.3, rock.w * 0.2, rock.h * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  void G;
}

function drawPlantsAndCoral(ctx, G, pal) {
  for (const plant of PLANTS) {
    const green = mixRgb([34, 128, 84], [70, 170, 90], plant.hue);
    const tinted = mixRgb(green, pal.water[1], 0.25 + pal.dark * 0.35);
    ctx.strokeStyle = css(tinted, 0.92);
    ctx.lineCap = 'round';
    for (let b = 0; b < plant.blades; b++) {
      const bx = plant.x + (b - plant.blades / 2) * 7;
      const sway = Math.sin(G.t * 1.1 + plant.phase + b * 0.7) * 13;
      const hgt = plant.h * (0.75 + ((b * 37) % 10) / 22);
      ctx.lineWidth = 5.5 - b * 0.5;
      ctx.beginPath();
      ctx.moveTo(bx, FLOOR_Y + 8);
      ctx.quadraticCurveTo(bx + sway * 0.4, FLOOR_Y - hgt * 0.55, bx + sway, FLOOR_Y - hgt);
      ctx.stroke();
    }
  }
  for (const coral of CORALS) {
    ctx.strokeStyle = coral.color;
    ctx.globalAlpha = 0.9 - pal.dark * 0.45;
    ctx.lineCap = 'round';
    ctx.lineWidth = 6 * coral.s;
    const baseY = FLOOR_Y + 8;
    for (const [dx, dy, bend] of [[0, -34, 4], [-13, -24, -8], [13, -27, 9], [-5, -42, -3], [7, -18, 6]]) {
      ctx.beginPath();
      ctx.moveTo(coral.x, baseY);
      ctx.quadraticCurveTo(coral.x + dx * coral.s * 0.5, baseY + dy * coral.s * 0.6, coral.x + dx * coral.s + bend, baseY + dy * coral.s);
      ctx.stroke();
      ctx.fillStyle = coral.color;
      ctx.beginPath();
      ctx.arc(coral.x + dx * coral.s + bend, baseY + dy * coral.s, 4.4 * coral.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  drawTreasureChest(ctx, G, pal);
}

// The sunken relic: a glowing chest on the lake bed with its name and
// value labelled, gold spilling from the lid. Cast deep over the glow
// to snag it, then winch it up (see events.js). While it is being
// winched it swings up through the water trailing bubbles.
function drawTreasureChest(ctx, G, pal) {
  const tr = G.treasure;
  if (!tr || tr.state === 'opened') return;
  const x = tr.x;
  const y = tr.y + 26; // chest base sits on the bed when sunk
  const pulse = 0.7 + Math.sin(G.t * 3.2) * 0.3;
  // Treasure glow so the target reads from across the lake.
  const glow = ctx.createRadialGradient(x, y - 22, 4, x, y - 22, 96);
  glow.addColorStop(0, `rgba(255,205,80,${(0.5 * pulse).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(255,205,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 22, 96, 0, Math.PI * 2);
  ctx.fill();
  if (tr.state === 'sunk') {
    ctx.strokeStyle = `rgba(255,214,90,${(0.75 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 58 + Math.sin(G.t * 2.4) * 5, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Chest body, domed lid, gold bands and a fat lock.
  const wood = css(mixRgb([128, 84, 42], pal.water[1], 0.18 + pal.dark * 0.25));
  const woodDark = css(mixRgb([92, 58, 30], pal.water[1], 0.2 + pal.dark * 0.25));
  ctx.fillStyle = woodDark;
  roundRect(ctx, x - 42, y - 34, 84, 36, 6);
  ctx.fill();
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.ellipse(x, y - 34, 42, 20, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(x - 42, y - 37, 84, 6);
  ctx.fillRect(x - 30, y - 52, 8, 54);
  ctx.fillRect(x + 22, y - 52, 8, 54);
  roundRect(ctx, x - 10, y - 40, 20, 24, 4);
  ctx.fillStyle = '#ffd65a';
  ctx.fill();
  ctx.strokeStyle = '#8a5f00';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#5d3d00';
  ctx.beginPath();
  ctx.arc(x, y - 30, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 2, y - 30, 4, 8);
  // Gold coins and gems spilling around the base.
  for (let i = 0; i < 12; i++) {
    const cx = x - 46 + ((i * 37) % 92);
    const cy = y + 1 - ((i * 13) % 7);
    ctx.fillStyle = i % 4 === 0 ? '#7fe8ff' : '#ffd65a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rising sparkle bubbles mark the spot from the surface.
  ctx.strokeStyle = 'rgba(255,230,150,0.8)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const rise = (G.t * 34 + i * 47) % 190;
    ctx.beginPath();
    ctx.arc(x + Math.sin(G.t * 2 + i * 2.1) * 12, y - 56 - rise, 2.4 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name + value label, readable at thumbnail size.
  const label = `💎 ${tr.name.toUpperCase()} · ${tr.value} coins`;
  roundRect(ctx, x - 118, y - 104, 236, 34, 17);
  ctx.fillStyle = 'rgba(10,22,38,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,90,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawOutlinedText(ctx, label, x, y - 86, 17.5, '#ffd65a');
}

function drawAmbientBubbles(ctx, G) {
  ctx.strokeStyle = 'rgba(205,238,255,0.55)';
  ctx.lineWidth = 1.2;
  for (const bubble of AMBIENT_BUBBLES) {
    const rise = (G.t * bubble.speed + bubble.offset) % 380;
    const y = FLOOR_Y - rise;
    if (y < SURFACE_Y + 14) continue;
    const x = bubble.x + Math.sin(G.t * 1.6 + bubble.offset) * 5;
    ctx.beginPath();
    ctx.arc(x, y, bubble.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLampLight(ctx, G) {
  if (G.upgrades.lamp === 0) return;
  const night = G.hour > 18.6 || G.hour < 6;
  if (!night) return;
  const x = 322;
  const glow = ctx.createRadialGradient(x, SURFACE_Y + 40, 6, x, SURFACE_Y + 40, 190 + G.upgrades.lamp * 60);
  glow.addColorStop(0, 'rgba(255,210,120,0.3)');
  glow.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, SURFACE_Y, 760, 420);
}

// --- surface, bobber, weather --------------------------------------------

export function drawSurface(ctx, G, pal) {
  // Sun / moon glitter column on the water.
  const sun = sunPosition(G.hour);
  const moon = moonPosition(G.hour);
  const glitterX = sun.up ? sun.x : moon.up ? moon.x : -999;
  if (glitterX > 340 && G.weather !== 'rain') {
    for (let i = 0; i < 30; i++) {
      const y = SURFACE_Y + 8 + i * 7.5;
      const spread = 26 + i * 3.4;
      const x = glitterX + Math.sin(G.t * 2.6 + i * 2.4) * spread * 0.55;
      const wdt = 15 + ((i * 29) % 26);
      ctx.fillStyle = css(pal.sun, clamp(0.5 - i * 0.014, 0.05, 0.5));
      ctx.beginPath();
      ctx.ellipse(x, y, wdt, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The wavy surface line itself, with foam flecks.
  const waveAmp = G.weather === 'storm' ? 6.5 : 2.6;
  ctx.beginPath();
  for (let x = 330; x <= W; x += 14) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + G.t * 2.4) * waveAmp + Math.sin(x * 0.013 - G.t * 1.3) * 2;
    if (x === 330) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(225,246,255,0.75)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,220,250,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let x = 330; x <= W; x += 18) {
    const y = SURFACE_Y + 7 + Math.sin(x * 0.04 + G.t * 2 + 1.2) * 2.4;
    if (x === 330) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Festival floating lanterns drifting on the surface, reflections
  // shimmering down into the water.
  if (G.festival?.active) {
    const colors = ['#ff9a3c', '#ff5a6a', '#ffd65a', '#ff7ac8'];
    for (let i = 0; i < 9; i++) {
      const x = 430 + i * 96 + Math.sin(G.t * 0.5 + i * 1.9) * 14;
      const y = SURFACE_Y + 2 + Math.sin(G.t * 1.8 + i * 2.3) * 2.6;
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 44);
      glow.addColorStop(0, 'rgba(255,190,90,0.5)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(x, y + 12, 44, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.ellipse(x, y - 6, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,243,200,0.95)';
      ctx.beginPath();
      ctx.ellipse(x, y - 7, 6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d2a14';
      ctx.fillRect(x - 9, y + 2, 18, 4);
    }
  }

  // Expanding ripples.
  for (const ripple of G.ripples) {
    const a = 1 - ripple.life / ripple.maxLife;
    ctx.strokeStyle = `rgba(230,248,255,${(a * 0.7).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, SURFACE_Y + 3, ripple.r, ripple.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(ripple.x, SURFACE_Y + 3, ripple.r * 0.62, ripple.r * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawBobberAndBait(ctx, G) {
  if (G.phase === 'cast') {
    drawBaitWorm(ctx, G.bait.x, G.bait.y, G.upgrades.bait);
    return;
  }
  if (G.phase !== 'wait' && G.phase !== 'bite') return;
  const bait = G.bait;
  const bobY = SURFACE_Y - 2 + Math.sin(G.t * 2.6 + bait.x * 0.02) * 2.4 + (G.bobberDip || 0) * 9;
  // Underwater leader line from bobber to bait.
  ctx.strokeStyle = 'rgba(240,248,255,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(bait.x, bobY + 6);
  ctx.quadraticCurveTo(bait.x + Math.sin(G.t * 1.4) * 7, (bobY + bait.y) / 2, bait.x, bait.y - 8);
  ctx.stroke();
  drawBaitWorm(ctx, bait.x, bait.y, G.upgrades.bait);
  // Bobber: red top, white bottom, little flag stem.
  ctx.fillStyle = '#f4f6f8';
  ctx.beginPath();
  ctx.arc(bait.x, bobY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e03a30';
  ctx.beginPath();
  ctx.arc(bait.x, bobY, 10, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#2c2c34';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(bait.x, bobY - 9);
  ctx.lineTo(bait.x, bobY - 19);
  ctx.stroke();
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.arc(bait.x, bobY - 20, 3.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawRain(ctx, G) {
  if (G.weather !== 'rain' && G.weather !== 'storm') return;
  const stormy = G.weather === 'storm';
  ctx.strokeStyle = stormy ? 'rgba(205,232,255,0.46)' : 'rgba(190,220,245,0.5)';
  ctx.lineWidth = stormy ? 1.8 : 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const drops = stormy ? 240 : 130;
  for (let i = 0; i < drops; i++) {
    const x = ((i * 173 + G.t * (stormy ? 520 : 260)) % (W + 120)) - 60;
    const y = ((i * 241 + G.t * (stormy ? 880 : 640)) % (SURFACE_Y + 30)) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - (stormy ? 13 : 5), y + (stormy ? 24 : 17));
  }
  ctx.stroke();
  // Wind-blown spray skimming the surface in a storm.
  if (stormy) {
    ctx.strokeStyle = 'rgba(235,248,255,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 22; i++) {
      const x = 350 + ((i * 149 + Math.floor(G.t * 3) * 61) % (W - 420));
      const y = SURFACE_Y - 4 - ((i * 29) % 14);
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 26, y - 7, x + 54, y - 2);
    }
    ctx.stroke();
  }
  // Dimples where drops land.
  ctx.strokeStyle = 'rgba(220,242,255,0.45)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 26; i++) {
    const x = 350 + ((i * 211 + Math.floor(G.t * 2.4) * 97) % (W - 400));
    const r = 3 + ((G.t * 26 + i * 7) % 9);
    ctx.beginPath();
    ctx.ellipse(x, SURFACE_Y + 4, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function fogAlpha(G) {
  const morning = G.hour > 5.2 && G.hour < 9 ? 0.62 * (1 - Math.abs(G.hour - 7) / 2.2) : 0;
  const rain = G.weather === 'rain' ? 0.14 : 0;
  return clamp(morning + rain, 0, 0.55);
}

export function drawFog(ctx, G) {
  const alpha = fogAlpha(G);
  if (alpha <= 0.02) return;
  for (let i = 0; i < 5; i++) {
    const y = SURFACE_Y - 66 + i * 26;
    const drift = Math.sin(G.t * 0.11 + i * 1.9) * 60;
    const grad = ctx.createLinearGradient(0, y - 26, 0, y + 26);
    grad.addColorStop(0, 'rgba(235,242,248,0)');
    grad.addColorStop(0.5, `rgba(238,244,250,${(alpha * (0.85 + i * 0.14)).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(235,242,248,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-80 + drift, y - 26, W + 160, 52);
  }
}

export function drawParticles(ctx, G) {
  for (const p of G.particles) {
    const a = 1 - p.life / p.maxLife;
    if (p.bubble) {
      ctx.strokeStyle = `rgba(${p.color},${(a * 0.8).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(${p.color},${(a * 0.95).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
