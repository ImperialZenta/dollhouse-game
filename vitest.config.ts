import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: [
      'src/**/*.test.ts',
      'tests/privacy/**/*.test.ts',
      'tests/readme/**/*.test.ts',
      'tests/android/**/*.test.ts',
    ],
  },
})
