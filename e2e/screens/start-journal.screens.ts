import { test, type Page } from '@playwright/test';
import { setDesign } from '../support/design.ts';
import { atlasShot, shot } from './capture.ts';

// Screenshots of start, report and journal (profile creation, log, saved, cards) in both designs at
// phone width, plus the atlas references. Written outside the repo; compare by eye.
const AREA = 'start-journal';
test.use({ viewport: { width: 390, height: 844 } });

const WEDNESDAY = new Date(2026, 9, 14, 10, 0);

async function settle(page: Page) {
  await page.waitForTimeout(300);
}

async function createProfile(page: Page) {
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await page.getByRole('heading', { level: 1, name: 'Dziennik' }).waitFor();
}

for (const design of ['poster', 'atlas'] as const) {
  test(`start, report and profile creation in ${design}`, async ({ page }) => {
    await page.clock.setFixedTime(WEDNESDAY);
    await setDesign(page, design);
    await page.goto('./');
    await page.getByRole('main').waitFor();
    await settle(page);
    await shot(page, AREA, 'home', design);

    await page.getByRole('link', { name: 'Raport tygodnia' }).click();
    await page.getByRole('link', { name: 'Strona główna' }).waitFor();
    await settle(page);
    await shot(page, AREA, 'week', design);

    await page.goto('./#dziennik');
    await page.getByLabel('Jak masz na imię? Może być pseudonim.').waitFor();
    await settle(page);
    await shot(page, AREA, 'profile', design);
  });

  test(`journal, log and cards in ${design}`, async ({ page }) => {
    await page.clock.setFixedTime(WEDNESDAY);
    await page.goto('./#dziennik');
    await createProfile(page);
    await setDesign(page, design);
    await page.goto('./#dziennik');
    await page.getByRole('heading', { level: 1, name: 'Dziennik' }).waitFor();
    await settle(page);
    await shot(page, AREA, 'journal', design);

    await page.getByRole('button', { name: 'Zagrałem!' }).click();
    await settle(page);
    await shot(page, AREA, 'log', design);
    await page.getByRole('button', { name: 'Dodaj więcej' }).click();
    await settle(page);
    await shot(page, AREA, 'log-more', design);
    await page.getByRole('button', { name: 'Zapisz', exact: true }).click();
    await page.getByText('Super! Zapisane.').waitFor();
    await settle(page);
    await shot(page, AREA, 'logged', design);

    await page.getByRole('button', { name: 'Mój miesiąc' }).click();
    await page.getByRole('list', { name: 'Ten miesiąc' }).waitFor();
    await page.getByRole('button', { name: 'Moje instrumenty' }).click();
    await page.getByRole('list', { name: 'Moje instrumenty' }).waitFor();
    await settle(page);
    await shot(page, AREA, 'cards', design);

    await page.getByRole('button', { name: 'Dodaj instrument' }).click();
    await settle(page);
    await shot(page, AREA, 'add-instrument', design);
  });
}

test('atlas references', async ({ page }) => {
  for (const id of ['home', 'week', 'profile', 'journal', 'log', 'logged', 'month', 'goal', 'practiceTime', 'notify', 'instruments', 'micMinutes', 'badges', 'progress']) {
    await atlasShot(page, AREA, id);
  }
});
