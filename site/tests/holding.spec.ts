import { expect, test } from '@playwright/test';

const figure = 'svg.squared-circle';

test('the holding page shows the figure with a text alternative', async ({ page }) => {
  await page.goto('/');
  const svg = page.getByRole('img', { name: /seven classical planets/ });
  await expect(svg).toBeVisible();
  await expect(page.locator(`${figure} .planet`)).toHaveCount(7);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esotericon returns in 2028');
});

test('the figure draws itself in once, and ends fully drawn', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const animations = await page.evaluate(
    (selector) =>
      document
        .querySelector(selector)!
        .getAnimations({ subtree: true })
        .map((a) => (a as CSSAnimation).animationName),
    figure,
  );
  expect(animations).toContain('draw');
  expect(animations).toContain('appear');

  const finished = await page.evaluate(async (selector) => {
    const svg = document.querySelector(selector)!;
    const running = svg.getAnimations({ subtree: true });
    await Promise.all(running.map((a) => a.finished));
    const longest = Math.max(
      ...running.map((a) => Number(a.effect?.getComputedTiming().endTime ?? 0)),
    );
    const offsets = [...svg.querySelectorAll('.draw')].map(
      (el) => getComputedStyle(el).strokeDashoffset,
    );
    const opacities = [...svg.querySelectorAll('.draw, .planet, .centre')].map(
      (el) => getComputedStyle(el).opacity,
    );
    return { longest, offsets, opacities };
  }, figure);
  expect(finished.longest).toBeLessThanOrEqual(2600);
  expect(new Set(finished.offsets)).toEqual(new Set(['0px']));
  expect(new Set(finished.opacities)).toEqual(new Set(['1']));
});

test('with reduced motion the figure is shown complete, with no animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const state = await page.evaluate((selector) => {
    const svg = document.querySelector(selector)!;
    return {
      animations: svg.getAnimations({ subtree: true }).length,
      dasharrays: [...svg.querySelectorAll('.draw')].map(
        (el) => getComputedStyle(el).strokeDasharray,
      ),
      opacities: [...svg.querySelectorAll('.planet, .centre')].map(
        (el) => getComputedStyle(el).opacity,
      ),
    };
  }, figure);
  expect(state.animations).toBe(0);
  expect(new Set(state.dasharrays)).toEqual(new Set(['none']));
  expect(new Set(state.opacities)).toEqual(new Set(['1']));
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the holding page still renders completely', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('img', { name: /seven classical planets/ })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});
