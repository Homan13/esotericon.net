import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist', import.meta.url));

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** Every page in the built site, as a URL path (e.g. `/`, `/about/`, `/404.html`). */
export function builtPages(): string[] {
  return walk(dist)
    .filter((file) => file.endsWith('index.html'))
    .map((file) => '/' + relative(dist, file).split(sep).slice(0, -1).join('/'))
    .map((path) => (path === '/' ? path : `${path}/`))
    .concat(walk(dist).some((file) => file === join(dist, '404.html')) ? ['/404.html'] : [])
    .sort();
}
