import { expect, test } from '@playwright/test';

// A cheap guard for the shell of the new design: mode, accent, palette, tap-target size
// and the home control. No pixel baselines.
const ROUTES = [
  { hash: './', mode: 'play', accent: '#d2ed96', home: false },
  { hash: './#graj', mode: 'play', accent: '#d2ed96', home: true },
  { hash: './#melodia', mode: 'play', accent: '#d2ed96', home: true },
  { hash: './#dograj', mode: 'along', accent: '#ffbf98', home: true },
  { hash: './#razem', mode: 'together', accent: '#bcd8ef', home: true },
  { hash: './#dziennik', mode: 'journal', accent: '#d9e8c5', home: true },
  { hash: './#tydzien', mode: 'journal', accent: '#d9e8c5', home: true },
] as const;

const PAPER = 'rgb(240, 237, 229)';
const PINE = 'rgb(16, 53, 46)';
const MILK = 'rgb(255, 250, 240)';

for (const route of ROUTES) {
  test(`shell of ${route.hash}`, async ({ page }) => {
    await page.goto(route.hash);
    const frame = page.locator('[data-mode]');
    await expect(frame).toHaveAttribute('data-mode', route.mode);
    await expect(page.getByRole('main')).toBeVisible();

    const accent = await frame.evaluate((el) => getComputedStyle(el).getPropertyValue('--accent').trim().toLowerCase());
    expect(accent).toBe(route.accent);

    const colours = await page.evaluate(() => ({
      body: getComputedStyle(document.body).backgroundColor,
      frame: getComputedStyle(document.querySelector('main') as Element).backgroundColor,
    }));
    expect(colours.body).toBe(PAPER);
    expect(colours.frame).toBe(route.mode === 'journal' ? MILK : PINE);

    const home = page.getByRole('button', { name: 'Strona główna' });
    if (route.home) await expect(home).toBeVisible();
    else await expect(home).toHaveCount(0);

    // Let the screen settle, then every visible button in the frame must be a 47 px target.
    await page.waitForTimeout(300);
    const heights = await page.locator('main button:visible').evaluateAll((buttons) =>
      buttons.map((b) => ({ name: b.textContent?.trim() ?? '', height: b.getBoundingClientRect().height })),
    );
    for (const { name, height } of heights) {
      expect(height, `button "${name}" on ${route.hash}`).toBeGreaterThanOrEqual(46.5);
    }
  });
}
