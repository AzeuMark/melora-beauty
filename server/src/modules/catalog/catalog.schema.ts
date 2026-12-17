import { z } from 'zod';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SKU_RE = /^[A-Za-z0-9-]+$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function isAllowedImagePath(val: string): boolean {
  if (val.startsWith('//') || val.includes('..')) return false;
  if (/^\/images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp)$/.test(val)) return true;
  if (/^\/api\/media\/[a-f0-9]{24}$/.test(val)) return true;
  if (/^https:\/\/res\.cloudinary\.com\/[a-zA-Z0-9_-]+\/image\/upload\/.+$/.test(val)) return true;
  return false;
}

export const imagePathSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(isAllowedImagePath, 'Image path must be a local /images/ asset, uploaded media, or Cloudinary URL.');

export const categoryCreateSchema = z
  .object({
    slug: z.string().trim().toLowerCase().min(1).max(80).regex(SLUG_RE, 'Use lowercase letters, numbers and hyphens.'),
    name: z.string().trim().min(1).max(80),
    image: imagePathSchema,
    sort: z.number().int().min(0).max(9999),
    active: z.boolean().default(true),
  })
  .strict();

export const categoryUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    image: imagePathSchema.optional(),
    sort: z.number().int().min(0).max(9999).optional(),
    active: z.boolean().optional(),
    version: z.number().int().min(0),
  })
  .strict();

export const variantInputSchema = z
  .object({
    sku: z.string().trim().min(2).max(40).regex(SKU_RE, 'SKU may contain letters, numbers and hyphens.'),
    label: z.string().trim().min(1).max(80),
    hex: z.string().trim().regex(HEX_RE, 'Color must be #RRGGBB.').nullable(),
    stock: z.number().int().min(0).max(99999),
    active: z.boolean().optional().default(true),
  })
  .strict();

export const productCreateSchema = z
  .object({
    slug: z.string().trim().toLowerCase().min(1).max(100).regex(SLUG_RE, 'Use lowercase letters, numbers and hyphens.'),
    name: z.string().trim().min(1).max(100),
    brand: z.string().trim().min(1).max(100),
    category: z.string().trim().toLowerCase().min(1).max(80).regex(SLUG_RE),
    kind: z.string().trim().min(1).max(80),
    size: z.string().trim().min(1).max(60),
    finish: z.string().trim().min(1).max(60),
    description: z.string().trim().min(1).max(1500),
    alt: z.string().trim().min(1).max(240),
    priceCentavos: z.number().int().min(1).max(10000000),
    images: z.array(imagePathSchema).min(1).max(8),
    variants: z
      .array(variantInputSchema)
      .min(1)
      .max(24)
      .refine((variants) => {
        const skus = variants.map((v) => v.sku.toUpperCase());
        return new Set(skus).size === skus.length;
      }, 'Duplicate SKU within the same product.'),
    featured: z.boolean().default(false),
    active: z.boolean().default(true),
  })
  .strict();

export const variantUpdateSchema = z
  .object({
    sku: z.string().trim().min(2).max(40).regex(SKU_RE),
    label: z.string().trim().min(1).max(80),
    hex: z.string().trim().regex(HEX_RE, 'Color must be #RRGGBB.').nullable(),
    stock: z.number().int().min(0).max(99999).optional(),
    active: z.boolean().optional().default(true),
  })
  .strict();

export const productUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    brand: z.string().trim().min(1).max(100).optional(),
    category: z.string().trim().toLowerCase().min(1).max(80).regex(SLUG_RE).optional(),
    kind: z.string().trim().min(1).max(80).optional(),
    size: z.string().trim().min(1).max(60).optional(),
    finish: z.string().trim().min(1).max(60).optional(),
    description: z.string().trim().min(1).max(1500).optional(),
    alt: z.string().trim().min(1).max(240).optional(),
    priceCentavos: z.number().int().min(1).max(10000000).optional(),
    images: z.array(imagePathSchema).min(1).max(8).optional(),
    variants: z
      .array(variantUpdateSchema)
      .min(1)
      .max(24)
      .refine((variants) => {
        const skus = variants.map((v) => v.sku.toUpperCase());
        return new Set(skus).size === skus.length;
      }, 'Duplicate SKU within the same product.')
      .optional(),
    featured: z.boolean().optional(),
    active: z.boolean().optional(),
    version: z.number().int().min(0),
  })
  .strict();

export const inventoryAdjustSchema = z
  .object({
    stock: z.number().int().min(0).max(99999),
    version: z.number().int().min(0),
    reason: z.string().trim().min(2).max(300),
  })
  .strict();
