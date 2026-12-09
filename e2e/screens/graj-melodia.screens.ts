import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type Page } from '@playwright/test';
import { setDesign } from '../support/design.ts';
import { atlasShot, shot } from './capture.ts';

// Screenshots of Graj, the snapshot and the melody check in both designs at phone width, plus the atlas
// references. Written outside the repo; compare by eye.
const AREA = 'graj-melodia';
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

async function settle(page: Page) {
  await page.waitForTimeout(400);
}

for (const design of ['poster', 'atlas'] as const) {
  test(`graj in ${design}`, async ({ page }) => {
    await setDesign(page, design);
    await page.goto('./#graj');
    await page.getByRole('heading', { name: 'Graj' }).waitFor();
    await settle(page);
    await shot(page, AREA, 'pick', design);

    await page.getByRole('button', { name: 'Trąbka', exact: true }).click();
    await page.getByTestId('chord').waitFor();
    await page.getByTestId('hint-tones').waitFor();
    await settle(page);
    await shot(page, AREA, 'play', design);

    await page.getByRole('button', { name: 'Zagraj odpowiedź' }).click();
    await page.getByTestId('answer-turn').waitFor();
    await settle(page);
    await shot(page, AREA, 'answer', design);
    await page.getByRole('button', { name: 'Koniec zabawy' }).click();

    await page.getByText('Słyszę, że grasz').waitFor({ timeout: 15_000 });
    await page.waitForTimeout(2500);
    await page.getByRole('button', { name: 'Skończ' }).click();
    await page.getByRole('region', { name: 'Migawka' }).waitFor();
    await settle(page);
    await shot(page, AREA, 'snap', design);
  });

  test(`melody check in ${design}`, async ({ page }) => {
    await setDesign(page, design);
    await page.goto('./#melodia');
    await page.getByRole('button', { name: /Flet/ }).click();
    await page.getByRole('region', { name: 'Nuty' }).locator('svg').waitFor();
    await settle(page);
    await shot(page, AREA, 'melody', design);

    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByText('Przygotuj się…').waitFor();
    await shot(page, AREA, 'mcount', design);
    await page.getByRole('button', { name: 'Stop' }).waitFor();
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Stop' }).click();
    await page.getByRole('button', { name: 'Zagraj jeszcze raz' }).waitFor();
    await settle(page);
    await shot(page, AREA, 'mresult', design);
  });
}

test('atlas references', async ({ page }) => {
  for (const id of ['pick', 'play', 'mix', 'listen', 'answer', 'snap', 'melody', 'mcount', 'mplay', 'mresult']) {
    await atlasShot(page, AREA, id);
  }
});
