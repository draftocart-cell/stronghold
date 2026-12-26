import { ITEMS } from './items';
import {
  BiomeId,
  BodyPartHealth,
  BodyPartId,
  CraftingRecipe,
  Difficulty,
  DifficultyConfig,
  InventorySlot,
  StationRequirement,
  WorldSaveData,
} from './types';

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  PEACEFUL: {
    id: 'PEACEFUL',
    label: 'Peaceful',
    shortDesc: 'No hostile mobs. Passive wildlife, calm exploration, and normal resource gathering.',
    hostilesEnabled: false,
    hungerEnabled: false,
    temperatureEnabled: false,
    staminaEnabled: false,
    bodyPartDamage: false,
    instantPartDestroy: false,
    enemyDamageMult: 0,
    enemyAggroMult: 0,
    resourceYieldMult: 1.25,
    tempSeverityMult: 0,
  },
  EASY: {
    id: 'EASY',
    label: 'Easy',
    shortDesc: 'Hostile creatures roam with lower damage. No hunger bar required.',
    hostilesEnabled: true,
    hungerEnabled: false,
    temperatureEnabled: false,
    staminaEnabled: false,
    bodyPartDamage: false,
    instantPartDestroy: false,
    enemyDamageMult: 0.65,
    enemyAggroMult: 0.85,
    resourceYieldMult: 1.1,
    tempSeverityMult: 0,
  },
  NORMAL: {
    id: 'NORMAL',
    label: 'Normal',
    shortDesc: 'Standard survival with hostile creatures, hunger system, and balanced progression.',
    hostilesEnabled: true,
    hungerEnabled: true,
    temperatureEnabled: false,
    staminaEnabled: false,
    bodyPartDamage: false,
    instantPartDestroy: false,
    enemyDamageMult: 1.0,
    enemyAggroMult: 1.0,
    resourceYieldMult: 1.0,
    tempSeverityMult: 0,
  },
  HARD: {
    id: 'HARD',
    label: 'Hard',
    shortDesc: 'Adds temperature survival, stamina management, and stronger enemies.',
    hostilesEnabled: true,
    hungerEnabled: true,
    temperatureEnabled: true,
    staminaEnabled: true,
    bodyPartDamage: false,
    instantPartDestroy: false,
    enemyDamageMult: 1.35,
    enemyAggroMult: 1.2,
    resourceYieldMult: 0.9,
    tempSeverityMult: 1.0,
  },
  HARDCORE: {
    id: 'HARDCORE',
    label: 'Hardcore',
    shortDesc: 'Full 6-part body damage system. Head or chest loss is fatal; limb injuries cripple.',
    hostilesEnabled: true,
    hungerEnabled: true,
    temperatureEnabled: true,
    staminaEnabled: true,
    bodyPartDamage: true,
    instantPartDestroy: false,
    enemyDamageMult: 1.7,
    enemyAggroMult: 1.35,
    resourceYieldMult: 0.85,
    tempSeverityMult: 1.2,
  },
  NIGHTMARE: {
    id: 'NIGHTMARE',
    label: 'Nightmare',
    shortDesc: 'Brutal body-part damage, hyper-aggressive AI, scarce resources, harsh weather.',
    hostilesEnabled: true,
    hungerEnabled: true,
    temperatureEnabled: true,
    staminaEnabled: true,
    bodyPartDamage: true,
    instantPartDestroy: false,
    enemyDamageMult: 2.35,
    enemyAggroMult: 1.65,
    resourceYieldMult: 0.65,
    tempSeverityMult: 1.5,
  },
  IMPOSSIBLE: {
    id: 'IMPOSSIBLE',
    label: 'Impossible',
    shortDesc: 'Any hit instantly destroys the struck body part. Head or chest hit means instant death.',
    warning: 'IMPOSSIBLE MODE WARNING: Every hit reduces the affected body part to 0% health immediately. A single hit to your Head or Chest kills you instantly. A hit to any arm or leg completely disables it until treated. Are you certain?',
    hostilesEnabled: true,
    hungerEnabled: true,
    temperatureEnabled: true,
    staminaEnabled: true,
    bodyPartDamage: true,
    instantPartDestroy: true,
    enemyDamageMult: 3.0,
    enemyAggroMult: 1.85,
    resourceYieldMult: 0.6,
    tempSeverityMult: 1.75,
  },
};

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTIES.PEACEFUL,
  DIFFICULTIES.EASY,
  DIFFICULTIES.NORMAL,
  DIFFICULTIES.HARD,
  DIFFICULTIES.HARDCORE,
  DIFFICULTIES.NIGHTMARE,
  DIFFICULTIES.IMPOSSIBLE,
];

export const BODY_PART_ORDER: BodyPartId[] = [
  'head',
  'chest',
  'leftArm',
  'rightArm',
  'leftLeg',
  'rightLeg',
];

export const BODY_PART_LABELS: Record<BodyPartId, string> = {
  head: 'Head',
  chest: 'Chest',
  leftArm: 'Left Arm',
  rightArm: 'Right Arm',
  leftLeg: 'Left Leg',
  rightLeg: 'Right Leg',
};

export function createFullBodyParts(): BodyPartHealth {
  return {
    head: 100,
    chest: 100,
    leftArm: 100,
    rightArm: 100,
    leftLeg: 100,
    rightLeg: 100,
  };
}

export function bodyPartToArmorSlot(part: BodyPartId): 'head' | 'chest' | 'arms' | 'legs' {
  if (part === 'head') return 'head';
  if (part === 'chest') return 'chest';
  if (part === 'leftArm' || part === 'rightArm') return 'arms';
  return 'legs';
}

export function computeArmorReduction(
  equipment: WorldSaveData['player']['equipment'],
  part: BodyPartId
): number {
  const slotKey = bodyPartToArmorSlot(part);
  const item = equipment[slotKey];
  if (!item) return 0;
  const def = ITEMS[item.itemId];
  if (!def || !def.armorDefense) return 0;
  if (def.maxDurability && item.durability !== undefined && item.durability <= 0) {
    return 0;
  }
  return Math.min(0.8, def.armorDefense);
}

export function computeTotalArmorWarmth(equipment: WorldSaveData['player']['equipment']): number {
  let warmth = 0;
  (['head', 'chest', 'arms', 'legs'] as const).forEach((k) => {
    const slot = equipment[k];
    if (!slot) return;
    const def = ITEMS[slot.itemId];
    if (def?.warmth) warmth += def.warmth;
  });
  return warmth;
}

export interface DamageResult {
  hp: number;
  bodyParts: BodyPartHealth;
  dead: boolean;
  deathCause: string | null;
  effectiveDamage: number;
  damagedPart: BodyPartId;
}

export function applyPlayerDamage(params: {
  hp: number;
  maxHp: number;
  bodyParts: BodyPartHealth;
  difficulty: Difficulty;
  rawDamage: number;
  hitPart: BodyPartId;
  equipment: WorldSaveData['player']['equipment'];
  sourceName: string;
}): DamageResult {
  const cfg = DIFFICULTIES[params.difficulty];
  const armorMitigation = computeArmorReduction(params.equipment, params.hitPart);
  const effectiveDamage = Math.max(
    1,
    Math.round(params.rawDamage * cfg.enemyDamageMult * (1 - armorMitigation))
  );

  const nextParts: BodyPartHealth = { ...params.bodyParts };
  let nextHp = params.hp;
  let dead = false;
  let deathCause: string | null = null;

  if (cfg.bodyPartDamage) {
    if (cfg.instantPartDestroy) {
      // IMPOSSIBLE: struck part instantly drops to 0% health
      nextParts[params.hitPart] = 0;
      nextHp = Math.max(0, nextHp - effectiveDamage);
      if (params.hitPart === 'head') {
        dead = true;
        deathCause = `Instant head wound from ${params.sourceName} (Impossible)`;
      } else if (params.hitPart === 'chest') {
        dead = true;
        deathCause = `Fatal chest strike from ${params.sourceName} (Impossible)`;
      }
    } else {
      const partDamage = Math.round(effectiveDamage * (params.hitPart === 'head' ? 1.15 : 1.0));
      nextParts[params.hitPart] = Math.max(0, nextParts[params.hitPart] - partDamage);
      nextHp = Math.max(0, nextHp - Math.round(effectiveDamage * 0.72));
      if (nextParts.head <= 0) {
        dead = true;
        deathCause = `Lethal head injury from ${params.sourceName}`;
      } else if (nextParts.chest <= 0) {
        dead = true;
        deathCause = `Fatal torso trauma from ${params.sourceName}`;
      }
    }

    if (nextHp <= 0) {
      dead = true;
      deathCause = deathCause || `Slain by ${params.sourceName}`;
    }
  } else {
    nextHp = Math.max(0, nextHp - effectiveDamage);
    if (nextHp <= 0) {
      dead = true;
      deathCause = `Slain by ${params.sourceName}`;
    }
  }

  return {
    hp: nextHp,
    bodyParts: nextParts,
    dead,
    deathCause,
    effectiveDamage,
    damagedPart: params.hitPart,
  };
}

/**
 * Injury movement & combat penalties from 6-part body damage.
 */
export function computeBodyPartModifiers(
  bodyParts: BodyPartHealth,
  difficulty: Difficulty
): { moveSpeedMult: number; attackDamageMult: number; canSprint: boolean; crippledLegs: boolean } {
  if (!DIFFICULTIES[difficulty].bodyPartDamage) {
    return { moveSpeedMult: 1, attackDamageMult: 1, canSprint: true, crippledLegs: false };
  }

  const leftLegOut = bodyParts.leftLeg <= 0;
  const rightLegOut = bodyParts.rightLeg <= 0;
  const leftArmOut = bodyParts.leftArm <= 0;
  const rightArmOut = bodyParts.rightArm <= 0;

  let moveSpeedMult = 1;
  if (leftLegOut && rightLegOut) {
    moveSpeedMult = 0.22; // Cannot walk normally, forced crawl
  } else if (leftLegOut || rightLegOut) {
    moveSpeedMult = 0.58;
  } else {
    const legAvg = (bodyParts.leftLeg + bodyParts.rightLeg) / 200;
    moveSpeedMult = 0.65 + legAvg * 0.35;
  }

  let attackDamageMult = 1;
  if (leftArmOut && rightArmOut) {
    attackDamageMult = 0.25;
  } else if (leftArmOut || rightArmOut) {
    attackDamageMult = 0.55;
  } else {
    const armAvg = (bodyParts.leftArm + bodyParts.rightArm) / 200;
    attackDamageMult = 0.65 + armAvg * 0.35;
  }

  return {
    moveSpeedMult,
    attackDamageMult,
    canSprint: !leftLegOut && !rightLegOut && bodyParts.leftLeg > 20 && bodyParts.rightLeg > 20,
    crippledLegs: leftLegOut && rightLegOut,
  };
}

export function healBodyParts(bodyParts: BodyPartHealth, amount: number): BodyPartHealth {
  const next = { ...bodyParts };
  // Prioritize head & chest first, then injured limbs
  const sorted = [...BODY_PART_ORDER].sort((a, b) => next[a] - next[b]);
  let remaining = amount;
  for (const part of sorted) {
    if (remaining <= 0) break;
    const deficit = 100 - next[part];
    if (deficit > 0) {
      const apply = Math.min(deficit, remaining);
      next[part] += apply;
      remaining -= apply;
    }
  }
  return next;
}

export const BIOME_BASE_TEMP: Record<BiomeId, number> = {
  PLAINS: 18,
  FOREST: 15,
  DARK_FOREST: 10,
  DESERT: 37,
  SNOWY_MOUNTAINS: -12,
  HIGHLAND_PEAKS: -2,
  TAIGA: 2,
  SWAMP: 17,
  SAVANNA: 29,
  JUNGLE: 26,
};

export const SEASON_ORDER: ('SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER')[] = [
  'SPRING',
  'SUMMER',
  'AUTUMN',
  'WINTER',
];

export const SEASON_TEMP_OFFSET: Record<'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER', number> = {
  SPRING: 1,
  SUMMER: 7,
  AUTUMN: -3,
  WINTER: -12,
};

export function computeAmbientTemperature(
  biome: BiomeId,
  dayTime: number,
  weather: 'clear' | 'rain' | 'snow' | 'fog' | 'storm',
  nearCampfire: boolean,
  nearFurnace: boolean,
  armorWarmth: number,
  season: 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER' = 'SPRING'
): number {
  const sunWave = Math.sin((dayTime - 0.25) * Math.PI * 2);
  let temp = BIOME_BASE_TEMP[biome] + SEASON_TEMP_OFFSET[season] + sunWave * (biome === 'DESERT' ? 14 : 7);

  if (weather === 'rain') temp -= 5;
  if (weather === 'storm') temp -= 8;
  if (weather === 'snow') temp -= 11;
  if (weather === 'fog') temp -= 2;

  if (nearCampfire) temp += temp < 18 ? 22 : temp < 26 ? 6 : 3;
  if (nearFurnace) temp += temp < 18 ? 14 : 4;
  if (temp < 20) temp += armorWarmth;

  return Math.round(temp * 10) / 10;
}

export function countItem(
  hotbar: (InventorySlot | null)[],
  inventory: (InventorySlot | null)[],
  itemId: string
): number {
  let total = 0;
  for (const slot of hotbar) {
    if (slot && slot.itemId === itemId) total += slot.quantity;
  }
  for (const slot of inventory) {
    if (slot && slot.itemId === itemId) total += slot.quantity;
  }
  return total;
}

export function canCraftRecipe(
  recipe: CraftingRecipe,
  hotbar: (InventorySlot | null)[],
  inventory: (InventorySlot | null)[],
  nearbyStations: { crafting_table: boolean; furnace: boolean }
): { ok: boolean; reason?: string } {
  if (recipe.station !== 'none' && !nearbyStations[recipe.station]) {
    const label = recipe.station === 'crafting_table' ? 'Crafting Table' : 'Stone Furnace';
    return { ok: false, reason: `Requires nearby ${label}` };
  }
  for (const ing of recipe.ingredients) {
    if (countItem(hotbar, inventory, ing.itemId) < ing.quantity) {
      return { ok: false, reason: `Missing ${ITEMS[ing.itemId]?.name || ing.itemId}` };
    }
  }
  return { ok: true };
}

export function addItemToSlots(
  hotbar: (InventorySlot | null)[],
  inventory: (InventorySlot | null)[],
  itemId: string,
  quantity: number,
  durability?: number
): { hotbar: (InventorySlot | null)[]; inventory: (InventorySlot | null)[]; leftover: number } {
  const def = ITEMS[itemId];
  if (!def) return { hotbar, inventory, leftover: quantity };

  const hb = hotbar.map((s) => (s ? { ...s } : null));
  const inv = inventory.map((s) => (s ? { ...s } : null));
  let rem = quantity;

  const tryStack = (arr: (InventorySlot | null)[]) => {
    for (let i = 0; i < arr.length && rem > 0; i++) {
      const slot = arr[i];
      if (slot && slot.itemId === itemId && slot.quantity < def.maxStack) {
        const take = Math.min(rem, def.maxStack - slot.quantity);
        slot.quantity += take;
        rem -= take;
      }
    }
  };

  const tryEmpty = (arr: (InventorySlot | null)[]) => {
    for (let i = 0; i < arr.length && rem > 0; i++) {
      if (!arr[i]) {
        const take = Math.min(rem, def.maxStack);
        arr[i] = {
          itemId,
          quantity: take,
          durability: durability ?? def.maxDurability,
        };
        rem -= take;
      }
    }
  };

  if (def.maxStack > 1) {
    tryStack(hb);
    tryStack(inv);
  }
  tryEmpty(hb);
  tryEmpty(inv);

  return { hotbar: hb, inventory: inv, leftover: rem };
}

export function removeItemFromSlots(
  hotbar: (InventorySlot | null)[],
  inventory: (InventorySlot | null)[],
  itemId: string,
  quantity: number
): { hotbar: (InventorySlot | null)[]; inventory: (InventorySlot | null)[]; success: boolean } {
  if (countItem(hotbar, inventory, itemId) < quantity) {
    return { hotbar, inventory, success: false };
  }
  const hb = hotbar.map((s) => (s ? { ...s } : null));
  const inv = inventory.map((s) => (s ? { ...s } : null));
  let rem = quantity;

  const takeFrom = (arr: (InventorySlot | null)[]) => {
    for (let i = 0; i < arr.length && rem > 0; i++) {
      const slot = arr[i];
      if (slot && slot.itemId === itemId) {
        const take = Math.min(rem, slot.quantity);
        slot.quantity -= take;
        rem -= take;
        if (slot.quantity <= 0) arr[i] = null;
      }
    }
  };

  takeFrom(inv);
  takeFrom(hb);

  return { hotbar: hb, inventory: inv, success: true };
}

export function pickRandomBodyPart(rand: number): BodyPartId {
  // Realistic combat weights: torso & limbs most common, head rarer
  if (rand < 0.14) return 'head';
  if (rand < 0.44) return 'chest';
  if (rand < 0.58) return 'leftArm';
  if (rand < 0.72) return 'rightArm';
  if (rand < 0.86) return 'leftLeg';
  return 'rightLeg';
}

export function formatPlaytime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export function formatDayClock(dayTime: number): string {
  const norm = ((dayTime % 1) + 1) % 1;
  const totalMinutes = Math.floor(norm * 24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function generateSeed(): number {
  return Math.floor(100000 + Math.random() * 8999999);
}

export function createStarterInventory(): {
  hotbar: (InventorySlot | null)[];
  inventory: (InventorySlot | null)[];
} {
  // ZERO starting materials — player gathers everything from the world!
  return {
    hotbar: new Array(9).fill(null),
    inventory: new Array(24).fill(null),
  };
}

export function isValidStation(
  station: StationRequirement,
  nearby: { crafting_table: boolean; furnace: boolean }
): boolean {
  if (station === 'none') return true;
  return nearby[station];
}
