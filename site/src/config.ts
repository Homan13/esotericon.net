/** Site-wide settings. See SPEC.md §3. */

export interface SocialLink {
  label: string;
  href: string;
}

export const site = {
  name: 'Esotericon',
  /**
   * The conference the site is announcing, or null for the holding page (ADR 0007).
   * Set it to a year once src/content/conferences/<year>/ exists, e.g. `2028 as number | null`.
   */
  currentConference: null as number | null,
  description:
    'Esotericon is a conference on esoteric, contemplative and philosophical traditions.',
  /** Buttondown newsletter username, for the sign-up form (ADR 0004). */
  buttondown: 'esotericon',
  /** Shown in the footer only when set. TikTok is null until the handle is confirmed. */
  social: {
    facebook: 'https://www.facebook.com/esotericon',
    x: 'https://x.com/MAEsotericon',
    tiktok: null as string | null,
  },
};

export function socialLinks(): SocialLink[] {
  const { facebook, x, tiktok } = site.social;
  return [
    { label: 'Facebook', href: facebook },
    { label: 'X (Twitter)', href: x },
    ...(tiktok ? [{ label: 'TikTok', href: tiktok }] : []),
  ];
}
