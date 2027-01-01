'use strict';

const { expect, test } = require('@playwright/test');

test('opens the farm and plants the seed selected above the plots', async ({ page }) => {
  await page.goto('/wayfarer_s_plot.html');

  const seedButtons = page.locator('#seed-bar [data-seed]');
  await expect(seedButtons).toHaveCount(1);
  await expect(seedButtons.first()).toHaveAttribute('data-seed', 'sunflower');
  await expect(page.locator('#farm-grid [data-plot]')).toHaveCount(9);
  await expect(page.locator('#farm-grid .farm-bed-empty')).toHaveCount(3);
  await expect(page.locator('#farm-grid [data-plot="3"]')).toContainText('40');

  await page.locator('#farm-grid [data-plot="0"]').click();
  await expect(page.locator('#active-seed-label')).toContainText('Sunflower');
  await expect(page.locator('#farm-grid [data-plot="0"]')).toContainText(/\d+s/);

  const savedFarm = await page.evaluate(() => JSON.parse(localStorage.getItem('wayfarers_plot_save_v2')));
  expect(savedFarm.seeds.sunflower).toBe(3);
  expect(savedFarm.plots[0].crop).toBe('sunflower');
});

test('shows the 250 meter radar and draws the compass direction arrow', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 40.4168, longitude: -3.7038 });
  await page.addInitScript(() => {
    window.__radarDrawLines = 0;
    if ('DeviceOrientationEvent' in window) {
      Object.defineProperty(DeviceOrientationEvent, 'requestPermission', {
        configurable: true,
        value: () => Promise.resolve('granted'),
      });
    }
    const originalLineTo = CanvasRenderingContext2D.prototype.lineTo;
    CanvasRenderingContext2D.prototype.lineTo = function (...args) {
      window.__radarDrawLines += 1;
      return originalLineTo.apply(this, args);
    };
  });
  await page.goto('/wayfarer_s_plot.html');
  await page.locator('#nav-explore').click();

  await expect(page.getByText('250m range')).toBeVisible();
  await expect(page.locator('#radar-canvas')).toBeVisible();
  await page.locator('#gps-enable-btn').click();
  await expect(page.locator('#gps-status-text')).toHaveText('Live GPS Connected');

  const firstSpotId = await page.locator('#nodes-list [data-collect]').first().getAttribute('data-collect');
  await context.setGeolocation({ latitude: 40.4268, longitude: -3.7038 });
  await expect.poll(() => page.locator('#nodes-list [data-collect]').first().getAttribute('data-collect'))
    .not.toBe(firstSpotId);
  await expect(page.locator('#nodes-list [data-collect]')).toHaveCount(15);

  const beforeCompass = await page.evaluate(() => window.__radarDrawLines);
  await page.evaluate(() => {
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', {
      alpha: 270,
      absolute: true,
    }));
  });
  await expect.poll(() => page.evaluate(() => window.__radarDrawLines)).toBeGreaterThan(beforeCompass);
});

test('shows a radar marker label and lets the player collect a spot within 50 meters', async ({ page }) => {
  await page.addInitScript(() => {
    const nodes = Array.from({ length: 15 }, (_, index) => {
      const angle = (index / 15) * Math.PI * 2;
      return {
        id: `radar-test-${index}`,
        type: index === 0 ? 'seeds' : ['water', 'tools', 'deed'][index % 3],
        x: index === 0 ? 40 : Math.cos(angle) * 180,
        y: index === 0 ? 0 : Math.sin(angle) * 180,
        collected: false,
      };
    });
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({
      level: 30,
      playerOffset: { x: 0, y: 0 },
      nodes,
    }));
  });
  await page.goto('/wayfarer_s_plot.html');
  await page.locator('#nav-explore').click();

  const marker = await page.locator('#radar-canvas').evaluate((canvas) => {
    const rect = canvas.getBoundingClientRect();
    const maxRadius = rect.width / 2 - 6;
    return { x: rect.width / 2 + (40 / 250) * maxRadius, y: rect.height / 2 };
  });
  await page.locator('#radar-canvas').click({ position: marker });
  await expect(page.locator('#radar-tooltip')).toContainText('Seed Cache');
  await expect(page.locator('#radar-tooltip-distance')).toHaveText('40m away');
  await page.locator('#radar-tooltip-collect').click();

  const savedFarm = await page.evaluate(() => JSON.parse(localStorage.getItem('wayfarers_plot_save_v2')));
  expect(savedFarm.stats.foraged).toBe(1);
});

test('replenishes the radar to 15 spots when fewer than 7 remain', async ({ page }) => {
  await page.addInitScript(() => {
    const nodes = Array.from({ length: 15 }, (_, index) => {
      const angle = (index / 15) * Math.PI * 2;
      const inReach = index < 9;
      const radius = inReach ? 40 : 180;
      return {
        id: `threshold-test-${index}`,
        type: ['seeds', 'water', 'tools', 'deed'][index % 4],
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        collected: false,
      };
    });
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({
      level: 30,
      playerOffset: { x: 0, y: 0 },
      nodes,
    }));
  });
  await page.goto('/wayfarer_s_plot.html');
  await page.locator('#nav-explore').click();

  for (let collected = 0; collected < 9; collected += 1) {
    await page.locator('#nodes-list [data-collect]:not(:disabled)').first().click();
  }

  await expect(page.locator('#nodes-list [data-collect]')).toHaveCount(15);
});

test('each Land Deed adds a coin-priced row of three plots', async ({ page }) => {
  await page.goto('/wayfarer_s_plot.html');
  await page.evaluate(() => {
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({ level: 1, coins: 1000, deeds: 2 }));
  });
  await page.reload();

  await page.locator('#farm-grid [data-plot="3"]').click();
  let savedFarm = await page.evaluate(() => JSON.parse(localStorage.getItem('wayfarers_plot_save_v2')));
  expect(savedFarm.coins).toBe(960);
  expect(savedFarm.deeds).toBe(2);

  await page.locator('#farm-expand-btn').click();
  savedFarm = await page.evaluate(() => JSON.parse(localStorage.getItem('wayfarers_plot_save_v2')));
  expect(savedFarm.plots).toHaveLength(12);
  expect(savedFarm.plots[9].unlocked).toBe(false);
  expect(savedFarm.deeds).toBe(1);
  expect(savedFarm.coins).toBe(960);

  await page.locator('#farm-grid [data-plot="9"]').click();
  await page.locator('#farm-grid [data-plot="10"]').click();
  savedFarm = await page.evaluate(() => JSON.parse(localStorage.getItem('wayfarers_plot_save_v2')));
  expect(savedFarm.plots[9].unlocked).toBe(true);
  expect(savedFarm.plots[10].unlocked).toBe(true);
  expect(savedFarm.plots[11].unlocked).toBe(false);
  expect(savedFarm.coins).toBe(555);

  await page.locator('#farm-expand-btn').click();
  savedFarm = await page.evaluate(() => JSON.parse(localStorage.getItem('wayfarers_plot_save_v2')));
  expect(savedFarm.plots).toHaveLength(15);
  expect(savedFarm.plots[12].unlocked).toBe(false);
  expect(savedFarm.deeds).toBe(0);
  expect(savedFarm.coins).toBe(555);
});

test('only collecting Spring Dew refills the watering can', async ({ page }) => {
  await page.addInitScript(() => {
    const nodes = Array.from({ length: 15 }, (_, index) => {
      const angle = (index / 15) * Math.PI * 2;
      return {
        id: `water-test-${index}`,
        type: index === 0 ? 'water' : 'tools',
        x: index === 0 ? 40 : Math.cos(angle) * 180,
        y: index === 0 ? 0 : Math.sin(angle) * 180,
        collected: false,
      };
    });
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({
      water: 1,
      maxWater: 10,
      playerOffset: { x: 0, y: 0 },
      nodes,
    }));
  });
  await page.goto('/wayfarer_s_plot.html');
  await expect(page.locator('#refill-water-btn')).toHaveCount(0);
  await expect(page.locator('#hdr-water')).toHaveText('1/10');
  await page.locator('#nav-explore').click();
  const marker = await page.locator('#radar-canvas').evaluate((canvas) => {
    const rect = canvas.getBoundingClientRect();
    const maxRadius = rect.width / 2 - 6;
    return { x: rect.width / 2 + (40 / 250) * maxRadius, y: rect.height / 2 };
  });
  await page.locator('#radar-canvas').click({ position: marker });
  await expect(page.locator('#radar-tooltip')).toContainText('Spring Dew');
  await page.locator('#radar-tooltip-collect').click();
  await expect(page.locator('#hdr-water')).toHaveText('10/10');
});

test('shows the level 50 soil booster in the pouch', async ({ page }) => {
  await page.goto('/wayfarer_s_plot.html');
  await page.evaluate(() => {
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({ level: 50, xp: 0 }));
  });
  await page.reload();
  await expect(page.locator('#hdr-level')).toHaveText('Lv. 50');
  await page.locator('#nav-pouch').click();

  await expect(page.getByText('Evergreen Compost')).toBeVisible();
  await expect(page.locator('#stat-can')).toHaveText('30 max');
});

test('gives a watering can capacity upgrade when reaching a multiple of five', async ({ page }) => {
  await page.goto('/wayfarer_s_plot.html');
  await page.evaluate(() => {
    const nodes = Array.from({ length: 15 }, (_, index) => {
      const angle = (index / 15) * Math.PI * 2;
      return {
        id: `level-up-test-${index}`,
        type: index === 0 ? 'seeds' : 'tools',
        x: index === 0 ? 40 : Math.cos(angle) * 180,
        y: index === 0 ? 0 : Math.sin(angle) * 180,
        collected: false,
      };
    });
    const xpToNext = window.WayfarerProgression.getXpNeededForLevel(4);
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({
      level: 4,
      xp: xpToNext - 18,
      nodes,
      playerOffset: { x: 0, y: 0 },
    }));
  });
  await page.reload();
  await page.locator('#nav-explore').click();
  const marker = await page.locator('#radar-canvas').evaluate((canvas) => {
    const rect = canvas.getBoundingClientRect();
    const maxRadius = rect.width / 2 - 6;
    return { x: rect.width / 2 + (40 / 250) * maxRadius, y: rect.height / 2 };
  });
  await page.locator('#radar-canvas').click({ position: marker });
  await page.locator('#radar-tooltip-collect').click();

  await expect(page.locator('#hdr-level')).toHaveText('Lv. 5');
  await expect(page.locator('#hdr-water')).toHaveText('8/12');
  await expect(page.locator('#level-up-unlocks')).toContainText('Watering Can capacity +2 (12 max)');
});

test('orchard trees need their harvesting tool and axes harvest them', async ({ page }) => {
  await page.goto('/wayfarer_s_plot.html');
  await page.evaluate(() => {
    const plots = Array.from({ length: 9 }, (_, id) => ({
      id,
      unlocked: id < 3,
      unlockCost: id < 3 ? 0 : 40 + (id - 3) * 25,
      crop: id === 0 ? 'apple_tree' : null,
      plantedAt: id === 0 ? 1 : null,
      watered: false,
    }));
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({
      level: 51,
      coins: 100,
      plots,
      toolInventory: {
        planting: { id: 'crystal_hoe', durability: 50 },
        harvesting: { id: 'moon_scythe', durability: 40 },
        spares: [],
      },
    }));
  });
  await page.reload();
  await page.locator('#farm-grid [data-plot="0"]').click();
  await expect(page.locator('#toast-container')).toContainText('Needs Garden Axe');

  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('wayfarers_plot_save_v2'));
    save.toolInventory.harvesting = { id: 'garden_axe', durability: 10 };
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify(save));
  });
  await page.reload();
  await page.locator('#farm-grid [data-plot="0"]').click();

  const savedFarm = await page.evaluate(() => JSON.parse(localStorage.getItem('wayfarers_plot_save_v2')));
  expect(savedFarm.stats.harvested).toBe(1);
  expect(savedFarm.coins).toBe(415);
  expect(savedFarm.toolInventory.harvesting.id).toBe('garden_axe');
  expect(savedFarm.toolInventory.harvesting.durability).toBe(9);
});

test('long toast messages stay centered and wrap inside a mobile screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/wayfarer_s_plot.html');
  await page.evaluate(() => {
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({ level: 1, deeds: 1 }));
  });
  await page.reload();
  await page.locator('#farm-expand-btn').click();

  const toast = page.locator('#toast-container .toast-message');
  await expect(toast).toContainText('A new row of 3 plots is ready');
  const bounds = await toast.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      center: rect.left + rect.width / 2,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    };
  });

  expect(bounds.left).toBeGreaterThanOrEqual(0);
  expect(bounds.right).toBeLessThanOrEqual(320);
  expect(Math.abs(bounds.center - 160)).toBeLessThan(2);
  expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth);
});

test('hides locked pouch items until the player owns them', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({
      level: 1,
      seeds: { sunflower: 4, strawberry: 2 },
      fertilizers: { moon_dust: 1 },
    }));
  });
  await page.goto('/wayfarer_s_plot.html');
  await page.locator('#nav-pouch').click();

  const seeds = page.locator('#pouch-seeds-list');
  await expect(seeds.getByText('Sunflower')).toBeVisible();
  await expect(seeds.getByText('Strawberry')).toBeVisible();
  await expect(seeds.getByText('Moonberry')).toHaveCount(0);

  const fertilizers = page.locator('#pouch-fertilizers-list');
  await expect(fertilizers.getByText('Moon Dust')).toBeVisible();
  await expect(fertilizers.getByText('Dew Drops')).toHaveCount(0);
});
