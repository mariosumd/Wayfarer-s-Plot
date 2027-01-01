'use strict';

const { expect, test } = require('@playwright/test');

test('opens the farm and plants the seed selected above the plots', async ({ page }) => {
  await page.goto('/wayfarer_s_plot.html');

  const seedButtons = page.locator('#seed-bar [data-seed]');
  await expect(seedButtons).toHaveCount(1);
  await expect(seedButtons.first()).toHaveAttribute('data-seed', 'sunflower');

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

test('shows the level 50 soil booster in the pouch', async ({ page }) => {
  await page.goto('/wayfarer_s_plot.html');
  await page.evaluate(() => {
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({ level: 50, xp: 0 }));
  });
  await page.reload();
  await expect(page.locator('#hdr-level')).toHaveText('Lv. 50');
  await page.locator('#nav-pouch').click();

  await expect(page.getByText('Evergreen Compost')).toBeVisible();
});
