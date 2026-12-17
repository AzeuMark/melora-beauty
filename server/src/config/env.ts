import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CLIENT_ORIGIN: z
    .string()
    .trim()
    .default('http://localhost:5173')
    .transform((v) => v.replace(/\/+$/, '')),
  DB_MODE: z.enum(['memory', 'atlas']).default('memory'),
  MONGODB_URI: z.string().trim().optional().default(''),
  SESSION_SECRET: z.string().trim().optional().default(''),
  SEED_ON_START: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : v.toLowerCase() === 'true')),
  ADMIN_EMAIL: z.string().trim().optional().default(''),
  ADMIN_PASSWORD: z.string().optional().default(''),
  CLOUDINARY_URL: z.string().trim().optional().default(''),
  E2E_MODE: z
    .string()
    .optional()
    .transform((v) => v?.toLowerCase() === 'true'),
});

export interface AppEnv {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  CLIENT_ORIGIN: string;
  DB_MODE: 'memory' | 'atlas';
  MONGODB_URI: string;
  SESSION_SECRET: string;
  SEED_ON_START: boolean;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
  CLOUDINARY_URL: string;
  E2E_MODE: boolean;
}

export function loadEnv(overrides: Partial<NodeJS.ProcessEnv> = {}): AppEnv {
  const raw = { ...process.env, ...overrides };
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;
  const isProd = data.NODE_ENV === 'production';

  if (isProd && data.DB_MODE !== 'atlas') {
    throw new Error('DB_MODE must be "atlas" in production. Memory database is for local demos and tests only.');
  }

  if (data.DB_MODE === 'atlas' && !data.MONGODB_URI) {
    throw new Error('MONGODB_URI is required when DB_MODE=atlas.');
  }

  if (isProd && !data.CLIENT_ORIGIN.startsWith('https://')) {
    throw new Error('CLIENT_ORIGIN must be an https:// origin in production.');
  }

  let sessionSecret = data.SESSION_SECRET;
  if (!sessionSecret && data.NODE_ENV === 'test') {
    sessionSecret = 'test-only-session-secret-0123456789abcdef0123456789abcdef';
  }
  if (sessionSecret.length < 32) {
    throw new Error(
      'SESSION_SECRET must be at least 32 characters. Run `npm run setup` to generate a local secret.',
    );
  }

  const seedOnStart = data.SEED_ON_START ?? !isProd;

  return {
    NODE_ENV: data.NODE_ENV,
    PORT: data.PORT,
    CLIENT_ORIGIN: data.CLIENT_ORIGIN,
    DB_MODE: data.DB_MODE,
    MONGODB_URI: data.MONGODB_URI,
    SESSION_SECRET: sessionSecret,
    SEED_ON_START: seedOnStart,
    ADMIN_EMAIL: data.ADMIN_EMAIL,
    ADMIN_PASSWORD: data.ADMIN_PASSWORD,
    CLOUDINARY_URL: data.CLOUDINARY_URL,
    E2E_MODE: Boolean(data.E2E_MODE),
  };
}
