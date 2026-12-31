import { defineConfig } from 'vitest/config'

/** Le misure a richiesta, fuori da `npm test`: un comando, e un `--mode`, per ciascuna. */
const A_RICHIESTA: Record<string, string> = {
  // S8.5
  difficolta: 'tests/a-richiesta/punizioni-fuori-griglia.test.ts',
  // S16.9 e S16.13
  prese: 'tests/a-richiesta/prese.test.ts',
  // S17.7
  tocco: 'tests/a-richiesta/tocco.test.ts',
}

export default defineConfig(({ mode }) => ({
  base: '/calcio/',
  test: {
    environment: 'node',
    // I test su molti seed durano qualche secondo; in CI anche il doppio.
    testTimeout: 30_000,
    include: [A_RICHIESTA[mode] ?? 'tests/unit/**/*.test.ts'],
  },
}))
