import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { setDesign } from '../support/design.ts';

// Dograj się in the atlas design: the same flows as dograj.spec.ts and dograj-track.spec.ts, entered
// through the URL hash so the spec does not depend on the atlas start screen.
function wavBytes(sampleRate: number, silenceSec: number, toneSec: number, hz: number): Buffer {
  const samples = sampleRate * (silenceSec + toneSec);
  const data = Buffer.alloc(samples * 2);
  for (let i = sampleRate * silenceSec; i < samples; i += 1) {
    const value = Math.sin((2 * Math.PI * hz * i) / sampleRate) * 0.3 * 32767;
    data.writeInt16LE(Math.round(value), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function micWav(): string {
  const path = join(mkdtempSync(join(tmpdir(), 'grajek-fake-mic-atlas-dograj-')), 'tone.wav');
  writeFileSync(path, wavBytes(48_000, 8, 40, 440));
  return path;
}

const FRIEND_TRACK = wavBytes(44_100, 0, 20, 330);

test.use({
  permissions: ['microphone'],
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${micWav()}`,
    ],
  },
});

declare global {
  interface Window {
    __audioContexts: AudioContext[];
  }
}

async function openDograj(page: Page) {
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
  await setDesign(page, 'atlas');
  await page.goto('./#dograj');
  await expect(page.getByRole('heading', { level: 1, name: 'Dograj się' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-design', 'atlas');
}

test('atlas: record to the backing, listen to the whole, keep the take across a reload and delete it', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openDograj(page);
  await page.getByRole('button', { name: 'Gitara' }).click();
  await expect(page.getByText(/słuchawkach przewodowych/)).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Do czego nagrywasz?' })).toBeVisible();

  await page.getByRole('button', { name: 'Nagrywaj' }).click();
  const timer = page.getByTestId('timer');
  await expect(timer).toBeVisible({ timeout: 40_000 });
  await expect(timer).toContainText('0:05', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Skończ' }).click();
  await expect(page.getByText('Nagranie zapisane na tym telefonie.')).toBeVisible({ timeout: 30_000 });

  await page.getByRole('button', { name: 'Odsłuchaj całość' }).click();
  await expect(page.getByRole('button', { name: 'Zatrzymaj' })).toBeVisible();
  await page.waitForFunction(
    () => window.__audioContexts.some((ctx) => ctx.state === 'running' && ctx.currentTime > 0.6),
    undefined,
    { timeout: 40_000 },
  );
  await page.getByRole('button', { name: 'Zatrzymaj' }).click();

  await page.reload();
  await page.getByRole('button', { name: 'Gitara' }).click();
  const items = page.getByRole('listitem');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('Gitara');

  await items.first().getByRole('button', { name: 'Usuń' }).click();
  await items.first().getByRole('button', { name: 'Tak, usuń' }).click();
  await expect(page.getByText('Nie masz jeszcze nagrań.')).toBeVisible();
});

test('atlas: load a recording, refuse a broken file, select it and delete it', async ({ page }) => {
  test.setTimeout(60_000);
  await openDograj(page);
  await page.getByRole('button', { name: 'Gitara' }).click();
  await page.getByRole('radio', { name: 'Do nagrania' }).click();
  await expect(page.getByText(/Nie masz jeszcze wczytanych nagrań/)).toBeVisible();

  const input = page.getByTestId('track-file');
  await input.setInputFiles({ name: 'broken.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('not audio') });
  await expect(page.getByRole('alert')).toContainText('Nie umiem odczytać tego pliku');

  await input.setInputFiles({ name: 'Sto lat.wav', mimeType: 'audio/wav', buffer: FRIEND_TRACK });
  const trackRadio = page.getByRole('radio', { name: /Sto lat/ });
  await expect(trackRadio).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('heading', { name: 'Dograj się: Sto lat' })).toBeVisible();

  await page.getByRole('button', { name: 'Usuń nagranie Sto lat' }).click();
  await page.getByRole('group', { name: 'Usuń nagranie Sto lat' }).getByRole('button', { name: 'Tak, usuń' }).click();
  await expect(page.getByRole('radio', { name: /Sto lat/ })).toHaveCount(0);
});
