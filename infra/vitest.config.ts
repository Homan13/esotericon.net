import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      // lcov is read by SonarQube Cloud (sonar-project.properties).
      reporter: ['text-summary', 'lcov'],
      include: ['lib/**', 'edge/**'],
    },
  },
});
