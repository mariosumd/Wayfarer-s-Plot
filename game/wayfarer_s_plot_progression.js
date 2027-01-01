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
  };

  const FERTILIZERS = {
    compost: {
      id: 'compost',
      name: 'Compost',
      emoji: '🍂',
      growMultiplier: 0.75,
      valueMultiplier: 1.15,
      desc: 'Trims growth time by 25% and boosts value.',
    },
  };

  /**
   * Levels 1–6 progression table.
   * `season` is future-proofed ('any' for now; later 'spring'|'summer'|'autumn'|'winter').
   */
  const LEVEL_CONFIG = {
    1: {
      xpToNext: 60,
      levelUpCoins: 20,
      unlocksCrops: ['sunwheat'],
      unlocksTools: ['wood_hoe'],
      unlocksFertilizers: [],
      note: 'Start with Sunwheat & Wood Hoe.',
    },
    2: {
      xpToNext: 100,
      levelUpCoins: 25,
      unlocksCrops: ['moonberry'],
      unlocksTools: [],
      unlocksFertilizers: [],
      note: 'Moonberry unlocked (needs Wood Hoe).',
    },
    3: {
      xpToNext: 140,
      levelUpCoins: 35,
      unlocksCrops: [],
      unlocksTools: ['iron_trowel'],
      unlocksFertilizers: [],
      note: 'Iron Trowel replaces Wood Hoe for every crop.',
    },
    4: {
      xpToNext: 180,
      levelUpCoins: 45,
      unlocksCrops: ['lavender'],
      unlocksTools: [],
      unlocksFertilizers: [],
      note: 'Lavender unlocked (requires Iron Trowel).',
    },
    5: {
      xpToNext: 220,
      levelUpCoins: 60,
      unlocksCrops: [],
      unlocksTools: ['copper_scythe'],
      unlocksFertilizers: ['compost'],
      note: 'Compost & Copper Scythe unlocked.',
    },
    6: {
      xpToNext: 280,
      levelUpCoins: 80,
      unlocksCrops: ['cloudberry'],
      unlocksTools: [],
      unlocksFertilizers: [],
      note: 'Cloudberry unlocked (requires Iron Trowel + Compost).',
    },
  };
  const MAX_CONFIGURED_LEVEL = 6;

  /**
   * Crop requirements & future season metadata.
   * Set `enforceSeasons: true` in the future to gate pumpkin/watermelon by calendar season.
   */
  const CROP_REQUIREMENTS = {
    sunwheat:   { requiredTool: 'wood_hoe',    requiredFertilizer: null,      season: 'any', futureExample: 'spring/summer' },
    moonberry:  { requiredTool: 'wood_hoe',    requiredFertilizer: null,      season: 'any', futureExample: 'summer' },
    lavender:   { requiredTool: 'iron_trowel', requiredFertilizer: null,      season: 'any', futureExample: 'spring' },
    cloudberry: { requiredTool: 'iron_trowel', requiredFertilizer: 'compost', season: 'any', futureExample: 'autumn' },
  };

  function getLevelConfig(level) {
    const numericLevel = Number(level);
    const normalizedLevel = Number.isFinite(numericLevel) ? Math.floor(numericLevel) : 1;
    if (normalizedLevel > MAX_CONFIGURED_LEVEL) {
      return {
        ...LEVEL_CONFIG[MAX_CONFIGURED_LEVEL],
        unlocksCrops: [],
        unlocksTools: [],
        unlocksFertilizers: [],
        note: 'Keep earning XP for coin rewards; no new unlocks are configured beyond Level 6 yet.',
      };
    }
    return LEVEL_CONFIG[Math.max(1, normalizedLevel)];
  }

  function getXpNeededForLevel(level) {
    return getLevelConfig(level).xpToNext;
  }

  function getUnlockedCrops(level) {
    const set = new Set();
    const maxLvl = Math.max(1, Number(level) || 1);
    for (let l = 1; l <= Math.min(maxLvl, MAX_CONFIGURED_LEVEL); l++) {
      (LEVEL_CONFIG[l].unlocksCrops || []).forEach((c) => set.add(c));
    }
    return Array.from(set);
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

  global.WayfarerProgression = {
    TOOLS,
    FERTILIZERS,
    LEVEL_CONFIG,
    CROP_REQUIREMENTS,
    getLevelConfig,
    getXpNeededForLevel,
    getUnlockedCrops,
    getUnlockedTools,
    getUnlockedFertilizers,
    canPlantCrop,
  };
})(typeof window !== 'undefined' ? window : this);