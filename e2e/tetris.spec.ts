import { expect, test } from '@playwright/test';

test('Tetris opens from the start screen, reacts to keys and buttons, and Wróć comes back', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: /^Tetris/ }).click();

  const board = page.getByTestId('tetris-board');
  await expect(board).toBeVisible();
  await expect(page.getByTestId('tetris-lines')).toHaveText('0');

  const cells = () => board.getAttribute('data-cells');
  const start = await cells();

  await page.keyboard.press('ArrowLeft');
  const moved = await cells();
  expect(moved).not.toBe(start);

  await page.keyboard.press('Space');
  const dropped = await cells();
  expect(dropped).not.toBe(moved);

  // The square piece looks the same rotated; every other piece must change.
  const kind = await board.getAttribute('data-piece');
  await page.getByRole('button', { name: 'Obróć' }).click();
  if (kind !== 'O') expect(await cells()).not.toBe(dropped);

  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page.getByRole('heading', { name: 'Grajek' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Tetris/ })).toBeVisible();
});
