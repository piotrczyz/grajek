import type { Page } from '@playwright/test';

export type DesignName = 'poster' | 'atlas';

/**
 * Stores the chosen design (key `design` of the `profile` store of the `grajek` database) as the
 * app does, then reloads so the app reads it. `value` may be any string, to test the fallback.
 * The database exists once the app has opened, so the page is loaded first.
 */
export async function setDesign(page: Page, value: DesignName | string): Promise<void> {
  await page.goto('./');
  // The app's own versioned open must come first: an unversioned open here would create an empty v1.
  await page.waitForFunction(async () => (await indexedDB.databases()).some((d) => d.name === 'grajek' && (d.version ?? 0) >= 1));
  await page.evaluate(async (design) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('grajek');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('profile', 'readwrite');
      tx.objectStore('profile').put(design, 'design');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, value);
  await page.reload();
}
