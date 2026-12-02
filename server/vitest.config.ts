import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Each file gets its own SQLite file, but running files one by one keeps migrate deploy calls simple.
    fileParallelism: false,
  },
})
