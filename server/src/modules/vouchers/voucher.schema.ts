import { z } from 'zod';

const VOUCHER_CODE_RE = /^[A-Z0-9_-]{3,40}$/;

export const voucherCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => VOUCHER_CODE_RE.test(v), 'Code must be 3–40 uppercase letters, numbers, _ or -.'),
    kind: z.enum(['percent', 'fixed']),
    value: z.number().int().min(1),
    minCentavos: z.number().int().min(0).max(10000000),
    capCentavos: z.number().int().min(1).max(10000000),
    active: z.boolean().default(true),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.kind === 'percent' && val.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Percent discount must be between 1 and 100.',
      });
    }
    if (val.kind === 'fixed' && val.value > 10000000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Fixed discount cannot exceed ₱100,000.',
      });
    }
  });

export const voucherUpdateSchema = z
  .object({
    kind: z.enum(['percent', 'fixed']).optional(),
    value: z.number().int().min(1).optional(),
    minCentavos: z.number().int().min(0).max(10000000).optional(),
    capCentavos: z.number().int().min(1).max(10000000).optional(),
    active: z.boolean().optional(),
    version: z.number().int().min(0),
  })
  .strict();
