import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { builtPages } from './pages';

const dist = new URL('../dist/', import.meta.url);

/** Width and height from a PNG's IHDR chunk. */
function pngSize(file: string) {
  const png = readFileSync(new URL(file, dist));
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

test('the brand images are built at the right sizes', () => {
  expect(pngSize('og.png')).toEqual({ width: 1200, height: 630 });
  expect(pngSize('apple-touch-icon.png')).toEqual({ width: 180, height: 180 });

  const ico = readFileSync(new URL('favicon.ico', dist));
  expect(ico.readUInt16LE(2)).toBe(1); // ICO type
  const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico.readUInt8(6 + i * 16));
  expect(sizes).toEqual([16, 32, 48]);

  expect(readFileSync(new URL('favicon.svg', dist), 'utf8')).toMatch(/^<svg /);
});

test('the header shows the mark beside the wordmark', async ({ page }) => {
  await page.goto('/');
  const wordmark = page.getByRole('link', { name: 'Esotericon' }).first();
  await expect(wordmark.locator('svg.mark')).toBeVisible();
  await expect(wordmark.locator('svg.mark')).toHaveAttribute('aria-hidden', 'true');
});

for (const path of builtPages()) {
  test(`${path} has favicons and link-preview metadata`, async ({ page }) => {
    await page.goto(path);
    const head = page.locator('head');
    await expect(head.locator('link[rel="icon"][href="/favicon.svg"]')).toHaveCount(1);
    await expect(head.locator('link[rel="icon"][href="/favicon.ico"]')).toHaveCount(1);
    await expect(head.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
    await expect(head.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      'https://www.esotericon.net/og.png',
    );
    await expect(head.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      /Esotericon/,
    );
    await expect(head.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /.+/);
    await expect(head.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
  });
}
