import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.ts';

// Screenshot scripts (`*.screens.ts`) of the atlas design change. A separate config, so `playwright test`
// (the e2e suite) never runs them. Same web server and device as the suite.
// Usage: playwright test -c playwright.screens.config.ts e2e/screens/<area>.screens.ts
export default defineConfig({
  testDir: './e2e/screens',
  testMatch: '**/*.screens.ts',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: base.use,
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }],
  webServer: base.webServer,
});
