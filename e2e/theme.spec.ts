import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const theme = (page: Page) => page.locator('html').getAttribute('data-theme');
const themeColor = (page: Page) => page.locator('meta[name="theme-color"]').getAttribute('content');
const toDark = (page: Page) => page.getByRole('button', { name: 'Włącz tryb ciemny' });
const toLight = (page: Page) => page.getByRole('button', { name: 'Włącz tryb jasny' });

async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const controlled = await page.evaluate(() => navigator.serviceWorker.controller !== null);
  if (!controlled) {
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  }
}

test.describe('system dark', () => {
  test.use({ colorScheme: 'dark' });

  test('follows the system setting when nothing is stored', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(toLight(page)).toBeVisible();
    expect(await themeColor(page)).toBe('#16141F');
    expect(await page.evaluate(() => localStorage.getItem('grajek.theme'))).toBeNull();
  });

  test('a stored light pick beats the dark system setting', async ({ page }) => {
    await page.goto('./');
    await toLight(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(toDark(page)).toBeVisible();
  });
});

test.describe('system light', () => {
  test.use({ colorScheme: 'light' });

  test('follows the system setting when nothing is stored', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(toDark(page)).toBeVisible();
    expect(await themeColor(page)).toBe('#ECEBF3');
  });

  test('keeps following the system live until a pick is stored', async ({ page }) => {
    await page.goto('./');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await toLight(page).click();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('a stored dark pick beats the light system setting', async ({ page }) => {
    await page.goto('./');
    await toDark(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(toLight(page)).toBeVisible();
  });

  test('the toggle keeps one theme-color meta and colour-scheme in step with the theme', async ({ page }) => {
    await page.goto('./');
    await toDark(page).click();
    await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1);
    expect(await themeColor(page)).toBe('#16141F');
    expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe('dark');
    await toLight(page).click();
    expect(await themeColor(page)).toBe('#ECEBF3');
    expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe('light');
  });

  test('the toggle is a 44 px target and the header does not overflow at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('./');
    const box = await toDark(page).boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the pick survives a reload, online and offline', async ({ page, context }: { page: Page; context: BrowserContext }) => {
    await page.goto('./');
    await toDark(page).click();
    await page.reload();
    expect(await theme(page)).toBe('dark');

    await waitForServiceWorker(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(toLight(page)).toBeVisible();
  });

  test('the right theme is on <html> before the app script runs (no flash)', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('grajek.theme', 'dark'));
    // Abort every script request: only the inline script in <head> can set the theme.
    await page.route('**/*.js', (route) => route.abort());
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    expect(await theme(page)).toBe('dark');
    expect(await themeColor(page)).toBe('#16141F');
  });

  test('the theme stays when going from the start screen to Graj and back', async ({ page }) => {
    await page.goto('./');
    await toDark(page).click();
    await page.getByRole('button', { name: /^Graj/ }).click();
    await expect(page).toHaveURL(/#graj$/);
    expect(await theme(page)).toBe('dark');
    await page.goBack();
    await expect(toLight(page)).toBeVisible();
    expect(await theme(page)).toBe('dark');
  });
});
