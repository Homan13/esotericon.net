/** Site-wide settings. See SPEC.md §3. */

export interface SocialLink {
  label: string;
  href: string;
}

export const site = {
  name: 'Esotericon',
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
