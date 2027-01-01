'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadGameModules() {
  const context = vm.createContext({ window: {} });
  const projectRoot = path.join(__dirname, '..');
  const progressionPath = path.join(projectRoot, 'game', 'wayfarer_s_plot_progression.js');
  const toolsPath = path.join(projectRoot, 'game', 'wayfarer_s_plot_tools.js');

  vm.runInContext(fs.readFileSync(progressionPath, 'utf8'), context, { filename: progressionPath });
  vm.runInContext(fs.readFileSync(toolsPath, 'utf8'), context, { filename: toolsPath });

  return context.window;
}

test('progression has a valid XP config for every level through 100', () => {
  const { WayfarerProgression } = loadGameModules();

  for (let level = 1; level <= 100; level += 1) {
    const config = WayfarerProgression.getLevelConfig(level);
    assert.ok(config, `level ${level} has a config`);
    assert.ok(config.xpToNext > 0, `level ${level} has an XP requirement`);
    assert.ok(config.levelUpCoins >= 0, `level ${level} has a coin reward`);
  }
});

test('watering can capacity increases by two every five levels', () => {
  const { WayfarerProgression } = loadGameModules();

  assert.equal(WayfarerProgression.getWaterCapacity(1), 10);
  assert.equal(WayfarerProgression.getWaterCapacity(4), 10);
  assert.equal(WayfarerProgression.getWaterCapacity(5), 12);
  assert.equal(WayfarerProgression.getWaterCapacity(10), 14);
  assert.equal(WayfarerProgression.getWaterCapacity(50), 30);
  assert.equal(WayfarerProgression.getWaterCapacity(100), 50);
});

test('XP requirements are about 20 percent higher through Level 100', () => {
  const { WayfarerProgression } = loadGameModules();

  assert.equal(WayfarerProgression.getXpNeededForLevel(1), 72);
  assert.equal(WayfarerProgression.getXpNeededForLevel(5), 264);
  assert.equal(WayfarerProgression.getXpNeededForLevel(7), 360);
  assert.equal(WayfarerProgression.getXpNeededForLevel(50), 744);
  assert.equal(WayfarerProgression.getXpNeededForLevel(100), 1224);
});

test('orchard crops and harvesting tools unlock through Level 100', () => {
  const { WayfarerProgression } = loadGameModules();

  assert.ok(WayfarerProgression.getUnlockedCrops(51).includes('apple_tree'));
  assert.ok(WayfarerProgression.getUnlockedCrops(51).includes('sunflower'));
  assert.ok(!WayfarerProgression.getUnlockedCrops(51).includes('orange_tree'));
  assert.ok(WayfarerProgression.getUnlockedCrops(53).includes('orange_tree'));
  assert.ok(WayfarerProgression.getUnlockedCrops(55).includes('olive_bush'));
  assert.ok(WayfarerProgression.getUnlockedCrops(57).includes('grape_vine'));
  const olive = WayfarerProgression.ORCHARD_CROPS.find(([crop]) => crop === 'olive_bush');
  const grape = WayfarerProgression.ORCHARD_CROPS.find(([crop]) => crop === 'grape_vine');
  assert.equal(olive[1], 'Olive Bush');
  assert.equal(olive[3], 'bush');
  assert.equal(grape[1], 'Grape Vine');
  assert.equal(grape[3], 'vine');
  assert.ok(WayfarerProgression.getUnlockedTools(51).includes('garden_axe'));
  assert.ok(WayfarerProgression.getUnlockedTools(65).includes('steel_axe'));
  assert.ok(WayfarerProgression.getUnlockedTools(85).includes('chainsaw'));
  assert.ok(WayfarerProgression.getUnlockedTools(95).includes('electric_chainsaw'));
  assert.ok(WayfarerProgression.getUnlockedCrops(99).includes('starfruit_tree'));
});

test('orchard trees require an appropriate axe or chainsaw to harvest', () => {
  const { WayfarerProgression } = loadGameModules();
  const baseState = {
    level: 51,
    toolInventory: { harvesting: { id: 'moon_scythe', durability: 12 } },
  };

  assert.equal(WayfarerProgression.canHarvestCrop('apple_tree', baseState).ok, false);
  assert.equal(WayfarerProgression.canHarvestCrop('apple_tree', {
    ...baseState,
    toolInventory: { harvesting: { id: 'garden_axe', durability: 12 } },
  }).ok, true);
  assert.equal(WayfarerProgression.canHarvestCrop('orange_tree', baseState).ok, false);
});

test('later crop unlocks have their required planting tools unlocked in time', () => {
  const { WayfarerProgression } = loadGameModules();

  for (const [level, crop] of [[7, 'strawberry'], [13, 'bluebell'], [23, 'starfruit'], [33, 'peach'], [43, 'watermelon'], [49, 'stardaisy']]) {
    assert.ok(WayfarerProgression.getUnlockedCrops(level).includes(crop), `${crop} is unlocked at level ${level}`);
    const requiredTool = WayfarerProgression.CROP_REQUIREMENTS[crop].requiredTool;
    assert.ok(WayfarerProgression.getUnlockedTools(level).includes(requiredTool), `${requiredTool} is unlocked by level ${level}`);
  }
});

test('level 50 grants the final soil booster and the sunflower replaces the old crop key', () => {
  const { WayfarerProgression } = loadGameModules();

  assert.ok(WayfarerProgression.getUnlockedCrops(1).includes('sunflower'));
  assert.ok(!WayfarerProgression.getUnlockedCrops(1).includes('sunwheat'));
  assert.ok(WayfarerProgression.getUnlockedFertilizers(50).includes('evergreen_compost'));
});

test('seed drops stay at the player level except for rare crops one or two levels ahead', () => {
  const { WayfarerProgression } = loadGameModules();
  const rolls = (...values) => {
    let index = 0;
    return () => values[index++];
  };

  assert.equal(WayfarerProgression.pickSeedDrop(1, rolls(0.99, 0.99)), 'sunflower');
  assert.equal(WayfarerProgression.pickSeedDrop(1, rolls(0.01, 0.99)), 'moonberry');
  assert.equal(WayfarerProgression.pickSeedDrop(2, rolls(0.01, 0.99)), 'lavender');
  assert.equal(WayfarerProgression.pickSeedDrop(50, rolls(0.01, 0.99)), 'apple_tree');
  assert.equal(WayfarerProgression.pickSeedDrop(51, rolls(0.01, 0.99)), 'orange_tree');
});

test('finding a higher tier harvest tool equips it and resets its durability', () => {
  const { WayfarerProgression, WayfarerTools } = loadGameModules();
  const inventory = WayfarerTools.createInventory();
  inventory.harvesting = { id: 'copper_scythe', durability: 12 };

  const drop = WayfarerTools.findTool(inventory, 30, () => 0.999);

  assert.equal(drop.id, 'star_sickle');
  assert.equal(drop.kind, 'equipped');
  assert.equal(inventory.harvesting.id, 'star_sickle');
  assert.equal(inventory.harvesting.durability, WayfarerTools.MAX_DURABILITY.star_sickle);
  assert.equal(WayfarerProgression.TOOLS.star_sickle.coinBonus, 0.45);
});

test('a crop cannot be planted until its matching tool tier is equipped', () => {
  const { WayfarerProgression, WayfarerTools } = loadGameModules();
  const inventory = WayfarerTools.createInventory();
  const state = { level: 13, toolInventory: inventory, fertilizers: {} };

  assert.equal(WayfarerProgression.canPlantCrop('bluebell', state).ok, false);
  WayfarerTools.unlockTool(inventory, 'steel_hoe');
  assert.equal(WayfarerProgression.canPlantCrop('bluebell', state).ok, true);
});
