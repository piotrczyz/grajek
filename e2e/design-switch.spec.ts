import { expect, test, type Page } from '@playwright/test';
import { setDesign } from './support/design.ts';

// The design switch end to end, at phone width: poster is the default and untouched, atlas is chosen in
// the journal, applies at once, is remembered, and an unknown stored value means poster.
test.use({ viewport: { width: 390, height: 844 } });

const html = (page: Page) => page.locator('html');

async function createProfile(page: Page) {
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dziennik' })).toBeVisible();
}

test('poster is the default look and keeps its computed styles', async ({ page }) => {
  await page.goto('./');
  await expect(html(page)).toHaveAttribute('data-design', 'poster');
  await expect(page.getByRole('heading', { name: 'Grajek' })).toBeVisible();
  const styles = await page.evaluate(() => ({
    body: getComputedStyle(document.body).backgroundColor,
    root: getComputedStyle(document.documentElement).fontSize,
    app: getComputedStyle(document.querySelector('.poster-app') as Element).backgroundColor,
    atlasFrames: document.querySelectorAll('.atlas-frame, [data-atlas-mode]').length,
  }));
  expect(styles).toEqual({ body: 'rgb(30, 58, 138)', root: '16px', app: 'rgb(236, 235, 243)', atlasFrames: 0 });
});

test('an unknown stored value means poster', async ({ page }) => {
  await setDesign(page, 'neon');
  await expect(page.getByRole('heading', { name: 'Grajek' })).toBeVisible();
  await expect(html(page)).toHaveAttribute('data-design', 'poster');
  await expect(page.locator('.poster-app')).toHaveCount(1);
});

test('choosing Atlas in the journal switches at once, stays on reload, and Plakat returns', async ({ page }) => {
  await page.goto('./#dziennik');
  await createProfile(page);
  await expect(page.getByRole('radio', { name: 'Plakat' })).toHaveAttribute('aria-checked', 'true');

  await page.evaluate(() => {
    (window as unknown as { marker: number }).marker = 7;
  });
  await page.getByRole('button', { name: 'Zagrałem!' }).click();
  await expect(page.getByRole('button', { name: 'Zapisz' })).toBeVisible();

  await page.getByRole('radio', { name: 'Atlas' }).click();
  await expect(html(page)).toHaveAttribute('data-design', 'atlas');
  await expect(page.getByRole('main')).toHaveAttribute('data-atlas-mode', 'journal');
  // No navigation and no remount: the marker and the open log panel survive.
  expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(7);
  await expect(page.getByRole('button', { name: 'Zapisz' })).toBeVisible();

  await page.reload();
  await expect(html(page)).toHaveAttribute('data-design', 'atlas');
  await expect(page.getByRole('radio', { name: 'Atlas' })).toHaveAttribute('aria-checked', 'true');

  await page.getByRole('radio', { name: 'Plakat' }).click();
  await expect(html(page)).toHaveAttribute('data-design', 'poster');
  await expect(page.locator('.poster-app')).toHaveCount(1);
  await expect(page.getByRole('main')).not.toHaveAttribute('data-atlas-mode', /.*/);
});

const ROUTES = [
  { hash: './', mode: 'play', accent: '#d2ed96' },
  { hash: './#dograj', mode: 'along', accent: '#ffbf98' },
  { hash: './#razem', mode: 'together', accent: '#bcd8ef' },
  { hash: './#dziennik', mode: 'journal', accent: '#d9e8c5' },
] as const;

for (const route of ROUTES) {
  test(`atlas frame of ${route.hash} is ${route.mode}`, async ({ page }) => {
    await setDesign(page, 'atlas');
    await page.goto(route.hash);
    const frame = page.getByRole('main');
    await expect(frame).toHaveAttribute('data-atlas-mode', route.mode);
    await expect(frame).toHaveClass(/atlas-frame/);
    const accent = await frame.evaluate((el) => getComputedStyle(el).getPropertyValue('--atlas-accent').trim().toLowerCase());
    expect(accent).toBe(route.accent);
    const body = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(body).toBe('rgb(240, 237, 229)');
  });
}

test('atlas leaves room for a status strip after the frame, inside the viewport', async ({ page }) => {
  await setDesign(page, 'atlas');
  await expect(page.getByRole('main')).toHaveClass(/atlas-frame/);
  const box = await page.evaluate(() => {
    const bar = document.createElement('div');
    bar.className = 'atlas-status-bar';
    bar.textContent = 'Pasek';
    document.getElementById('root')?.appendChild(bar);
    const r = bar.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, height: window.innerHeight };
  });
  expect(box.top).toBeGreaterThan(0);
  expect(box.bottom).toBeLessThanOrEqual(box.height);
});
