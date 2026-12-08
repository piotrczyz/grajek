import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

// Chromium's default fake microphone is a short beep once a second, which is
// not a played instrument. Feed it a WAV instead: one second of silence (the
// counter takes the first frames as the room), then a steady 440 Hz tone.
const SAMPLE_RATE = 48_000;
const SILENCE_SEC = 1;
const TONE_SEC = 30;

function toneWav(): string {
  const samples = SAMPLE_RATE * (SILENCE_SEC + TONE_SEC);
  const data = Buffer.alloc(samples * 2);
  for (let i = SAMPLE_RATE * SILENCE_SEC; i < samples; i += 1) {
    const value = Math.sin((2 * Math.PI * 440 * i) / SAMPLE_RATE) * 0.3 * 32767;
    data.writeInt16LE(Math.round(value), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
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
  permissions: ['microphone'],
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${toneWav()}`,
    ],
  },
});

test('a played session is counted, saved, survives a reload and shows offline', async ({
  page,
  context,
}) => {
  await page.goto('./#dziennik');
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();

  const card = page.getByRole('region', { name: 'Zagrane minuty' });
  await expect(card.getByTestId('this-week')).toHaveText('0 minut');

  await card.getByRole('button', { name: 'Zacznij grać' }).click();
  await expect(card.getByText('Słyszę, że grasz')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await card.getByRole('button', { name: 'Skończ' }).click();

  // The fake tone is not an instrument and the session is short: only that
  // some played time was heard and kept, not an exact value.
  await expect(card.getByText(/^Zapisane\. Zagrane: /)).toBeVisible();
  await expect(card.getByTestId('this-week')).toHaveText('poniżej minuty');

  await page.reload();
  await expect(card.getByTestId('this-week')).toHaveText('poniżej minuty');

  // Wait until the service worker controls the page, then go offline.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => navigator.serviceWorker.controller !== null))) {
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  }
  await context.setOffline(true);
  await page.reload();
  await expect(card.getByTestId('this-week')).toHaveText('poniżej minuty');
  await expect(card.getByRole('button', { name: 'Zacznij grać' })).toBeVisible();
});
