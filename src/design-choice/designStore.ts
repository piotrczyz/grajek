/**
 * Persistence of the chosen design.
 *
 * Kept in the existing `profile` IndexedDB store under the fixed key `design`,
 * next to the Profile's `current` and the weekly goal's `weeklyGoal`, so no
 * migration is needed. Nothing here ever leaves the device.
 */
import { createConnection, type OpenConnection } from '../storage/index.ts';
import { DEFAULT_DESIGN, parseDesign, type Design } from './design.ts';

export interface DesignStore {
  /** The saved design; poster for a missing, unknown or unreadable value. Never rejects. */
  load(): Promise<Design>;
  save(design: Design): Promise<void>;
}

const PROFILE_STORE = 'profile';
const DESIGN_KEY = 'design';

export function createIndexedDbDesignStore(open?: OpenConnection): DesignStore {
  const db = createConnection(open);

  return {
    async load() {
      try {
        const value: unknown = await (await db()).get(PROFILE_STORE, DESIGN_KEY);
        return parseDesign(value);
      } catch {
        return DEFAULT_DESIGN;
      }
    },

    async save(design) {
      await (await db()).put(PROFILE_STORE, design, DESIGN_KEY);
    },
  };
}
