import { defineConfig, devices } from '@playwright/test'

const indirizzoLocale = 'http://127.0.0.1:4173/calcio/'
const indirizzoEsterno = process.env.E2E_BASE_URL

// Vanno impostati entrambi: cambiando solo viewport, screen resta quello del dispositivo di partenza.
const schermo = {
  viewport: { width: 360, height: 640 },
  screen: { width: 360, height: 640 },
}

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Anche in CI si vede la durata di ogni test.
  reporter: 'list',
  use: { baseURL: indirizzoEsterno || indirizzoLocale },
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'], ...schermo } },
    { name: 'webkit', use: { ...devices['iPhone 13'], ...schermo } },
  ],
  webServer: indirizzoEsterno
    ? undefined
    : {
        command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
        url: indirizzoLocale,
        reuseExistingServer: false,
      },
})
