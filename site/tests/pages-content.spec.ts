import { expect, test } from '@playwright/test';

test('About is in the main navigation and marked current on its own page', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About Esotericon');
  await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveTitle('About Esotericon | Esotericon');
});

test('Privacy is linked from the footer of every page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
  await expect(page).toHaveURL(/\/privacy\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
});

test('Privacy covers collection, storage, removal and Turnstile', async ({ page }) => {
  await page.goto('/privacy/');
  for (const heading of [
    'What we collect',
    /What we don.t collect/, // Markdown curls the apostrophe
    'Spam protection',
    'Where your information is kept',
    'Unsubscribing and removal',
  ]) {
    await expect(page.getByRole('heading', { level: 2, name: heading })).toBeVisible();
  }
  await expect(page.getByText('Cloudflare Turnstile')).toBeVisible();
});
