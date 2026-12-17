import { z } from 'zod';
import { imagePathSchema } from '../catalog/catalog.schema';

function isSafeInternalHref(href: string): boolean {
  if (href.startsWith('//') || href.includes('\\')) return false;
  return /^\/(shop(\?.*)?|product\/[a-z0-9-]+)$/.test(href);
}

export const bannerSchema = z
  .object({
    image: imagePathSchema,
    alt: z.string().trim().min(1).max(240),
    eyebrow: z.string().trim().min(1).max(100),
    heading: z.string().trim().min(1).max(140),
    body: z.string().trim().min(1).max(360),
    cta: z.string().trim().min(1).max(60),
    href: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .refine(isSafeInternalHref, 'Banner CTA must link to an internal /shop or /product/ path.'),
  })
  .strict();

export const contactsSchema = z
  .object({
    email: z.string().trim().email().max(254).optional().or(z.literal('')),
    phone: z.string().trim().max(40).optional().or(z.literal('')),
    location: z.string().trim().max(200).optional().or(z.literal('')),
    socials: z.array(z.string().trim().max(200)).max(6).optional(),
  })
  .strict();

export const settingsUpdateSchema = z
  .object({
    announcement: z.string().trim().min(1).max(240).optional(),
    banners: z.array(bannerSchema).min(1).max(5).optional(),
    contacts: contactsSchema.optional(),
    version: z.number().int().min(0),
  })
  .strict();

export const DEFAULT_HOME_SETTINGS = {
  key: 'home' as const,
  announcement: 'School demo • Use sample details only. No real purchases or deliveries.',
  banners: [
    {
      image: '/images/banners/first-light.jpg',
      alt: 'Pink cosmetic containers and a makeup brush on a soft blush background',
      eyebrow: 'The everyday edit',
      heading: 'Your Beauty, Softly Elevated.',
      body: 'From a rose-tinted lip to a soft wash of blush, find the colors that feel like you.',
      cta: 'Explore all',
      href: '/shop',
    },
    {
      image: '/images/banners/lip-edit.jpg',
      alt: 'Stacked lipsticks in rose and berry tones on a neutral surface',
      eyebrow: 'The lip edit',
      heading: 'A little more rose.',
      body: 'Try a sheer tint, a satin finish or a glassy gloss.',
      cta: 'Explore lips',
      href: '/shop?category=lips',
    },
    {
      image: '/images/banners/skin-ritual.jpg',
      alt: 'Minimal skincare bottles with leaves on a pale surface',
      eyebrow: 'The skin ritual',
      heading: 'A quiet morning.',
      body: 'Choose a cleanser, serum and cream for your shelf.',
      cta: 'Explore skin',
      href: '/shop?category=skin',
    },
  ],
  contacts: {
    email: '',
    phone: '',
    location: '',
    socials: [] as string[],
  },
};
