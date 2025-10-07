import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: [],

    coverage: {
      provider: 'v8', // o 'istanbul'
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', '__mocks__/', 'src/infrastructure/utilities/Response.ts'],
    },

    exclude: ['node_modules', '.serverless', '.build', 'dist'],
  },

  resolve: {
    alias: {},
  },
});
