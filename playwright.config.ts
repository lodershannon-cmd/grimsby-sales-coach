import { defineConfig, devices } from '@playwright/test'

/**
 * Grimsby Sales Coach — Playwright E2E config
 *
 * Run against local dev server:   npx playwright test
 * Run against production:         BASE_URL=$PROD_URL npx playwright test
 * View report:                    npx playwright show-report
 */

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,          // workflows are independent but we run serially to avoid rate-limit
  retries: process.env.CI ? 2 : 1,
  timeout: 30_000,
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
    // Simulate a mid-range mobile phone (Pixel 5)
    ...devices['Pixel 5'],
  },
  projects: [
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
