import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Fake microphone: a long silent lead-in (the counter takes the first frames as
// the room, and the backing is rendered before the capture starts), then a
// steady 440 Hz tone that the player "plays".
const SAMPLE_RATE = 48_000;
const SILENCE_SEC = 8;
const TONE_SEC = 40;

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
  const path = join(mkdtempSync(join(tmpdir(), 'grajek-fake-mic-dograj-')), 'tone.wav');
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

declare global {
  interface Window {
    __audioContexts: AudioContext[];
  }
}

/** Records every AudioContext the page creates so the test can tell whether sound is really running. */
async function trackAudioContexts(page: Page) {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    window.__audioContexts = [];
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        window.__audioContexts.push(this);
      }
    };
  });
}

test('record to the backing, listen to the whole, keep the take across a reload, delete it, and see the minutes', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await trackAudioContexts(page);
  await page.goto('./');
  await page.getByRole('button', { name: /Dograj się/ }).click();
  await expect(page.getByRole('heading', { name: 'Dograj się' })).toBeVisible();
  await page.getByRole('button', { name: 'Gitara' }).click();
  await expect(page.getByText(/słuchawkach przewodowych/)).toBeVisible();

  // The tempo component offers the speaker and headphones, the speaker chosen, and shows no number.
  const tempoMeter = page.getByRole('region', { name: 'Twoje tempo' });
  await expect(tempoMeter.getByRole('radio')).toHaveCount(2);
  await expect(tempoMeter.getByRole('radio', { name: 'Głośnik' })).toHaveAttribute('aria-checked', 'true');

  await page.getByRole('button', { name: 'Nagrywaj' }).click();

  // The timer starts after the count-in and moves while recording.
  const timer = page.getByTestId('timer');
  await expect(timer).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole('button', { name: 'Szybciej' })).toBeDisabled();
  await expect(tempoMeter.getByRole('radio', { name: 'Słuchawki' })).toBeDisabled();
  await expect(page.getByTestId('live-tempo')).toHaveCount(0);
  await expect(timer).toContainText('0:10', { timeout: 30_000 });

  await page.getByRole('button', { name: 'Skończ' }).click();
  await expect(page.getByText('Nagranie zapisane na tym telefonie.')).toBeVisible({ timeout: 30_000 });

  // The whole (backing + the player's track) plays on a running context.
  await page.getByRole('button', { name: 'Odsłuchaj całość' }).click();
  await expect(page.getByRole('button', { name: 'Zatrzymaj' })).toBeVisible();
  await page.waitForFunction(
    () => window.__audioContexts.some((ctx) => ctx.state === 'running' && ctx.currentTime > 0.6),
    undefined,
    { timeout: 40_000 },
  );
  await page.getByRole('button', { name: 'Zatrzymaj' }).click();

  // The take survives a reload.
  await page.reload();
  await page.getByRole('button', { name: 'Gitara' }).click();
  const items = page.getByRole('listitem');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('Gitara');

  // Delete asks first.
  await items.first().getByRole('button', { name: 'Usuń' }).click();
  await items.first().getByRole('button', { name: 'Tak, usuń' }).click();
  await expect(page.getByText('Nie masz jeszcze nagrań.')).toBeVisible();

  // The practice log's card shows the minutes played during the take.
  await page.getByRole('button', { name: 'Wróć' }).click();
  await page.getByRole('link', { name: 'Dziennik ćwiczeń' }).click();
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  const card = page.getByRole('region', { name: 'Zagrane minuty' });
  await expect(card.getByTestId('this-week')).toHaveText('poniżej minuty');
});
