/**
 * Tool inventory, wear, breakage, and Tool Shed drops.
 */
(function (global) {
  'use strict';

  const MAX_DURABILITY = {
    wood_hoe: 20,
    iron_trowel: 30,
    copper_scythe: 30,
    steel_hoe: 35,
    silver_spade: 40,
    gold_tiller: 45,
    crystal_hoe: 50,
    star_sickle: 35,
    moon_scythe: 40,
    garden_axe: 45,
    steel_axe: 50,
    chainsaw: 55,
    electric_chainsaw: 60,
  };

  const PLANTING_WEAR = {
    sunflower: 1,
    moonberry: 3,
    lavender: 5,
    cloudberry: 7,
  };

  function getTool(id) {
    const progression = global.WayfarerProgression;
    return progression && progression.TOOLS[id];
  }

  function createTool(id) {
    return { id, durability: MAX_DURABILITY[id] };
  }

  function createInventory() {
    return {
      planting: createTool('wood_hoe'),
      harvesting: null,
      spares: [],
    };
  }

  function normalizeTool(tool, role) {
    if (!tool || typeof tool !== 'object') return null;
    const definition = getTool(tool.id);
    const durability = Math.floor(Number(tool.durability));
    if (!definition || definition.role !== role || !Number.isFinite(durability) || durability <= 0) return null;
    return { id: tool.id, durability: Math.min(durability, MAX_DURABILITY[tool.id]) };
  }

  function takeSpare(inventory, role, id) {
    const index = inventory.spares.findIndex((spare) => {
      const definition = getTool(spare.id);
      return definition && definition.role === role && (!id || spare.id === id);
    });
    return index < 0 ? null : inventory.spares.splice(index, 1)[0];
  }

  function getHighestUnlockedPlantingTool(level) {
    const progression = global.WayfarerProgression;
    const unlocked = progression ? progression.getUnlockedTools(level) : ['wood_hoe'];
    return unlocked
      .map((id) => getTool(id))
      .filter((tool) => tool && tool.role === 'planting')
      .sort((a, b) => b.tier - a.tier)[0];
  }

  function normalizeInventory(rawInventory, legacyToolIds, level) {
    if (rawInventory && typeof rawInventory === 'object' && !Array.isArray(rawInventory)) {
      const inventory = {
        planting: normalizeTool(rawInventory.planting, 'planting'),
        harvesting: normalizeTool(rawInventory.harvesting, 'harvesting'),
        spares: Array.isArray(rawInventory.spares)
          ? rawInventory.spares.map((tool) => normalizeTool(tool, getTool(tool && tool.id)?.role)).filter(Boolean)
          : [],
      };
      if (!inventory.planting) inventory.planting = takeSpare(inventory, 'planting');
      if (!inventory.harvesting) inventory.harvesting = takeSpare(inventory, 'harvesting');
      return inventory;
    }

    const progression = global.WayfarerProgression;
    const unlocked = progression ? progression.getUnlockedTools(level) : ['wood_hoe'];
    const knownTools = new Set([...(Array.isArray(legacyToolIds) ? legacyToolIds : []), ...unlocked]);
    const plantingTool = Array.from(knownTools)
      .map((id) => getTool(id))
      .filter((tool) => tool && tool.role === 'planting')
      .sort((a, b) => b.tier - a.tier)[0];
    const harvestingTool = Array.from(knownTools)
      .map((id) => getTool(id))
      .find((tool) => tool && tool.role === 'harvesting');

    return {
      planting: plantingTool ? createTool(plantingTool.id) : null,
      harvesting: harvestingTool ? createTool(harvestingTool.id) : null,
      spares: [],
    };
  }

  function unlockTool(inventory, id) {
    const definition = getTool(id);
    if (!definition) return false;

    const slot = definition.role === 'planting' ? 'planting' : 'harvesting';
    const current = inventory[slot];
    if (current) {
      const currentDefinition = getTool(current.id);
      if (current.id === id || currentDefinition.tier >= definition.tier) return false;
    }

    if (definition.role === 'planting') {
      inventory.spares = inventory.spares.filter((spare) => {
        const spareDefinition = getTool(spare.id);
        return !spareDefinition || spareDefinition.role !== 'planting';
      });
    }
    inventory[slot] = createTool(id);
    return true;
  }

  function canPlantCrop(inventory, requiredToolId) {
    const active = inventory && inventory.planting;
    if (!active) {
      return { ok: false, reason: 'Your planting tool is broken. Find a Tool Shed for a replacement.' };
    }

    const activeDefinition = getTool(active.id);
    const requiredDefinition = getTool(requiredToolId);
    if (!activeDefinition || !requiredDefinition || active.durability <= 0) {
      return { ok: false, reason: 'Your planting tool is broken. Find a Tool Shed for a replacement.' };
    }
    if (activeDefinition.tier < requiredDefinition.tier) {
      return { ok: false, reason: `Needs ${requiredDefinition.name}.` };
    }
    return { ok: true, reason: '' };
  }

  function spendDurability(inventory, slot, amount) {
    const active = inventory && inventory[slot];
    if (!active) {
      return { ok: false, reason: 'No usable tool is equipped.', broken: false };
    }

    active.durability = Math.max(0, active.durability - amount);
    if (active.durability > 0) return { ok: true, broken: false, toolId: active.id };

    const brokenToolId = active.id;
    const role = slot === 'planting' ? 'planting' : 'harvesting';
    inventory[slot] = takeSpare(inventory, role, brokenToolId);
    return {
      ok: true,
      broken: true,
      brokenToolId,
      replacementToolId: inventory[slot] && inventory[slot].id,
    };
  }

  function useForPlanting(inventory, cropId) {
    return spendDurability(inventory, 'planting', PLANTING_WEAR[cropId] || 1);
  }

  function useForHarvest(inventory) {
    const active = inventory && inventory.harvesting;
    if (!active) return { bonus: 0, broken: false };
    const definition = getTool(active.id);
    if (!definition || active.durability <= 0) return { bonus: 0, broken: false };
    const result = spendDurability(inventory, 'harvesting', 1);
    return { ...result, bonus: definition.coinBonus || 0 };
  }

  function addDrop(inventory, id) {
    const definition = getTool(id);
    if (!definition) return null;
    const slot = definition.role === 'planting' ? 'planting' : 'harvesting';
    const current = inventory[slot];
    if (!current) {
      inventory[slot] = createTool(id);
      return { id, kind: 'equipped' };
    }

    if (current.id === id) {
      inventory.spares.push(createTool(id));
      return { id, kind: 'spare' };
    }

    if (getTool(current.id).tier < definition.tier) {
      unlockTool(inventory, id);
      return { id, kind: 'equipped' };
    }

    inventory.spares.push(createTool(id));
    return { id, kind: 'spare' };
  }

  function findTool(inventory, level, random) {
    const progression = global.WayfarerProgression;
    const unlocked = progression ? progression.getUnlockedTools(level) : ['wood_hoe'];
    const plantingTool = getHighestUnlockedPlantingTool(level);
    if (!inventory.planting && plantingTool) {
      return addDrop(inventory, plantingTool.id);
    }

    const candidates = unlocked.filter((id) => {
      const definition = getTool(id);
      if (!definition) return false;
      return definition.role === 'harvesting' || (plantingTool && id === plantingTool.id);
    });
    if (candidates.length === 0) return null;
    const choose = typeof random === 'function' ? random : Math.random;
    const id = candidates[Math.floor(choose() * candidates.length)];
    return addDrop(inventory, id);
  }

  function getDisplayRows(inventory, level) {
    const rows = [];
    const addRow = (label, tool) => {
      const definition = tool && getTool(tool.id);
      rows.push({
        label,
        name: definition ? definition.name : 'No usable tool',
        emoji: definition ? definition.emoji : '⚠️',
        durability: tool && tool.durability,
        maxDurability: tool && MAX_DURABILITY[tool.id],
        status: tool ? '' : 'Find a Tool Shed for a replacement.',
      });
    };

    addRow('Planting', inventory.planting);
    const progression = global.WayfarerProgression;
    const scytheUnlocked = progression && progression.getUnlockedTools(level).includes('copper_scythe');
    if (inventory.harvesting || scytheUnlocked) addRow('Harvesting', inventory.harvesting);
    inventory.spares.forEach((spare) => addRow('Spare', spare));
    return rows;
  }

  global.WayfarerTools = {
    MAX_DURABILITY,
    PLANTING_WEAR,
    createInventory,
    normalizeInventory,
    unlockTool,
    canPlantCrop,
    useForPlanting,
    useForHarvest,
    findTool,
    getDisplayRows,
  };
})(typeof window !== 'undefined' ? window : this);
