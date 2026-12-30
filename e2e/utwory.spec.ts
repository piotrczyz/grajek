import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// A piece from a photo on a narrow phone. The server is replaced by its real
// answer for a real page (services/nuty), so the whole way in the app is checked.
test.use({ viewport: { width: 360, height: 760 }, serviceWorkers: 'block' });

const musicxml = readFileSync(new URL('./fixtures/etiuda.musicxml', import.meta.url), 'utf8');
const photo = { name: 'nuty.jpg', mimeType: 'image/jpeg', buffer: readFileSync(new URL('./fixtures/nuty.jpg', import.meta.url)) };

test('a photographed piece is read, corrected, saved and played along with', async ({ page }) => {
  const calls: string[] = [];
  await page.route('**/api/nuty/*', async (route) => {
    const method = route.request().method();
    calls.push(method);
    if (method === 'PUT') {
      expect(route.request().headers()['content-type']).toBe('image/jpeg');
      await route.fulfill({ status: 202, json: { status: 'pending' } });
    } else if (method === 'GET') {
      await route.fulfill({ json: { status: 'done', musicxml } });
    } else {
      await route.fulfill({ status: 204 });
    }
  });

  // Nothing leads here yet: the screen opens only by its link.
  await page.goto('./#utwory');
  await expect(page.getByRole('heading', { name: 'Moje utwory' })).toBeVisible();
  await page.getByLabel('Wybierz z galerii').setInputFiles(photo);
  await expect(page.getByText('Czytam nuty…')).toBeVisible();

  await expect(page.getByRole('heading', { name: 'Sprawdź nuty' })).toBeVisible();
  await expect(page.getByLabel('Nazwa')).toHaveValue('Etiuda 2');
  await expect.poll(() => calls).toEqual(['PUT', 'GET', 'DELETE']);

  // Correcting one note: longer makes the bar too long, undo brings it back.
  await page.locator('[data-place="1:0"]').click();
  const editor = page.getByRole('region', { name: 'Poprawianie nuty' });
  await expect(editor.getByText('Takt 2, znak 1')).toBeVisible();
  await editor.getByRole('radio', { name: 'Cała', exact: true }).click();
  await expect(page.getByText('Takt 2 ma złą długość. Porównaj go z kartką.')).toBeVisible();
  await page.getByRole('button', { name: 'Cofnij' }).click();
  await expect(page.getByText(/złą długość/)).toHaveCount(0);
  const name = editor.locator('strong');
  const before = await name.textContent();
  await editor.getByRole('button', { name: 'Wyżej' }).click();
  await expect(name).not.toHaveText(before ?? '');

  await page.getByLabel('Nazwa').fill('Moja etiuda');
  await page.getByLabel('Na jaki instrument').selectOption('Trąbka');
  expect(await page.evaluate(() => document.querySelector('.poster-app')!.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Zapisz utwór' }).click();

  // Playing along: the count, then the sounding note marked on the page.
  await expect(page.getByRole('heading', { name: 'Moja etiuda' })).toBeVisible();
  for (let i = 0; i < 12; i += 1) await page.getByRole('button', { name: 'Szybciej' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Odliczanie')).toBeVisible();
  await expect(page.locator('.score-sounding')).toHaveCount(1);
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.locator('.score-sounding')).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: /Moja etiuda/ }).click();
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  await page.getByRole('button', { name: 'Usuń utwór' }).click();
  await page.getByRole('button', { name: 'Tak, usuń' }).click();
  await expect(page.getByRole('button', { name: /Moja etiuda/ })).toHaveCount(0);
});

test('a photo that cannot be read says why and can be sent again', async ({ page }) => {
  let status = 503;
  await page.route('**/api/nuty/*', (route) =>
    route.request().method() === 'PUT' ? route.fulfill({ status, json: {} }) : route.fulfill({ json: { status: 'failed', reason: 'no-notes' } }),
  );
  await page.goto('./#utwory');
  await page.getByLabel('Zrób zdjęcie nut').setInputFiles(photo);
  await expect(page.getByRole('alert')).toContainText('Odczyt nut jeszcze nie działa');
  status = 202;
  await page.getByRole('button', { name: 'Wyślij jeszcze raz' }).click();
  await expect(page.getByRole('alert')).toContainText('Nie widzę tu nut');
});
