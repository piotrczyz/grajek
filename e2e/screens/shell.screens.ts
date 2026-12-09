import { test } from '@playwright/test';
import { setDesign } from '../support/design.ts';
import { atlasShot, shot } from './capture.ts';

// Screenshots of the shell frame (start and journal) in both designs at phone width, plus the atlas
// references. Written outside the repo; compare by eye.
const AREA = 'shell';
test.use({ viewport: { width: 390, height: 844 } });

async function createProfile(page: import('@playwright/test').Page) {
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await page.getByRole('heading', { level: 1, name: 'Dziennik' }).waitFor();
}

for (const design of ['poster', 'atlas'] as const) {
  test(`start in ${design}`, async ({ page }) => {
    await setDesign(page, design);
    await page.goto('./');
    await page.getByRole('main').waitFor();
    await page.waitForTimeout(300);
    await shot(page, AREA, 'start', design);
  });

  test(`journal in ${design}`, async ({ page }) => {
    await page.goto('./#dziennik');
    await createProfile(page);
    await setDesign(page, design);
    await page.goto('./#dziennik');
    await page.getByRole('heading', { level: 1, name: 'Dziennik' }).waitFor();
    await page.getByRole('region', { name: 'Wygląd aplikacji' }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await shot(page, AREA, 'journal', design);
  });
}

test('atlas references', async ({ page }) => {
  await atlasShot(page, AREA, 'home');
  await atlasShot(page, AREA, 'profile');
});
