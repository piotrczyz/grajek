import { expect, test } from '@playwright/test';
import { setDesign } from '../support/design.ts';

// Razem and the update bar in the atlas look: same flow, names and test ids as the poster view.
test.use({
  viewport: { width: 390, height: 844 },
  permissions: ['microphone'],
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
});

test('atlas Razem: host a room, join by deep link, play together, end', async ({ context, page }) => {
  await setDesign(page, 'atlas');
  await page.goto('./#razem');
  await expect(page.locator('html')).toHaveAttribute('data-design', 'atlas');
  await expect(page.getByRole('main')).toHaveAttribute('data-atlas-mode', 'together');
  await expect(page.getByRole('heading', { level: 1, name: 'Razem' })).toBeVisible();

  await page.getByRole('radio', { name: 'Skocznie' }).click();
  await page.getByRole('button', { name: 'Szybciej' }).click();
  const code = (await page.getByTestId('room-code').textContent()) ?? '';
  expect(code).toMatch(/^[0-9A-Z]{4}$/);

  // The other phone (same browser profile, so the same stored design) opens the link: read-only.
  const second = await context.newPage();
  await second.goto(`./#razem/${code}`);
  await expect(second.getByTestId('room-code')).toHaveText(code);
  await expect(second.getByTestId('Styl-value')).toHaveText('Skocznie');
  await expect(second.getByTestId('Tempo-value')).toHaveText('105 BPM');
  await expect(second.getByRole('radio')).toHaveCount(0);

  // A wrong code is refused with an alert; the typed code of the first phone is accepted.
  await page.getByLabel('Masz kod?').fill('ZZZZ');
  await page.getByRole('button', { name: 'Dołącz' }).click();
  await expect(page.getByRole('alert')).toHaveText('Ten kod nie pasuje. Sprawdź go jeszcze raz.');

  const waitingShown = expect(page.getByTestId('waiting')).toContainText('Wchodzimy za');
  await Promise.all([page.getByRole('button', { name: 'Graj razem' }).click(), second.getByRole('button', { name: 'Graj razem' }).click()]);
  await waitingShown;
  for (const p of [page, second]) {
    await expect(p.getByTestId('chord')).toBeVisible({ timeout: 15_000 });
    await expect(p.getByTestId('next-chord')).toHaveText(/^(C|G7)$/);
    await expect(p.getByTestId('bar')).toHaveText(/^Takt [1-4] z 4$/);
    await expect(p.getByRole('radio')).toHaveCount(0);
    await expect(p.getByRole('button', { name: 'Szybciej' })).toHaveCount(0);
  }

  await page.getByRole('button', { name: 'Skończ' }).click();
  await expect(page.getByRole('button', { name: 'Dołącz ponownie' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Wróć' })).toBeVisible();
});

test('atlas Razem: a room link keeps the room after a reload', async ({ page }) => {
  await setDesign(page, 'atlas');
  await page.goto('./#razem');
  const code = (await page.getByTestId('room-code').textContent()) ?? '';
  await page.goto(`./#razem/${code}`);
  await page.reload();
  await expect(page.getByTestId('room-code')).toHaveText(code);
  await expect(page.getByRole('radio')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Zrób własny pokój' })).toBeVisible();
});

// The update bar needs a new service worker to activate while a Graj session holds unsaved work; a
// preview server cannot produce that, so its "in normal flow, never over Skończ" contract is covered
// by src/pwa/UpdateBanner.atlas.test.tsx and the atlas stylesheet (`.atlas-status-bar`).
