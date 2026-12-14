// Above the waterline: gradient sky, sun and moon, drifting clouds,
// layered mountains with pine shores, the wooden dock, and the angler
// silhouetted against the light with a bending rod.

import { css, HAND, hexRgb, lerp, mixRgb, SURFACE_Y, W } from './config.js';
import { moonPosition, sunPosition } from './world.js';
import { rodTip } from './cast.js';
import { tensionFraction } from './reel.js';

export function drawSky(ctx, G, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, css(pal.sky[0]));
  grad.addColorStop(0.55, css(pal.sky[1]));
  grad.addColorStop(1, css(pal.sky[2]));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y + 2);

  if (pal.stars > 0.03) drawStars(ctx, G, pal.stars);
  drawSunAndMoon(ctx, G, pal);
  drawClouds(ctx, G, pal);
  drawLightning(ctx, G);
  drawMountains(ctx, pal);
  drawBirds(ctx, G, pal);
  if (G.festival?.active) {
    drawFireworks(ctx, G);
    drawLanternStrings(ctx, G);
  }
}

// Lantern Night Festival: two sagging strings of glowing paper
// lanterns strung from the dock across the far shore.
const LANTERN_COLORS = ['#ff9a3c', '#ff5a6a', '#ffd65a', '#ff7ac8', '#7fe8c8'];
function drawLanternStrings(ctx, G) {
  const strings = [
    { x0: 318, y0: 196, x1: W + 10, y1: 168, sag: 52, n: 15 },
    { x0: -10, y0: 74, x1: 760, y1: 58, sag: 34, n: 11 },
  ];
  for (const s of strings) {
    ctx.strokeStyle = 'rgba(30,24,20,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const k = i / 24;
      const x = lerp(s.x0, s.x1, k);
      const y = lerp(s.y0, s.y1, k) + Math.sin(k * Math.PI) * s.sag;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < s.n; i++) {
      const k = (i + 0.5) / s.n;
      const x = lerp(s.x0, s.x1, k);
      const y = lerp(s.y0, s.y1, k) + Math.sin(k * Math.PI) * s.sag + 16 +
        Math.sin(G.t * 1.7 + i * 1.3) * 2.5;
      const color = LANTERN_COLORS[i % LANTERN_COLORS.length];
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 34);
      glow.addColorStop(0, 'rgba(255,190,90,0.55)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, 11, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,40,20,0.65)';
      ctx.lineWidth = 1.4;
      for (const dx of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y - 13);
        ctx.quadraticCurveTo(x + dx * 1.35, y, x + dx, y + 13);
        ctx.stroke();
      }
      ctx.fillStyle = '#5d2a14';
      ctx.fillRect(x - 5, y - 17, 10, 4);
      ctx.fillRect(x - 5, y + 13, 10, 4);
      ctx.strokeStyle = '#ffd65a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + 17);
      ctx.lineTo(x + Math.sin(G.t * 2.2 + i) * 3, y + 27);
      ctx.stroke();
    }
  }
}

// Firework bursts over the mountains, expanding and fading.
function drawFireworks(ctx, G) {
  for (const fw of G.festival.fireworks) {
    const k = fw.t / fw.dur;
    const radius = 14 + k * 86;
    const alpha = (1 - k) * 0.95;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = fw.color;
    ctx.fillStyle = fw.color;
    ctx.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const a = fw.seed + (i / 22) * Math.PI * 2;
      const x1 = fw.x + Math.cos(a) * radius * 0.55;
      const y1 = fw.y + Math.sin(a) * radius * 0.55 + k * k * 22;
      const x2 = fw.x + Math.cos(a) * radius;
      const y2 = fw.y + Math.sin(a) * radius + k * k * 30;
      ctx.lineWidth = 2.6 * (1 - k) + 0.8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x2, y2, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fw.x, fw.y + k * k * 26, 3.2 * (1 - k) + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawStars(ctx, G, alpha) {
  for (const star of G.stars) {
    const twinkle = 0.65 + 0.35 * Math.sin(G.t * star.tw + star.x);
    ctx.fillStyle = `rgba(235,242,255,${(alpha * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSunAndMoon(ctx, G, pal) {
  const sun = sunPosition(G.hour);
  if (sun.up) {
    const glowR = G.weather === 'clear' ? 210 : 110;
    const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, glowR);
    glow.addColorStop(0, css(pal.sun, 0.85));
    glow.addColorStop(0.25, css(pal.sun, 0.38));
    glow.addColorStop(1, css(pal.sun, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - glowR, sun.y - glowR, glowR * 2, glowR * 2);
    ctx.fillStyle = css(mixRgb(pal.sun, [255, 255, 245], 0.55));
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  const moon = moonPosition(G.hour);
  if (moon.up) {
    const glow = ctx.createRadialGradient(moon.x, moon.y, 4, moon.x, moon.y, 120);
    glow.addColorStop(0, 'rgba(200,220,255,0.5)');
    glow.addColorStop(1, 'rgba(200,220,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moon.x - 120, moon.y - 120, 240, 240);
    ctx.fillStyle = '#e8eef8';
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,175,200,0.5)';
    for (const [dx, dy, r] of [[-8, -4, 5], [7, 6, 4], [3, -11, 3]]) {
      ctx.beginPath();
      ctx.arc(moon.x + dx, moon.y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawClouds(ctx, G, pal) {
  const count = G.weather === 'clear' ? 5 : G.weather === 'cloudy' ? 9 : 11;
  const tint = G.weather === 'storm' ? mixRgb(pal.sky[0], [34, 40, 58], 0.72)
    : G.weather === 'rain' ? mixRgb(pal.sky[0], [70, 82, 100], 0.55)
    : mixRgb(pal.sky[2], [255, 255, 255], G.hour > 16.5 && G.hour < 19.5 ? 0.38 : 0.55);
  for (let i = 0; i < Math.min(count, G.clouds.length); i++) {
    const cloud = G.clouds[i];
    const x = ((cloud.x + G.t * cloud.speed) % (W + 360)) - 180;
    ctx.fillStyle = css(tint, G.weather === 'clear' ? 0.75 : 0.92);
    for (const [dx, dy, r] of [[0, 0, 34], [-36, 7, 24], [38, 6, 27], [-14, -13, 25], [18, -11, 22]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * cloud.s, cloud.y + dy * cloud.s, r * cloud.s * 1.5, r * cloud.s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// A forked lightning bolt, re-rolled from a seed each strike so the
// same flash holds its shape while it fades. The flash value lives on
// G.storm and is ticked by the events system.
export function drawLightning(ctx, G) {
  const storm = G.storm;
  if (!storm || storm.flash <= 0.03) return;
  let seed = storm.boltSeed || 7;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const alpha = Math.min(1, storm.flash);
  // Sky-wide flash wash first, then the bolt itself.
  ctx.fillStyle = `rgba(210,228,255,${(alpha * 0.34).toFixed(3)})`;
  ctx.fillRect(0, 0, W, SURFACE_Y);
  const segments = [];
  let x = storm.boltX;
  let y = 18;
  segments.push([x, y]);
  while (y < SURFACE_Y - 26) {
    y += 30 + nextRand() * 34;
    x += (nextRand() - 0.42) * 74;
    segments.push([x, Math.min(y, SURFACE_Y - 8)]);
  }
  const strokeBolt = (width, style) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(segments[0][0], segments[0][1]);
    for (const [sx, sy] of segments.slice(1)) ctx.lineTo(sx, sy);
    ctx.stroke();
  };
  strokeBolt(11, `rgba(150,190,255,${(alpha * 0.4).toFixed(3)})`);
  strokeBolt(4.6, `rgba(235,245,255,${alpha.toFixed(3)})`);
  // One fork splitting off mid-bolt toward the pines.
  const forkAt = segments[Math.floor(segments.length / 2)];
  ctx.strokeStyle = `rgba(220,238,255,${(alpha * 0.85).toFixed(3)})`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(forkAt[0], forkAt[1]);
  ctx.lineTo(forkAt[0] + 62, forkAt[1] + 44);
  ctx.lineTo(forkAt[0] + 44, forkAt[1] + 92);
  ctx.stroke();
}

const FAR_PEAKS = [[-40, 300], [90, 196], [190, 262], [310, 168], [430, 248], [560, 150], [690, 240], [820, 176], [950, 256], [1080, 164], [1200, 246], [1330, 196], [1330, 300]];
const NEAR_HILLS = [[-40, 300], [120, 244], [280, 282], [470, 232], [660, 284], [850, 238], [1040, 286], [1210, 248], [1330, 282], [1330, 300]];

function drawMountains(ctx, pal) {
  ctx.fillStyle = css(mixRgb(pal.hill2, pal.sky[1], 0.35));
  tracePoly(ctx, FAR_PEAKS);
  // Snow caps on the far peaks.
  ctx.fillStyle = 'rgba(245,250,255,0.85)';
  for (const [x, y] of [[310, 168], [560, 150], [1080, 164], [820, 176]]) {
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 30);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 26, y + 30);
    ctx.lineTo(x + 9, y + 22);
    ctx.lineTo(x, y + 30);
    ctx.lineTo(x - 11, y + 21);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = css(pal.hill);
  tracePoly(ctx, NEAR_HILLS);
  drawPineShore(ctx, pal);
}

function tracePoly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

// A dark pine treeline along the far shore, right of the dock.
function drawPineShore(ctx, pal) {
  ctx.fillStyle = css(mixRgb(pal.hill, [8, 26, 22], 0.55));
  ctx.fillRect(338, SURFACE_Y - 12, W - 338, 13);
  for (let i = 0; i < 46; i++) {
    const x = 356 + i * 20.5 + ((i * 37) % 9);
    const hgt = 22 + ((i * 53) % 26);
    const base = SURFACE_Y - 8;
    ctx.beginPath();
    ctx.moveTo(x, base - hgt);
    ctx.lineTo(x + hgt * 0.34, base);
    ctx.lineTo(x - hgt * 0.34, base);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, base - hgt * 0.72);
    ctx.lineTo(x + hgt * 0.26, base - hgt * 0.34);
    ctx.lineTo(x - hgt * 0.26, base - hgt * 0.34);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBirds(ctx, G, pal) {
  if (pal.dark > 0.3 || G.weather === 'rain') return;
  ctx.strokeStyle = 'rgba(30,42,60,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x = ((G.t * 14 + i * 260) % (W + 200)) - 100;
    const y = 74 + i * 17 + Math.sin(G.t * 0.9 + i * 2) * 7;
    const flap = Math.sin(G.t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + flap);
    ctx.quadraticCurveTo(x - 4, y - 4, x, y);
    ctx.quadraticCurveTo(x + 4, y - 4, x + 11, y + flap);
    ctx.stroke();
  }
}

// --- dock, angler, rod, line --------------------------------------------

export function drawDockAndAngler(ctx, G, pal) {
  const dark = pal.dark;
  const wood = mixRgb(hexRgb('#7a5230'), hexRgb('#2c2016'), dark * 0.8);
  const woodDark = mixRgb(hexRgb('#5d3d22'), hexRgb('#1e150e'), dark * 0.8);

  // Support posts going into the water.
  ctx.fillStyle = css(woodDark);
  for (const x of [36, 150, 268, 318]) ctx.fillRect(x, SURFACE_Y - 4, 15, 92);
  // Deck planks.
  ctx.fillStyle = css(wood);
  ctx.fillRect(-6, SURFACE_Y - 16, 342, 15);
  ctx.fillStyle = css(woodDark);
  for (let x = 8; x < 336; x += 34) ctx.fillRect(x, SURFACE_Y - 16, 3, 15);
  ctx.fillRect(-6, SURFACE_Y - 3, 342, 4);
  // Edge post with a rope coil.
  ctx.fillStyle = css(woodDark);
  ctx.fillRect(316, SURFACE_Y - 52, 13, 40);
  ctx.strokeStyle = css(mixRgb(hexRgb('#c8a86a'), hexRgb('#4a3a22'), dark));
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(322, SURFACE_Y - 40, 11, 7, 0, 0, Math.PI * 2);
  ctx.stroke();

  drawTackleBoxAndBucket(ctx, G, dark);
  if (G.upgrades.lamp > 0) drawDockLamp(ctx, G);
  drawAngler(ctx, G, pal);
  drawRodAndLine(ctx, G);
}

function drawTackleBoxAndBucket(ctx, G, dark) {
  const y = SURFACE_Y - 16;
  // Tackle box.
  ctx.fillStyle = css(mixRgb(hexRgb('#b03a30'), hexRgb('#3a1410'), dark * 0.8));
  ctx.fillRect(96, y - 24, 52, 24);
  ctx.fillStyle = css(mixRgb(hexRgb('#d65448'), hexRgb('#4a1a14'), dark * 0.8));
  ctx.fillRect(96, y - 30, 52, 8);
  ctx.strokeStyle = 'rgba(20,16,12,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(122, y - 30, 11, Math.PI, 0);
  ctx.stroke();
  // Bucket with a caught fish tail sticking out once you've landed some.
  ctx.fillStyle = css(mixRgb(hexRgb('#4a6a86'), hexRgb('#1c2c3a'), dark * 0.8));
  ctx.beginPath();
  ctx.moveTo(160, y - 26);
  ctx.lineTo(192, y - 26);
  ctx.lineTo(187, y);
  ctx.lineTo(165, y);
  ctx.closePath();
  ctx.fill();
  if (G.caught > 0) {
    ctx.fillStyle = '#7fa8a0';
    const wag = Math.sin(G.t * 7) * 4;
    ctx.beginPath();
    ctx.moveTo(176, y - 24);
    ctx.lineTo(166 + wag, y - 42);
    ctx.lineTo(186 + wag, y - 40);
    ctx.closePath();
    ctx.fill();
  }
}

function drawDockLamp(ctx, G) {
  const x = 322;
  const y = SURFACE_Y - 66;
  const night = G.hour > 18.6 || G.hour < 6;
  if (night) {
    const glowR = 90 + G.upgrades.lamp * 55;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, glowR);
    glow.addColorStop(0, 'rgba(255,205,110,0.55)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
  }
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(x - 7, y - 12, 14, 22);
  ctx.fillStyle = night ? '#ffd98a' : '#8a94a4';
  ctx.fillRect(x - 4.5, y - 8, 9, 13);
  ctx.fillStyle = '#2c2c34';
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 12);
  ctx.lineTo(x, y - 20);
  ctx.lineTo(x + 9, y - 12);
  ctx.closePath();
  ctx.fill();
}

function drawAngler(ctx, G, pal) {
  const lean = G.rodBend * 0.16 + (G.phase === 'charge' ? -0.05 : 0);
  const baseX = 232;
  const feetY = SURFACE_Y - 16;
  const hipX = baseX - lean * 26;
  const hipY = feetY - 52;
  const shoulderX = hipX + 12 - lean * 34;
  const shoulderY = hipY - 46;
  const dark = pal.dark;
  const coat = css(mixRgb(hexRgb('#c25a34'), hexRgb('#33160c'), dark * 0.75));
  const trousers = css(mixRgb(hexRgb('#33506e'), hexRgb('#101c2a'), dark * 0.75));
  const skin = css(mixRgb(hexRgb('#e0a878'), hexRgb('#5c3a26'), dark * 0.7));
  const hat = css(mixRgb(hexRgb('#e8c85a'), hexRgb('#5c4a1a'), dark * 0.7));

  ctx.lineCap = 'round';
  // Legs in a braced stance.
  ctx.strokeStyle = trousers;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(baseX - 20, feetY - 4);
  ctx.moveTo(hipX + 6, hipY);
  ctx.lineTo(baseX + 26, feetY - 4);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#2a2018';
  ctx.fillRect(baseX - 32, feetY - 8, 24, 8);
  ctx.fillRect(baseX + 16, feetY - 8, 26, 8);
  // Torso (coat), leaning with the fight.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 25;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY + 4);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();
  // Scarf fluttering.
  ctx.strokeStyle = css(mixRgb(hexRgb('#3a8a9c'), hexRgb('#14333c'), dark * 0.7));
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 6);
  ctx.quadraticCurveTo(shoulderX - 26, shoulderY + 12 + Math.sin(G.t * 3.2) * 4, shoulderX - 40, shoulderY + 4 + Math.sin(G.t * 3.2 + 1) * 6);
  ctx.stroke();
  // Head + wide-brim hat.
  const headX = shoulderX + 7;
  const headY = shoulderY - 17;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(headX, headY - 8, 24, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX, headY - 13, 13, 9, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,60,30,0.9)';
  ctx.fillRect(headX - 13, headY - 12, 26, 4);
  // Arms reaching to the rod handle.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 4, shoulderY + 8);
  ctx.quadraticCurveTo(HAND.x - 22, HAND.y + 16, HAND.x - 4, HAND.y + 3);
  ctx.stroke();
  ctx.strokeStyle = skin;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(HAND.x - 10, HAND.y + 6);
  ctx.lineTo(HAND.x + 3, HAND.y - 1);
  ctx.stroke();
}

function drawRodAndLine(ctx, G) {
  const tip = rodTip(G);
  const bend = G.rodBend;
  // Rod blank as a bent curve, thicker at the handle.
  const ctrlX = lerp(HAND.x, tip.x, 0.55);
  const ctrlY = lerp(HAND.y, tip.y, 0.55) - 14 + bend * 30;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(HAND.x - 20, HAND.y + 13);
  ctx.lineTo(HAND.x + 6, HAND.y - 4);
  ctx.stroke();
  ctx.strokeStyle = '#7a5636';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(HAND.x, HAND.y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8a94a4';
  ctx.beginPath();
  ctx.arc(HAND.x + 2, HAND.y + 11, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3c4656';
  ctx.beginPath();
  ctx.arc(HAND.x + 2, HAND.y + 11, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // The line, sagging when slack and bar-taut under tension.
  const target = lineTarget(G, tip);
  if (!target) return;
  const frac = G.phase === 'fight' || G.phase === 'caught' ? tensionFraction(G)
    : G.phase === 'treasure' ? (G.treasure?.tension ?? 0) / 100 : 0;
  const sag = G.phase === 'fight' || G.phase === 'caught' || G.phase === 'treasure'
    ? lerp(38, 1, Math.min(1, frac * 1.5))
    : G.phase === 'wait' || G.phase === 'bite' ? 30 : 10;
  ctx.strokeStyle = 'rgba(245,250,255,0.95)';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
}

function lineTarget(G, tip) {
  if (G.phase === 'fight' && G.hooked) {
    const f = G.hooked;
    return { x: f.x + f.dir * f.sp.len * 0.48 * f.scale, y: f.y };
  }
  if (G.phase === 'caught' && G.caughtFish) {
    const f = G.caughtFish;
    return { x: f.x + f.dir * f.sp.len * 0.48 * f.scale, y: f.y };
  }
  if (G.phase === 'treasure' && G.treasure) {
    return { x: G.treasure.x, y: G.treasure.y - 34 };
  }
  if (G.phase === 'cast' || G.phase === 'wait' || G.phase === 'bite') {
    return { x: G.bait.x, y: G.phase === 'cast' ? G.bait.y : SURFACE_Y + (G.bobberDip || 0) * 7 };
  }
  // Idle / charging: bait dangles from the tip.
  return { x: tip.x + Math.sin(G.t * 2.1) * 4, y: tip.y + 30 };
}

export function drawDanglingBait(ctx, G) {
  if (G.phase !== 'idle' && G.phase !== 'charge') return;
  const tip = rodTip(G);
  const x = tip.x + Math.sin(G.t * 2.1) * 4;
  const y = tip.y + 30;
  drawBaitWorm(ctx, x, y, G.upgrades.bait);
}

export function drawBaitWorm(ctx, x, y, baitLevel) {
  const colors = ['#d98a9c', '#e8a0a0', '#8ae8ff', '#ffd65a'];
  ctx.strokeStyle = colors[baitLevel] || colors[0];
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 7);
  ctx.quadraticCurveTo(x + 7, y, x, y + 6);
  ctx.quadraticCurveTo(x - 6, y + 11, x + 2, y + 15);
  ctx.stroke();
  if (baitLevel >= 2) {
    ctx.fillStyle = baitLevel >= 3 ? 'rgba(255,214,90,0.35)' : 'rgba(138,232,255,0.35)';
    ctx.beginPath();
    ctx.arc(x, y + 4, 15, 0, Math.PI * 2);
    ctx.fill();
  }
}
