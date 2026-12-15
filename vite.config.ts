/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // Two projects so they can be run separately:
    //   unit        — colocated *.test.ts(x) next to the code they cover
    //   integration — src/__tests__/integration/**: whole pages/routes rendered
    //                 through the router with the Amplify data client mocked
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: ['src/__tests__/integration/**'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
          include: ['src/__tests__/integration/**/*.test.{ts,tsx}'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/__tests__/**', 'src/main.tsx', 'src/vite-env.d.ts'],
    },
  },
})
