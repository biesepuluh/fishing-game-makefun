// Time of day, weather and the colour palette they paint the lake with.
// A full day lasts about six minutes: dawn, noon, golden hour, starry
// night. Weather rolls between clear, cloudy and light rain; rain makes
// perch bold and the surface dimple with rings.

import { clamp, hexRgb, lerp, mixRgb, rnd } from './config.js';

export const DAY_SECONDS = 360; // one full day-night cycle
export const WEATHERS = ['clear', 'cloudy', 'rain', 'storm'];
export const WEATHER_LABEL = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Light rain', storm: '⚡ STORM' };

// Palette keyframes by hour: sky top/mid/bottom, water top/bottom,
// mountain silhouettes, sun glow colour, star visibility, scene darkness.
const KEYS = [
  { h: 0.0,  sky: ['#060d24', '#0d1b3e', '#1a2c52'], water: ['#0d2c4a', '#04101f'], hill: '#0e1d33', hill2: '#13273f', sun: '#dfe9ff', stars: 1, dark: 0.55 },
  { h: 4.8,  sky: ['#0a1530', '#1c2c55', '#3a4470'], water: ['#123a5c', '#06182c'], hill: '#16283f', hill2: '#1d3350', sun: '#ffd9b0', stars: 0.8, dark: 0.45 },
  { h: 6.4,  sky: ['#5a7fc0', '#e8a06a', '#ffd9a0'], water: ['#2e6a8a', '#0e3350'], hill: '#3d5470', hill2: '#52708c', sun: '#ffb36b', stars: 0, dark: 0.08 },
  { h: 9.0,  sky: ['#3f8fd2', '#7fc4e8', '#cfeef8'], water: ['#2a8ab0', '#0f4a6e'], hill: '#4a7a8c', hill2: '#6599a8', sun: '#fff3c8', stars: 0, dark: 0 },
  { h: 15.5, sky: ['#3a86c8', '#79bce4', '#c4e8f2'], water: ['#2782a8', '#0d4668'], hill: '#47748a', hill2: '#5f93a4', sun: '#ffedb8', stars: 0, dark: 0 },
  { h: 17.6, sky: ['#4a6ab0', '#e88a5a', '#ffc36b'], water: ['#2a6a92', '#103a5c'], hill: '#3c4f6e', hill2: '#546a86', sun: '#ff9a3c', stars: 0, dark: 0.06 },
  { h: 18.8, sky: ['#2e3a72', '#c85a6a', '#ff9a5c'], water: ['#1e5278', '#0a2c4a'], hill: '#26334f', hill2: '#35486a', sun: '#ff7a3c', stars: 0.25, dark: 0.22 },
  { h: 20.2, sky: ['#0a1430', '#16264e', '#2a3a66'], water: ['#10355c', '#061a30'], hill: '#101f38', hill2: '#182c4a', sun: '#dfe9ff', stars: 0.9, dark: 0.48 },
  { h: 24.0, sky: ['#060d24', '#0d1b3e', '#1a2c52'], water: ['#0d2c4a', '#04101f'], hill: '#0e1d33', hill2: '#13273f', sun: '#dfe9ff', stars: 1, dark: 0.55 },
];

export function paletteAt(hour, weather) {
  let a = KEYS[0];
  let b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (hour >= KEYS[i].h && hour <= KEYS[i + 1].h) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  }
  const t = clamp((hour - a.h) / Math.max(0.001, b.h - a.h), 0, 1);
  const mix3 = (x, y) => x.map((c, i) => mixRgb(hexRgb(c), hexRgb(y[i]), t));
  const pal = {
    sky: mix3(a.sky, b.sky),
    water: mix3(a.water, b.water),
    hill: mixRgb(hexRgb(a.hill), hexRgb(b.hill), t),
    hill2: mixRgb(hexRgb(a.hill2), hexRgb(b.hill2), t),
    sun: mixRgb(hexRgb(a.sun), hexRgb(b.sun), t),
    stars: lerp(a.stars, b.stars, t),
    dark: lerp(a.dark, b.dark, t),
  };
  // Grey the whole scene down when the weather closes in.
  const grey = weather === 'storm' ? 0.52 : weather === 'rain' ? 0.42 : weather === 'cloudy' ? 0.22 : 0;
  if (grey > 0) {
    const greyOf = (c) => { const v = (c[0] + c[1] + c[2]) / 3; return mixRgb(c, [v * 0.92, v * 0.97, v * 1.08], grey); };
    pal.sky = pal.sky.map(greyOf);
    pal.water = pal.water.map(greyOf);
    pal.hill = greyOf(pal.hill);
    pal.hill2 = greyOf(pal.hill2);
    pal.stars *= 1 - grey * 1.6;
    pal.dark += grey * 0.22;
  }
  return pal;
}

// Sun travels an arc 6:00-19:00; the moon takes the night shift.
export function sunPosition(hour) {
  const t = clamp((hour - 6) / 13, 0, 1);
  return { x: lerp(180, 1100, t), y: 300 - Math.sin(t * Math.PI) * 235, up: hour > 5.6 && hour < 19.4, t };
}
export function moonPosition(hour) {
  const h = hour < 12 ? hour + 24 : hour;
  const t = clamp((h - 19.5) / 10, 0, 1);
  return { x: lerp(1020, 260, t), y: 285 - Math.sin(t * Math.PI) * 210, up: hour > 19.2 || hour < 5.4 };
}

export const isGoldenHour = (hour) => hour >= 16.8 && hour <= 19.6;
export const isNight = (hour) => hour >= 20.2 || hour < 5.2;

export function formatClock(hour) {
  const hh = Math.floor(hour) % 24;
  const mm = Math.floor((hour % 1) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Advance the clock and weather; returns 'newday' when midnight passes.
export function advanceWorld(G, dt) {
  const before = G.hour;
  G.hour = (G.hour + (dt * 24) / DAY_SECONDS) % 24;
  G.weatherT -= dt;
  if (G.weatherT <= 0) {
    const roll = rnd();
    // Storms are the lake's rare big weather: short, dark, electric,
    // and the only time the Emberback Leviathan comes up to hunt.
    G.weather = roll < 0.46 ? 'clear' : roll < 0.72 ? 'cloudy' : roll < 0.9 ? 'rain' : 'storm';
    G.weatherT = G.weather === 'storm' ? rnd(38, 60) : rnd(50, 110);
    if (G.weather === 'storm') {
      G.toast = { text: '⚡ A storm front rolls over the lake…', until: G.t + 3.6 };
    }
  }
  return before > 20 && G.hour < 4 ? 'newday' : null;
}
