// Golden Hour Reel — shared constants, geometry and small math helpers.
// The whole lake is drawn on one 1280x720 canvas: sky above the surface
// line, a visible cross-section of the underwater world below it.

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 300;           // waterline
export const FLOOR_Y = 702;             // lake bed
export const DOCK_END_X = 332;          // right edge of the wooden dock
export const ANGLER_X = 232;            // where the fisher stands
export const HAND = { x: 262, y: 230 }; // rod handle position
export const ROD_LEN = 186;
export const MAX_DEPTH_M = 9;           // deepest the bait can sink, metres

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Deterministic RNG (mulberry32) so ?seed= screenshot scenes are stable.
export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Live gameplay uses Math.random; shot mode swaps in the seeded RNG.
export const rand = { fn: Math.random };
export const rnd = (lo = 1, hi) => (hi === undefined ? rand.fn() * lo : lo + rand.fn() * (hi - lo));
export const pick = (arr) => arr[Math.floor(rand.fn() * arr.length)];

// Bait depth in metres <-> canvas y.
export const depthToY = (m) => SURFACE_Y + 34 + (clamp(m, 0, MAX_DEPTH_M) / MAX_DEPTH_M) * (FLOOR_Y - SURFACE_Y - 78);
export const yToDepth = (y) => clamp(((y - SURFACE_Y - 34) / (FLOOR_Y - SURFACE_Y - 78)) * MAX_DEPTH_M, 0, MAX_DEPTH_M);

// Colour helpers: palettes are [r,g,b] triples, lerped across the day.
export const mixRgb = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const hexRgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawText(ctx, text, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawOutlinedText(ctx, text, x, y, size, color, align = 'center') {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeStyle = 'rgba(10,18,32,0.85)';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
