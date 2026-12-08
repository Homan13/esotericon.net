/**
 * Renders the brand images in site/public from src/lib/geometry.ts, with the real
 * self-hosted fonts:
 *
 *   favicon.svg           the favicon (modern browsers)
 *   favicon.ico           16, 32 and 48px PNGs in an ICO (older browsers, feed readers)
 *   apple-touch-icon.png  180px home-screen icon
 *   og.png                1200 × 630 share image for Facebook, X and TikTok link previews
 *
 * The output is committed. Run `npm run brand -w @esotericon/site` after changing the
 * geometry, colours or site description, then check the images and commit them.
 */
import { chromium } from '@playwright/test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { site } from '../src/config';
import { faviconSvg, figureSvg, markSvg } from '../src/lib/geometry';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const require = createRequire(import.meta.url);
const fontFile = (pkg: string, file: string) =>
  pathToFileURL(join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file)).href;

const marcellus = fontFile('@fontsource/marcellus', 'marcellus-latin-400-normal.woff2');
const alegreya = fontFile('@fontsource-variable/alegreya', 'alegreya-latin-wght-normal.woff2');

const page = (body: string, css = '') => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  @font-face { font-family: 'Marcellus'; src: url('${marcellus}') format('woff2'); }
  @font-face { font-family: 'Alegreya'; src: url('${alegreya}') format('woff2'); font-weight: 400 900; }
  html, body { margin: 0; background: #0f1a33; }
  ${css}
</style></head><body>${body}</body></html>`;

/** Wrap PNG images in an ICO container (each PNG stored as-is, which ICO allows). */
function ico(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4); // colour planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
}

const workDir = await mkdtemp(join(tmpdir(), 'esotericon-brand-'));
const browser = await chromium.launch();

async function render(name: string, html: string, width: number, height: number): Promise<Buffer> {
  const file = join(workDir, `${name}.html`);
  await writeFile(file, html);
  const tab = await browser.newPage({ viewport: { width, height } });
  await tab.goto(pathToFileURL(file).href);
  await tab.evaluate(() => document.fonts.ready);
  const png = await tab.screenshot({ type: 'png', omitBackground: false });
  await tab.close();
  return png;
}

try {
  const favicon = faviconSvg();
  await writeFile(join(publicDir, 'favicon.svg'), `${favicon}\n`);

  const icoImages = [];
  for (const size of [16, 32, 48]) {
    const html = page(
      favicon.replace('<svg ', `<svg width="${size}" height="${size}" `),
      'svg { display: block; }',
    );
    icoImages.push({ size, png: await render(`favicon-${size}`, html, size, size) });
  }
  await writeFile(join(publicDir, 'favicon.ico'), ico(icoImages));

  const touch = page(
    `<div class="icon">${markSvg(124, 0.9)}</div>`,
    '.icon { display: grid; place-items: center; width: 180px; height: 180px; }',
  );
  await writeFile(join(publicDir, 'apple-touch-icon.png'), await render('touch', touch, 180, 180));

  const og = page(
    `<main>
      <div class="figure">${figureSvg(470, 2.75)}</div>
      <div class="text">
        <p class="name">${site.name}</p>
        <p class="description">${site.description.replace(/^Esotericon is a/, 'A')}</p>
      </div>
    </main>`,
    `main { display: flex; align-items: center; gap: 72px; width: 1200px; height: 630px; padding: 0 80px; box-sizing: border-box; }
     .figure svg { display: block; }
     .name { margin: 0 0 24px; font: 400 84px/1 'Marcellus', serif; letter-spacing: 0.14em; color: #c8a24a; }
     .description { margin: 0; font: 400 34px/1.35 'Alegreya', serif; color: #e9e1cc; max-width: 14em; }`,
  );
  await writeFile(join(publicDir, 'og.png'), await render('og', og, 1200, 630));

  console.log('Wrote favicon.svg, favicon.ico, apple-touch-icon.png and og.png to site/public/');
} finally {
  await browser.close();
  await rm(workDir, { recursive: true, force: true });
}
