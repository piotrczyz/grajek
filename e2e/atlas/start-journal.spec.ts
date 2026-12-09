import { expect, test, type Page } from '@playwright/test';
import { setDesign } from '../support/design.ts';

// Atlas look of start, journal and weekly report at phone width: the same flow the poster specs walk
// (create the profile, log a practice, set the weekly goal, open the report, come back).
test.use({ viewport: { width: 390, height: 844 } });

// 2026-10-14 is a Wednesday.
const WEDNESDAY = new Date(2026, 9, 14, 10, 0);

async function expectAtlas(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-design', 'atlas');
  await expect(page.locator('.atlas-frame')).toHaveCount(1);
  await expect(page.locator('.poster-app')).toHaveCount(0);
}

test('start, profile, log, goal and report in the atlas look', async ({ page }) => {
  await page.clock.setFixedTime(WEDNESDAY);
  await setDesign(page, 'atlas');
  await page.goto('./');
  await expectAtlas(page);

  await expect(page.getByRole('heading', { level: 1, name: 'Jak dziś gramy?' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Dograj się/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Razem/ })).toBeVisible();

  await page.getByRole('link', { name: 'Dziennik ćwiczeń' }).click();
  await expect(page).toHaveURL(/#dziennik$/);
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dziennik' })).toBeVisible();
  await expectAtlas(page);

  // Weekly goal: choose 4 days.
  await expect(page.getByRole('radio', { name: /^3 dni/ })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: /^4 dni/ }).click();
  await page.getByRole('button', { name: 'Ustaw cel' }).click();
  const goal = page.getByRole('region', { name: 'Cel tygodnia' }).getByRole('status');
  await expect(goal).toContainText('0 z 4 dni');

  // Log a practice.
  await page.getByRole('button', { name: 'Zagrałem!' }).click();
  await page.getByRole('radio', { name: '60 min' }).click();
  await page.getByRole('button', { name: 'Zapisz', exact: true }).click();
  await expect(page.getByText('Super! Zapisane.')).toBeVisible();
  await expect(goal).toContainText('1 z 4 dni');
  await expect(page.getByRole('list', { name: 'Ten tydzień' }).locator('[data-played="true"]')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Zagrane minuty' }).getByTestId('this-week')).toBeVisible();

  // The cards behind a toggle open in the atlas look.
  await page.getByRole('button', { name: 'Mój miesiąc' }).click();
  await expect(page.getByRole('list', { name: 'Ten miesiąc' })).toBeVisible();
  await page.getByRole('button', { name: 'Moje instrumenty' }).click();
  await expect(page.getByRole('list', { name: 'Moje instrumenty' })).toContainText('Gitara');

  // Report and back.
  await page.getByRole('button', { name: 'Strona główna' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Jak dziś gramy?' })).toBeVisible();
  await page.getByRole('link', { name: 'Raport tygodnia' }).click();
  await expect(page.getByRole('region', { name: 'Raport tygodnia' })).toBeVisible();
  await expectAtlas(page);
  await page.getByRole('link', { name: 'Strona główna' }).click();
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeEnabled();
});

test('switching to the atlas look keeps the open log panel and the chosen minutes', async ({ page }) => {
  await page.goto('./#dziennik');
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await page.getByRole('button', { name: 'Zagrałem!' }).click();
  await page.getByRole('radio', { name: '60 min' }).click();
  await page.getByRole('radio', { name: 'Atlas' }).click();
  await expectAtlas(page);
  await expect(page.getByRole('radio', { name: '60 min' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: 'Zapisz', exact: true })).toBeVisible();
});
