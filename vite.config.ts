import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/calcio/',
  test: {
    environment: 'node',
    // I test su molti seed durano qualche secondo; in CI anche il doppio.
    testTimeout: 30_000,
    include: ['tests/unit/**/*.test.ts'],
  },
})
