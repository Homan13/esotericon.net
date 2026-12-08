import { readFileSync } from 'node:fs';
import { z } from 'astro/zod';
import { expect, test } from '@playwright/test';
import { conferenceSchema, scheduleSchema, speakerSchema } from '../src/content/schemas';
import { pagePaths } from './pages';
import { CONFERENCE, HOLDING } from './sites';

const url = (path: string) => CONFERENCE.url + path;

test.describe('holding mode (the deployed build)', () => {
  test('builds no conference pages and contains nothing from the sample', () => {
    expect(pagePaths(HOLDING.dist)).toEqual(['/', '/404.html', '/about/', '/privacy/']);
    for (const path of ['index.html', 'about/index.html']) {
      const html = readFileSync(new URL(`../${HOLDING.dist}/${path}`, import.meta.url), 'utf8');
      expect(html).not.toMatch(/2099|Sample Unfolds|Ada Example/);
    }
  });

  test('shows no conference links', async ({ page }) => {
    await page.goto(HOLDING.url + '/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('link', { name: 'Speakers' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Schedule' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Past conferences' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Event waiver' })).toHaveCount(0);
  });
});

test.describe('conference mode (the sample conference)', () => {
  test('builds the conference pages', () => {
    expect(pagePaths(CONFERENCE.dist)).toEqual(
      expect.arrayContaining(['/speakers/', '/schedule/', '/waiver/']),
    );
  });

  test('the home page shows the year, theme, dates, venue and logo', async ({ page }) => {
    await page.goto(url('/'));
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toContainText('Esotericon 2099');
    await expect(heading).toContainText('The Sample Unfolds');
    await expect(page.getByText('June 19–20, 2099')).toBeVisible();
    await expect(page.getByText('Test Lodge Hall, 1 Example Street')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Sample conference logo' })).toBeVisible();
    await expect(page.getByText(/This is the sample conference.s introduction/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Get updates by email' })).toBeVisible();
  });

  test('the home page lists speakers, linking to their entries', async ({ page }) => {
    await page.goto(url('/'));
    const speakers = page.getByRole('region', { name: 'Speakers' });
    await expect(speakers.getByRole('link', { name: 'Ada Example' })).toHaveAttribute(
      'href',
      '/speakers/#ada-example',
    );
    await expect(speakers.getByText('On Sample Symbols')).toBeVisible();
  });

  test('the nav adds Speakers and Schedule, and the footer links the waiver', async ({ page }) => {
    await page.goto(url('/'));
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('link')).toHaveText([
      'About',
      'Speakers',
      'Schedule',
      'Past conferences',
    ]);
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: 'Event waiver' }),
    ).toHaveAttribute('href', '/waiver/');
  });

  test('the Speakers page lists speakers in order, with photo, talk, bio and links', async ({
    page,
  }) => {
    await page.goto(url('/speakers/'));
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Ada Example', 'Basil Test']);
    const ada = page.locator('#ada-example');
    await expect(ada.getByRole('img', { name: 'Portrait of Ada Example' })).toBeVisible();
    await expect(ada.getByText('On Sample Symbols')).toBeVisible();
    await expect(ada.getByText('Her biography is written in Markdown.')).toBeVisible();
    await expect(ada.getByRole('link', { name: 'Website' })).toHaveAttribute(
      'href',
      'https://example.com/ada',
    );
  });

  test('the schedule is in time order and links each speaker', async ({ page }) => {
    await page.goto(url('/schedule/'));
    await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(
      'Saturday, June 20, 2099',
    );
    await expect(page.locator('.slot .time')).toHaveText([
      '9:00 am',
      '10:40 am',
      '11:00 am',
      '4:30 pm',
    ]);
    const keynote = page.locator('.slot').filter({ hasText: 'Keynote' });
    await keynote.getByRole('link', { name: 'Basil Test' }).click();
    await expect(page).toHaveURL(/\/speakers\/#basil-test$/);
    await expect(page.locator('#basil-test')).toBeInViewport();
  });

  test('the schedule page has travel, hotels and the add-on event', async ({ page }) => {
    await page.goto(url('/schedule/'));
    await expect(page.getByText('Example International (EXA)')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Example Inn' })).toBeVisible();
    await expect(page.getByText('SAMPLE', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Evening gathering' })).toBeVisible();
    await expect(page.getByText('Friday, June 19, 2099, 6:30 pm')).toBeVisible();
  });

  test('the waiver page shows the year’s waiver', async ({ page }) => {
    await page.goto(url('/waiver/'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Event waiver');
    await expect(page.getByText('Last updated January 2099')).toBeVisible();
    await expect(page.getByText('This is the sample waiver.')).toBeVisible();
  });
});

test.describe('past conferences (the sample 2098, with 2099 current)', () => {
  test('/past/ lists past years only, never the current one', async ({ page }) => {
    await page.goto(url('/past/'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Past conferences');
    const years = page.getByRole('heading', { level: 2 });
    await expect(years).toHaveCount(1);
    await expect(years).toContainText('2098');
    await expect(years).toContainText('The Archive Remembers');
    await expect(page.getByText('2099')).toHaveCount(0);
    await years.getByRole('link').click();
    await expect(page).toHaveURL(/\/past\/2098\/$/);
  });

  test('a past year shows its theme, introduction, speakers and programme', async ({ page }) => {
    await page.goto(url('/past/2098/'));
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toContainText('Esotericon 2098');
    await expect(heading).toContainText('The Archive Remembers');
    await expect(page.getByText(/This is the past sample conference.s introduction/)).toBeVisible();
    await expect(page.getByRole('heading', { level: 3, name: 'Cyril Past' })).toBeVisible();
    await expect(
      page.getByText('Cyril Past spoke at the sample conference in 2098.'),
    ).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Programme' })).toBeVisible();
    await expect(page.locator('.slot .time')).toHaveText(['9:00 am', '2:00 pm']);
  });

  test('schedule speakers link to their entry on the same page', async ({ page }) => {
    await page.goto(url('/past/2098/'));
    const link = page.locator('.slot').getByRole('link', { name: 'Cyril Past' });
    await expect(link).toHaveAttribute('href', '#cyril-past');
    await link.click();
    await expect(page.locator('#cyril-past')).toBeInViewport();
  });

  test('a past year leaves out hotels, travel and the waiver', async ({ page }) => {
    await page.goto(url('/past/2098/'));
    await expect(page.getByText('Archived Inn')).toHaveCount(0);
    await expect(page.getByText('PASTCODE')).toHaveCount(0);
    await expect(page.getByText(/past sample waiver/)).toHaveCount(0);
  });

  test('the current year is not in the archive', () => {
    expect(pagePaths(CONFERENCE.dist)).not.toContain('/past/2099/');
    expect(pagePaths(CONFERENCE.dist)).toContain('/past/2098/');
  });
});

test.describe('content schemas reject incomplete entries', () => {
  const image = () => z.string();
  const conference = {
    year: 2028,
    theme: 'A theme',
    dates: { start: '2028-06-17' },
    venue: { name: 'Hall', address: 'Somewhere' },
  };

  test('a conference needs a theme, dates and a venue', () => {
    expect(conferenceSchema(image).safeParse(conference).success).toBe(true);
    for (const field of ['theme', 'dates', 'venue'] as const) {
      const incomplete: Partial<typeof conference> = { ...conference };
      delete incomplete[field];
      expect(conferenceSchema(image).safeParse(incomplete).success, field).toBe(false);
    }
  });

  test('a speaker needs a name and a talk title', () => {
    expect(speakerSchema(image).safeParse({ name: 'A', talkTitle: 'T' }).success).toBe(true);
    expect(speakerSchema(image).safeParse({ name: 'A' }).success).toBe(false);
  });

  test('schedule times must be 24-hour "HH:MM"', () => {
    const day = (start: string) => ({
      days: [{ date: '2028-06-17', slots: [{ start, title: 'X' }] }],
    });
    expect(scheduleSchema.safeParse(day('09:30')).success).toBe(true);
    expect(scheduleSchema.safeParse(day('9:30')).success).toBe(false);
    expect(scheduleSchema.safeParse(day('9:30 am')).success).toBe(false);
  });
});
