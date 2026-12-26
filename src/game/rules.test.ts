import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToSlots,
  applyPlayerDamage,
  canCraftRecipe,
  computeAmbientTemperature,
  computeBodyPartModifiers,
  createFullBodyParts,
  createStarterInventory,
  DIFFICULTIES,
  healBodyParts,
  removeItemFromSlots,
} from './rules';
import { RECIPES } from './items';
import {
  BIOME_LIST,
  getFloatingIslandsNear,
  getRiverFactor,
  getStructureForCell,
  getTerrainHeight,
  sampleBiome,
  WATER_LEVEL,
} from './noise';

test('all 7 required difficulties exist with distinct mechanics', () => {
  const expected = ['PEACEFUL', 'EASY', 'NORMAL', 'HARD', 'HARDCORE', 'NIGHTMARE', 'IMPOSSIBLE'] as const;
  for (const id of expected) {
    assert.ok(DIFFICULTIES[id], `Missing difficulty ${id}`);
  }
  assert.equal(DIFFICULTIES.PEACEFUL.hostilesEnabled, false);
  assert.equal(DIFFICULTIES.EASY.hungerEnabled, false);
  assert.equal(DIFFICULTIES.NORMAL.hungerEnabled, true);
  assert.equal(DIFFICULTIES.HARD.temperatureEnabled, true);
  assert.equal(DIFFICULTIES.HARD.staminaEnabled, true);
  assert.equal(DIFFICULTIES.HARDCORE.bodyPartDamage, true);
  assert.equal(DIFFICULTIES.IMPOSSIBLE.instantPartDestroy, true);
});

test('new worlds start with ZERO starting materials or tools', () => {
  const start = createStarterInventory();
  assert.equal(start.hotbar.every((s) => s === null), true);
  assert.equal(start.inventory.every((s) => s === null), true);
});

test('Impossible difficulty destroys struck body part immediately and kills on head/chest', () => {
  const baseEq = { head: null, chest: null, arms: null, legs: null };
  const legHit = applyPlayerDamage({
    hp: 100,
    maxHp: 100,
    bodyParts: createFullBodyParts(),
    difficulty: 'IMPOSSIBLE',
    rawDamage: 12,
    hitPart: 'leftLeg',
    equipment: baseEq,
    sourceName: 'Wolf',
  });
  assert.equal(legHit.bodyParts.leftLeg, 0);
  assert.equal(legHit.dead, false);

  const headHit = applyPlayerDamage({
    hp: 100,
    maxHp: 100,
    bodyParts: createFullBodyParts(),
    difficulty: 'IMPOSSIBLE',
    rawDamage: 5,
    hitPart: 'head',
    equipment: baseEq,
    sourceName: 'Wolf',
  });
  assert.equal(headHit.bodyParts.head, 0);
  assert.equal(headHit.dead, true);
  assert.ok(headHit.deathCause?.toLowerCase().includes('head'));
});

test('armor reduces incoming damage on matching body part', () => {
  const bp = createFullBodyParts();
  const unarmored = applyPlayerDamage({
    hp: 100,
    maxHp: 100,
    bodyParts: bp,
    difficulty: 'HARDCORE',
    rawDamage: 20,
    hitPart: 'chest',
    equipment: { head: null, chest: null, arms: null, legs: null },
    sourceName: 'Brute',
  });
  const armored = applyPlayerDamage({
    hp: 100,
    maxHp: 100,
    bodyParts: bp,
    difficulty: 'HARDCORE',
    rawDamage: 20,
    hitPart: 'chest',
    equipment: { head: null, chest: { itemId: 'iron_chest', quantity: 1, durability: 200 }, arms: null, legs: null },
    sourceName: 'Brute',
  });
  assert.ok(armored.effectiveDamage < unarmored.effectiveDamage);
  assert.ok(armored.bodyParts.chest > unarmored.bodyParts.chest);
});

test('crippled legs reduce speed and crippled arms reduce attack damage on Hardcore+', () => {
  const bothLegsOut = { ...createFullBodyParts(), leftLeg: 0, rightLeg: 0 };
  const legMods = computeBodyPartModifiers(bothLegsOut, 'HARDCORE');
  assert.equal(legMods.canSprint, false);
  assert.equal(legMods.crippledLegs, true);
  assert.ok(legMods.moveSpeedMult < 0.3);

  const armOut = { ...createFullBodyParts(), leftArm: 0 };
  const armMods = computeBodyPartModifiers(armOut, 'HARDCORE');
  assert.ok(armMods.attackDamageMult < 0.7);

  const healed = healBodyParts(bothLegsOut, 120);
  assert.ok(healed.leftLeg > 0 && healed.rightLeg > 0);
});

test('inventory stacking, crafting check, string/fishing/vehicle recipes work', () => {
  const hb = new Array(9).fill(null);
  const inv = new Array(24).fill(null);
  const added = addItemToSlots(hb, inv, 'wood', 10);
  assert.equal(added.leftover, 0);
  assert.equal(added.hotbar[0]?.quantity, 10);

  const planksRecipe = RECIPES.find((r) => r.id === 'r_planks')!;
  assert.equal(canCraftRecipe(planksRecipe, added.hotbar, added.inventory, { crafting_table: false, furnace: false }).ok, true);

  const removed = removeItemFromSlots(added.hotbar, added.inventory, 'wood', 4);
  assert.equal(removed.success, true);
  assert.equal(removed.hotbar[0]?.quantity, 6);

  assert.ok(RECIPES.some((r) => r.id === 'r_string_fiber'));
  assert.ok(RECIPES.some((r) => r.id === 'r_string_wool'));
  assert.ok(RECIPES.some((r) => r.id === 'r_fishing_rod'));
  assert.ok(RECIPES.some((r) => r.id === 'r_boat_wood'));
  assert.ok(RECIPES.some((r) => r.id === 'r_flying_boat'));
});

test('temperature reacts to biome, season, storm, campfire, and time of day', () => {
  const snowNight = computeAmbientTemperature('SNOWY_MOUNTAINS', 0.0, 'snow', false, false, 0, 'WINTER');
  const snowCamp = computeAmbientTemperature('SNOWY_MOUNTAINS', 0.0, 'snow', true, false, 8, 'WINTER');
  const desertNoon = computeAmbientTemperature('DESERT', 0.5, 'clear', false, false, 0, 'SUMMER');
  assert.ok(snowCamp > snowNight + 20);
  assert.ok(desertNoon > snowNight + 40);
});

test('procedural world generates 10 biomes, rivers, mountains, and floating sky islands', () => {
  const seed = 424242;
  const cfg = { roughness: 'standard' as const, biomeScale: 'standard' as const, structureDensity: 'normal' as const };
  const h1 = getTerrainHeight(48, -72, seed, cfg);
  const h2 = getTerrainHeight(48, -72, seed, cfg);
  assert.equal(h1, h2);
  assert.ok(Number.isFinite(h1));

  // Signature spawn river should carve below water level
  const riverY = getTerrainHeight(-12, -12, seed, cfg);
  assert.ok(getRiverFactor(-12, -12, seed) > 0.25);
  assert.ok(riverY < WATER_LEVEL);

  // Signature mountain vista behind spawn should tower high!
  const peakY = getTerrainHeight(16, -56, seed, cfg);
  assert.ok(peakY > 14, `Expected mountain peak > 14m, got ${peakY}`);

  // Floating sky islands visible from spawn
  const islands = getFloatingIslandsNear(0, 0, seed);
  assert.ok(islands.length >= 2);
  assert.ok(islands.every((isl) => isl.y >= 20));

  const seen = new Set<string>();
  for (let x = -1200; x <= 1200; x += 60) {
    for (let z = -1200; z <= 1200; z += 60) {
      seen.add(sampleBiome(x, z, seed, cfg).biome);
    }
  }
  assert.equal(BIOME_LIST.length, 10);
  for (const b of BIOME_LIST) {
    assert.ok(seen.has(b), `Expected biome ${b} to generate across world`);
  }

  const spawnTower = getStructureForCell(0, 0, seed, cfg);
  assert.ok(spawnTower && spawnTower.kind === 'watchtower');
});
