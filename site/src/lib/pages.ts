/**
 * Links to pages that later tickets add (About, Contact, Privacy) appear in the header
 * and footer only once the page exists, so no link is ever broken.
 */
const pageFiles = Object.keys(import.meta.glob('/src/pages/**/*.{astro,md,mdx}'));

// Dynamic routes ([...index].astro) are conference-mode pages; those links are decided by
// the current conference instead (see Base.astro).
const routes = new Set(
  pageFiles
    .filter((file) => !file.includes('['))
    .map((file) => {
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
