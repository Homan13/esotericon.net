// @ts-check
import { defineConfig } from 'astro/config';

// Fixture builds (the sample conference in tests/fixtures) go to their own folder, so the
// deployed dist never contains them.
const fixture = Boolean(process.env.ESOTERICON_FIXTURE);

export default defineConfig({
  site: 'https://www.esotericon.net',
  outDir: fixture ? './dist-fixture' : './dist',
  build: { format: 'directory' },
});
