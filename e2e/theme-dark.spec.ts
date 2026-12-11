import { expect, test, type Page } from '@playwright/test';

// Forces the dark theme on <html> before the app loads (the header toggle arrives separately).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const force = () => {
      document.documentElement.dataset.theme = 'dark';
    };
    if (document.documentElement) force();
    document.addEventListener('DOMContentLoaded', force);
  });
});

/** Names of visible text nodes whose contrast against their effective background is below 4.5:1. */
async function lowContrastTexts(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    type Rgba = [number, number, number, number];
    // A canvas turns any CSS colour (rgb, oklch, color-mix ...) into plain sRGB.
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const parse = (value: string): Rgba => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = '#000';
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const luminance = ([r, g, b]: Rgba) => {
      const channel = (v: number) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };
    const over = (top: Rgba, bottom: Rgba): Rgba => {
      const a = top[3];
      return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(1) as Rgba;
    };
    const background = (element: Element): Rgba => {
      const layers: Rgba[] = [];
      for (let el: Element | null = element; el; el = el.parentElement) {
        const style = getComputedStyle(el);
        // A gradient or image background cannot be sampled here; treat it as unknown.
        if (style.backgroundImage !== 'none') return [-1, -1, -1, 1];
        const color = parse(style.backgroundColor);
        if (color[3] > 0) layers.push(color);
        if (color[3] === 1) break;
      }
      return layers.reduceRight((below, layer) => over(layer, below), [255, 255, 255, 1] as Rgba);
    };

    const failures: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      const element = node.parentElement;
      if (!text || !element) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const bg = background(element);
      if (bg[0] < 0) continue;
      const fg = over(parse(style.color), bg);
      const [light, dark] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
      const ratio = (light + 0.05) / (dark + 0.05);
      if (ratio < 4.5) failures.push(`${text.slice(0, 40)} (${ratio.toFixed(2)}:1, ${element.tagName.toLowerCase()}.${element.className})`);
    }
    return failures;
  });
}

test('the start screen is legible in dark', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.start-play')).toBeVisible();
  expect(await lowContrastTexts(page)).toEqual([]);
});

test('dziennik, profil and raport are legible in dark', async ({ page }) => {
  await page.goto('./#dziennik');
  await page.getByLabel('Jak masz na imię? Może być pseudonim.').fill('Ola');
  await page.getByRole('radio', { name: 'Gitara' }).click();
  expect(await lowContrastTexts(page)).toEqual([]);
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dziennik' })).toBeVisible();
  expect(await lowContrastTexts(page)).toEqual([]);

  await page.goto('./#profil');
  await expect(page.locator('main')).toBeVisible();
  expect(await lowContrastTexts(page)).toEqual([]);

  await page.goto('./#raport');
  await expect(page.locator('main')).toBeVisible();
  expect(await lowContrastTexts(page)).toEqual([]);
});
