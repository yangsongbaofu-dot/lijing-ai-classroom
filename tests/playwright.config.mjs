import { defineConfig } from '@playwright/test';

const browserName = process.env.PW_BROWSER || 'chromium';
const channel = browserName === 'chromium' ? process.env.PW_BROWSER_CHANNEL || 'chrome' : undefined;
const port = Number(process.env.PW_PORT || 8093);
const baseURL = process.env.TEST_BASE_URL || `http://127.0.0.1:${port}/`;

export default defineConfig({
  testDir: '.',
  outputDir: process.env.PW_OUTPUT_DIR || '../test-results',
  reporter: 'list',
  timeout: 30_000,
  expect: { timeout: 3500 },
  fullyParallel: true,
  workers: 3,
  webServer: process.env.TEST_BASE_URL ? undefined : {
    command: 'node serve.mjs',
    url: baseURL,
    timeout: 10_000,
    env: { PW_PORT: String(port), NODE_NO_WARNINGS: '1' },
  },
  use: {
    baseURL,
    browserName,
    channel,
    screenshot: 'only-on-failure',
  },
});
