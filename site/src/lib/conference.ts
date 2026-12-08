/**
 * Loads the conference the site is announcing (site.currentConference), with its speakers,
 * schedule and waiver, and checks they fit together. Returns null in holding mode.
 */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { site } from '../config';
import { usingFixture } from '../content.config';

/** The sample conference's year, used only by fixture builds. */
export const FIXTURE_YEAR = 2099;

export type Speaker = CollectionEntry<'speakers'> & { slug: string };

export interface Slot {
  start: string;
  end?: string;
  title: string;
  room?: string;
  kind: 'session' | 'break' | 'meal' | 'ceremony' | 'social';
  speaker?: Speaker;
}

export interface CurrentConference {
  conference: CollectionEntry<'conferences'>;
  speakers: Speaker[];
  schedule: { date: Date; slots: Slot[] }[];
  waiver?: CollectionEntry<'waivers'>;
}

let cached: Promise<CurrentConference | null> | undefined;

export function getCurrentConference(): Promise<CurrentConference | null> {
  cached ??= load();
  return cached;
}

async function load(): Promise<CurrentConference | null> {
  const year = usingFixture ? FIXTURE_YEAR : site.currentConference;
  if (year === null) return null;

  const id = String(year);
  const conference = await getEntry('conferences', id);
  if (!conference) {
    throw new Error(
      `site.currentConference is ${year}, but src/content/conferences/${year}/conference.md doesn't exist.`,
    );
  }

  const speakers: Speaker[] = (await getCollection('speakers', (s) => s.id.startsWith(`${id}/`)))
    .map((speaker) => ({ ...speaker, slug: speaker.id.slice(id.length + 1) }))
    .sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name));
  const bySlug = new Map(speakers.map((speaker) => [speaker.slug, speaker]));

  const scheduleEntry = await getEntry('schedules', id);
  const schedule = (scheduleEntry?.data.days ?? [])
    .map((day) => ({
      date: day.date,
      slots: day.slots
        .map((slot) => {
          const speaker = slot.speaker ? bySlug.get(slot.speaker) : undefined;
          if (slot.speaker && !speaker) {
            throw new Error(
              `The ${year} schedule lists speaker "${slot.speaker}" at ${slot.start}, but there's no speakers/${slot.speaker}.md.`,
            );
          }
          return { ...slot, speaker };
        })
        .sort((a, b) => a.start.localeCompare(b.start)),
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  return { conference, speakers, schedule, waiver: await getEntry('waivers', id) };
}

// Dates in content are calendar dates, so format them in UTC to avoid shifting a day.
const dateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

export const formatDate = (date: Date) => dateFormat.format(date);

/** "June 16–17, 2028", or a single date. */
export function formatDateRange(start: Date, end?: Date): string {
  if (!end || end.getTime() === start.getTime()) return dateFormat.format(start);
  const year = start.getUTCFullYear();
  if (start.getUTCMonth() === end.getUTCMonth()) {
    return `${shortDate.format(start)}–${end.getUTCDate()}, ${year}`;
  }
  return `${shortDate.format(start)} – ${shortDate.format(end)}, ${year}`;
}

/** "09:30" → "9:30 am" */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const suffix = hours < 12 ? 'am' : 'pm';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/** ISO date for <time datetime>. */
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
