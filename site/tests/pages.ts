import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFERENCE, HOLDING } from './sites';

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** Every page in one build, as a URL path (e.g. `/`, `/about/`, `/404.html`). */
export function pagePaths(distName: string): string[] {
  const dist = fileURLToPath(new URL(`../${distName}`, import.meta.url));
  const files = walk(dist);
  return files
    .filter((file) => file.endsWith('index.html'))
    .map((file) => '/' + relative(dist, file).split(sep).slice(0, -1).join('/'))
    .map((path) => (path === '/' ? path : `${path}/`))
    .concat(existsSync(join(dist, '404.html')) ? ['/404.html'] : [])
    .sort();
}

/** Every page of both builds, as absolute URLs, so shared checks cover both modes. */
export function builtPages(): string[] {
  return [HOLDING, CONFERENCE].flatMap((site) =>
    pagePaths(site.dist).map((path) => site.url + path),
  );
}
