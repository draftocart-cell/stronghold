export type Difficulty =
  | 'PEACEFUL'
  | 'EASY'
  | 'NORMAL'
  | 'HARD'
  | 'HARDCORE'
  | 'NIGHTMARE'
  | 'IMPOSSIBLE';

export type BiomeId =
  | 'PLAINS'
  | 'FOREST'
  | 'DARK_FOREST'
  | 'DESERT'
  | 'SNOWY_MOUNTAINS'
  | 'HIGHLAND_PEAKS'
  | 'TAIGA'
  | 'SWAMP'
  | 'SAVANNA'
  | 'JUNGLE';

export type SeasonId = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER';

export type WeatherType = 'clear' | 'rain' | 'snow' | 'fog' | 'storm';

export type BodyPartId =
  | 'head'
  | 'chest'
  | 'leftArm'
  | 'rightArm'
  | 'leftLeg'
  | 'rightLeg';

export type BodyPartHealth = Record<BodyPartId, number>;

export type EquipmentSlot = 'weapon' | 'head' | 'chest' | 'arms' | 'legs';

export type ItemCategory =
  | 'resource'
  | 'tool'
  | 'weapon'
  | 'armor'
  | 'food'
  | 'medical'
  | 'building'
  | 'station'
  | 'vehicle';

export type BuildingKind =
  | 'wood_floor'
  | 'wood_wall'
  | 'wood_door'
  | 'wood_window'
  | 'wood_roof'
  | 'stone_floor'
  | 'stone_wall'
  | 'stone_door'
  | 'stone_roof'
  | 'iron_wall'
  | 'iron_door'
  | 'crafting_table'
  | 'furnace'
  | 'storage_chest'
  | 'campfire';

export type StationRequirement = 'none' | 'crafting_table' | 'furnace';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  description: string;
  maxStack: number;
  icon: string;
  color: string;
  tier?: 'wood' | 'stone' | 'iron' | 'relic';
  toolType?: 'axe' | 'pickaxe' | 'sword' | 'shovel' | 'rod';
  gatherPower?: number;
  attackDamage?: number;
  attackSpeed?: number; // attacks per second
  maxDurability?: number;
  armorSlot?: 'head' | 'chest' | 'arms' | 'legs';
  armorDefense?: number; // 0..1 fraction reduced per hit on that part
  warmth?: number; // degrees C bonus
  hungerRestore?: number;
  healthRestore?: number;
  injuryHeal?: number; // heals body parts in hardcore+
  buildingKind?: BuildingKind;
  vehicleKind?: 'boat' | 'flying_boat';
  smeltTime?: number;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
  durability?: number;
}

export interface CraftingRecipe {
  id: string;
  outputId: string;
  outputQty: number;
  station: StationRequirement;
  category: 'hand' | 'tools' | 'armor' | 'building' | 'medical' | 'smelt' | 'vehicles';
  craftTime: number; // seconds
  ingredients: Array<{ itemId: string; quantity: number }>;
}

export interface CharacterAppearance {
  skinTone: string;
  hairColor: string;
  tunicColor: string;
  cloakColor: string;
  pantsColor: string;
  accessory: 'none' | 'hood' | 'helm' | 'scarf' | 'pauldrons' | 'quiver' | 'lantern';
}

export interface GameSettings {
  fov: number;
  renderDistance: number; // chunk radius 2..5
  masterVolume: number; // 0..100
  musicVolume: number; // 0..100
  sfxVolume: number; // 0..100
}

export interface WorldGenConfig {
  roughness: 'calm' | 'standard' | 'rugged';
  biomeScale: 'compact' | 'standard' | 'expansive';
  structureDensity: 'sparse' | 'normal' | 'abundant';
}

export interface PlacedBuilding {
  id: string;
  kind: BuildingKind;
  x: number;
  y: number;
  z: number;
  rotation: number; // 0, 1, 2, 3 (90 deg steps)
  isOpen?: boolean;
  storage?: (InventorySlot | null)[];
}

export interface SavedVehicle {
  id: string;
  kind: 'boat' | 'flying_boat';
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface SavedMobState {
  id: string;
  type: string;
  x: number;
  y: number;
  z: number;
  hp: number;
}

export interface WorldSaveData {
  version: number;
  id: string;
  name: string;
  seed: number;
  difficulty: Difficulty;
  genConfig: WorldGenConfig;
  createdAt: number;
  lastPlayedAt: number;
  playtimeSeconds: number;
  dayTime: number; // 0..1 (0.25 = dawn, 0.5 = noon, 0.75 = dusk, 0 = midnight)
  dayCount: number;
  season: SeasonId;
  weather: WeatherType;
  player: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    hp: number;
    maxHp: number;
    hunger: number;
    stamina: number;
    temperature: number; // body temp C (37 ideal)
    bodyParts: BodyPartHealth;
    selectedHotbar: number;
    hotbar: (InventorySlot | null)[];
    inventory: (InventorySlot | null)[];
    equipment: {
      head: InventorySlot | null;
      chest: InventorySlot | null;
      arms: InventorySlot | null;
      legs: InventorySlot | null;
    };
  };
  destroyedNodes: string[]; // "chunkX_chunkZ_idx"
  placedBuildings: PlacedBuilding[];
  vehicles: SavedVehicle[];
  discoveredStructures: string[];
  openedChests: string[];
  mobsDefeated: number;
  mobs?: SavedMobState[];
}

export type AppScreen =
  | 'menu'
  | 'world_select'
  | 'create_world'
  | 'settings'
  | 'customize'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'quit';

export interface ActivePanelState {
  inventory: boolean;
  crafting: boolean;
  buildMode: boolean;
  activeStation: StationRequirement;
  activeChestId: string | null;
}

export interface FishingMinigameState {
  active: boolean;
  phase: 'waiting' | 'reeling';
  fishName: string;
  fishRarity: ItemRarity;
  fishPos: number; // 0..1
  barPos: number; // 0..1
  barWidth: number; // 0..1
  progress: number; // 0..100
  holding: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  hunger: number;
  stamina: number;
  temperature: number;
  ambientTemp: number;
  bodyParts: BodyPartHealth;
  biome: BiomeId;
  biomeName: string;
  season: SeasonId;
  dayCount: number;
  dayTime: number;
  weather: WeatherType;
  playerX: number;
  playerY: number;
  playerZ: number;
  yaw: number;
  difficulty: Difficulty;
  selectedHotbar: number;
  hotbar: (InventorySlot | null)[];
  inventory: (InventorySlot | null)[];
  equipment: WorldSaveData['player']['equipment'];
  interactPrompt: string | null;
  harvestProgress: number; // 0..1
  targetName: string | null;
  targetHp: number;
  targetMaxHp: number;
  nearbyStations: { crafting_table: boolean; furnace: boolean; campfire: boolean };
  damageFlash: number; // 0..1
  lastDamagedPart: BodyPartId | null;
  pointerLocked: boolean;
  mobsDefeated: number;
  structuresDiscovered: number;
  playtimeSeconds: number;
  buildRotation: number;
  buildValid: boolean;
  selectedBuildKind: BuildingKind | null;
  toast: { message: string; kind: 'info' | 'success' | 'warn' | 'error'; id: number } | null;
  deathCause: string | null;
  activeChestId: string | null;
  activeChestSlots: (InventorySlot | null)[];
  inGameMessage: string | null;
  bleedingLevel: number;
  nearWater: boolean;
  pilotingVehicle: 'boat' | 'flying_boat' | null;
  fishing: FishingMinigameState | null;
}

export interface StructurePlacement {
  id: string;
  kind:
    | 'abandoned_house'
    | 'ruined_village'
    | 'enemy_camp'
    | 'ancient_ruin'
    | 'watchtower'
    | 'fortress'
    | 'settlement'
    | 'monster_keep';
  name: string;
  x: number;
  z: number;
  y: number;
  biome: BiomeId;
  rotation: number;
  rarity: ItemRarity;
  hasMiniboss: boolean;
  chestWorldPos: { x: number; y: number; z: number };
}

export interface FloatingIslandPlacement {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  seed: number;
  hasShrine: boolean;
  chestPos: { x: number; y: number; z: number };
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  shortDesc: string;
  warning?: string;
  hostilesEnabled: boolean;
  hungerEnabled: boolean;
  temperatureEnabled: boolean;
  staminaEnabled: boolean;
  bodyPartDamage: boolean;
  instantPartDestroy: boolean;
  enemyDamageMult: number;
  enemyAggroMult: number;
  resourceYieldMult: number;
  tempSeverityMult: number;
}
