import fs from 'node:fs';
import path from 'node:path';
import argon2 from 'argon2';
import { CategoryModel } from '../modules/catalog/category.model';
import { ProductModel } from '../modules/catalog/product.model';
import { VoucherModel } from '../modules/vouchers/voucher.model';
import { SettingsModel } from '../modules/content/settings.model';
import { UserModel } from '../modules/auth/user.model';
import { QuoteModel } from '../modules/orders/quote.model';
import { OrderModel } from '../modules/orders/order.model';
import { ReviewModel } from '../modules/reviews/review.model';
import { InquiryModel } from '../modules/inquiries/inquiry.model';
import { MediaModel } from '../modules/media/media.model';
import { AuditModel } from '../modules/analytics/audit.model';
import { categoryCreateSchema, productCreateSchema } from '../modules/catalog/catalog.schema';
import { voucherCreateSchema } from '../modules/vouchers/voucher.schema';
import { DEFAULT_HOME_SETTINGS } from '../modules/content/content.schema';
import { normalizeEmail } from '../lib/reference';
import type { AppEnv } from '../config/env';

export async function ensureAllIndexes(): Promise<void> {
  await Promise.all([
    UserModel.createIndexes(),
    CategoryModel.createIndexes(),
    ProductModel.createIndexes(),
    VoucherModel.createIndexes(),
    QuoteModel.createIndexes(),
    OrderModel.createIndexes(),
    ReviewModel.createIndexes(),
    InquiryModel.createIndexes(),
    SettingsModel.createIndexes(),
    MediaModel.createIndexes(),
    AuditModel.createIndexes(),
  ]);
}

function resolveSeedsDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'seeds'),
    path.resolve(__dirname, '..', '..', 'seeds'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'products.json'))) {
      return dir;
    }
  }
  throw new Error(`Unable to locate server/seeds directory from ${process.cwd()}`);
}

export async function seedDatabase(): Promise<{
  categoriesInserted: number;
  productsInserted: number;
  vouchersInserted: number;
  settingsInserted: boolean;
}> {
  const seedsDir = resolveSeedsDir();
  const rawCategories = JSON.parse(fs.readFileSync(path.join(seedsDir, 'categories.json'), 'utf8')) as unknown[];
  const rawProducts = JSON.parse(fs.readFileSync(path.join(seedsDir, 'products.json'), 'utf8')) as unknown[];
  const rawVouchers = JSON.parse(fs.readFileSync(path.join(seedsDir, 'vouchers.json'), 'utf8')) as unknown[];

  const categories = rawCategories.map((c) => categoryCreateSchema.parse(c));
  const categorySlugs = new Set(categories.map((c) => c.slug));
  const products = rawProducts.map((p) => productCreateSchema.parse(p));
  const vouchers = rawVouchers.map((v) => voucherCreateSchema.parse(v));

  // Verify product category slugs and cross-product SKU uniqueness
  const seenSkus = new Set<string>();
  for (const p of products) {
    if (!categorySlugs.has(p.category)) {
      throw new Error(`Seed product ${p.slug} references unknown category ${p.category}`);
    }
    for (const v of p.variants) {
      if (seenSkus.has(v.sku)) {
        throw new Error(`Duplicate SKU ${v.sku} across seed products`);
      }
      seenSkus.add(v.sku);
    }
  }

  let categoriesInserted = 0;
  for (const cat of categories) {
    const res = await CategoryModel.updateOne(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, version: 0 } },
      { upsert: true },
    );
    if (res.upsertedCount > 0) categoriesInserted += 1;
  }

  let productsInserted = 0;
  for (const prod of products) {
    const res = await ProductModel.updateOne(
      { slug: prod.slug },
      { $setOnInsert: { ...prod, version: 0 } },
      { upsert: true },
    );
    if (res.upsertedCount > 0) productsInserted += 1;
  }

  let vouchersInserted = 0;
  for (const voucher of vouchers) {
    const res = await VoucherModel.updateOne(
      { code: voucher.code },
      { $setOnInsert: { ...voucher, version: 0 } },
      { upsert: true },
    );
    if (res.upsertedCount > 0) vouchersInserted += 1;
  }

  const settingsRes = await SettingsModel.updateOne(
    { key: 'home' },
    { $setOnInsert: { ...DEFAULT_HOME_SETTINGS, version: 0 } },
    { upsert: true },
  );

  return {
    categoriesInserted,
    productsInserted,
    vouchersInserted,
    settingsInserted: settingsRes.upsertedCount > 0,
  };
}

export async function ensureAdminAccount(
  env: AppEnv,
): Promise<{ created: boolean; email?: string; disposablePassword?: string }> {
  const existingAdmin = await UserModel.findOne({ role: 'admin' }).lean();
  if (existingAdmin) {
    return { created: false };
  }

  // Case 1: Explicit private bootstrap env vars
  if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const minLen = 4;
    if (env.ADMIN_PASSWORD.length < minLen) {
      throw new Error(`ADMIN_PASSWORD must be at least ${minLen} characters.`);
    }
    const email = normalizeEmail(env.ADMIN_EMAIL);
    const passwordHash = await argon2.hash(env.ADMIN_PASSWORD, { type: argon2.argon2id });
    await UserModel.create({
      name: 'MÉLORA Administrator',
      email,
      passwordHash,
      role: 'admin',
      active: true,
    });
    return { created: true, email };
  }

  // Case 2: Local memory mode — default admin credentials admin / admin
  if (env.DB_MODE === 'memory' && env.NODE_ENV !== 'production') {
    const email = 'admin';
    const disposablePassword = 'admin';
    const passwordHash = await argon2.hash(disposablePassword, { type: argon2.argon2id });
    await UserModel.create({
      name: 'MÉLORA Admin',
      email,
      passwordHash,
      role: 'admin',
      active: true,
    });
    return { created: true, email, disposablePassword };
  }

  return { created: false };
}

// Direct CLI execution: npm run seed
if (require.main === module) {
  (async () => {
    const { loadEnv } = await import('../config/env.js');
    const { connectDatabase } = await import('../config/db.js');
    const env = loadEnv();
    const db = await connectDatabase(env);
    try {
      await ensureAllIndexes();
      const summary = await seedDatabase();
      console.log('Seed complete:', summary);
    } finally {
      await db.close();
    }
  })().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
