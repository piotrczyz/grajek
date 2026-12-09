import { describe, expect, it } from 'vitest';
import barrel from './index.ts?raw';
import readme from './README.md?raw';

describe('src/atlas/README.md', () => {
  const exported = [...barrel.matchAll(/export \{([^}]+)\} from/g)]
    .flatMap((m) => (m[1] ?? '').split(','))
    .map((name) => name.trim())
    .filter((name) => name && !name.startsWith('type '));

  const rows = readme.split('\n').filter((line) => line.startsWith('|'));

  it('has a row for every component exported by the barrel', () => {
    expect(exported.length).toBeGreaterThan(20);
    for (const name of exported) {
      if (/^[A-Z][a-z]/.test(name)) {
        expect(rows.some((row) => row.includes("`" + name + "`")), `missing a README row for ${name}`).toBe(true);
      }
    }
  });
});
