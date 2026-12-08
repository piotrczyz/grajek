import { expect, test } from '@playwright/test';

// "Sprawdź melodię" inside Graj on a 360 px phone. Chromium's fake microphone
// feeds a beep, so a short recording reaches the result view without a real
// instrument. Nothing may leave the device: the whole flow records every
// request to /api/ and expects none.
test.use({
  viewport: { width: 360, height: 800 },
  permissions: ['microphone'],
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
});

test('the melody check runs from Graj, shows a description and sends nothing', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url());
  });

  await page.goto('./');
  // The start screen is unchanged: three entries and the log link, no melody entry.
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeEnabled();
  await expect(page.getByRole('button', { name: /Dograj się/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /Razem/ })).toBeDisabled();
  await expect(page.getByRole('link', { name: 'Dziennik ćwiczeń' })).toBeVisible();
  await expect(page.getByRole('button', { name: /melodi/i })).toHaveCount(0);

  await page.getByRole('button', { name: /^Graj/ }).click();
  const entry = page.getByRole('button', { name: 'Sprawdź melodię' });
  await expect(entry).toBeVisible();
  await entry.click();
  await expect(page).toHaveURL(/#melodia$/);

  await expect(page.getByText('Na czym grasz?')).toBeVisible();
  await expect(page.getByRole('button', { name: /Perkusja/ })).toHaveCount(0);
  await page.getByRole('button', { name: /Flet/ }).click();

  await expect(page.getByRole('region', { name: 'Nuty' }).locator('svg')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Panie Janie' })).toBeVisible();

  await page.getByRole('button', { name: 'Start' }).click();
  const stop = page.getByRole('button', { name: 'Stop' });
  await expect(stop).toBeVisible();
  await page.waitForTimeout(1500);
  await stop.click();

  // Either a description in words or the plain "could not recognize" message.
  const summary = page.getByText(/^Zgodnie z nutami: \d+ z \d+\./);
  const notRecognized = page.getByText(/Nie udało się rozpoznać/);
  await expect(summary.or(notRecognized)).toBeVisible();
  await expect(page.getByText('%')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Zagraj jeszcze raz' })).toBeVisible();

  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page).toHaveURL(/#graj$/);
  await expect(page.getByRole('heading', { name: 'Graj' })).toBeVisible();

  expect(apiRequests).toEqual([]);
});
