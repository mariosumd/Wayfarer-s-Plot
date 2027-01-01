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

test('progression has a valid XP config for every level through 50', () => {
  const { WayfarerProgression } = loadGameModules();

  for (let level = 1; level <= 50; level += 1) {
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
});

test('XP requirements are about 20 percent higher through Level 50', () => {
  const { WayfarerProgression } = loadGameModules();

  assert.equal(WayfarerProgression.getXpNeededForLevel(1), 72);
  assert.equal(WayfarerProgression.getXpNeededForLevel(5), 264);
  assert.equal(WayfarerProgression.getXpNeededForLevel(7), 360);
  assert.equal(WayfarerProgression.getXpNeededForLevel(50), 744);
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
  assert.equal(WayfarerProgression.pickSeedDrop(50, rolls(0.01, 0.99)), 'sunflower');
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
