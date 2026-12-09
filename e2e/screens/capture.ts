import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Page } from '@playwright/test';

// Screenshot helpers of the design change. Files are written outside the tracked tree and never committed.

const ATLAS = 'context/changes/wyglad-atlas-do-wyboru/design/grajek-ekrany.html';
const CHANGE = 'wyglad-atlas-do-wyboru';

export type ShotDesign = 'poster' | 'atlas' | 'ref';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function inside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/** `$SCREENSHOT_DIR`, else `<main checkout>/.worktrees/_screenshots/wyglad-atlas-do-wyboru/<area>/`. */
export function outputDir(area: string): string {
  const custom = process.env.SCREENSHOT_DIR;
  let dir: string;
  if (custom) {
    dir = resolve(custom, area);
  } else {
    const mainCheckout = dirname(resolve(git('rev-parse', '--path-format=absolute', '--git-common-dir')));
    dir = join(mainCheckout, '.worktrees', '_screenshots', CHANGE, area);
  }
  const worktree = resolve(git('rev-parse', '--show-toplevel'));
  if (inside(worktree, dir)) {
    let ignored = true;
    try {
      execFileSync('git', ['check-ignore', '-q', dir]);
    } catch {
      ignored = false;
    }
    if (!ignored) throw new Error(`Refusing to write screenshots into the tracked tree of this worktree: ${dir}`);
  }
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Full-page PNG of the app as it is now: `<dir>/<area>/<design>-<name>.png` (`poster-<name>.png` or `atlas-<name>.png`). */
export async function shot(page: Page, area: string, name: string, design: Exclude<ShotDesign, 'ref'>): Promise<string> {
  const path = join(outputDir(area), `${design}-${name}.png`);
  await page.screenshot({ path, fullPage: true });
  return path;
}

/**
 * PNG of one atlas page (`#home`, `#play~0`, ...): opens the design file by file URL and captures
 * only the phone card. Saved as `<dir>/<area>/ref-<id>.png` (`~` becomes `-`).
 */
export async function atlasShot(page: Page, area: string, atlasId: string): Promise<string> {
  const url = `${pathToFileURL(resolve(process.cwd(), ATLAS)).href}#${atlasId}`;
  await page.goto(url);
  await page.locator('#phone').waitFor();
  const path = join(outputDir(area), `ref-${atlasId.replace('~', '-')}.png`);
  await page.locator('#phone').screenshot({ path });
  return path;
}
