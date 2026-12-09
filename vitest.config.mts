// Testes unitários com Vitest (ambiente node), cobertura v8 sobre
// src/domain e src/application.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*', 'src/application/**/*'],
    },
  },
});
