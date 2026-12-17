import { z } from 'zod';

export function isValidPhMobile(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s-]/g, '');
  return /^(\+639|09)\d{9}$/.test(cleaned);
}

export function normalizePhMobileClient(raw: string): string {
  const cleaned = raw.trim().replace(/[\s-]/g, '');
  if (/^09\d{9}$/.test(cleaned)) return `+63${cleaned.slice(1)}`;
  return cleaned;
}

export function isSafeInternalReturnTo(path: string | null | undefined): string {
  if (!path) return '/';
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return '/';
  if (path.startsWith('/login') || path.startsWith('/register')) return '/';
  return path;
}

export const checkoutContactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name (at least 2 characters).').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(254),
  mobile: z
    .string()
    .trim()
    .refine(isValidPhMobile, 'Use a Philippine mobile number like 09XXXXXXXXX or +639XXXXXXXXX.'),
});

export const deliveryAddressSchema = z.object({
  region: z.string().trim().min(1, 'Select or enter a region.').max(120),
  province: z.string().trim().max(120).nullable(),
  city: z.string().trim().min(1, 'Select or enter a city or municipality.').max(120),
  barangay: z.string().trim().min(1, 'Select or enter a barangay.').max(120),
  street: z.string().trim().min(1, 'Enter your street address.').max(120),
  postalCode: z.string().trim().regex(/^\d{4}$/, 'Postal code must be exactly 4 digits.'),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2, 'Enter your name (at least 2 characters).').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(254),
  message: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters.')
    .max(1500, 'Keep your message under 1,500 characters.'),
});
