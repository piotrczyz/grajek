import { expect, test, type BrowserContext, type Page } from '@playwright/test';

// Together: two phones (two pages of one browser) in the same room. With the
// backing on the speaker (the default) neither opens the microphone or uses the
// network once the app is loaded; the microphone opens only after headphones or
// no backing is chosen.

declare global {
  interface Window {
    __audioContexts: AudioContext[];
    __getUserMediaCalls: number;
  }
}

/** Records every AudioContext and every getUserMedia call a page makes. */
async function trackAudioAndMic(context: BrowserContext) {
  await context.addInitScript(() => {
    const Original = window.AudioContext;
    window.__audioContexts = [];
    window.__getUserMediaCalls = 0;
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        window.__audioContexts.push(this);
      }
    };
    const devices = navigator.mediaDevices;
    if (devices?.getUserMedia) {
      const original = devices.getUserMedia.bind(devices);
      devices.getUserMedia = (...args) => {
        window.__getUserMediaCalls += 1;
        return original(...args);
      };
    }
  });
}

async function expectRunning(page: Page) {
  await page.waitForFunction(
    () => window.__audioContexts.length === 1 && window.__audioContexts.every((ctx) => ctx.state === 'running' && ctx.currentTime > 0.2),
    undefined,
    { timeout: 15_000 },
  );
}

const CHORDS = ['C', 'G7'];

async function expectPlaying(page: Page) {
  await expect(page.getByTestId('chord')).toBeVisible({ timeout: 15_000 });
  await expect.poll(async () => CHORDS.includes((await page.getByTestId('chord').textContent()) ?? '')).toBe(true);
  await expect(page.getByTestId('next-chord')).toHaveText(/^(C|G7)$/);
  await expect(page.getByTestId('bar')).toHaveText(/^Takt [1-4] z 4$/);
  await expectRunning(page);
}

test('two phones open the same room, both play, and on the speaker neither uses the microphone or the network', async ({ context }) => {
  await trackAudioAndMic(context);
  const first = await context.newPage();
  const second = await context.newPage();

  await first.goto('./');
  await first.getByRole('button', { name: /Razem/ }).click();
  await expect(first.getByRole('heading', { name: 'Razem' })).toBeVisible();
  await first.getByRole('radio', { name: 'Skocznie' }).click();
  await first.getByRole('button', { name: 'Szybciej' }).click();
  const code = (await first.getByTestId('room-code').textContent()) ?? '';
  expect(code).toMatch(/^[0-9A-Z]{4}$/);

  // The other phone opens the link: same settings, read-only.
  await second.goto(`./#razem/${code}`);
  await expect(second.getByTestId('room-code')).toHaveText(code);
  await expect(second.getByTestId('Styl-value')).toHaveText('Skocznie');
  await expect(second.getByTestId('Tempo-value')).toHaveText('105 BPM');
  await expect(second.getByRole('radio')).toHaveCount(0);

  // The initial load includes installing the offline assets and loading fonts.
  await Promise.all([first, second].map((page) => page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    await document.fonts.ready;
  })));

  // Playing together does not require network requests.
  const requests: string[] = [];
  for (const page of [first, second]) page.on('request', (request) => requests.push(request.url()));

  // The waiting view lasts from the tap to the first note (0.3 s to one bar): start polling for it
  // before the click instead of hoping to catch it afterwards.
  const waitingShown = expect(first.getByTestId('waiting')).toContainText('Wchodzimy za');
  await Promise.all([first.getByRole('button', { name: 'Graj razem' }).click(), second.getByRole('button', { name: 'Graj razem' }).click()]);
  await Promise.all([waitingShown, expectPlaying(first), expectPlaying(second)]);

  expect(requests).toEqual([]);
  for (const page of [first, second]) {
    expect(await page.evaluate(() => window.__getUserMediaCalls)).toBe(0);
    expect(await page.evaluate(() => window.__audioContexts.length)).toBe(1);
  }

  // The only radios are where the backing sounds, on the speaker; no control changes the room's settings while playing.
  for (const page of [first, second]) {
    const meter = page.getByRole('region', { name: 'Twoje tempo' });
    await expect(meter.getByRole('radio')).toHaveCount(3);
    await expect(page.getByRole('radio')).toHaveCount(3);
    await expect(meter.getByRole('radio', { name: 'Głośnik' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('live-tempo')).toHaveCount(0);
    await expect(page.getByRole('radio', { name: 'Skocznie' })).toHaveCount(0);
    for (const name of ['Szybciej', 'Wolniej', 'Tonacja wyżej', 'Tonacja niżej']) {
      await expect(page.getByRole('button', { name })).toHaveCount(0);
    }
  }

  await first.getByRole('button', { name: 'Skończ' }).click();
  await expect(first.getByRole('button', { name: 'Dołącz ponownie' })).toBeVisible();
  await expect(first.getByRole('button', { name: 'Wróć' })).toBeVisible();
  await first.waitForFunction(() => window.__audioContexts.every((ctx) => ctx.state === 'closed'));
});

test('a reload on a room link keeps the room', async ({ page, context }) => {
  await trackAudioAndMic(context);
  await page.goto('./#razem');
  const code = (await page.getByTestId('room-code').textContent()) ?? '';
  await page.goto(`./#razem/${code}`);
  await page.reload();
  await expect(page.getByTestId('room-code')).toHaveText(code);
  await expect(page.getByRole('radio')).toHaveCount(0);
  expect(await page.evaluate(() => window.__getUserMediaCalls)).toBe(0);
});

test('a wrong code is refused and the room can be typed in', async ({ page }) => {
  await page.goto('./#razem');
  await page.getByLabel('Masz kod?').fill('ZZZZ');
  await page.getByRole('button', { name: 'Dołącz' }).click();
  await expect(page.getByText('Ten kod nie pasuje. Sprawdź go jeszcze raz.')).toBeVisible();

  const code = (await page.getByTestId('room-code').textContent()) ?? '';
  await page.getByLabel('Masz kod?').fill(code.toLowerCase());
  await page.getByRole('button', { name: 'Dołącz' }).click();
  await expect(page.getByTestId('room-code')).toHaveText(code);
  await expect(page.getByText('Ten kod nie pasuje. Sprawdź go jeszcze raz.')).toHaveCount(0);
});

test('Together works offline after the service worker is ready', async ({ page, context }) => {
  await trackAudioAndMic(context);
  await page.goto('./');
  await expect(page.getByRole('button', { name: /Razem/ })).toBeEnabled();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => navigator.serviceWorker.controller !== null))) {
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  }
  await context.setOffline(true);
  await page.reload();

  await page.getByRole('button', { name: /Razem/ }).click();
  await page.getByRole('button', { name: 'Graj razem' }).click();
  await expectPlaying(page);
  await page.getByRole('button', { name: 'Skończ' }).click();
});
