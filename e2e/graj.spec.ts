import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Same fake microphone as the played-minutes spec: one second of silence (the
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

async function throttleCpu(page: Page, rate: number) {
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setCPUThrottlingRate', { rate });
}

/** A backing context is `running` and its clock has moved: the speaker really has something to play. */
async function expectBackingRunning(page: Page) {
  await page.waitForFunction(
    () => window.__audioContexts.some((ctx) => ctx.state === 'running' && ctx.currentTime > 0.2),
    undefined,
    { timeout: 12_000 },
  );
}

test('the backing is playing within 12 s of page load under 4x CPU throttling, and the session is saved', async ({
  page,
}) => {
  await trackAudioContexts(page);
  await throttleCpu(page, 4);

  const loadedAt = Date.now();
  await page.goto('./');
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeEnabled();
  await expect(page.getByRole('button', { name: /Dograj się/ })).toBeEnabled();
  await expect(page.getByRole('button', { name: /Razem/ })).toBeEnabled();
  await expect(page.getByRole('link', { name: 'Dziennik ćwiczeń' })).toBeVisible();

  await page.getByRole('button', { name: /^Graj/ }).click();
  await page.getByRole('button', { name: 'Gitara' }).click();

  await expect(page.getByTestId('chord')).toHaveText('C');
  await expectBackingRunning(page);
  expect(Date.now() - loadedAt).toBeLessThan(12_000);

  // The tempo component is there, the backing is on the speaker and no tempo is shown.
  const tempoMeter = page.getByRole('region', { name: 'Twoje tempo' });
  await expect(tempoMeter).toBeVisible();
  await expect(tempoMeter.getByRole('radio', { name: 'Głośnik' })).toHaveAttribute('aria-checked', 'true');
  await expect(tempoMeter.getByRole('radio')).toHaveCount(3);
  await expect(page.getByTestId('live-tempo')).toHaveCount(0);

  // The microphone counter runs alongside the music.
  await expect(page.getByText('Słyszę, że grasz')).toBeVisible({ timeout: 15_000 });

  // Style, tempo and key change while it plays.
  await page.getByRole('radio', { name: 'Skocznie' }).click();
  await expect(page.getByRole('radio', { name: 'Skocznie' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('Tempo-value')).toHaveText('100 BPM');
  await page.getByRole('button', { name: 'Szybciej' }).click();
  await expect(page.getByTestId('Tempo-value')).toHaveText('105 BPM');
  await expect(page.getByTestId('Tonacja-value')).toHaveText('C-dur');
  await page.getByRole('button', { name: 'Tonacja wyżej' }).click();
  await expect(page.getByTestId('Tonacja-value')).toHaveText('Des-dur');

  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Skończ' }).click();
  await expect(page.getByText(/^Zapisane\. Zagrane: /)).toBeVisible();

  // The practice log's card shows the minutes of this session.
  await page.getByRole('button', { name: 'Wróć' }).click();
  await page.getByRole('link', { name: 'Dziennik ćwiczeń' }).click();
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  const card = page.getByRole('region', { name: 'Zagrane minuty' });
  await expect(card.getByTestId('this-week')).toHaveText('poniżej minuty');

  // The practice log leads back to the start screen.
  await page.getByRole('button', { name: 'Strona główna' }).click();
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeVisible();
});

async function playAndStop(page: Page, instrument: string) {
  await trackAudioContexts(page);
  await page.goto('./');
  await page.getByRole('button', { name: /^Graj/ }).click();
  await page.getByRole('button', { name: instrument, exact: true }).click();
  await expect(page.getByText('Słyszę, że grasz')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'Skończ' }).click();
  await expect(page.getByText(/^Zapisane\. Zagrane: /)).toBeVisible();
  return page.getByRole('region', { name: 'Migawka' });
}

test('a chord instrument gets a snapshot with minutes and tempo only', async ({ page }) => {
  const snapshot = await playAndStop(page, 'Gitara');
  await expect(snapshot).toBeVisible();
  await expect(snapshot.getByText('Napisane przez program na Twoim telefonie')).toBeVisible();
  await expect(snapshot.getByText('Zagrane', { exact: true })).toBeVisible();
  await expect(snapshot.getByText('Tempo', { exact: true })).toBeVisible();
  await expect(snapshot.getByText(/^\d+ BPM/)).toBeVisible();
  await expect(snapshot.getByText('Dla tego instrumentu opisuję tylko minuty i tempo.')).toBeVisible();
  await expect(snapshot.getByText('Na następny raz')).toBeVisible();
});

test('a one-note instrument with a single steady tone is not described, and says so', async ({ page }) => {
  const snapshot = await playAndStop(page, 'Flet');
  await expect(snapshot).toBeVisible();
  await expect(snapshot.getByText('Napisane przez program na Twoim telefonie')).toBeVisible();
  await expect(snapshot.getByText(/Nie rozpoznałem dźwięków wystarczająco pewnie/)).toBeVisible();
  await expect(snapshot.getByText(/bliżej instrumentu/)).toBeVisible();
  await expect(snapshot.getByText('Skala', { exact: true })).toHaveCount(0);
});

test('the note hints are written for the chosen instrument and follow the key', async ({ page }) => {
  await trackAudioContexts(page);
  await page.goto('./');
  await page.getByRole('button', { name: /^Graj/ }).click();

  // A piano reads concert pitch: no key line.
  await page.getByRole('button', { name: 'Pianino' }).click();
  await expect(page.getByTestId('chord')).toHaveText('C');
  await expect(page.getByRole('region', { name: 'Dźwięki do tego akordu' })).toBeVisible();
  await expect(page.getByTestId('hint-tones').locator('li')).toHaveText(['C', 'E', 'G']);
  await expect(page.getByTestId('hint-extras').locator('li')).toHaveText(['D', 'A']);
  await expect(page.getByTestId('hint-key')).toHaveCount(0);

  // A trumpet in B reads a tone higher.
  await page.getByRole('button', { name: 'Wróć' }).first().click();
  await page.getByRole('button', { name: /^Graj/ }).click();
  await page.getByRole('button', { name: 'Trąbka' }).click();
  await expect(page.getByTestId('chord')).toHaveText('C');
  await expect(page.getByTestId('hint-tones').locator('li')).toHaveText(['D', 'Fis', 'A']);
  await expect(page.getByTestId('hint-key')).toContainText('D-dur');

  // One step up in key: the written key follows after the next bar line.
  await page.getByRole('button', { name: 'Tonacja wyżej' }).click();
  await expect(page.getByTestId('hint-key')).toContainText('Es-dur', { timeout: 15_000 });
  await expect(page.getByTestId('hint-tones').locator('li').first()).not.toHaveText('D');

  await page.getByRole('button', { name: 'Skończ' }).click();
});

test('the answer game alternates "Posłuchaj" and "Twoja kolej" without judging, and Stop ends as usual', async ({
  page,
}) => {
  await trackAudioContexts(page);
  await page.goto('./');
  await page.getByRole('button', { name: /^Graj/ }).click();
  await page.getByRole('button', { name: 'Gitara' }).click();
  await expect(page.getByTestId('chord')).toHaveText('C');

  await page.getByRole('button', { name: 'Zagraj odpowiedź' }).click();
  const turn = page.getByTestId('answer-turn');
  await expect(turn).toContainText('Posłuchaj', { timeout: 20_000 });
  await expect(turn).toContainText('Twoja kolej', { timeout: 20_000 });
  await expect(turn).toContainText('Posłuchaj', { timeout: 20_000 });
  const text = (await page.locator('main, body').first().innerText()).toLowerCase();
  expect(text).not.toMatch(/dobrze|brawo|błąd|punkt|wynik|poprawn/);

  await page.getByRole('button', { name: 'Koniec zabawy' }).click();
  await expect(page.getByTestId('answer-turn')).toHaveCount(0);
  await page.getByRole('button', { name: 'Skończ' }).click();
  await expect(page.getByRole('button', { name: 'Graj jeszcze raz' })).toBeVisible();
});

test('the start screen and Graj open offline after a reload', async ({ page, context }) => {
  await trackAudioContexts(page);
  await page.goto('./');
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeVisible();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => navigator.serviceWorker.controller !== null))) {
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  }
  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('button', { name: /^Graj/ })).toBeVisible();
  await page.getByRole('button', { name: /^Graj/ }).click();
  await page.getByRole('button', { name: 'Pianino' }).click();
  await expect(page.getByTestId('chord')).toHaveText('C');
  await expectBackingRunning(page);

  // Reload keeps the view: the hash still says Graj, so the instrument choice shows.
  await page.getByRole('button', { name: 'Skończ' }).click();
  await page.reload();
  await expect(page.getByText('Na czym grasz?')).toBeVisible();
});
