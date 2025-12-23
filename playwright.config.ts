import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration for API E2E testing.
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
    testDir: './e2e',
    /* Run tests in files in parallel */
    fullyParallel: true,
    /* Fail the build on CI if you accidentally left test.only in the source code */
    forbidOnly: !!process.env.CI,
    /* Retry on CI only */
    retries: process.env.CI ? 2 : 0,
    /* Opt out of parallel tests on CI */
    workers: process.env.CI ? 1 : undefined,
    /* Reporter to use */
    reporter: [
        ['html', { outputFolder: 'playwright-report' }],
        ['list'],
    ],
    /* Shared settings for all the projects below */
    use: {
        /* Base URL for API requests */
        baseURL: process.env.BASE_URL || 'http://localhost:5000',
        /* Collect trace when retrying the failed test */
        trace: 'on-first-retry',
    },

    /* Configure projects for API testing */
    projects: [
        {
            name: 'api',
            use: {
                // No browser needed for API testing
                ...devices['Desktop Chrome'],
            },
        },
    ],

    /* Run your local dev server before starting the tests */
    webServer: {
        command: 'yarn dev',
        url: 'http://localhost:5000/helth',
        reuseExistingServer: !process.env.CI,
        timeout: 120 * 1000,
    },

    /* Timeout for each test */
    timeout: 30 * 1000,

    /* Timeout for expect assertions */
    expect: {
        timeout: 10 * 1000,
    },
});
