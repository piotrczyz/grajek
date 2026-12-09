import { expect, test, type Page } from '@playwright/test';

// 2026-12-09 is a Wednesday: the report covers Monday 2026-11-30 to Sunday 2026-12-06,
// the week before that 2026-11-23 to 2026-11-29. The clock is fixed so both are stable.
const WEDNESDAY = new Date(2026, 11, 9, 10, 0);

interface Seed {
  id: string;
  day: string;
  playedMs: number;
  instrument?: string;
  snapshot?: unknown;
}

const SNAPSHOT = {
  v: 1,
  tempo: { mainBpm: 100, minBpm: 90, maxBpm: 110 },
  notes: { status: 'minutes-only' },
  change: null,
  suggestion: { id: 'other-style' },
};

/** Waits until the app has created the database, then writes play sessions into it. */
async function seed(page: Page, sessions: Seed[]) {
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolve) => {
        const request = indexedDB.open('grajek');
        request.onsuccess = () => {
          const ready = request.result.objectStoreNames.contains('playSessions');
          request.result.close();
          resolve(ready);
        };
        request.onerror = () => resolve(false);
      }),
  );
  await page.evaluate(
    (records) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('grajek');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('playSessions', 'readwrite');
          for (const record of records) {
            tx.objectStore('playSessions').put({
              ...record,
              startedAt: `${record.day}T10:00:00.000Z`,
              endedAt: `${record.day}T10:30:00.000Z`,
              totalMs: record.playedMs + 60_000,
            });
          }
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    sessions,
  );
  await page.reload();
}

const region = (page: Page) => page.getByRole('region', { name: 'Raport tygodnia' });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(WEDNESDAY);
  await page.goto('./');
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeVisible();
});

test('the report screen shows the weekly report built from the sessions of the week before', async ({ page }) => {
  await seed(page, [
    { id: 'a', day: '2026-12-01', playedMs: 15 * 60_000, instrument: 'Gitara', snapshot: SNAPSHOT },
    { id: 'b', day: '2026-12-03', playedMs: 10 * 60_000 },
    { id: 'c', day: '2026-11-25', playedMs: 5 * 60_000 },
  ]);

  await page.getByRole('link', { name: 'Raport tygodnia' }).click();
  await expect(region(page)).toBeVisible();
  await expect(region(page)).toContainText('Napisane przez program na Twoim telefonie');
  await expect(region(page)).toContainText('30 listopada – 6 grudnia');
  await expect(region(page)).toContainText('Zagrane');
  await expect(region(page)).toContainText('25 minut w 2 dniach');
  await expect(region(page)).toContainText('Tempo');
  await expect(region(page)).toContainText('100 BPM');
  await expect(region(page)).toContainText('Co się zmieniło');

  await page.getByRole('link', { name: 'Strona główna' }).click();
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeEnabled();
  await page.getByRole('link', { name: 'Dziennik ćwiczeń' }).click();
  await expect(page).toHaveURL(/#dziennik$/);
});

test('with only an older week played the report screen shows the quiet sentence', async ({ page }) => {
  await seed(page, [{ id: 'old', day: '2026-11-25', playedMs: 5 * 60_000 }]);

  await page.getByRole('link', { name: 'Raport tygodnia' }).click();
  await expect(region(page)).toContainText('W zeszłym tygodniu nie było grania. Podkład czeka, kiedy zechcesz.');
  await expect(region(page)).not.toContainText('Zagrane');
  await expect(page.getByRole('link', { name: 'Strona główna' })).toBeVisible();
});

test('with no sessions the report shows its empty state', async ({ page }) => {
  await page.reload();
  await expect(page.getByRole('button', { name: /^Graj/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dziennik ćwiczeń' })).toBeVisible();
  await page.getByRole('link', { name: 'Raport tygodnia' }).click();
  await expect(region(page)).toContainText('Brak zapisanych minut do podsumowania.');
});
