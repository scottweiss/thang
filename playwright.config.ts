import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4399/thang/';

export default defineConfig({
  testDir: './e2e',
  projects: [
    { name: 'browser', testMatch: '**/*.spec.ts' },
    { name: 'audio', testMatch: '**/*.audio.ts' },
  ],
  workers: 1, // Keep real-time audio tests from competing for the same device.
  timeout: 45000,
  expect: { timeout: 7500 },
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
    launchOptions: { args: ['--mute-audio'] },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4399 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
});
