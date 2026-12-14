// Drawing the nine species: each gets its own silhouette, fins and
// markings — barred bluegill, rainbow-banded trout, whiskered catfish,
// patched koi, torpedo pike, armoured sturgeon, glowing golden carp
// and the luminous moon eel. The tail wags with the swim phase.

import { clamp } from './config.js';

export function drawFish(ctx, fish, t, alpha = 1) {
  const sp = fish.sp;
  const L = sp.len;
  const Hh = L * sp.tall;
  const wag = Math.sin(fish.phase * 2.4) * (0.16 + (fish.struggle || 0) * 0.3);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(fish.x, fish.y);
  const tilt = fish.leap ? (fish.leapAngle || 0) * (fish.dir < 0 ? -1 : 1)
    : Math.sin(fish.phase * 0.9) * 0.05;
  ctx.rotate(tilt);
  ctx.scale(fish.dir * fish.scale, fish.scale);

  if (sp.id === 'mooneel') drawEel(ctx, sp, L, fish.phase, t);
  else drawBodyFish(ctx, sp, L, Hh, wag, fish.phase, t);
  if (fish.boss) drawBossEmberback(ctx, L, Hh, t);
  ctx.restore();
}

function bodyPath(ctx, sp, L, Hh) {
  const nose = L * 0.5;
  const tailBase = -L * 0.34;
  const snout = sp.id === 'pike' ? 0.16 : sp.id === 'sturgeon' ? 0.1 : 0;
  ctx.beginPath();
  ctx.moveTo(nose, Hh * 0.04);
  ctx.bezierCurveTo(nose - L * (0.16 + snout), -Hh * 0.52, L * 0.05, -Hh * 0.56, tailBase, -Hh * 0.16);
  ctx.lineTo(tailBase, Hh * 0.16);
  ctx.bezierCurveTo(L * 0.05, Hh * 0.56, nose - L * 0.2, Hh * 0.5, nose, Hh * 0.04);
  ctx.closePath();
}

function drawBodyFish(ctx, sp, L, Hh, wag, phase, t) {
  const tailBase = -L * 0.34;

  // Tail fin, wagging behind the body.
  ctx.save();
  ctx.translate(tailBase, 0);
  ctx.rotate(wag);
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha *= 0.92;
  const tailLen = L * (sp.id === 'koi' || sp.id === 'goldencarp' || sp.id === 'goldenkoi' ? 0.36 : 0.26);
  const tailH = Hh * (sp.id === 'bluegill' ? 0.62 : 0.78);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(-tailLen * 0.7, -tailH, -tailLen, -tailH * 1.05);
  ctx.quadraticCurveTo(-tailLen * 0.62, 0, -tailLen, tailH * 1.05);
  ctx.quadraticCurveTo(-tailLen * 0.7, tailH, 2, 0);
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  const dorsalH = Hh * (sp.id === 'perch' ? 0.62 : sp.id === 'bluegill' ? 0.5 : 0.42);
  ctx.moveTo(L * 0.22, -Hh * 0.42);
  ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.5 - dorsalH, -L * 0.26, -Hh * 0.3);
  ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.44, L * 0.22, -Hh * 0.42);
  ctx.fill();
  if (sp.id === 'perch') { // spiny dorsal stripes
    ctx.strokeStyle = 'rgba(40,30,10,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(L * 0.16 - i * L * 0.09, -Hh * 0.44);
      ctx.lineTo(L * 0.1 - i * L * 0.09, -Hh * 0.44 - dorsalH * (0.85 - i * 0.12));
      ctx.stroke();
    }
  }

  // Body with a top-to-belly gradient.
  const grad = ctx.createLinearGradient(0, -Hh * 0.55, 0, Hh * 0.55);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.55, sp.body);
  grad.addColorStop(1, sp.belly);
  if (sp.id === 'goldencarp' || sp.id === 'goldenkoi') {
    ctx.shadowColor = 'rgba(255,190,60,0.9)';
    ctx.shadowBlur = 30 + Math.sin(t * 3) * 8;
  }
  bodyPath(ctx, sp, L, Hh);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Markings, clipped inside the body.
  ctx.save();
  bodyPath(ctx, sp, L, Hh);
  ctx.clip();
  drawPattern(ctx, sp, L, Hh, phase);
  // Sheen along the flank.
  const sheen = ctx.createLinearGradient(0, -Hh * 0.5, 0, Hh * 0.1);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-L * 0.4, -Hh * 0.55, L * 0.95, Hh * 0.65);
  ctx.restore();

  // Outline.
  bodyPath(ctx, sp, L, Hh);
  ctx.strokeStyle = 'rgba(8,20,34,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Pectoral fin, paddling.
  ctx.save();
  ctx.translate(L * 0.16, Hh * 0.14);
  ctx.rotate(0.5 + Math.sin(phase * 2.4 + 1) * 0.35);
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  ctx.ellipse(-L * 0.07, 0, L * 0.11, Hh * 0.16, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawHead(ctx, sp, L, Hh);
}

function drawPattern(ctx, sp, L, Hh, phase) {
  if (sp.pattern === 'bars') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.42;
    for (let i = 0; i < 5; i++) {
      const x = L * 0.24 - i * L * 0.14;
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.035, Hh * 0.55, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'rainbow') {
    const band = ctx.createLinearGradient(-L * 0.35, 0, L * 0.45, 0);
    band.addColorStop(0, 'rgba(217,106,138,0)');
    band.addColorStop(0.5, 'rgba(217,106,138,0.75)');
    band.addColorStop(1, 'rgba(217,106,138,0.15)');
    ctx.fillStyle = band;
    ctx.fillRect(-L * 0.38, -Hh * 0.1, L * 0.86, Hh * 0.24);
    ctx.fillStyle = 'rgba(40,60,55,0.55)';
    for (let i = 0; i < 26; i++) {
      const x = -L * 0.34 + ((i * 37) % 100) / 100 * L * 0.78;
      const y = -Hh * 0.42 + ((i * 53) % 100) / 100 * Hh * 0.8;
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'koi') {
    ctx.fillStyle = sp.accent;
    const patches = [[0.3, -0.18, 0.16], [0.02, 0.12, 0.2], [-0.24, -0.1, 0.15], [0.14, -0.32, 0.1]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(L * px, Hh * py, L * pr, Hh * pr * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8b04b';
    ctx.beginPath();
    ctx.ellipse(-L * 0.08, -Hh * 0.3, L * 0.09, Hh * 0.16, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp.pattern === 'festival') {
    // The Golden Koi: vermilion festival patches and pearl spots on gold.
    ctx.fillStyle = sp.accent;
    for (const [px, py, pr] of [[0.3, -0.16, 0.15], [0.02, 0.14, 0.19], [-0.24, -0.08, 0.14]]) {
      ctx.beginPath();
      ctx.ellipse(L * px, Hh * py, L * pr, Hh * pr * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,250,235,0.95)';
    for (let i = 0; i < 14; i++) {
      const x = -L * 0.34 + ((i * 43) % 100) / 100 * L * 0.8;
      const y = -Hh * 0.38 + ((i * 59) % 100) / 100 * Hh * 0.76;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.8;
    for (let i = 0; i < 30; i++) {
      const x = -L * 0.36 + ((i * 41) % 100) / 100 * L * 0.8;
      const y = -Hh * 0.4 + ((i * 61) % 100) / 100 * Hh * 0.78;
      ctx.beginPath();
      ctx.ellipse(x, y, 3.4, 2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = sp.accent;
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = L * 0.36 - col * L * 0.11 + (row % 2) * L * 0.05;
        const y = -Hh * 0.34 + row * Hh * 0.22;
        ctx.beginPath();
        ctx.arc(x, y, L * 0.062, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'scutes') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.9;
    for (let i = 0; i < 8; i++) {
      const x = L * 0.34 - i * L * 0.095;
      const y = -Hh * 0.4 + Math.abs(i - 3) * Hh * 0.035;
      ctx.beginPath();
      ctx.moveTo(x, y - Hh * 0.13);
      ctx.lineTo(x + L * 0.035, y);
      ctx.lineTo(x, y + Hh * 0.13);
      ctx.lineTo(x - L * 0.035, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawHead(ctx, sp, L, Hh) {
  const eyeX = L * (sp.id === 'pike' ? 0.3 : 0.36);
  const eyeY = -Hh * 0.14;
  const eyeR = clamp(Hh * 0.11, 2.6, 6);
  // Gill curve.
  ctx.strokeStyle = 'rgba(8,20,34,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, Hh * 0.42, -1.1, 1.1);
  ctx.stroke();
  // Eye.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12202e';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.45, eyeY - eyeR * 0.3, eyeR * 0.22, 0, Math.PI * 2);
  ctx.fill();
  // Mouth.
  ctx.strokeStyle = 'rgba(8,20,34,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, Hh * 0.06);
  ctx.quadraticCurveTo(L * 0.44, Hh * 0.14, L * 0.4, Hh * 0.1);
  ctx.stroke();
  if (sp.id === 'pike') { // needle teeth along the long jaw
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 5; i++) {
      const x = L * 0.5 - i * L * 0.035;
      ctx.beginPath();
      ctx.moveTo(x, Hh * 0.07);
      ctx.lineTo(x - 2, Hh * 0.07 + 4.5);
      ctx.lineTo(x - 4.5, Hh * 0.07);
      ctx.fill();
    }
  }
  if (sp.id === 'catfish') { // whiskers
    ctx.strokeStyle = 'rgba(220,230,240,0.85)';
    ctx.lineWidth = 2;
    for (const [dy, len, lift] of [[-0.02, 0.34, -0.3], [0.08, 0.3, 0.15], [0.16, 0.22, 0.45]]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, Hh * dy);
      ctx.quadraticCurveTo(L * (0.46 + len * 0.6), Hh * (dy + lift * 0.4), L * (0.46 + len), Hh * (dy + lift));
      ctx.stroke();
    }
  }
  if (sp.id === 'goldenkoi') { // long festival whiskers, streaming gold
    ctx.strokeStyle = 'rgba(255,170,60,0.95)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const lift of [-0.34, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.47, Hh * 0.04);
      ctx.quadraticCurveTo(L * 0.62, Hh * lift * 0.5, L * 0.72, Hh * lift);
      ctx.stroke();
    }
  }
  if (sp.id === 'bluegill') { // the dark ear flap that names it
    ctx.fillStyle = sp.accent;
    ctx.beginPath();
    ctx.ellipse(L * 0.24, -Hh * 0.08, L * 0.05, Hh * 0.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The moon eel: a ribbon of glowing segments swimming in a sine wave.
function drawEel(ctx, sp, L, phase, t) {
  const segments = 22;
  ctx.shadowColor = 'rgba(140,210,255,0.9)';
  ctx.shadowBlur = 18;
  for (let i = segments; i >= 0; i--) {
    const k = i / segments; // 0 head, 1 tail
    const x = L * 0.5 - k * L;
    const y = Math.sin(phase * 2.2 - k * 5.2) * 13 * k;
    const r = (1 - k * 0.72) * L * 0.075 + 1.5;
    const grad = ctx.createRadialGradient(x, y - r * 0.4, 1, x, y, r);
    grad.addColorStop(0, sp.belly);
    grad.addColorStop(1, sp.body);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (i % 3 === 0) { // glowing moon-spots along the flank
      ctx.fillStyle = sp.accent;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
  // Crescent mark + eye on the head.
  const headY = Math.sin(phase * 2.2) * 0;
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.arc(L * 0.44, headY - 3, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sp.body;
  ctx.beginPath();
  ctx.arc(L * 0.44 + 2.6, headY - 4.4, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e1a30';
  ctx.beginPath();
  ctx.arc(L * 0.47, headY + 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  void t;
}

// The Emberback's namesake: a ridge of ember-lit dorsal spikes and a
// cracked, glowing back, so the boss reads as a boss at any size —
// and unmistakably when it breaches beside the dock.
function drawBossEmberback(ctx, L, Hh, t) {
  const pulse = 0.72 + Math.sin(t * 5.2) * 0.28;
  // Ember glow seeping between the back plates.
  const glow = ctx.createRadialGradient(0, -Hh * 0.34, 4, 0, -Hh * 0.34, L * 0.52);
  glow.addColorStop(0, `rgba(255,138,60,${(0.5 * pulse).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(255,90,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, -Hh * 0.3, L * 0.52, Hh * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal spikes, tallest over the shoulders.
  for (let i = 0; i < 7; i++) {
    const fx = L * (0.3 - i * 0.105);
    const baseY = -Hh * (0.46 - Math.abs(i - 2) * 0.045);
    const spikeH = Hh * (0.95 - Math.abs(i - 2) * 0.13);
    const grad = ctx.createLinearGradient(fx, baseY, fx, baseY - spikeH);
    grad.addColorStop(0, '#3a1a0c');
    grad.addColorStop(0.72, '#8a3b1e');
    grad.addColorStop(1, `rgba(255,${150 + Math.round(60 * pulse)},70,1)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx - L * 0.045, baseY + 2);
    ctx.quadraticCurveTo(fx - L * 0.01, baseY - spikeH * 0.7, fx + L * 0.028, baseY - spikeH);
    ctx.quadraticCurveTo(fx + L * 0.035, baseY - spikeH * 0.45, fx + L * 0.05, baseY + 2);
    ctx.closePath();
    ctx.fill();
  }
  // Glowing cracks along the flank.
  ctx.strokeStyle = `rgba(255,170,80,${(0.85 * pulse).toFixed(3)})`;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const [cx, cy, bend] of [[0.18, -0.18, 0.1], [0.02, -0.05, -0.12], [-0.16, -0.2, 0.08], [0.3, 0.02, -0.06]]) {
    ctx.beginPath();
    ctx.moveTo(L * cx, Hh * cy);
    ctx.quadraticCurveTo(L * (cx + bend * 0.4), Hh * (cy + 0.16), L * (cx + bend), Hh * (cy + 0.3));
    ctx.stroke();
  }
  // One furious ember eye.
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.arc(L * 0.38, -Hh * 0.16, Hh * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a0e04';
  ctx.beginPath();
  ctx.arc(L * 0.395, -Hh * 0.16, Hh * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

// A still portrait of a species, for the journal panel.
export function drawFishIcon(ctx, sp, x, y, scale, found) {
  const fish = { sp, x, y, dir: 1, scale, phase: 1.2, struggle: 0 };
  if (!found) {
    // Silhouette for undiscovered species.
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(20,34,52,0.85)';
    bodyPath(ctx, sp, sp.len, sp.len * sp.tall);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-sp.len * 0.34, 0);
    ctx.lineTo(-sp.len * 0.6, -sp.len * sp.tall * 0.7);
    ctx.lineTo(-sp.len * 0.6, sp.len * sp.tall * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  drawFish(ctx, fish, 0);
}
