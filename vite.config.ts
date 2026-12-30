import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  base: '/calcio/',
  test: {
    environment: 'node',
    // I test su molti seed durano qualche secondo; in CI anche il doppio.
    testTimeout: 30_000,
    // `npm run test:difficolta` esegue solo le misure a richiesta (S8.5)
    include: [mode === 'difficolta' ? 'tests/a-richiesta/**/*.test.ts' : 'tests/unit/**/*.test.ts'],
  },
}))
