import { test } from '@playwright/test';
import { atlasShot, shot } from './capture.ts';

const AREA = 'shell';

const ROUTES = [
  ['start', './'],
  ['graj', './#graj'],
  ['melodia', './#melodia'],
  ['dograj', './#dograj'],
  ['razem', './#razem'],
  ['dziennik', './#dziennik'],
  ['tydzien', './#tydzien'],
] as const;

for (const [name, hash] of ROUTES) {
  test(`shell frame of ${name}`, async ({ page }) => {
    await page.goto(hash);
    await page.locator('[data-mode]').waitFor();
    await page.waitForTimeout(300);
    await shot(page, AREA, name);
  });
}

test('atlas home', async ({ page }) => {
  await atlasShot(page, AREA, 'home');
});
