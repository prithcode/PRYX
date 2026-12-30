import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/unit/**/*.test.ts'],
    // A zone with daylight saving, so the date tests exercise 23 and 25 hour days.
    env: { TZ: 'America/New_York' },
  },
})
