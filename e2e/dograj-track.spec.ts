import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Fake microphone: a silent lead-in, then a steady 440 Hz tone that the player "plays".
const MIC_RATE = 48_000;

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
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function micWav(): string {
  const path = join(mkdtempSync(join(tmpdir(), 'grajek-fake-mic-track-')), 'tone.wav');
  writeFileSync(path, wavBytes(MIC_RATE, 4, 40, 440));
  return path;
}

// The friend's track: about 20 s of a 330 Hz tone.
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

/** Records every AudioContext the page creates, and takes file sharing away so export downloads the file. */
async function prepareBrowser(page: Page) {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    window.__audioContexts = [];
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        window.__audioContexts.push(this);
      }
    };
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  });
}

const fileInput = (page: Page) => page.getByTestId('track-file');

test('load a friend\'s recording, record over it, listen, share the whole, and delete it', async ({ page }) => {
  test.setTimeout(150_000);
  await prepareBrowser(page);
  await page.goto('./');
  await page.getByRole('button', { name: /Dograj się/ }).click();
  await page.getByRole('button', { name: 'Gitara' }).click();
  await page.getByRole('radio', { name: 'Do nagrania' }).click();
  await expect(page.getByText(/Nie masz jeszcze wczytanych nagrań/)).toBeVisible();

  // A file that is not audio is refused with a plain message and not kept.
  await fileInput(page).setInputFiles({ name: 'broken.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('not audio') });
  await expect(page.getByRole('alert')).toContainText('Nie umiem odczytać tego pliku');
  await expect(page.getByText(/Nie masz jeszcze wczytanych nagrań/)).toBeVisible();

  // The friend's track is loaded, listed and selected.
  await fileInput(page).setInputFiles({ name: 'Sto lat.wav', mimeType: 'audio/wav', buffer: FRIEND_TRACK });
  const trackRadio = page.getByRole('radio', { name: /Sto lat/ });
  await expect(trackRadio).toBeVisible();
  await expect(trackRadio).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('heading', { name: 'Dograj się: Sto lat' })).toBeVisible();

  await page.getByRole('button', { name: 'Nagrywaj' }).click();
  const timer = page.getByTestId('timer');
  await expect(timer).toBeVisible({ timeout: 30_000 });
  await expect(timer).toContainText('0:06', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Skończ' }).click();
  await expect(page.getByText('Nagranie zapisane na tym telefonie.')).toBeVisible({ timeout: 30_000 });

  // The whole plays on a running context.
  await page.getByRole('button', { name: 'Odsłuchaj całość' }).click();
  await expect(page.getByRole('button', { name: 'Zatrzymaj' })).toBeVisible();
  await page.waitForFunction(
    () => window.__audioContexts.some((ctx) => ctx.state === 'running' && ctx.currentTime > 0.6),
    undefined,
    { timeout: 40_000 },
  );
  await page.getByRole('button', { name: 'Zatrzymaj' }).click();

  // The track and the take (with the track title) survive a reload.
  await page.reload();
  await page.getByRole('button', { name: 'Gitara' }).click();
  const items = page.getByRole('listitem');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('Sto lat');
  await expect(items.first()).toContainText('Gitara');
  await page.getByRole('radio', { name: 'Do nagrania' }).click();
  await expect(page.getByRole('radio', { name: /Sto lat/ })).toBeVisible();

  // Sharing: prepare the file, then send it; without file sharing the browser downloads a .wav.
  await items.first().getByRole('button', { name: 'Udostępnij' }).click();
  const send = items.first().getByRole('button', { name: 'Wyślij plik' });
  await expect(send).toBeVisible({ timeout: 60_000 });
  const download = page.waitForEvent('download');
  await send.click();
  expect((await download).suggestedFilename()).toMatch(/\.wav$/);

  // Deleting the recording asks first and removes the takes recorded over it.
  await page.getByRole('button', { name: 'Usuń nagranie Sto lat' }).click();
  await expect(page.getByText(/znikną też twoje nagrania/)).toBeVisible();
  await page.getByRole('group', { name: 'Usuń nagranie Sto lat' }).getByRole('button', { name: 'Tak, usuń' }).click();
  await expect(page.getByRole('radio', { name: /Sto lat/ })).toHaveCount(0);
  await expect(page.getByText('Nie masz jeszcze nagrań.')).toBeVisible();
});
