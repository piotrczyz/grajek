import { test, type Page } from '@playwright/test';
import { setDesign } from '../support/design.ts';
import { atlasShot, shot } from './capture.ts';

// Razem and the update bar in both designs at phone width, plus the atlas references. Written
// outside the repo; compare by eye.
const AREA = 'together-app';
test.use({ viewport: { width: 390, height: 844 } });

const settle = (page: Page) => page.waitForTimeout(300);

for (const design of ['poster', 'atlas'] as const) {
  test(`together: intro, join error and joined room in ${design}`, async ({ page }) => {
    await setDesign(page, design);
    await page.goto('./#razem');
    await page.getByRole('heading', { name: 'Razem' }).waitFor();
    await settle(page);
    await shot(page, AREA, 'together', design);
    await page.getByLabel('Masz kod?').fill('ZZZZ');
    await page.getByRole('button', { name: 'Dołącz' }).click();
    await settle(page);
    await shot(page, AREA, 'join-error', design);
    const code = (await page.getByTestId('room-code').textContent()) ?? '';
    await page.goto(`./#razem/${code}`);
    await page.reload();
    await page.getByRole('button', { name: 'Zrób własny pokój' }).waitFor();
    await settle(page);
    await shot(page, AREA, 'joined', design);
  });

  test(`together: sync, ensemble and ended in ${design}`, async ({ page }) => {
    await setDesign(page, design);
    await page.goto('./#razem');
    await page.getByRole('button', { name: 'Graj razem' }).click();
    await page.getByTestId('waiting').waitFor();
    await shot(page, AREA, 'sync', design);
    await page.getByTestId('chord').waitFor({ timeout: 15_000 });
    await shot(page, AREA, 'ensemble', design);
    await page.getByRole('button', { name: 'Skończ' }).click();
    await settle(page);
    await shot(page, AREA, 'ended', design);
  });
}

for (const id of ['together', 'host', 'room', 'join', 'join~0', 'joined', 'sync', 'ensemble', 'ended', 'update', 'update~0']) {
  test(`atlas reference ${id}`, async ({ page }) => {
    await atlasShot(page, AREA, id);
  });
}
