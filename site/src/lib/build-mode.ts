/**
 * Which content a build uses. Only the default, 'site', is ever deployed to the real site.
 *
 *   site     src/content                     (npm run build)
 *   fixture  tests/fixtures/content (2099)   (ESOTERICON_FIXTURE=1, for tests)
 *   demo     demo/content (2026 or 2028)     (ESOTERICON_DEMO=<year>, for showing colleagues)
 */
const demo = process.env.ESOTERICON_DEMO;
const fixture = Boolean(process.env.ESOTERICON_FIXTURE);

function mode(): 'site' | 'fixture' | 'demo' {
  if (fixture) return 'fixture';
  if (demo) return 'demo';
  return 'site';
}

export const buildMode = mode();

/** The conference year a fixture or demo build shows; null for the real site. */
export const buildYear: number | null = {
  site: null,
  fixture: 2099,
  demo: Number(demo),
}[buildMode];

export const contentBase = {
  site: './src/content/conferences',
  fixture: './tests/fixtures/content/conferences',
  demo: './demo/content/conferences',
}[buildMode];

/**
 * Links between the demo sites, for the switcher in the demo banner. The addresses come
 * from the demo stack's outputs at deploy time (ESOTERICON_DEMO_URL_<year>); a local
 * preview without them links to nothing.
 */
export const demoLinks: { year: number; url: string | undefined }[] = [2026, 2028].map((year) => ({
  year,
  url: process.env[`ESOTERICON_DEMO_URL_${year}`],
}));
