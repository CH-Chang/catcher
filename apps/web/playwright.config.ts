import { defineConfig, devices } from '@playwright/test';

const browserUrl = 'http://localhost:4173';
const serverUrl = 'http://localhost:8788';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { trace: 'retain-on-failure', locale: 'zh-TW', timezoneId: 'Asia/Taipei' },
  projects: [
    { name: 'desktop', testMatch: 'browser.spec.ts', use: { ...devices['Desktop Chrome'], baseURL: browserUrl } },
    { name: 'mobile', testMatch: 'browser.spec.ts', use: { ...devices['Pixel 7'], baseURL: browserUrl } },
    { name: 'server', testMatch: 'server.spec.ts', use: { ...devices['Desktop Chrome'], baseURL: serverUrl } },
  ],
  webServer: [
    {
      command: 'pnpm exec vite preview --outDir dist-browser --port 4173 --strictPort',
      url: browserUrl,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'pnpm --filter @catcher/api start:e2e',
      url: `${serverUrl}/api/config`,
      reuseExistingServer: !process.env.CI,
      timeout: 90_000,
    },
  ],
});
