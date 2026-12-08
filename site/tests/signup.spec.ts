import { expect, test } from '@playwright/test';

// These check the form without submitting it, so tests never add subscribers.

test('the sign-up form posts straight to Buttondown', async ({ page }) => {
  await page.goto('/');
  const form = page.getByRole('form', { name: 'Hear when 2028 is announced' });
  await expect(form).toHaveAttribute('method', 'post');
  await expect(form).toHaveAttribute(
    'action',
    'https://buttondown.com/api/emails/embed-subscribe/esotericon',
  );
  const email = form.getByLabel('Email address');
  await expect(email).toHaveAttribute('name', 'email');
  await expect(email).toHaveAttribute('type', 'email');
  await expect(email).toHaveAttribute('autocomplete', 'email');
  await expect(email).toHaveAttribute('required', '');
  await expect(form.getByRole('button', { name: 'Join the list' })).toHaveAttribute(
    'type',
    'submit',
  );
});

test('an empty or invalid address is stopped before it leaves the page', async ({ page }) => {
  await page.goto('/');
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  const email = page.getByLabel('Email address');
  const join = page.getByRole('button', { name: 'Join the list' });

  await join.click();
  expect(await email.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(true);

  await email.fill('not-an-email');
  await join.click();
  expect(await email.evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true);
  expect(requests.filter((url) => url.includes('buttondown'))).toEqual([]);
});

test('the form explains confirmation and links to Privacy', async ({ page }) => {
  await page.goto('/');
  const note = page.locator('#signup-note');
  await expect(note).toContainText('confirm');
  await expect(note.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy/');
  await expect(page.getByLabel('Email address')).toHaveAttribute('aria-describedby', 'signup-note');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the sign-up form is still there and usable', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByLabel('Email address')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Join the list' })).toBeEnabled();
  });
});

test('the input and button are large enough to tap', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  for (const target of [
    page.getByLabel('Email address'),
    page.getByRole('button', { name: 'Join the list' }),
  ]) {
    const box = await target.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
});
