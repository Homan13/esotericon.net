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
