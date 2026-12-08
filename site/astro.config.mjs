// @ts-check
import { defineConfig } from 'astro/config';

// Fixture and demo builds go to their own folders, so the deployed dist never contains
// them. See src/lib/build-mode.ts.
const fixture = Boolean(process.env.ESOTERICON_FIXTURE);
const demo = process.env.ESOTERICON_DEMO;
const outDir = fixture ? './dist-fixture' : demo ? `./dist-demo-${demo}` : './dist';

export default defineConfig({
  site: 'https://www.esotericon.net',
  outDir,
  build: { format: 'directory' },
});
