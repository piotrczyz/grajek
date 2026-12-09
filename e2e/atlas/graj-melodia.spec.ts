import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { setDesign } from '../support/design.ts';

// Graj, its snapshot and the melody check under the atlas design, at phone width. Entered by URL hash,
// so nothing depends on another area's atlas view.
const SAMPLE_RATE = 48_000;
const SILENCE_SEC = 1;
const TONE_SEC = 30;

/** One second of silence (the counter takes it as the room), then a steady 440 Hz tone. */
function toneWav(): string {
  const samples = SAMPLE_RATE * (SILENCE_SEC + TONE_SEC);
  const data = Buffer.alloc(samples * 2);
  for (let i = SAMPLE_RATE * SILENCE_SEC; i < samples; i += 1) {
    data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / SAMPLE_RATE) * 0.3 * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  const path = join(mkdtempSync(join(tmpdir(), 'grajek-fake-mic-')), 'tone.wav');
  writeFileSync(path, Buffer.concat([header, data]));
  return path;
}

test.use({
  viewport: { width: 390, height: 844 },
  permissions: ['microphone'],
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${toneWav()}`,
    ],
  },
});

test('atlas Graj: pick, play, change tempo and key, finish, snapshot', async ({ page }) => {
  await setDesign(page, 'atlas');
  await page.goto('./#graj');
  await expect(page.locator('html')).toHaveAttribute('data-design', 'atlas');
  await expect(page.getByRole('main')).toHaveClass(/atlas-frame/);
  await expect(page.getByRole('heading', { name: 'Graj' })).toBeVisible();
  await expect(page.getByText('Na czym grasz?')).toBeVisible();

  await page.getByRole('button', { name: 'Gitara', exact: true }).click();
  await expect(page.getByTestId('chord')).toHaveText('C');
  await expect(page.getByRole('radio', { name: 'Skocznie' })).toBeVisible();
  await page.getByRole('radio', { name: 'Skocznie' }).click();
  await expect(page.getByRole('radio', { name: 'Skocznie' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('Tempo-value')).toHaveText('100 BPM');
  await page.getByRole('button', { name: 'Szybciej' }).click();
  await expect(page.getByTestId('Tempo-value')).toHaveText('105 BPM');
  await page.getByRole('button', { name: 'Tonacja wyżej' }).click();
  await expect(page.getByTestId('Tonacja-value')).toHaveText('Des-dur');

  await page.getByRole('button', { name: 'Zagraj odpowiedź' }).click();
  await expect(page.getByTestId('answer-turn')).toBeVisible();
  await page.getByRole('button', { name: 'Koniec zabawy' }).click();
  await expect(page.getByTestId('answer-turn')).toHaveCount(0);

  await expect(page.getByText('Słyszę, że grasz')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Skończ' }).click();
  await expect(page.getByText(/^Zapisane\. Zagrane: /)).toBeVisible();
  const snapshot = page.getByRole('region', { name: 'Migawka' });
  await expect(snapshot).toBeVisible();
  await expect(snapshot.getByText('Zagrane', { exact: true })).toBeVisible();
  await expect(snapshot.getByText('Tempo', { exact: true })).toBeVisible();
  await expect(snapshot.getByText('Na następny raz')).toBeVisible();

  await page.getByRole('button', { name: 'Graj jeszcze raz' }).click();
  await expect(page.getByText('Na czym grasz?')).toBeVisible();
  await expect(page.getByRole('main')).toHaveClass(/atlas-frame/);
});

test('atlas melody check: pick, start, stop, back to Graj', async ({ page }) => {
  await setDesign(page, 'atlas');
  await page.goto('./#melodia');
  await expect(page.getByRole('main')).toHaveClass(/atlas-frame/);
  await expect(page.getByText('Na czym grasz?')).toBeVisible();
  await expect(page.getByRole('button', { name: /Perkusja/ })).toHaveCount(0);
  await page.getByRole('button', { name: /Flet/ }).click();

  await expect(page.getByRole('region', { name: 'Nuty' }).locator('svg')).toBeVisible();
  await page.getByRole('radio', { name: 'Panie Janie' }).click();
  await expect(page.getByRole('radio', { name: 'Panie Janie' })).toHaveAttribute('aria-checked', 'true');

  await page.getByRole('button', { name: 'Start' }).click();
  const stop = page.getByRole('button', { name: 'Stop' });
  await expect(stop).toBeVisible();
  await page.waitForTimeout(1500);
  await stop.click();
  await expect(page.getByRole('button', { name: 'Zagraj jeszcze raz' })).toBeVisible();

  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page).toHaveURL(/#graj$/);
  await expect(page.getByRole('heading', { name: 'Graj' })).toBeVisible();
});
