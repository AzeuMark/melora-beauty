import { Router } from 'express';
import { z } from 'zod';
import { CategoryModel } from './category.model';
import { ProductModel } from './product.model';
import { ReviewModel } from '../reviews/review.model';
import { OrderModel } from '../orders/order.model';
import { AppError } from '../../lib/errors';
import { escapeRegex } from '../../lib/reference';
import { LOW_STOCK_THRESHOLD } from '../../lib/money';
import { requireAdmin } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import {
  categoryCreateSchema,
  categoryUpdateSchema,
  inventoryAdjustSchema,
  productCreateSchema,
  productUpdateSchema,
} from './catalog.schema';
import { recordAudit } from '../analytics/audit.model';

function parsePositiveInt(raw: unknown, fallback: number, max: number): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
}

function serializeProduct(doc: {
  slug: string;
  name: string;
  brand: string;
  category: string;
  kind: string;
  size: string;
  finish: string;
  description: string;
  alt: string;
  priceCentavos: number;
  images: string[];
  variants: Array<{ sku: string; label: string; hex: string | null; stock: number; active?: boolean }>;
  featured: boolean;
  active: boolean;
  version?: number;
  createdAt?: Date;
  updatedAt?: Date;
}, includeAdminFields = false) {
  return {
    slug: doc.slug,
    name: doc.name,
    brand: doc.brand,
    category: doc.category,
    kind: doc.kind,
    size: doc.size,
    finish: doc.finish,
    description: doc.description,
    alt: doc.alt,
    priceCentavos: doc.priceCentavos,
    images: doc.images,
    variants: doc.variants
      .filter((v) => includeAdminFields || v.active !== false)
      .map((v) => ({
        sku: v.sku,
        label: v.label,
        hex: v.hex,
        stock: v.stock,
        active: v.active ?? true,
      })),
    featured: doc.featured,
    active: doc.active,
    ...(includeAdminFields
      ? { version: doc.version ?? 0, createdAt: doc.createdAt, updatedAt: doc.updatedAt }
      : {}),
  };
}

export function createPublicCatalogRouter() {
  const router = Router();

  router.get('/categories', async (_req, res, next) => {
    try {
      const categories = await CategoryModel.find({ active: true })
        .sort({ sort: 1, slug: 1 })
        .lean();
      res.status(200).json({
        data: categories.map((c) => ({
          slug: c.slug,
          name: c.name,
          image: c.image,
          sort: c.sort,
          active: c.active,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/products', async (req, res, next) => {
    try {
      const page = parsePositiveInt(req.query.page, 1, 1000);
      const limit = parsePositiveInt(req.query.limit, 12, 50);
      const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
      const hasSalesOnly = req.query.hasSales === 'true';

      const activeCategorySlugs = (await CategoryModel.find({ active: true }).select('slug').lean()).map(
        (c) => c.slug,
      );

      const filter: Record<string, unknown> = {
        active: true,
        category: { $in: activeCategorySlugs },
      };

      if (typeof req.query.slugs === 'string' && req.query.slugs.trim()) {
        const slugList = req.query.slugs
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 24);
        if (slugList.length > 0) {
          filter.slug = { $in: slugList };
        }
      }

      if (typeof req.query.category === 'string' && req.query.category.trim()) {
        const cat = req.query.category.trim().toLowerCase();
        filter.category = activeCategorySlugs.includes(cat) ? cat : '__none__';
      }

      if (typeof req.query.kind === 'string' && req.query.kind.trim()) {
        filter.kind = new RegExp(`^${escapeRegex(req.query.kind.trim())}$`, 'i');
      }

      if (typeof req.query.brand === 'string' && req.query.brand.trim()) {
        filter.brand = new RegExp(`^${escapeRegex(req.query.brand.trim())}$`, 'i');
      }

      if (typeof req.query.shade === 'string' && req.query.shade.trim()) {
        const shadeRe = new RegExp(escapeRegex(req.query.shade.trim()), 'i');
        filter.variants = { $elemMatch: { label: shadeRe, active: { $ne: false } } };
      }

      if (req.query.featured === 'true') {
        filter.featured = true;
      }

      if (req.query.inStock === 'true') {
        filter.variants = {
          $elemMatch: {
            ...(filter.variants && typeof filter.variants === 'object' && '$elemMatch' in filter.variants
              ? (filter.variants as { $elemMatch: Record<string, unknown> }).$elemMatch
              : {}),
            active: { $ne: false },
            stock: { $gt: 0 },
          },
        };
      }

      const priceRange: Record<string, number> = {};
      if (req.query.minCentavos !== undefined && req.query.minCentavos !== '') {
        const min = Number(req.query.minCentavos);
        if (Number.isInteger(min) && min >= 0) priceRange.$gte = min;
      }
      if (req.query.maxCentavos !== undefined && req.query.maxCentavos !== '') {
        const max = Number(req.query.maxCentavos);
        if (Number.isInteger(max) && max >= 0) priceRange.$lte = max;
      }
      if (Object.keys(priceRange).length > 0) {
        filter.priceCentavos = priceRange;
      }

      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const qRe = new RegExp(escapeRegex(req.query.q.trim().slice(0, 100)), 'i');
        filter.$or = [
          { name: qRe },
          { brand: qRe },
          { kind: qRe },
          { 'variants.label': qRe },
        ];
      }

      if (sortParam === 'bestsellers') {
        const salesAgg = await OrderModel.aggregate<{ _id: string; soldQty: number }>([
          { $match: { status: 'completed' } },
          { $unwind: '$items' },
          { $group: { _id: '$items.productSlug', soldQty: { $sum: '$items.qty' } } },
        ]);
        const salesMap = new Map(salesAgg.map((row) => [row._id, row.soldQty]));

        if (hasSalesOnly) {
          const soldSlugs = Array.from(salesMap.keys());
          if (soldSlugs.length === 0) {
            res.status(200).json({
              data: [],
              meta: { page, limit, total: 0, pages: 0 },
            });
            return;
          }
          filter.slug = { $in: soldSlugs };
        }

        const matching = await ProductModel.find(filter).lean();
        matching.sort((a, b) => {
          const diff = (salesMap.get(b.slug) ?? 0) - (salesMap.get(a.slug) ?? 0);
          return diff !== 0 ? diff : a.slug.localeCompare(b.slug);
        });

        const total = matching.length;
        const pages = Math.ceil(total / limit);
        const sliced = matching.slice((page - 1) * limit, page * limit);
        res.status(200).json({
          data: sliced.map((p) => ({
            ...serializeProduct(p),
            soldQty: salesMap.get(p.slug) ?? 0,
          })),
          meta: { page, limit, total, pages },
        });
        return;
      }

      let sortSpec: Record<string, 1 | -1> = { featured: -1, slug: 1 };
      if (sortParam === 'price-asc') sortSpec = { priceCentavos: 1, slug: 1 };
      else if (sortParam === 'price-desc') sortSpec = { priceCentavos: -1, slug: 1 };
      else if (sortParam === 'newest') sortSpec = { createdAt: -1, slug: 1 };

      const [total, items] = await Promise.all([
        ProductModel.countDocuments(filter),
        ProductModel.find(filter)
          .sort(sortSpec)
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      res.status(200).json({
        data: items.map((p) => serializeProduct(p)),
        meta: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/products/:slug', async (req, res, next) => {
    try {
      const slug = String(req.params.slug ?? '').trim().toLowerCase();
      const product = await ProductModel.findOne({ slug, active: true }).lean();
      if (!product) {
        throw new AppError(404, 'NOT_FOUND', 'Product not found.');
      }

      const category = await CategoryModel.findOne({ slug: product.category, active: true }).lean();
      if (!category) {
        throw new AppError(404, 'NOT_FOUND', 'Product not found.');
      }

      const ratingStats = await ReviewModel.aggregate<{ _id: null; avg: number; count: number }>([
        { $match: { productSlug: slug, status: 'approved' } },
        { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);

      const stats = ratingStats[0];
      res.status(200).json({
        data: {
          ...serializeProduct(product),
          ratingAverage: stats ? Math.round(stats.avg * 10) / 10 : null,
          ratingCount: stats ? stats.count : 0,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createAdminCatalogRouter() {
  const router = Router();
  router.use(requireAdmin);

  // Admin Categories
  router.get('/categories', async (_req, res, next) => {
    try {
      const categories = await CategoryModel.find().sort({ sort: 1, slug: 1 }).lean();
      res.status(200).json({
        data: categories.map((c) => ({
          slug: c.slug,
          name: c.name,
          image: c.image,
          sort: c.sort,
          active: c.active,
          version: c.version,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/categories', validateBody(categoryCreateSchema), async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof categoryCreateSchema>;
      const existing = await CategoryModel.findOne({ slug: body.slug }).lean();
      if (existing) {
        throw new AppError(409, 'CONFLICT', 'A category with that slug already exists.');
      }
      const created = await CategoryModel.create({ ...body, version: 0 });
      await recordAudit({
        actor: req.currentUser!.id,
        action: 'category.create',
        target: `category:${created.slug}`,
        changes: { name: created.name, sort: created.sort, active: created.active },
      });
      res.status(201).json({
        data: {
          slug: created.slug,
          name: created.name,
          image: created.image,
          sort: created.sort,
          active: created.active,
          version: created.version,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/categories/:slug', validateBody(categoryUpdateSchema), async (req, res, next) => {
    try {
      const slug = String(req.params.slug ?? '').trim().toLowerCase();
      const { version, ...updates } = req.body as z.infer<typeof categoryUpdateSchema>;

      if (updates.active === false) {
        const activeProductsCount = await ProductModel.countDocuments({ category: slug, active: true });
        if (activeProductsCount > 0) {
          throw new AppError(
            409,
            'CONFLICT',
            `Cannot archive category while ${activeProductsCount} active product(s) remain in it.`,
          );
        }
      }

      const updated = await CategoryModel.findOneAndUpdate(
        { slug, version },
        { $set: updates, $inc: { version: 1 } },
        { new: true },
      ).lean();

      if (!updated) {
        const exists = await CategoryModel.exists({ slug });
        if (!exists) throw new AppError(404, 'NOT_FOUND', 'Category not found.');
        throw new AppError(409, 'VERSION_CONFLICT', 'Category was edited elsewhere. Refresh and try again.');
      }

      await recordAudit({
        actor: req.currentUser!.id,
        action: 'category.update',
        target: `category:${slug}`,
        changes: updates,
      });

      res.status(200).json({
        data: {
          slug: updated.slug,
          name: updated.name,
          image: updated.image,
          sort: updated.sort,
          active: updated.active,
          version: updated.version,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Admin Products
  router.get('/products', async (req, res, next) => {
    try {
      const page = parsePositiveInt(req.query.page, 1, 1000);
      const limit = parsePositiveInt(req.query.limit, 24, 50);
      const filter: Record<string, unknown> = {};

      if (typeof req.query.category === 'string' && req.query.category.trim()) {
        filter.category = req.query.category.trim().toLowerCase();
      }
      if (req.query.active === 'true') filter.active = true;
      if (req.query.active === 'false') filter.active = false;
      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const qRe = new RegExp(escapeRegex(req.query.q.trim().slice(0, 100)), 'i');
        filter.$or = [{ name: qRe }, { slug: qRe }, { brand: qRe }, { 'variants.sku': qRe }];
      }

      const [total, items] = await Promise.all([
        ProductModel.countDocuments(filter),
        ProductModel.find(filter)
          .sort({ active: -1, featured: -1, slug: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      res.status(200).json({
        data: items.map((p) => serializeProduct(p, true)),
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/products/:slug', async (req, res, next) => {
    try {
      const slug = String(req.params.slug ?? '').trim().toLowerCase();
      const product = await ProductModel.findOne({ slug }).lean();
      if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found.');
      res.status(200).json({ data: serializeProduct(product, true) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/products', validateBody(productCreateSchema), async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof productCreateSchema>;
      const cat = await CategoryModel.findOne({ slug: body.category }).lean();
      if (!cat) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Selected category does not exist.', {
          fields: { category: 'Choose an existing category.' },
        });
      }
      const created = await ProductModel.create({ ...body, version: 0 });
      await recordAudit({
        actor: req.currentUser!.id,
        action: 'product.create',
        target: `product:${created.slug}`,
        changes: { name: created.name, priceCentavos: created.priceCentavos, category: created.category },
      });
      res.status(201).json({ data: serializeProduct(created.toObject(), true) });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/products/:slug', validateBody(productUpdateSchema), async (req, res, next) => {
    try {
      const slug = String(req.params.slug ?? '').trim().toLowerCase();
      const { version, variants: incomingVariants, ...updates } = req.body as z.infer<
        typeof productUpdateSchema
      >;

      const existing = await ProductModel.findOne({ slug }).lean();
      if (!existing) throw new AppError(404, 'NOT_FOUND', 'Product not found.');
      if (existing.version !== version) {
        throw new AppError(409, 'VERSION_CONFLICT', 'Product was modified elsewhere. Refresh and try again.');
      }

      if (updates.category) {
        const catExists = await CategoryModel.exists({ slug: updates.category });
        if (!catExists) {
          throw new AppError(422, 'VALIDATION_ERROR', 'Selected category does not exist.', {
            fields: { category: 'Choose an existing category.' },
          });
        }
      }

      const setPayload: Record<string, unknown> = { ...updates };

      if (incomingVariants) {
        const existingBySku = new Map(existing.variants.map((v) => [v.sku, v]));
        // Ensure all existing SKUs are preserved (immutable SKU rule — retire with active=false instead of dropping)
        const incomingSkuSet = new Set(incomingVariants.map((v) => v.sku));
        for (const oldVar of existing.variants) {
          if (!incomingSkuSet.has(oldVar.sku)) {
            throw new AppError(
              422,
              'VALIDATION_ERROR',
              `Existing SKU ${oldVar.sku} cannot be removed; set active=false to retire it.`,
              { fields: { variants: `Retain existing SKU ${oldVar.sku}.` } },
            );
          }
        }

        // Preserve existing stock values; only inventory endpoint edits existing stock
        setPayload.variants = incomingVariants.map((v) => {
          const prev = existingBySku.get(v.sku);
          if (prev) {
            return {
              sku: prev.sku,
              label: v.label,
              hex: v.hex,
              stock: prev.stock,
              active: v.active ?? prev.active ?? true,
            };
          }
          return {
            sku: v.sku,
            label: v.label,
            hex: v.hex,
            stock: v.stock ?? 0,
            active: v.active ?? true,
          };
        });
      }

      const updated = await ProductModel.findOneAndUpdate(
        { slug, version },
        { $set: setPayload, $inc: { version: 1 } },
        { new: true },
      ).lean();

      if (!updated) {
        throw new AppError(409, 'VERSION_CONFLICT', 'Product was modified elsewhere. Refresh and try again.');
      }

      await recordAudit({
        actor: req.currentUser!.id,
        action: 'product.update',
        target: `product:${slug}`,
        changes: updates,
      });

      res.status(200).json({ data: serializeProduct(updated, true) });
    } catch (err) {
      next(err);
    }
  });

  // Admin Inventory
  router.get('/inventory', async (req, res, next) => {
    try {
      const lowOnly = req.query.lowOnly === 'true';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      const products = await ProductModel.find().sort({ slug: 1 }).lean();
      const rows: Array<{
        productSlug: string;
        productName: string;
        productActive: boolean;
        sku: string;
        label: string;
        hex: string | null;
        stock: number;
        active: boolean;
        productVersion: number;
      }> = [];

      for (const p of products) {
        for (const v of p.variants) {
          if (lowOnly && v.stock > LOW_STOCK_THRESHOLD) continue;
          if (
            q &&
            !p.name.toLowerCase().includes(q) &&
            !p.slug.toLowerCase().includes(q) &&
            !v.sku.toLowerCase().includes(q) &&
            !v.label.toLowerCase().includes(q)
          ) {
            continue;
          }
          rows.push({
            productSlug: p.slug,
            productName: p.name,
            productActive: p.active,
            sku: v.sku,
            label: v.label,
            hex: v.hex,
            stock: v.stock,
            active: v.active ?? true,
            productVersion: p.version,
          });
        }
      }

      res.status(200).json({ data: rows });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/inventory/:sku', validateBody(inventoryAdjustSchema), async (req, res, next) => {
    try {
      const sku = String(req.params.sku ?? '').trim();
      const { stock, version, reason } = req.body as z.infer<typeof inventoryAdjustSchema>;

      const existing = await ProductModel.findOne({ 'variants.sku': sku }).lean();
      if (!existing) {
        throw new AppError(404, 'NOT_FOUND', 'SKU not found.');
      }

      const prevVariant = existing.variants.find((v) => v.sku === sku);
      const updated = await ProductModel.findOneAndUpdate(
        { _id: existing._id, version, 'variants.sku': sku },
        { $set: { 'variants.$.stock': stock }, $inc: { version: 1 } },
        { new: true },
      ).lean();

      if (!updated) {
        throw new AppError(
          409,
          'VERSION_CONFLICT',
          'Inventory changed concurrently. Refresh and try again.',
        );
      }

      const nextVariant = updated.variants.find((v) => v.sku === sku)!;
      await recordAudit({
        actor: req.currentUser!.id,
        action: 'inventory.adjust',
        target: `sku:${sku}`,
        reason,
        changes: { from: prevVariant?.stock, to: stock, productSlug: updated.slug },
      });

      res.status(200).json({
        data: {
          productSlug: updated.slug,
          productName: updated.name,
          sku: nextVariant.sku,
          label: nextVariant.label,
          stock: nextVariant.stock,
          productVersion: updated.version,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
