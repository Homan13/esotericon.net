/**
 * Schemas for conference content (SPEC.md §3, ADR 0007). Everything for one year lives in
 * one folder, src/content/conferences/<year>/:
 *
 *   conference.md     theme, dates, venue, logo, travel; the body is the year's introduction
 *   waiver.md         the liability waiver for that year
 *   schedule.yaml     the day-by-day programme
 *   speakers/*.md     one file per speaker; the body is their biography
 *
 * The build fails if any file is missing a required field or has the wrong type.
 * Kept separate from content.config.ts so the tests can check the schemas directly.
 */
import { z } from 'astro/zod';

/** "09:30" (24-hour). */
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour time, like "09:30"');

/** `image` is Astro's image() helper in the real config; tests pass a stand-in. */
export function conferenceSchema<Image extends z.ZodType>(image: () => Image) {
  return z.object({
    year: z.number().int().min(2019),
    theme: z.string().min(1),
    /** One line shown under the theme on the home page. */
    tagline: z.string().optional(),
    dates: z.object({ start: z.coerce.date(), end: z.coerce.date().optional() }),
    venue: z.object({
      name: z.string().min(1),
      address: z.string().min(1),
      mapUrl: z.url().optional(),
    }),
    /** The yearly conference logo. Without one, the home page shows the squared circle. */
    logo: image().optional(),
    logoAlt: z.string().optional(),
    travel: z
      .object({
        airports: z
          .array(z.object({ name: z.string(), code: z.string(), note: z.string().optional() }))
          .default([]),
        hotels: z
          .array(
            z.object({
              name: z.string(),
              url: z.url().optional(),
              rate: z.string().optional(),
              bookingCode: z.string().optional(),
              note: z.string().optional(),
            }),
          )
          .default([]),
        notes: z.string().optional(),
      })
      .default({ airports: [], hotels: [] }),
    /** Events around the main day, like a Friday-night gathering. */
    addOns: z
      .array(
        z.object({
          title: z.string(),
          date: z.coerce.date(),
          time: time.optional(),
          place: z.string().optional(),
          description: z.string().optional(),
        }),
      )
      .default([]),
  });
}

export function speakerSchema<Image extends z.ZodType>(image: () => Image) {
  return z.object({
    name: z.string().min(1),
    photo: image().optional(),
    talkTitle: z.string().min(1),
    talkAbstract: z.string().optional(),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    /** Position on the Speakers page; lower comes first. */
    order: z.number().default(100),
  });
}

export const slotKinds = ['session', 'break', 'meal', 'ceremony', 'social'] as const;

export const scheduleSchema = z.object({
  days: z
    .array(
      z.object({
        date: z.coerce.date(),
        slots: z
          .array(
            z.object({
              start: time,
              end: time.optional(),
              title: z.string().min(1),
              /** The speaker's file name, without .md (e.g. "jane-doe"). */
              speaker: z.string().optional(),
              room: z.string().optional(),
              kind: z.enum(slotKinds).default('session'),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export const waiverSchema = z.object({
  title: z.string().default('Event waiver'),
  /** For example "January 2028". */
  updated: z.string().optional(),
});
