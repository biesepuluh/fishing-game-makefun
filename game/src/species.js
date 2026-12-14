// The ten fish of the lake. Each species has its own silhouette, colours,
// depth band, active hours, behaviour and coin value. Rare fish only show
// up at their special time of day: the Golden Carp at sunset, the Moon Eel
// deep in the night, and the Golden Koi only while the Lantern Night
// Festival is lit.

export const SPECIES = [
  {
    id: 'bluegill', name: 'Bluegill', rarity: 'Common', rarityTier: 0,
    len: 52, tall: 0.62, weightKg: [0.2, 0.9], coins: 12, strength: 0.25,
    depthM: [0.8, 3.0], hours: [5, 21], behaviour: 'school',
    body: '#3f7fae', belly: '#cfe3b8', fin: '#2c5d84', pattern: 'bars', accent: '#274b6b',
    blurb: 'Sunny shallows, travels in cheerful schools.',
  },
  {
    id: 'perch', name: 'Yellow Perch', rarity: 'Common', rarityTier: 0,
    len: 62, tall: 0.44, weightKg: [0.3, 1.4], coins: 18, strength: 0.35,
    depthM: [1.5, 4.5], hours: [5, 22], behaviour: 'school',
    body: '#d9a83c', belly: '#f3e3ae', fin: '#c45b2d', pattern: 'bars', accent: '#5d4a1f',
    blurb: 'Bold stripes, bolder appetite. Loves rainy days.',
  },
  {
    id: 'trout', name: 'Rainbow Trout', rarity: 'Uncommon', rarityTier: 1,
    len: 84, tall: 0.36, weightKg: [0.8, 3.2], coins: 45, strength: 0.55,
    depthM: [1.0, 4.0], hours: [4.5, 20.5], behaviour: 'school',
    body: '#7fa8a0', belly: '#eef0e2', fin: '#5d8478', pattern: 'rainbow', accent: '#d96a8a',
    blurb: 'A living ribbon of pink and silver. Jumps when hooked.',
  },
  {
    id: 'catfish', name: 'Catfish', rarity: 'Uncommon', rarityTier: 1,
    len: 104, tall: 0.34, weightKg: [2.0, 9.0], coins: 70, strength: 0.8,
    depthM: [5.5, 8.8], hours: [0, 24], behaviour: 'bottom',
    body: '#4a5568', belly: '#b9c2cc', fin: '#39434f', pattern: 'plain', accent: '#2e3642',
    blurb: 'Whiskered bottom-dweller. Slow, heavy, stubborn.',
  },
  {
    id: 'koi', name: 'Koi', rarity: 'Rare', rarityTier: 2,
    len: 92, tall: 0.4, weightKg: [1.5, 6.0], coins: 140, strength: 0.7,
    depthM: [1.2, 4.2], hours: [6, 20], behaviour: 'loner',
    body: '#f4ead8', belly: '#fffaf0', fin: '#e8b04b', pattern: 'koi', accent: '#d94f30',
    blurb: 'An escaped garden jewel, patched in orange and gold.',
  },
  {
    id: 'pike', name: 'Northern Pike', rarity: 'Rare', rarityTier: 2,
    len: 128, tall: 0.26, weightKg: [2.5, 11.0], coins: 160, strength: 1.0,
    depthM: [2.5, 6.0], hours: [5, 22], behaviour: 'predator',
    body: '#5d7a3a', belly: '#d8deb4', fin: '#465c2a', pattern: 'spots', accent: '#e6e2b8',
    blurb: 'A torpedo with teeth. Surges hard — ease off or snap.',
  },
  {
    id: 'sturgeon', name: 'Sturgeon', rarity: 'Epic', rarityTier: 3,
    len: 150, tall: 0.3, weightKg: [8.0, 28.0], coins: 320, strength: 1.35,
    depthM: [6.0, 8.9], hours: [0, 24], behaviour: 'bottom',
    body: '#6b7a8a', belly: '#cdd6de', fin: '#54626f', pattern: 'scutes', accent: '#e8eef4',
    blurb: 'An armoured ancient from the deepest trench.',
  },
  {
    id: 'goldencarp', name: 'Golden Carp', rarity: 'Legendary', rarityTier: 4,
    len: 118, tall: 0.46, weightKg: [4.0, 12.0], coins: 600, strength: 1.15,
    depthM: [0.8, 3.5], hours: [16.8, 19.6], behaviour: 'loner',
    body: '#f2b63c', belly: '#ffe9a8', fin: '#e07f2e', pattern: 'scales', accent: '#c96a1e',
    blurb: 'Only surfaces while the sun touches the water.',
  },
  {
    id: 'mooneel', name: 'Moon Eel', rarity: 'Mythic', rarityTier: 5,
    len: 140, tall: 0.16, weightKg: [1.0, 4.5], coins: 900, strength: 0.95,
    depthM: [4.5, 8.5], hours: [20.5, 28.5], behaviour: 'loner',
    body: '#3a4a8a', belly: '#a8c8f0', fin: '#5a7ac8', pattern: 'glow', accent: '#bfe8ff',
    blurb: 'Glows like moonlight. Night + lamp only.',
  },
  {
    id: 'goldenkoi', name: 'Golden Koi', rarity: 'Mythic', rarityTier: 5,
    len: 134, tall: 0.44, weightKg: [5.0, 14.0], coins: 1200, strength: 1.3,
    depthM: [0.6, 3.2], hours: [19.5, 23.8], behaviour: 'loner',
    body: '#ffc93c', belly: '#fff3c8', fin: '#ff8a3c', pattern: 'festival', accent: '#d94f30',
    blurb: 'The festival legend. Only swims under the lanterns (F).',
  },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Is this species awake at the given hour (0-24, wraps past midnight)?
export function speciesActiveAt(sp, hour) {
  const [a, b] = sp.hours;
  if (b <= 24) return hour >= a && hour <= b;
  return hour >= a || hour <= b - 24;
}

export const RARITY_COLORS = ['#b8c8d8', '#7fd08a', '#5ab0f0', '#c88af0', '#ffc93c', '#9fe8ff'];
