/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setup-tests.ts'],
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      // CI (.github/workflows/ci.yml frontend-test job) uploads
      // ./apps/frontend/coverage/lcov.info — keep the output there.
      reportsDirectory: 'coverage',
      exclude: [
        'src/**/*.spec.ts',
        'src/**/*.test.ts',
        'src/main.ts',
        'src/setup-tests.ts',
        'src/test-init.ts',
        'src/vitest-environment-angular.ts',
        'src/styles/**',
        'src/environments/**',
      ],
    },
    deps: {
      optimizer: {
        client: {
          enabled: true,
        },
      },
    },
    fileParallelism: false,
    testTimeout: 10000,
  },
  resolve: {
    alias: {
      '@rutapulso/frontend/*': path.resolve(import.meta.dirname, 'src/*'),
      '@rutapulso/frontend/core': path.resolve(import.meta.dirname, 'src/app/core'),
      '@rutapulso/frontend/shared': path.resolve(import.meta.dirname, 'src/app/shared'),
      '@rutapulso/frontend/features': path.resolve(import.meta.dirname, 'src/app/features'),
      '@rutapulso/frontend/layout': path.resolve(import.meta.dirname, 'src/app/layout'),
      '@rutapulso/frontend/routing': path.resolve(import.meta.dirname, 'src/app/routing'),
      '@rutapulso/design-tokens': path.resolve(import.meta.dirname, '../../packages/design-tokens/src'),
    },
  },
});
