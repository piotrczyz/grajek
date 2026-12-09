import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createIndexedDbProfileStore } from '../profile/profileStore.ts';
import { openDb } from '../storage/index.ts';
import { createIndexedDbDesignStore } from './designStore.ts';

let counter = 0;
const uniqueName = () => `grajek-design-test-${Date.now()}-${(counter += 1)}`;
const storeOn = (name: string) => createIndexedDbDesignStore((onClose) => openDb({ name, onClose }));

async function writeRaw(name: string, value: unknown) {
  const db = await openDb({ name });
  await db.put('profile', value, 'design');
  db.close();
}

describe('createIndexedDbDesignStore', () => {
  it('loads poster when nothing is stored', async () => {
    expect(await storeOn(uniqueName()).load()).toBe('poster');
  });

  it('round-trips atlas through a fresh store', async () => {
    const name = uniqueName();
    await storeOn(name).save('atlas');
    expect(await storeOn(name).load()).toBe('atlas');
    await storeOn(name).save('poster');
    expect(await storeOn(name).load()).toBe('poster');
  });

  it.each(['neon', 42, null])('loads poster for the stored value %j', async (value) => {
    const name = uniqueName();
    await writeRaw(name, value);
    expect(await storeOn(name).load()).toBe('poster');
  });

  it('loads poster when the database cannot be opened', async () => {
    const store = createIndexedDbDesignStore(() => Promise.reject(new Error('blocked')));
    expect(await store.load()).toBe('poster');
  });

  it('leaves the profile record under current untouched', async () => {
    const name = uniqueName();
    const open = (onClose: () => void) => openDb({ name, onClose });
    const profiles = createIndexedDbProfileStore(open);
    const created = await profiles.create({ name: 'Ola', instrumentName: 'Gitara' });
    await storeOn(name).save('atlas');
    expect(await createIndexedDbProfileStore(open).load()).toEqual(created);
  });
});
