import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/calcio/',
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
})
