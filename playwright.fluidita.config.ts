import { defineConfig, devices } from '@playwright/test'

// Solo S12.7 e S15.19, a richiesta e in locale: `npm run test:fluidita`. Nient'altro deve girare insieme alla prova.
const schermo = { width: 390, height: 844 }

export default defineConfig({
  testDir: 'tests/a-richiesta',
  testMatch: 'fluidita.spec.ts',
  workers: 1,
  reporter: 'list',
  use: { ...devices['Pixel 7'], viewport: schermo, screen: schermo, deviceScaleFactor: 3 },
})
