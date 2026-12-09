import { test, type Page } from '@playwright/test';
import { setDesign } from '../support/design.ts';
import { atlasShot, shot } from './capture.ts';

// Screenshots of Dograj się in both designs at phone width, plus the atlas references. Written
// outside the repo; compare by eye. Recording itself needs a microphone, so those states are
// captured only as far as the setup, the loaded-recording import and the takes list.
const AREA = 'dograj';
test.use({ viewport: { width: 390, height: 844 } });

function wav(): Buffer {
  const rate = 8000;
  const samples = rate * 3;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i += 1) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 330 * i) / rate) * 9000), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

async function open(page: Page, design: 'poster' | 'atlas') {
  await setDesign(page, design);
  await page.goto('./#dograj');
  await page.getByRole('heading', { level: 1, name: 'Dograj się' }).waitFor();
  await page.waitForTimeout(300);
}

for (const design of ['poster', 'atlas'] as const) {
  test(`dograj pick and setup in ${design}`, async ({ page }) => {
    await open(page, design);
    await shot(page, AREA, 'pick', design);
    await page.getByRole('button', { name: 'Gitara' }).click();
    await page.getByRole('button', { name: 'Nagrywaj' }).waitFor();
    await page.waitForTimeout(300);
    await shot(page, AREA, 'setup', design);
  });

  test(`dograj loaded recording in ${design}`, async ({ page }) => {
    await open(page, design);
    await page.getByRole('button', { name: 'Gitara' }).click();
    await page.getByRole('radio', { name: 'Do nagrania' }).click();
    await shot(page, AREA, 'import-empty', design);
    await page.getByTestId('track-file').setInputFiles({ name: 'Duet.wav', mimeType: 'audio/wav', buffer: wav() });
    await page.getByRole('radio', { name: /Duet/ }).waitFor();
    await page.waitForTimeout(300);
    await shot(page, AREA, 'import', design);
    await page.getByRole('button', { name: 'Usuń nagranie Duet' }).click();
    await page.waitForTimeout(200);
    await shot(page, AREA, 'deltrack', design);
  });
}

test('atlas references', async ({ page }) => {
  for (const id of ['base', 'dpick', 'dsetup', 'import', 'count', 'record', 'take', 'playback', 'takes', 'export', 'delete', 'deltrack']) {
    await atlasShot(page, AREA, id);
  }
});
