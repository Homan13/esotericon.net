/**
 * Links to pages that later tickets add (About, Contact, Privacy) appear in the header
 * and footer only once the page exists, so no link is ever broken.
 */
const pageFiles = Object.keys(import.meta.glob('/src/pages/**/*.{astro,md,mdx}'));

const routes = new Set(
  pageFiles.map((file) => {
    const path = file
      .replace(/^\/src\/pages/, '')
      .replace(/\.(astro|md|mdx)$/, '')
      .replace(/\/index$/, '');
    return path === '' ? '/' : `${path}/`;
  }),
);

export function pageExists(path: string): boolean {
  return routes.has(path);
}
