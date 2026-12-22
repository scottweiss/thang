import { defineConfig } from '@playwright/test';

// Set PORT to run several shards side by side.
const port = Number(process.env.PORT ?? 4399);
const baseURL = `http://127.0.0.1:${port}/thang/`;

export default defineConfig({
  testDir: './e2e',
  projects: [
    { name: 'browser', testMatch: '**/*.spec.ts' },
    { name: 'audio', testMatch: '**/*.audio.ts' },
  ],
  fullyParallel: true, // Only lets --shard split a file. One worker still runs one test at a time.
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
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
