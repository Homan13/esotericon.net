import { defineConfig, devices } from '@playwright/test';
import { CONFERENCE, HOLDING } from './tests/sites';

const reuseExistingServer = !process.env.CI;

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: HOLDING.url },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Astro 7 refuses a second preview server without --ignore-lock.
  webServer: [
    {
      command: `npx astro preview --port ${HOLDING.port} --ignore-lock`,
      url: HOLDING.url,
      reuseExistingServer,
    },
    {
      command: `npx astro preview --port ${CONFERENCE.port} --ignore-lock`,
      env: { ESOTERICON_FIXTURE: '1' },
      url: CONFERENCE.url,
      reuseExistingServer,
    },
  ],
});
