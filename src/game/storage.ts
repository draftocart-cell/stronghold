import {
  CharacterAppearance,
  Difficulty,
  GameSettings,
  SeasonId,
  WorldGenConfig,
  WorldSaveData,
} from './types';
import { createFullBodyParts, createStarterInventory, generateSeed } from './rules';
import { getTerrainHeight } from './noise';

const WORLDS_INDEX_KEY = 'stronghold_worlds_index_v1';
const WORLD_PREFIX = 'stronghold_world_v1_';
const SETTINGS_KEY = 'stronghold_settings_v1';
const APPEARANCE_KEY = 'stronghold_appearance_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  fov: 72,
  renderDistance: 3,
  masterVolume: 75,
  musicVolume: 50,
  sfxVolume: 80,
};

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  skinTone: '#d4a37d',
  hairColor: '#3a2b20',
  tunicColor: '#4c5f48',
  cloakColor: '#7a342c',
  pantsColor: '#3d3730',
  accessory: 'hood',
};

export interface WorldSummary {
  id: string;
  name: string;
  seed: number;
  difficulty: Difficulty;
  playtimeSeconds: number;
  lastPlayedAt: number;
  dayCount: number;
  season: SeasonId;
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadSettings(): GameSettings {
  const parsed = safeParse<Partial<GameSettings>>(localStorage.getItem(SETTINGS_KEY));
  if (!parsed) return { ...DEFAULT_SETTINGS };
  return {
    fov: clampNum(parsed.fov, 55, 100, DEFAULT_SETTINGS.fov),
    renderDistance: Math.round(clampNum(parsed.renderDistance, 2, 5, DEFAULT_SETTINGS.renderDistance)),
    masterVolume: clampNum(parsed.masterVolume, 0, 100, DEFAULT_SETTINGS.masterVolume),
    musicVolume: clampNum(parsed.musicVolume, 0, 100, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampNum(parsed.sfxVolume, 0, 100, DEFAULT_SETTINGS.sfxVolume),
  };
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadAppearance(): CharacterAppearance {
  const parsed = safeParse<Partial<CharacterAppearance>>(localStorage.getItem(APPEARANCE_KEY));
  if (!parsed) return { ...DEFAULT_APPEARANCE };
  return {
    skinTone: typeof parsed.skinTone === 'string' ? parsed.skinTone : DEFAULT_APPEARANCE.skinTone,
    hairColor: typeof parsed.hairColor === 'string' ? parsed.hairColor : DEFAULT_APPEARANCE.hairColor,
    tunicColor: typeof parsed.tunicColor === 'string' ? parsed.tunicColor : DEFAULT_APPEARANCE.tunicColor,
    cloakColor: typeof parsed.cloakColor === 'string' ? parsed.cloakColor : DEFAULT_APPEARANCE.cloakColor,
    pantsColor: typeof parsed.pantsColor === 'string' ? parsed.pantsColor : DEFAULT_APPEARANCE.pantsColor,
    accessory: parsed.accessory || DEFAULT_APPEARANCE.accessory,
  };
}

export function saveAppearance(appearance: CharacterAppearance): void {
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance));
  } catch {
    // ignore
  }
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

export function listWorlds(): WorldSummary[] {
  const ids = safeParse<string[]>(localStorage.getItem(WORLDS_INDEX_KEY));
  if (!Array.isArray(ids)) return [];
  const results: WorldSummary[] = [];
  for (const id of ids) {
    const data = loadWorld(id);
    if (data) {
      results.push({
        id: data.id,
        name: data.name,
        seed: data.seed,
        difficulty: data.difficulty,
        playtimeSeconds: data.playtimeSeconds,
        lastPlayedAt: data.lastPlayedAt,
        dayCount: data.dayCount,
        season: data.season || 'SPRING',
      });
    }
  }
  return results.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
}

export function createNewWorld(
  name: string,
  difficulty: Difficulty,
  genConfig: WorldGenConfig,
  customSeed?: number
): WorldSaveData {
  const cleanName = name.trim() || 'Frontier Realm';
  const seed = customSeed && Number.isFinite(customSeed) && customSeed > 0
    ? Math.floor(customSeed)
    : generateSeed();
  const id = `w_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  const spawnY = Math.max(1.2, getTerrainHeight(0, 8, seed, genConfig));
  const starter = createStarterInventory();

  const data: WorldSaveData = {
    version: 2,
    id,
    name: cleanName,
    seed,
    difficulty,
    genConfig,
    createdAt: Date.now(),
    lastPlayedAt: Date.now(),
    playtimeSeconds: 0,
    dayTime: 0.36, // crisp morning golden light
    dayCount: 1,
    season: 'SPRING',
    weather: 'clear',
    player: {
      x: 0,
      y: spawnY + 1.8,
      z: 8,
      yaw: 0, // faces -Z toward watchtower, river, mountains & flying islands!
      pitch: 0.02,
      hp: 100,
      maxHp: 100,
      hunger: 100,
      stamina: 100,
      temperature: 37.0,
      bodyParts: createFullBodyParts(),
      selectedHotbar: 0,
      hotbar: starter.hotbar, // EMPTY! No starting materials!
      inventory: starter.inventory, // EMPTY!
      equipment: {
        head: null,
        chest: null,
        arms: null,
        legs: null,
      },
    },
    destroyedNodes: [],
    placedBuildings: [], // No free starter crafting table or campfire either!
    vehicles: [],
    discoveredStructures: [],
    openedChests: [],
    mobsDefeated: 0,
  };

  saveWorld(data);
  return data;
}

export function saveWorld(world: WorldSaveData): boolean {
  try {
    world.lastPlayedAt = Date.now();
    const serialized = JSON.stringify(world);
    localStorage.setItem(WORLD_PREFIX + world.id, serialized);

    const existing = safeParse<string[]>(localStorage.getItem(WORLDS_INDEX_KEY)) || [];
    const next = Array.isArray(existing) ? existing.filter((x) => x !== world.id) : [];
    next.unshift(world.id);
    localStorage.setItem(WORLDS_INDEX_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function loadWorld(id: string): WorldSaveData | null {
  const raw = safeParse<WorldSaveData>(localStorage.getItem(WORLD_PREFIX + id));
  if (!raw || typeof raw.id !== 'string' || typeof raw.seed !== 'number' || !raw.player) {
    return null;
  }
  const hotbar = Array.isArray(raw.player.hotbar) ? raw.player.hotbar.slice(0, 9) : new Array(9).fill(null);
  while (hotbar.length < 9) hotbar.push(null);
  const inventory = Array.isArray(raw.player.inventory) ? raw.player.inventory.slice(0, 24) : new Array(24).fill(null);
  while (inventory.length < 24) inventory.push(null);

  return {
    ...raw,
    season: raw.season || 'SPRING',
    weather: raw.weather || 'clear',
    destroyedNodes: Array.isArray(raw.destroyedNodes) ? raw.destroyedNodes : [],
    placedBuildings: Array.isArray(raw.placedBuildings) ? raw.placedBuildings : [],
    vehicles: Array.isArray(raw.vehicles) ? raw.vehicles : [],
    discoveredStructures: Array.isArray(raw.discoveredStructures) ? raw.discoveredStructures : [],
    openedChests: Array.isArray(raw.openedChests) ? raw.openedChests : [],
    mobsDefeated: typeof raw.mobsDefeated === 'number' ? raw.mobsDefeated : 0,
    player: {
      ...raw.player,
      bodyParts: raw.player.bodyParts || createFullBodyParts(),
      hotbar,
      inventory,
      equipment: raw.player.equipment || { head: null, chest: null, arms: null, legs: null },
    },
  };
}

export function deleteWorld(id: string): void {
  try {
    localStorage.removeItem(WORLD_PREFIX + id);
    const existing = safeParse<string[]>(localStorage.getItem(WORLDS_INDEX_KEY)) || [];
    const next = Array.isArray(existing) ? existing.filter((x) => x !== id) : [];
    localStorage.setItem(WORLDS_INDEX_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
