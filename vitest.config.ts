import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      BOT_TOKEN: '123456:TEST_TOKEN',
      DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    },
  },
});
