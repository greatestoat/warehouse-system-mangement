import { defineConfig, devices } from '@playwright/test'

const baseURL =
  process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    [
      'json',
      {
        outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'test-results/results.json',
      },
    ],
  ],
  use: {
    baseURL,
    ...devices['Desktop Chrome'],
    browserName: 'chromium',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
