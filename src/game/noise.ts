import {
  BiomeId,
  FloatingIslandPlacement,
  SeasonId,
  StructurePlacement,
  WorldGenConfig,
} from './types';

export const WATER_LEVEL = 0.0;

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  groundColor: string;
  accentColor: string;
  rockColor: string;
  fogColor: string;
  skyColor: string;
  treeDensity: number;
  rockDensity: number;
  coalChance: number;
  ironChance: number;
  heightScale: number;
  baseHeight: number;
  hazardNote: string;
}

export const BIOMES: Record<BiomeId, BiomeDefinition> = {
  PLAINS: {
    id: 'PLAINS',
    name: 'Plains',
    groundColor: '#3f7328',
    accentColor: '#5c9436',
    rockColor: '#52575e',
    fogColor: '#cfe2ed',
    skyColor: '#3a86d6',
    treeDensity: 0.26,
    rockDensity: 0.28,
    coalChance: 0.3,
    ironChance: 0.22,
    heightScale: 5.4,
    baseHeight: 1.45,
    hazardNote: 'Rolling grasslands',
  },
  FOREST: {
    id: 'FOREST',
    name: 'Forest',
    groundColor: '#2d5c20',
    accentColor: '#467832',
    rockColor: '#4c5156',
    fogColor: '#bdd6db',
    skyColor: '#3c80cc',
    treeDensity: 0.68,
    rockDensity: 0.28,
    coalChance: 0.35,
    ironChance: 0.24,
    heightScale: 6.4,
    baseHeight: 1.9,
    hazardNote: 'Wooded hills',
  },
  DARK_FOREST: {
    id: 'DARK_FOREST',
    name: 'Dark Forest',
    groundColor: '#1f301e',
    accentColor: '#2c4028',
    rockColor: '#3e4244',
    fogColor: '#354448',
    skyColor: '#2e3f4d',
    treeDensity: 0.8,
    rockDensity: 0.32,
    coalChance: 0.45,
    ironChance: 0.32,
    heightScale: 7.2,
    baseHeight: 2.2,
    hazardNote: 'Low visibility · Spiders & Stalkers',
  },
  DESERT: {
    id: 'DESERT',
    name: 'Desert',
    groundColor: '#c7a158',
    accentColor: '#dbb872',
    rockColor: '#9c7d56',
    fogColor: '#dfc494',
    skyColor: '#d1a86d',
    treeDensity: 0.12,
    rockDensity: 0.28,
    coalChance: 0.22,
    ironChance: 0.28,
    heightScale: 6.2,
    baseHeight: 1.4,
    hazardNote: 'Rolling dunes · Extreme heat',
  },
  SNOWY_MOUNTAINS: {
    id: 'SNOWY_MOUNTAINS',
    name: 'Snowy Mountains',
    groundColor: '#98a6b2',
    accentColor: '#c4d2de',
    rockColor: '#3c434d',
    fogColor: '#c9dce8',
    skyColor: '#4888cc',
    treeDensity: 0.22,
    rockDensity: 0.44,
    coalChance: 0.45,
    ironChance: 0.56,
    heightScale: 17.0,
    baseHeight: 6.0,
    hazardNote: 'Towering frozen peaks · Rich iron',
  },
  HIGHLAND_PEAKS: {
    id: 'HIGHLAND_PEAKS',
    name: 'Highland Peaks',
    groundColor: '#446331',
    accentColor: '#63754a',
    rockColor: '#454b54',
    fogColor: '#b9d1df',
    skyColor: '#4482c9',
    treeDensity: 0.32,
    rockDensity: 0.48,
    coalChance: 0.48,
    ironChance: 0.54,
    heightScale: 15.0,
    baseHeight: 4.8,
    hazardNote: 'Dramatic jagged ridges · Rams & Iron',
  },
  TAIGA: {
    id: 'TAIGA',
    name: 'Taiga',
    groundColor: '#3a523e',
    accentColor: '#8ba1a6',
    rockColor: '#565c61',
    fogColor: '#89a3b0',
    skyColor: '#4e7ca3',
    treeDensity: 0.58,
    rockDensity: 0.34,
    coalChance: 0.38,
    ironChance: 0.36,
    heightScale: 8.6,
    baseHeight: 2.8,
    hazardNote: 'Cold conifer ridges · Wolves',
  },
  SWAMP: {
    id: 'SWAMP',
    name: 'Swamp',
    groundColor: '#3e4d2d',
    accentColor: '#2d3b22',
    rockColor: '#45473e',
    fogColor: '#607360',
    skyColor: '#587066',
    treeDensity: 0.36,
    rockDensity: 0.22,
    coalChance: 0.35,
    ironChance: 0.2,
    heightScale: 2.8,
    baseHeight: 0.45,
    hazardNote: 'Bog waters · Crawlers',
  },
  SAVANNA: {
    id: 'SAVANNA',
    name: 'Savanna',
    groundColor: '#998b44',
    accentColor: '#b3a154',
    rockColor: '#7a6c56',
    fogColor: '#d0c292',
    skyColor: '#8da9bf',
    treeDensity: 0.22,
    rockDensity: 0.28,
    coalChance: 0.28,
    ironChance: 0.25,
    heightScale: 5.4,
    baseHeight: 1.8,
    hazardNote: 'Dry hills · Marauders',
  },
  JUNGLE: {
    id: 'JUNGLE',
    name: 'Jungle',
    groundColor: '#2d5c28',
    accentColor: '#3f7835',
    rockColor: '#4b5248',
    fogColor: '#6d9474',
    skyColor: '#4c8c7f',
    treeDensity: 0.72,
    rockDensity: 0.24,
    coalChance: 0.3,
    ironChance: 0.26,
    heightScale: 8.2,
    baseHeight: 2.4,
    hazardNote: 'Dense canopy · Ambushers',
  },
};

export const BIOME_LIST: BiomeId[] = Object.keys(BIOMES) as BiomeId[];

export function hash2D(x: number, z: number, seed: number): number {
  let h = (x * 374761393 + z * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

export function seededRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function valueNoise2D(x: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = fade(x - xi);
  const zf = fade(z - zi);

  const n00 = hash2D(xi, zi, seed);
  const n10 = hash2D(xi + 1, zi, seed);
  const n01 = hash2D(xi, zi + 1, seed);
  const n11 = hash2D(xi + 1, zi + 1, seed);

  return lerp(lerp(n00, n10, xf), lerp(n01, n11, xf), zf);
}

export function fbm2D(x: number, z: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let max = 0;
  for (let i = 0; i < octaves; i++) {
    value += valueNoise2D(x * freq, z * freq, seed + i * 1013) * amp;
    max += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return value / max;
}

/** Ridged multifractal noise for dramatic mountain peaks & alpine ridges */
export function ridgeNoise2D(x: number, z: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 0.55;
  let freq = 1;
  let max = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(valueNoise2D(x * freq, z * freq, seed + i * 1361) * 2 - 1);
    value += n * n * amp;
    max += amp;
    amp *= 0.5;
    freq *= 2.08;
  }
  return value / max;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export interface BiomeSample {
  biome: BiomeId;
  temperature: number;
  moisture: number;
  weirdness: number;
  color: [number, number, number];
}

function getBiomeScaleFactor(cfg: WorldGenConfig): number {
  if (cfg.biomeScale === 'compact') return 1.55;
  if (cfg.biomeScale === 'expansive') return 0.6;
  return 1.0;
}

function classifyBiome(temp: number, moist: number, weird: number): BiomeId {
  if (temp < 0.24) {
    return weird > 0.44 ? 'SNOWY_MOUNTAINS' : 'TAIGA';
  }
  if (temp < 0.40) {
    if (weird > 0.62) return 'HIGHLAND_PEAKS';
    return moist > 0.52 ? 'TAIGA' : 'PLAINS';
  }
  if (temp > 0.72) {
    if (moist < 0.34) return 'DESERT';
    if (moist < 0.62) return 'SAVANNA';
    return 'JUNGLE';
  }
  if (moist > 0.68) {
    return weird > 0.55 ? 'SWAMP' : 'DARK_FOREST';
  }
  if (moist > 0.48) {
    return weird > 0.68 ? 'HIGHLAND_PEAKS' : 'FOREST';
  }
  if (weird > 0.74) return 'HIGHLAND_PEAKS';
  return 'PLAINS';
}

export function sampleBiome(
  x: number,
  z: number,
  seed: number,
  cfg: WorldGenConfig = { roughness: 'standard', biomeScale: 'standard', structureDensity: 'normal' }
): BiomeSample {
  const distOrigin = Math.hypot(x, z);
  const scale = 0.0055 * getBiomeScaleFactor(cfg);
  const warpX = (fbm2D(x * 0.009, z * 0.009, seed + 77, 2) - 0.5) * 32;
  const warpZ = (fbm2D(x * 0.009, z * 0.009, seed + 193, 2) - 0.5) * 32;
  const wx = x + warpX;
  const wz = z + warpZ;

  let temperature = fbm2D(wx * scale, wz * scale, seed + 11, 3);
  let moisture = fbm2D(wx * scale, wz * scale, seed + 37, 3);
  const weirdness = fbm2D(wx * scale * 1.15, wz * scale * 1.15, seed + 83, 3);

  // Strongly anchor spawn valley to lush sunny Plains so players always start in a vibrant emerald meadow
  if (distOrigin < 44) {
    const t = smoothstep(44, 18, distOrigin);
    temperature = lerp(temperature, 0.52, t * 0.96);
    moisture = lerp(moisture, 0.44, t * 0.94);
  }

  // Sculpt dramatic mountain vistas rising behind the watchtower from spawn
  const mountainVistaDist = Math.hypot(x - 16, z + 56);
  const mVista2 = Math.hypot(x + 48, z + 42);
  let biome = classifyBiome(temperature, moisture, weirdness);
  if (mountainVistaDist < 30) biome = 'SNOWY_MOUNTAINS';
  else if (mVista2 < 26) biome = 'HIGHLAND_PEAKS';
  else if (distOrigin < 86 && (biome === 'DESERT' || biome === 'SAVANNA')) {
    biome = moisture > 0.48 ? 'FOREST' : 'PLAINS';
  } else if (distOrigin < 24) {
    biome = 'PLAINS';
  }

  const bDef = BIOMES[biome];
  const baseRgb = hexToRgb(bDef.groundColor);
  const accentRgb = hexToRgb(bDef.accentColor);
  const tintNoise = fbm2D(x * 0.085, z * 0.085, seed + 509, 3);

  return {
    biome,
    temperature,
    moisture,
    weirdness,
    color: [
      lerp(baseRgb[0], accentRgb[0], tintNoise),
      lerp(baseRgb[1], accentRgb[1], tintNoise),
      lerp(baseRgb[2], accentRgb[2], tintNoise),
    ],
  };
}

/**
 * Returns 0..1 river carve depth factor (1 = deep river center).
 * Guarantees a scenic meandering river runs near spawn too!
 */
export function getRiverFactor(x: number, z: number, seed: number): number {
  // Iconic winding spawn river crossing east-west at ~z = -12 curving gently with soft natural sloping banks
  const spawnRiverCurveZ = -12 + Math.sin(x * 0.055) * 6.5 + Math.cos(x * 0.025) * 4.0;
  const distToSpawnRiver = Math.abs(z - spawnRiverCurveZ);
  const spawnRiverFade = smoothstep(130, 80, Math.abs(x));
  const spawnRiver = (1 - smoothstep(2.4, 11.2, distToSpawnRiver)) * spawnRiverFade;

  // Scenic lake basin on the left of spawn (-26, -8)
  const lakeDist = Math.hypot((x + 26) * 0.9, (z + 6) * 1.15);
  const spawnLake = 1 - smoothstep(8.2, 18.5, lakeDist);

  // Global infinite winding river network from warped ridge noise
  const warp = (fbm2D(x * 0.008, z * 0.008, seed + 701, 2) - 0.5) * 28;
  const rNoise = Math.abs(fbm2D((x + warp) * 0.0065, (z - warp * 0.6) * 0.0065, seed + 733, 3) - 0.5);
  const globalRiver = 1 - smoothstep(0.016, 0.056, rNoise);

  // Global basin lakes
  const lakeNoise = fbm2D(x * 0.011, z * 0.011, seed + 887, 3);
  const globalLake = 1 - smoothstep(0.21, 0.31, lakeNoise);

  return Math.max(spawnRiver, spawnLake, globalRiver * 0.92, globalLake * 0.88);
}

export function isNearWater(x: number, z: number, seed: number, cfg: WorldGenConfig): boolean {
  if (getRiverFactor(x, z, seed) > 0.16) return true;
  const h = getTerrainHeight(x, z, seed, cfg);
  return h <= WATER_LEVEL + 0.75;
}

/**
 * Continuous heightfield with bumps, rolling hills, jagged mountain peaks, rivers, and lakes.
 * Strictly NO underground caves!
 */
export function getTerrainHeight(
  x: number,
  z: number,
  seed: number,
  cfg: WorldGenConfig = { roughness: 'standard', biomeScale: 'standard', structureDensity: 'normal' }
): number {
  const roughMult = cfg.roughness === 'calm' ? 0.72 : cfg.roughness === 'rugged' ? 1.48 : 1.05;

  const samplePts = [
    [0, 0, 0.44],
    [10, 0, 0.14],
    [-10, 0, 0.14],
    [0, 10, 0.14],
    [0, -10, 0.14],
  ];
  let baseH = 0;
  let hScale = 0;
  for (const [ox, oz, w] of samplePts) {
    const s = sampleBiome(x + ox, z + oz, seed, cfg);
    const b = BIOMES[s.biome];
    baseH += b.baseHeight * w;
    hScale += b.heightScale * w;
  }

  // Rolling macro hills + bumpy natural mounds + micro surface bumps
  const hills = (fbm2D(x * 0.016, z * 0.016, seed + 307, 4) - 0.36) * hScale;
  const ridges = Math.pow(ridgeNoise2D(x * 0.021, z * 0.021, seed + 521, 3), 1.65) * (hScale * 0.75);
  const bumps = (fbm2D(x * 0.085, z * 0.085, seed + 619, 3) - 0.5) * 1.65;
  const pebbles = (fbm2D(x * 0.24, z * 0.24, seed + 653, 2) - 0.5) * 0.42;

  let h = baseH + (hills + ridges * 0.65 + bumps + pebbles) * roughMult;

  // Dramatic signature mountain peaks framing the horizon behind spawn
  const p1 = Math.hypot(x - 16, z + 56);
  if (p1 < 34) {
    const m = 1 - smoothstep(4, 34, p1);
    const crag = ridgeNoise2D(x * 0.055, z * 0.055, seed + 911, 3);
    h += m * (15.5 + crag * 11.5);
  }
  const p2 = Math.hypot(x + 48, z + 42);
  if (p2 < 30) {
    const m = 1 - smoothstep(3, 30, p2);
    const crag = ridgeNoise2D(x * 0.06, z * 0.06, seed + 929, 3);
    h += m * (13.0 + crag * 9.5);
  }
  const p3 = Math.hypot(x - 54, z + 18);
  if (p3 < 26) {
    const m = 1 - smoothstep(4, 26, p3);
    h += m * 11.0;
  }

  // Carve rivers & lakes gracefully below WATER_LEVEL with gentle sloping meadows
  const river = getRiverFactor(x, z, seed);
  if (river > 0.01) {
    const bedDepth = -1.65 + bumps * 0.16;
    const bankBlend = Math.pow(smoothstep(0.0, 0.96, river), 1.35);
    h = lerp(h, bedDepth, bankBlend);
  }

  // Gentle spawn plateau (never dead-flat, subtle organic meadow contour!)
  const distSpawn = Math.hypot(x, z - 8);
  if (distSpawn < 9.5) {
    const t = smoothstep(9.5, 2.0, distSpawn);
    h = lerp(h, 1.55 + pebbles * 0.25, t * 0.8);
  }

  // Watchtower grassy knoll pad sloping gently down toward the winding river
  const distTower = Math.hypot(x, z + 26);
  if (distTower < 14.5) {
    const t = smoothstep(14.5, 3.8, distTower);
    h = lerp(h, 2.95, t * 0.85);
  }

  return Math.max(-2.6, h);
}

/**
 * Returns local terrain slope magnitude (rise / run) for placing rock cliffs, grass, and pebbles accurately.
 */
export function getTerrainSlope(
  x: number,
  z: number,
  seed: number,
  cfg: WorldGenConfig
): number {
  const h = getTerrainHeight(x, z, seed, cfg);
  const hx = getTerrainHeight(x + 1.8, z, seed, cfg);
  const hz = getTerrainHeight(x, z + 1.8, seed, cfg);
  return Math.hypot(hx - h, hz - h) / 1.8;
}

/**
 * Generates rich terrain vertex RGB color blending biome, slope rock cliffs,
 * riverbed sand, snow caps, and SEASONAL palettes!
 */
export function getBlendedTerrainColor(
  x: number,
  z: number,
  seed: number,
  cfg: WorldGenConfig,
  season: SeasonId = 'SPRING'
): [number, number, number] {
  const offs = [
    [0, 0, 0.44],
    [6, 0, 0.14],
    [-6, 0, 0.14],
    [0, 6, 0.14],
    [0, -6, 0.14],
  ];
  let r = 0;
  let g = 0;
  let b = 0;
  let rockR = 0;
  let rockG = 0;
  let rockB = 0;
  for (const [ox, oz, w] of offs) {
    const s = sampleBiome(x + ox, z + oz, seed, cfg);
    r += s.color[0] * w;
    g += s.color[1] * w;
    b += s.color[2] * w;
    const rc = hexToRgb(BIOMES[s.biome].rockColor);
    rockR += rc[0] * w;
    rockG += rc[1] * w;
    rockB += rc[2] * w;
  }

  // Subtle seasonal biome shift (Spring vibrant, Summer golden, Autumn russet, Winter frost!)
  if (season === 'SUMMER') {
    r *= 1.07; g *= 1.02; b *= 0.84;
  } else if (season === 'AUTUMN') {
    r = lerp(r, 0.68, 0.34);
    g = lerp(g, 0.46, 0.28);
    b = lerp(b, 0.22, 0.25);
  } else if (season === 'WINTER') {
    const frost = 0.55 + fbm2D(x * 0.08, z * 0.08, seed + 1223, 2) * 0.28;
    r = lerp(r, 0.86, frost);
    g = lerp(g, 0.90, frost);
    b = lerp(b, 0.95, frost);
  }

  const h = getTerrainHeight(x, z, seed, cfg);
  // Compute slope for dramatic craggy granite cliffs & horizontal rock strata!
  const slope = getTerrainSlope(x, z, seed, cfg);
  const microPatch = 0.84 + fbm2D(x * 0.16, z * 0.16, seed + 1409, 3) * 0.30;

  // Rich meadow moss hollows vs warm sunlit grass knolls
  const mossNoise = fbm2D(x * 0.09, z * 0.09, seed + 1511, 2);
  if (h > WATER_LEVEL + 0.3 && h < 8.5 && slope < 0.32 && season !== 'WINTER') {
    r = lerp(r, r * 0.72, (1 - mossNoise) * 0.32);
    g = lerp(g, g * 0.88 + 0.04, (1 - mossNoise) * 0.25);
  }

  // Narrow natural river-pebble & damp sand shoreline (keeps meadows lush green right down to the river!)
  if (h < WATER_LEVEL + 0.34) {
    const sandT = 1 - smoothstep(WATER_LEVEL - 0.6, WATER_LEVEL + 0.34, h);
    const wet = h < WATER_LEVEL ? 0.58 : 0.9;
    r = lerp(r, 0.54 * wet, sandT);
    g = lerp(g, 0.49 * wet, sandT);
    b = lerp(b, 0.38 * wet, sandT);
  }

  // Soft warm earth/moss transition before rock so rolling meadow banks never look like concrete or zigzags!
  if (slope > 0.26 && h < 8.5) {
    const earthT = smoothstep(0.26, 0.52, slope) * (1 - smoothstep(0.56, 0.92, slope) * 0.5);
    r = lerp(r, 0.38, earthT * 0.58);
    g = lerp(g, 0.35, earthT * 0.52);
    b = lerp(b, 0.24, earthT * 0.52);
  }

  // Dramatic craggy dark slate/granite cliff strata strictly on steep mountainsides!
  if (slope > 0.38 || (h > 6.8 && slope > 0.26)) {
    const start = h > 6.8 ? 0.26 : 0.42;
    const end = h > 6.8 ? 0.68 : 0.95;
    const rockT = smoothstep(start, end, slope);
    const strata = 0.78 + Math.sin(h * 2.1 + fbm2D(x * 0.12, z * 0.12, seed + 1601, 2) * 2.2) * 0.2;
    r = lerp(r, rockR * 0.92 * strata, rockT);
    g = lerp(g, rockG * 0.92 * strata, rockT);
    b = lerp(b, rockB * 0.98 * strata, rockT);
  }

  // Crisp alpine snow caps resting realistically on peaks & shelves (dark granite cliffs burst through!)
  if (h > 8.4) {
    const heightSnow = smoothstep(8.4, 13.0, h);
    const slopeMask = 1 - smoothstep(0.42, 0.85, slope) * 0.85;
    const drift = fbm2D(x * 0.11, z * 0.11, seed + 1709, 2);
    const snowT = THREE_CLAMP(heightSnow * slopeMask * (0.85 + drift * 0.25), 0, 1);
    r = lerp(r, 0.94, snowT);
    g = lerp(g, 0.96, snowT);
    b = lerp(b, 1.0, snowT);
  }

  return [
    Math.min(1, r * microPatch),
    Math.min(1, g * microPatch),
    Math.min(1, b * microPatch),
  ];
}

function THREE_CLAMP(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export const CHUNK_SIZE = 32;
export const STRUCTURE_CELL_SIZE = 68;
export const SKY_ISLAND_CELL_SIZE = 96;

const STRUCTURE_META: Record<
  StructurePlacement['kind'],
  { name: string; rarity: StructurePlacement['rarity']; miniboss: boolean }
> = {
  abandoned_house: { name: 'Abandoned Homestead', rarity: 'common', miniboss: false },
  ruined_village: { name: 'Ruined Hamlet', rarity: 'uncommon', miniboss: false },
  enemy_camp: { name: 'Raider Camp', rarity: 'uncommon', miniboss: false },
  ancient_ruin: { name: 'Ancient Stone Ruin', rarity: 'rare', miniboss: false },
  watchtower: { name: 'Frontier Watchtower', rarity: 'rare', miniboss: false },
  settlement: { name: 'Abandoned Settlement', rarity: 'uncommon', miniboss: false },
  fortress: { name: 'Ironbound Fortress', rarity: 'epic', miniboss: true },
  monster_keep: { name: 'Dread Keep', rarity: 'epic', miniboss: true },
};

export function getStructureForCell(
  cellX: number,
  cellZ: number,
  seed: number,
  cfg: WorldGenConfig
): StructurePlacement | null {
  if (cellX === 0 && cellZ === 0) {
    const x = 0;
    const z = -26;
    const y = getTerrainHeight(x, z, seed, cfg);
    return {
      id: 'struct_0_0',
      kind: 'watchtower',
      name: 'Old Bastion Watchtower',
      x,
      z,
      y,
      biome: sampleBiome(x, z, seed, cfg).biome,
      rotation: 0,
      rarity: 'rare',
      hasMiniboss: false,
      chestWorldPos: { x: x + 2.2, y: y + 0.5, z: z + 1.5 },
    };
  }

  const spawnChance =
    cfg.structureDensity === 'sparse' ? 0.28 : cfg.structureDensity === 'abundant' ? 0.68 : 0.48;
  if (hash2D(cellX, cellZ, seed + 9901) > spawnChance) return null;

  const ox = (hash2D(cellX, cellZ, seed + 9913) - 0.5) * (STRUCTURE_CELL_SIZE * 0.46);
  const oz = (hash2D(cellX, cellZ, seed + 9929) - 0.5) * (STRUCTURE_CELL_SIZE * 0.46);
  const x = Math.round(cellX * STRUCTURE_CELL_SIZE + ox);
  const z = Math.round(cellZ * STRUCTURE_CELL_SIZE + oz);
  if (Math.hypot(x, z) < 22 || getRiverFactor(x, z, seed) > 0.2) return null;

  const biome = sampleBiome(x, z, seed, cfg).biome;
  const pickR = hash2D(cellX, cellZ, seed + 9949);

  let kind: StructurePlacement['kind'] = 'abandoned_house';
  if (biome === 'DARK_FOREST' || biome === 'SWAMP') {
    kind = pickR < 0.35 ? 'monster_keep' : pickR < 0.7 ? 'ancient_ruin' : 'enemy_camp';
  } else if (biome === 'SNOWY_MOUNTAINS' || biome === 'HIGHLAND_PEAKS' || biome === 'TAIGA') {
    kind = pickR < 0.38 ? 'fortress' : pickR < 0.72 ? 'watchtower' : 'abandoned_house';
  } else if (biome === 'DESERT' || biome === 'SAVANNA') {
    kind = pickR < 0.35 ? 'ancient_ruin' : pickR < 0.68 ? 'enemy_camp' : 'settlement';
  } else if (biome === 'JUNGLE') {
    kind = pickR < 0.45 ? 'ancient_ruin' : pickR < 0.78 ? 'monster_keep' : 'ruined_village';
  } else {
    kind =
      pickR < 0.25 ? 'abandoned_house'
        : pickR < 0.5 ? 'ruined_village'
          : pickR < 0.72 ? 'enemy_camp'
            : pickR < 0.88 ? 'watchtower'
              : 'fortress';
  }

  const meta = STRUCTURE_META[kind];
  const y = getTerrainHeight(x, z, seed, cfg);
  const rotation = Math.floor(hash2D(cellX, cellZ, seed + 9967) * 4) * (Math.PI / 2);

  return {
    id: `struct_${cellX}_${cellZ}`,
    kind,
    name: meta.name,
    x,
    z,
    y,
    biome,
    rotation,
    rarity: meta.rarity,
    hasMiniboss: meta.miniboss,
    chestWorldPos: { x: x + Math.cos(rotation) * 1.8, y: y + 0.5, z: z + Math.sin(rotation) * 1.8 },
  };
}

/**
 * Generates majestic Floating Sky Islands suspended above the world.
 * Two dramatic islands are always framed cleanly in the sky ahead of spawn!
 */
export function getFloatingIslandsNear(px: number, pz: number, seed: number): FloatingIslandPlacement[] {
  const islands: FloatingIslandPlacement[] = [];

  // Signature hero sky islands visible right from spawn!
  islands.push({
    id: 'sky_hero_left',
    name: 'Cloudhaven Isle',
    x: -24,
    y: 25,
    z: -42,
    radius: 8.5,
    height: 7.5,
    seed: seed + 511,
    hasShrine: true,
    chestPos: { x: -24, y: 25.4, z: -40.5 },
  });
  islands.push({
    id: 'sky_hero_right',
    name: 'Aether Spire',
    x: 28,
    y: 31,
    z: -50,
    radius: 6.8,
    height: 9.2,
    seed: seed + 577,
    hasShrine: true,
    chestPos: { x: 28, y: 31.4, z: -49 },
  });

  const cx0 = Math.floor(px / SKY_ISLAND_CELL_SIZE);
  const cz0 = Math.floor(pz / SKY_ISLAND_CELL_SIZE);
  for (let cx = cx0 - 1; cx <= cx0 + 1; cx++) {
    for (let cz = cz0 - 1; cz <= cz0 + 1; cz++) {
      if (cx === 0 && cz === 0) continue;
      if (hash2D(cx, cz, seed + 7111) > 0.42) continue;
      const x = Math.round(cx * SKY_ISLAND_CELL_SIZE + (hash2D(cx, cz, seed + 7121) - 0.5) * 44);
      const z = Math.round(cz * SKY_ISLAND_CELL_SIZE + (hash2D(cx, cz, seed + 7129) - 0.5) * 44);
      if (Math.hypot(x + 24, z + 42) < 28 || Math.hypot(x - 28, z + 50) < 28) continue;
      const y = 24 + Math.floor(hash2D(cx, cz, seed + 7151) * 20);
      const radius = 5.5 + hash2D(cx, cz, seed + 7177) * 5.0;
      const height = 6.0 + hash2D(cx, cz, seed + 7193) * 5.5;
      islands.push({
        id: `sky_${cx}_${cz}`,
        name: hash2D(cx, cz, seed + 7207) > 0.5 ? 'Skyward Crag' : 'Windborne Atoll',
        x,
        y,
        z,
        radius,
        height,
        seed: seed + cx * 37 + cz * 97,
        hasShrine: hash2D(cx, cz, seed + 7211) > 0.45,
        chestPos: { x, y: y + 0.4, z: z + 1.4 },
      });
    }
  }

  return islands.filter((isl) => Math.hypot(isl.x - px, isl.z - pz) < 150);
}
