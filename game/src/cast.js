// Casting: aim with the oscillating angle, hold to charge the power
// meter, release to launch the bait on a parabola. Once it splashes
// down, the bait sinks to a depth the player adjusts with W/S, while
// the bobber rides the surface above it.

import { clamp, depthToY, HAND, MAX_DEPTH_M, ROD_LEN, rnd, SURFACE_Y } from './config.js';
import { playCastWhoosh, playSplash } from './audio.js';

export const GRAVITY = 1400;

// The rod tip, pulled toward the fish as the rod bends under load.
export function rodTip(G) {
  const baseAngle = -0.62 + (G.phase === 'charge' ? -G.power * 0.0016 : 0);
  let tipX = HAND.x + Math.cos(baseAngle) * ROD_LEN;
  let tipY = HAND.y + Math.sin(baseAngle) * ROD_LEN;
  if (G.rodBend > 0 && G.bendTarget) {
    const pull = G.rodBend * 0.34;
    tipX += (G.bendTarget.x - tipX) * pull * 0.55;
    tipY += (G.bendTarget.y - tipY) * pull * 0.4 + G.rodBend * 26;
  }
  return { x: tipX, y: tipY };
}

export function aimAngleDeg(G) {
  return 44 + Math.sin(G.t * 0.85) * 15;
}

export function castVelocity(G) {
  const rad = (G.lockedAngle * Math.PI) / 180;
  const speed = 400 + G.power * 5.6;
  return { vx: Math.cos(rad) * speed, vy: -Math.sin(rad) * speed };
}

// Dotted preview of the cast arc, used while aiming and charging.
export function trajectoryPoints(G, count = 26) {
  const tip = rodTip(G);
  const { vx, vy } = castVelocity(G);
  const points = [];
  for (let i = 1; i <= count; i++) {
    const t = i * 0.045;
    const x = tip.x + vx * t;
    const y = tip.y + vy * t + 0.5 * GRAVITY * t * t;
    if (y > SURFACE_Y + 4) break;
    points.push({ x, y });
  }
  return points;
}

export function startCharge(G) {
  G.phase = 'charge';
  G.lockedAngle = aimAngleDeg(G);
  G.power = 0;
  G.powerDir = 1;
}

export function updateCharge(G, dt) {
  G.power += G.powerDir * 135 * dt;
  if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
  if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
}

export function releaseCast(G) {
  const tip = rodTip(G);
  const { vx, vy } = castVelocity(G);
  G.bait = {
    x: tip.x, y: tip.y, vx, vy,
    inWater: false, targetDepthM: G.bait?.targetDepthM ?? 3.2,
  };
  G.phase = 'cast';
  playCastWhoosh();
}

export function updateCastFlight(G, dt) {
  const bait = G.bait;
  bait.vy += GRAVITY * dt;
  bait.x += bait.vx * dt;
  bait.y += bait.vy * dt;
  if (bait.y >= SURFACE_Y && bait.vy > 0) {
    bait.y = SURFACE_Y + 6;
    bait.x = clamp(bait.x, 420, 1225);
    bait.inWater = true;
    G.phase = 'wait';
    spawnSplash(G, bait.x, SURFACE_Y, 0.7);
    spawnRipple(G, bait.x);
    playSplash(false);
    G.toast = { text: 'Bait down — W/S sets depth, wait for the !', until: G.t + 3 };
  }
}

export function updateBaitDepth(G, dt, depthInput) {
  const bait = G.bait;
  bait.targetDepthM = clamp(bait.targetDepthM + depthInput * 3.4 * dt, 0.4, MAX_DEPTH_M);
  const targetY = depthToY(bait.targetDepthM);
  bait.y += clamp(targetY - bait.y, -62 * dt, 62 * dt);
  bait.x += Math.sin(G.t * 0.8) * 3.5 * dt; // gentle current drift
}

export function reelInBait(G) {
  G.phase = 'idle';
  G.bait.inWater = false;
  for (const fish of G.fishes) {
    if (fish.state === 'approach' || fish.state === 'nibble') fish.state = 'swim';
  }
}

// --- particles & ripples -------------------------------------------------

export function spawnSplash(G, x, y, power = 1) {
  const count = Math.round(26 * power);
  for (let i = 0; i < count; i++) {
    const angle = rnd(-Math.PI * 0.85, -Math.PI * 0.15);
    const speed = rnd(90, 330) * power;
    G.particles.push({
      x: x + rnd(-8, 8), y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0, maxLife: rnd(0.45, 0.95), r: rnd(1.6, 4.2),
      color: '210,240,255', grav: 780,
    });
  }
}

export function spawnBubbles(G, x, y, count = 8) {
  for (let i = 0; i < count; i++) {
    G.particles.push({
      x: x + rnd(-16, 16), y: y + rnd(-8, 8),
      vx: rnd(-12, 12), vy: rnd(-72, -34),
      life: 0, maxLife: rnd(0.8, 1.8), r: rnd(1.4, 3.6),
      color: '190,230,255', grav: -60, bubble: true,
    });
  }
}

export function spawnSparkles(G, x, y, count = 18) {
  for (let i = 0; i < count; i++) {
    const angle = rnd(0, Math.PI * 2);
    const speed = rnd(30, 150);
    G.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      life: 0, maxLife: rnd(0.6, 1.3), r: rnd(1.8, 3.8),
      color: '255,214,90', grav: 130,
    });
  }
}

export function spawnRipple(G, x, big = false) {
  G.ripples.push({ x, r: big ? 16 : 8, life: 0, maxLife: big ? 1.6 : 1.1 });
}

export function updateParticles(G, dt) {
  for (const p of G.particles) {
    p.life += dt;
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.bubble && p.y < SURFACE_Y + 8) p.life = p.maxLife;
  }
  G.particles = G.particles.filter((p) => p.life < p.maxLife);
  for (const r of G.ripples) { r.life += dt; r.r += 46 * dt; }
  G.ripples = G.ripples.filter((r) => r.life < r.maxLife);
}
