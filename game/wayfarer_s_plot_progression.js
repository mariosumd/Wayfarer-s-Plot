/**
 * Wayfarer's Plot — Leveling, Tools, Fertilizer & Future Seasons
 * Edit this file to tweak XP curves, level unlocks, and tool requirements.
 */
(function (global) {
  'use strict';

  const TOOLS = {
    wood_hoe: {
      id: 'wood_hoe',
      name: 'Wood Hoe',
      emoji: '🪵',
      tier: 1,
      role: 'planting',
      desc: 'Starter hoe for basic soil.',
    },
    iron_trowel: {
      id: 'iron_trowel',
      name: 'Iron Trowel',
      emoji: '🛠️',
      tier: 2,
      role: 'planting',
      desc: 'Replaces Wood Hoe and works with deeper-root crops.',
    },
    copper_scythe: {
      id: 'copper_scythe',
      name: 'Copper Scythe',
      emoji: '⛏️',
      tier: 3,
      role: 'harvesting',
      coinBonus: 0.3,
      desc: 'Adds a harvest bonus while it has durability.',
    },
    steel_hoe: { id: 'steel_hoe', name: 'Steel Hoe', emoji: '⚒️', tier: 3, role: 'planting', desc: 'A sturdy upgrade for richer beds.' },
    silver_spade: { id: 'silver_spade', name: 'Silver Spade', emoji: '🥄', tier: 4, role: 'planting', desc: 'Turns deep, stubborn soil with ease.' },
    gold_tiller: { id: 'gold_tiller', name: 'Gold Tiller', emoji: '✨', tier: 5, role: 'planting', desc: 'A finely balanced tool for prized crops.' },
    crystal_hoe: { id: 'crystal_hoe', name: 'Crystal Hoe', emoji: '💎', tier: 6, role: 'planting', desc: 'A bright, powerful tool for rare seeds.' },
    star_sickle: { id: 'star_sickle', name: 'Star Sickle', emoji: '🌠', tier: 4, role: 'harvesting', coinBonus: 0.45, desc: 'Adds a larger harvest bonus while durable.' },
    moon_scythe: { id: 'moon_scythe', name: 'Moon Scythe', emoji: '🌙', tier: 5, role: 'harvesting', coinBonus: 0.6, desc: 'A rare scythe with a generous harvest bonus.' },
  };

  Object.assign(TOOLS, {
    garden_axe: { id: 'garden_axe', name: 'Garden Axe', emoji: '\u{1FA93}', tier: 6, role: 'harvesting', coinBonus: 0.75, desc: 'Chops through sturdy orchard branches.' },
    steel_axe: { id: 'steel_axe', name: 'Steel Axe', emoji: '\u2692\uFE0F', tier: 7, role: 'harvesting', coinBonus: 0.9, desc: 'A sharp, balanced axe for mature trees.' },
    chainsaw: { id: 'chainsaw', name: 'Chainsaw', emoji: '\u{1FA9A}', tier: 8, role: 'harvesting', coinBonus: 1.1, desc: 'Cuts through the thickest orchard trunks.' },
    electric_chainsaw: { id: 'electric_chainsaw', name: 'Electric Chainsaw', emoji: '\u26A1', tier: 9, role: 'harvesting', coinBonus: 1.3, desc: 'A powerful quiet saw for legendary trees.' },
  });

  const FERTILIZERS = {
    compost: {
      id: 'compost',
      name: 'Compost',
      emoji: '🍂',
      growMultiplier: 0.75,
      valueMultiplier: 1.15,
      desc: 'Trims growth time by 25% and boosts value.',
    },
    dew_drops: { id: 'dew_drops', name: 'Dew Drops', emoji: '💧', growMultiplier: 0.7, valueMultiplier: 1.1, desc: 'A little morning magic for the garden.' },
    rich_mulch: { id: 'rich_mulch', name: 'Rich Mulch', emoji: '🍂', growMultiplier: 0.8, valueMultiplier: 1.2, desc: 'Feeds the soil and improves crop value.' },
    moon_dust: { id: 'moon_dust', name: 'Moon Dust', emoji: '🌙', growMultiplier: 0.65, valueMultiplier: 1.25, desc: 'A rare blend for luminous crops.' },
    starlight_feed: { id: 'starlight_feed', name: 'Starlight Feed', emoji: '🌟', growMultiplier: 0.6, valueMultiplier: 1.3, desc: 'A legendary boost for the finest harvests.' },
    evergreen_compost: { id: 'evergreen_compost', name: 'Evergreen Compost', emoji: '🌲', growMultiplier: 0.55, valueMultiplier: 1.4, desc: 'A master gardener blend for the level 50 garden.' },
  };

  /**
   * Level progression table through Level 100.
   * `season` is future-proofed ('any' for now; later 'spring'|'summer'|'autumn'|'winter').
   */
  const LEVEL_CONFIG = {
    1: {
      xpToNext: 72,
      levelUpCoins: 20,
      unlocksCrops: ['sunflower'],
      unlocksTools: ['wood_hoe'],
      unlocksFertilizers: [],
      note: 'Start with Sunflower & Wood Hoe.',
    },
    2: {
      xpToNext: 120,
      levelUpCoins: 25,
      unlocksCrops: ['moonberry'],
      unlocksTools: [],
      unlocksFertilizers: [],
      note: 'Moonberry unlocked (needs Wood Hoe).',
    },
    3: {
      xpToNext: 168,
      levelUpCoins: 35,
      unlocksCrops: [],
      unlocksTools: ['iron_trowel'],
      unlocksFertilizers: [],
      note: 'Iron Trowel replaces Wood Hoe for every crop.',
    },
    4: {
      xpToNext: 216,
      levelUpCoins: 45,
      unlocksCrops: ['lavender'],
      unlocksTools: [],
      unlocksFertilizers: [],
      note: 'Lavender unlocked (requires Iron Trowel).',
    },
    5: {
      xpToNext: 264,
      levelUpCoins: 60,
      unlocksCrops: [],
      unlocksTools: ['copper_scythe'],
      unlocksFertilizers: ['compost'],
      note: 'Compost & Copper Scythe unlocked.',
    },
    6: {
      xpToNext: 336,
      levelUpCoins: 80,
      unlocksCrops: ['cloudberry'],
      unlocksTools: [],
      unlocksFertilizers: [],
      note: 'Cloudberry unlocked (requires Iron Trowel + Compost).',
    },
  };
  const FUTURE_CROP_KEYS = [
    'strawberry', 'bluebell', 'chamomile', 'wildrose', 'pumpkin', 'starfruit',
    'tulip', 'honeydew', 'firepepper', 'moonflower', 'peach', 'crystalcarrot',
    'watermelon', 'sunplum', 'frostberry', 'goldenapple', 'cinnamonrose',
    'dragonfruit', 'sugarcane', 'auroracorn', 'rainbowpepper', 'stardaisy',
  ];
  const FUTURE_UNLOCKS = {
    12: { unlocksTools: ['steel_hoe'] },
    15: { unlocksFertilizers: ['dew_drops'] },
    22: { unlocksTools: ['silver_spade'] },
    25: { unlocksFertilizers: ['rich_mulch'] },
    30: { unlocksTools: ['star_sickle'] },
    32: { unlocksTools: ['gold_tiller'] },
    35: { unlocksFertilizers: ['moon_dust'] },
    40: { unlocksTools: ['moon_scythe'] },
    42: { unlocksTools: ['crystal_hoe'] },
    45: { unlocksFertilizers: ['starlight_feed'] },
    50: { unlocksFertilizers: ['evergreen_compost'] },
  };

  const ORCHARD_CROPS = [
    ['apple_tree', 'Apple Tree', '\u{1F34E}', 'tree'],
    ['orange_tree', 'Orange Tree', '\u{1F34A}', 'tree'],
    ['olive_bush', 'Olive Bush', '\u{1FAB4}', 'bush'],
    ['grape_vine', 'Grape Vine', '\u{1F347}', 'vine'],
    ['lemon_tree', 'Lemon Tree', '\u{1F34B}', 'tree'],
    ['blueberry_bush', 'Blueberry Bush', '\u{1FAD0}', 'bush'],
    ['cherry_tree', 'Cherry Tree', '\u{1F352}', 'tree'],
    ['raspberry_bush', 'Raspberry Bush', '\u{1FAD0}', 'bush'],
    ['pear_tree', 'Pear Tree', '\u{1F350}', 'tree'],
    ['fig_tree', 'Fig Tree', '\u{1FAD2}', 'tree'],
    ['blackberry_bush', 'Blackberry Bush', '\u{1FAD0}', 'bush'],
    ['pomegranate_tree', 'Pomegranate Tree', '\u{1F9C3}', 'tree'],
    ['kiwi_vine', 'Kiwi Vine', '\u{1F95D}', 'vine'],
    ['apricot_tree', 'Apricot Tree', '\u{1F351}', 'tree'],
    ['gooseberry_bush', 'Gooseberry Bush', '\u{1FAD0}', 'bush'],
    ['plum_tree', 'Plum Tree', '\u{1F7E3}', 'tree'],
    ['mulberry_tree', 'Mulberry Tree', '\u{1FAD0}', 'tree'],
    ['elderberry_bush', 'Elderberry Bush', '\u{1FAD0}', 'bush'],
    ['hazelnut_bush', 'Hazelnut Bush', '\u{1F330}', 'bush'],
    ['mango_tree', 'Mango Tree', '\u{1F96D}', 'tree'],
    ['avocado_tree', 'Avocado Tree', '\u{1F951}', 'tree'],
    ['lime_tree', 'Lime Tree', '\u{1F34B}', 'tree'],
    ['golden_apple_tree', 'Golden Apple Tree', '\u{1F34E}', 'tree'],
    ['crystal_grape_vine', 'Crystal Grape Vine', '\u{1F347}', 'vine'],
    ['starfruit_tree', 'Starfruit Tree', '\u2B50', 'tree'],
  ];
  const ORCHARD_TOOLS = {
    51: ['garden_axe'],
    65: ['steel_axe'],
    85: ['chainsaw'],
    95: ['electric_chainsaw'],
  };

  for (let level = 7; level <= 50; level += 1) {
    LEVEL_CONFIG[level] = {
      xpToNext: 360 + Math.floor((level - 7) / 5) * 48,
      levelUpCoins: 90 + (level - 7) * 5,
      unlocksCrops: [],
      unlocksTools: [],
      unlocksFertilizers: [],
      note: 'Keep tending your farm for another coin reward.',
    };
  }
  FUTURE_CROP_KEYS.forEach((crop, index) => {
    const level = 7 + index * 2;
    LEVEL_CONFIG[level] = {
      xpToNext: 360 + Math.floor((level - 7) / 5) * 48,
      levelUpCoins: 90 + (level - 7) * 5,
      unlocksCrops: [crop],
      unlocksTools: [],
      unlocksFertilizers: [],
      note: `${crop.charAt(0).toUpperCase()}${crop.slice(1)} seeds unlocked.`,
    };
  });
  Object.entries(FUTURE_UNLOCKS).forEach(([level, unlocks]) => {
    const numericLevel = Number(level);
    const current = LEVEL_CONFIG[numericLevel] || {};
    LEVEL_CONFIG[numericLevel] = {
      xpToNext: 360 + Math.floor((numericLevel - 7) / 5) * 48,
      levelUpCoins: 90 + (numericLevel - 7) * 5,
      unlocksCrops: current.unlocksCrops || [],
      unlocksTools: current.unlocksTools || [],
      unlocksFertilizers: current.unlocksFertilizers || [],
      note: 'A new upgrade is ready for your pouch.',
      ...unlocks,
    };
  });
  for (let level = 51; level <= 100; level += 1) {
    LEVEL_CONFIG[level] = {
      xpToNext: 360 + Math.floor((level - 7) / 5) * 48,
      levelUpCoins: 90 + (level - 7) * 5,
      unlocksCrops: [],
      unlocksTools: ORCHARD_TOOLS[level] || [],
      unlocksFertilizers: [],
      note: 'Keep tending your orchard for another coin reward.',
    };
  }
  ORCHARD_CROPS.forEach(([crop], index) => {
    const level = 51 + index * 2;
    LEVEL_CONFIG[level] = {
      ...LEVEL_CONFIG[level],
      unlocksCrops: [crop],
      unlocksTools: ORCHARD_TOOLS[level] || [],
      note: `${crop.split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')} unlocked.`,
    };
  });
  const MAX_CONFIGURED_LEVEL = 100;

  /**
   * Crop requirements & future season metadata.
   * Set `enforceSeasons: true` in the future to gate pumpkin/watermelon by calendar season.
   */
  const CROP_REQUIREMENTS = {
    sunflower:  { requiredTool: 'wood_hoe',    requiredFertilizer: null,      season: 'any', futureExample: 'spring/summer' },
    moonberry:  { requiredTool: 'wood_hoe',    requiredFertilizer: null,      season: 'any', futureExample: 'summer' },
    lavender:   { requiredTool: 'iron_trowel', requiredFertilizer: null,      season: 'any', futureExample: 'spring' },
    cloudberry: { requiredTool: 'iron_trowel', requiredFertilizer: 'compost', season: 'any', futureExample: 'autumn' },
  };
  FUTURE_CROP_KEYS.forEach((crop, index) => {
    const level = 7 + index * 2;
    const requiredTool = level >= 42 ? 'crystal_hoe'
      : level >= 32 ? 'gold_tiller'
        : level >= 22 ? 'silver_spade'
          : level >= 12 ? 'steel_hoe' : 'iron_trowel';
    CROP_REQUIREMENTS[crop] = { requiredTool, requiredFertilizer: null, season: 'any' };
  });
  ORCHARD_CROPS.forEach(([crop, , , category], index) => {
    const level = 51 + index * 2;
    const requiredHarvestTool = level >= 95 ? 'electric_chainsaw'
      : level >= 85 ? 'chainsaw'
        : level >= 65 ? 'steel_axe' : 'garden_axe';
    CROP_REQUIREMENTS[crop] = {
      requiredTool: 'crystal_hoe',
      season: 'any',
      ...(category === 'tree' ? { requiredHarvestTool } : {}),
    };
  });

  function getLevelConfig(level) {
    const numericLevel = Number(level);
    const normalizedLevel = Number.isFinite(numericLevel) ? Math.floor(numericLevel) : 1;
    if (normalizedLevel > MAX_CONFIGURED_LEVEL) {
      return {
        ...LEVEL_CONFIG[MAX_CONFIGURED_LEVEL],
        unlocksCrops: [],
        unlocksTools: [],
        unlocksFertilizers: [],
        note: 'Keep earning XP for coin rewards; all orchard upgrades through Level 100 are unlocked.',
      };
    }
    return LEVEL_CONFIG[Math.max(1, normalizedLevel)];
  }

  function getXpNeededForLevel(level) {
    return getLevelConfig(level).xpToNext;
  }

  function getWaterCapacity(level) {
    const currentLevel = Math.max(1, Number(level) || 1);
    return 10 + Math.floor(currentLevel / 5) * 2;
  }

  function getUnlockedCrops(level) {
    const set = new Set();
    const maxLvl = Math.max(1, Number(level) || 1);
    for (let l = 1; l <= Math.min(maxLvl, MAX_CONFIGURED_LEVEL); l++) {
      (LEVEL_CONFIG[l].unlocksCrops || []).forEach((c) => set.add(c));
    }
    return Array.from(set);
  }

  function pickSeedDrop(level, random) {
    const choose = typeof random === 'function' ? random : Math.random;
    const numericLevel = Number(level);
    const currentLevel = Number.isFinite(numericLevel) ? Math.max(1, Math.floor(numericLevel)) : 1;
    const unlocked = getUnlockedCrops(currentLevel);
    const upcoming = [];
    for (let nextLevel = currentLevel + 1; nextLevel <= Math.min(currentLevel + 2, MAX_CONFIGURED_LEVEL); nextLevel += 1) {
      (LEVEL_CONFIG[nextLevel].unlocksCrops || []).forEach((crop) => upcoming.push(crop));
    }

    const rareFutureDrop = upcoming.length > 0 && choose() < 0.05;
    const pool = rareFutureDrop ? upcoming : unlocked;
    const fallback = pool.length > 0 ? pool : getUnlockedCrops(1);
    const index = Math.min(fallback.length - 1, Math.floor(choose() * fallback.length));
    return fallback[index] || 'sunflower';
  }

  function getUnlockedTools(level) {
    const set = new Set();
    const maxLvl = Math.max(1, Number(level) || 1);
    for (let l = 1; l <= Math.min(maxLvl, MAX_CONFIGURED_LEVEL); l++) {
      (LEVEL_CONFIG[l].unlocksTools || []).forEach((t) => set.add(t));
    }
    return Array.from(set);
  }

  function getUnlockedFertilizers(level) {
    const set = new Set();
    const maxLvl = Math.max(1, Number(level) || 1);
    for (let l = 1; l <= Math.min(maxLvl, MAX_CONFIGURED_LEVEL); l++) {
      (LEVEL_CONFIG[l].unlocksFertilizers || []).forEach((f) => set.add(f));
    }
    return Array.from(set);
  }

  function canPlantCrop(cropKey, state, options) {
    const opts = options || {};
    const unlockedCrops = getUnlockedCrops(state.level);
    if (!unlockedCrops.includes(cropKey)) {
      return { ok: false, reason: 'Unlock this crop by leveling up.' };
    }

    const req = CROP_REQUIREMENTS[cropKey] || { requiredTool: 'wood_hoe', requiredFertilizer: null, season: 'any' };
    if (req.requiredTool) {
      const toolCheck = global.WayfarerTools
        ? global.WayfarerTools.canPlantCrop(state.toolInventory, req.requiredTool)
        : {
          ok: (state.tools || getUnlockedTools(state.level)).includes(req.requiredTool),
          reason: `Needs ${TOOLS[req.requiredTool] ? TOOLS[req.requiredTool].name : req.requiredTool}.`,
        };
      if (!toolCheck.ok) return toolCheck;
    }

    if (req.requiredFertilizer) {
      const fertCount = (state.fertilizers && state.fertilizers[req.requiredFertilizer]) || 0;
      if (fertCount <= 0 && !opts.allowWithoutFertilizer) {
        const fertMeta = FERTILIZERS[req.requiredFertilizer];
        return { ok: false, reason: `Needs ${fertMeta ? fertMeta.name : req.requiredFertilizer}.` };
      }
    }

    return { ok: true, reason: '' };
  }

  function canHarvestCrop(cropKey, state) {
    if (!getUnlockedCrops(state.level).includes(cropKey)) {
      return { ok: false, reason: 'Unlock this crop by leveling up.' };
    }
    const requirement = CROP_REQUIREMENTS[cropKey] || {};
    if (!requirement.requiredHarvestTool) return { ok: true, reason: '' };
    const requiredTool = TOOLS[requirement.requiredHarvestTool];
    const active = state.toolInventory && state.toolInventory.harvesting;
    const equipped = active && TOOLS[active.id];
    if (!requiredTool || !equipped || active.durability <= 0 || equipped.tier < requiredTool.tier) {
      return { ok: false, reason: `Needs ${requiredTool ? requiredTool.name : requirement.requiredHarvestTool}. Find a Tool Shed for a usable tool.` };
    }
    return { ok: true, reason: '' };
  }

  global.WayfarerProgression = {
    TOOLS,
    FERTILIZERS,
    LEVEL_CONFIG,
    CROP_REQUIREMENTS,
    ORCHARD_CROPS,
    getLevelConfig,
    getXpNeededForLevel,
    getWaterCapacity,
    getUnlockedCrops,
    pickSeedDrop,
    getUnlockedTools,
    getUnlockedFertilizers,
    canPlantCrop,
    canHarvestCrop,
  };
})(typeof window !== 'undefined' ? window : this);
