import { expect, test } from '@playwright/test';
import { builtPages } from './pages';

const pages = builtPages();

for (const path of pages) {
  test.describe(path, () => {
    test('has no horizontal scrolling at 360px wide', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('loads nothing from other hosts (self-hosted fonts, no trackers)', async ({ page }) => {
      const external: string[] = [];
      page.on('request', (request) => {
        const { hostname } = new URL(request.url());
        if (!['localhost', '127.0.0.1', '[::1]'].includes(hostname)) external.push(request.url());
      });
      await page.goto(path, { waitUntil: 'networkidle' });
      expect(external).toEqual([]);
    });

    test('uses the self-hosted typefaces', async ({ page }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      const loaded = await page.evaluate(async () => {
        await document.fonts.ready;
        return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
      });
      expect(loaded.join()).toContain('Marcellus');
      expect(loaded.join()).toContain('Alegreya Variable');
    });

    test('shows a visible focus outline on keyboard focus', async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press('Tab'); // skip link
      await page.keyboard.press('Tab'); // wordmark
      const outline = await page.evaluate(() => {
        const style = getComputedStyle(document.activeElement as Element);
        return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
      });
      expect(outline.style).not.toBe('none');
      expect(outline.width).toBeGreaterThanOrEqual(2);
    });

    test('keeps body text to a readable measure', async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 });
      await page.goto(path);
      const tooWide = await page.evaluate(() => {
        const ch = (el: Element) => {
          const probe = document.createElement('span');
          probe.textContent = '0';
          el.appendChild(probe);
          const width = probe.getBoundingClientRect().width;
          probe.remove();
          return width;
        };
        return [...document.querySelectorAll('main p')]
          .map((p) => p.getBoundingClientRect().width / ch(p))
          .filter((chars) => chars > 75);
      });
      expect(tooWide).toEqual([]);
    });
  });
}

test('fallback fonts are scaled to the web fonts while they load', async ({ page }) => {
  await page.goto('/');
  const adjust = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).fontSizeAdjust);
  expect(await adjust('body')).toBe('0.46');
  expect(await adjust('h1')).toBe('0.5');
});

test('the footer shows the current year', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer')).toContainText(`© ${new Date().getFullYear()} Esotericon`);
});

test('the skip link moves focus to the main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
