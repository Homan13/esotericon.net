import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { conferenceSchema, scheduleSchema, speakerSchema, waiverSchema } from './content/schemas';

/**
 * The sample conference in tests/fixtures is used only when ESOTERICON_FIXTURE is set
 * (`npm run build:fixture`), which builds into dist-fixture. The deployed site is built
 * from src/content only, so the sample can never be published.
 */
export const usingFixture = Boolean(process.env.ESOTERICON_FIXTURE);
const base = usingFixture ? './tests/fixtures/content/conferences' : './src/content/conferences';

/** "2028/conference.md" → "2028"; "2028/speakers/jane-doe.md" → "2028/jane-doe". */
const yearId = ({ entry }: { entry: string }) => entry.split('/')[0];
const speakerId = ({ entry }: { entry: string }) => {
  const [year, , file] = entry.split('/');
  return `${year}/${file.replace(/\.md$/, '')}`;
};

export const collections = {
  conferences: defineCollection({
    loader: glob({ base, pattern: '*/conference.md', generateId: yearId }),
    schema: ({ image }) => conferenceSchema(image),
  }),
  waivers: defineCollection({
    loader: glob({ base, pattern: '*/waiver.md', generateId: yearId }),
    schema: waiverSchema,
  }),
  schedules: defineCollection({
    loader: glob({ base, pattern: '*/schedule.yaml', generateId: yearId }),
    schema: scheduleSchema,
  }),
  speakers: defineCollection({
    loader: glob({ base, pattern: '*/speakers/*.md', generateId: speakerId }),
    schema: ({ image }) => speakerSchema(image),
  }),
};
