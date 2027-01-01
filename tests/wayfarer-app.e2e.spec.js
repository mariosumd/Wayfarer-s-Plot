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
  await expect(page.locator('#nodes-list [data-collect]')).toHaveCount(5);

  const beforeCompass = await page.evaluate(() => window.__radarDrawLines);
  await page.evaluate(() => {
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', {
      alpha: 270,
      absolute: true,
    }));
  });
  await expect.poll(() => page.evaluate(() => window.__radarDrawLines)).toBeGreaterThan(beforeCompass);
});

test('shows the level 50 soil booster in the pouch', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('wayfarers_plot_save_v2', JSON.stringify({ level: 50, xp: 0 }));
  });
  await page.goto('/wayfarer_s_plot.html');
  await page.locator('#nav-pouch').click();

  await expect(page.getByText('Evergreen Compost')).toBeVisible();
  await expect(page.locator('#hdr-level')).toHaveText('Lv. 50');
});
