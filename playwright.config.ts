import { defineConfig, devices } from '@playwright/test'

// E2E runs its own API + client on other ports, with its own SQLite file (server/prisma/e2e.db),
// so it never touches dev.db or a dev server that is already running.
const apiPort = 3100
const clientPort = 5180

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${clientPort}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      cwd: 'server',
      command: 'npx prisma migrate deploy && npx tsx src/index.ts',
      url: `http://127.0.0.1:${apiPort}/api/expenses`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { DATABASE_URL: 'file:./e2e.db', PORT: String(apiPort) },
    },
    {
      cwd: 'client',
      command: 'npx vite',
      url: `http://127.0.0.1:${clientPort}`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { CLIENT_PORT: String(clientPort), API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` },
    },
  ],
})
