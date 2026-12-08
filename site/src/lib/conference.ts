/**
 * Loads the conference the site is announcing (site.currentConference), with its speakers,
 * schedule and waiver, and checks they fit together. Returns null in holding mode.
 */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { site } from '../config';
import { buildYear } from './build-mode';

export type Speaker = CollectionEntry<'speakers'> & { slug: string };

export interface Slot {
  start: string;
  end?: string;
  title: string;
  room?: string;
  kind: 'session' | 'break' | 'meal' | 'ceremony' | 'social';
  speaker?: Speaker;
}

/** One conference year with its speakers, schedule and waiver. */
export interface ConferenceYear {
  conference: CollectionEntry<'conferences'>;
  speakers: Speaker[];
  schedule: { date: Date; slots: Slot[] }[];
  waiver?: CollectionEntry<'waivers'>;
}

/** The conference the site is announcing. */
export type CurrentConference = ConferenceYear;

/** The year the site is announcing, or null in holding mode. */
const currentYear = (): number | null => buildYear ?? site.currentConference;

let current: Promise<CurrentConference | null> | undefined;
let past: Promise<ConferenceYear[]> | undefined;

export function getCurrentConference(): Promise<CurrentConference | null> {
  current ??= loadCurrent();
  return current;
}

/**
 * Every conference year other than the current one, newest first (ADR 0007). In holding
 * mode that is every year in the content folder.
 */
export function getPastConferences(): Promise<ConferenceYear[]> {
  past ??= loadPast();
  return past;
}

async function loadCurrent(): Promise<CurrentConference | null> {
  const year = currentYear();
  if (year === null) return null;
  const conference = await getEntry('conferences', String(year));
  if (!conference) {
    throw new Error(
      `site.currentConference is ${year}, but src/content/conferences/${year}/conference.md doesn't exist.`,
    );
  }
  return loadYear(conference);
}

async function loadPast(): Promise<ConferenceYear[]> {
  const year = currentYear();
  const conferences = (
    await getCollection('conferences', (entry) => entry.data.year !== year)
  ).sort((a, b) => b.data.year - a.data.year);
  return Promise.all(conferences.map(loadYear));
}

async function loadYear(conference: CollectionEntry<'conferences'>): Promise<ConferenceYear> {
  const id = conference.id;
  const year = conference.data.year;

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
