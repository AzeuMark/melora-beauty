import { Router } from 'express';
import { z } from 'zod';
import { ReviewModel } from './review.model';
import { OrderModel } from '../orders/order.model';
import { ProductModel } from '../catalog/product.model';
import { AppError } from '../../lib/errors';
import { requireAdmin, requireUser } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { recordAudit } from '../analytics/audit.model';

const reviewCreateSchema = z
  .object({
    orderReference: z.string().trim().min(4).max(80),
    rating: z.number().int().min(1).max(5),
    text: z
      .string()
      .trim()
      .min(5, 'Review must be at least 5 characters.')
      .max(800, 'Review must be at most 800 characters.'),
  })
  .strict();

const reviewModerateSchema = z
  .object({
    status: z.enum(['approved', 'rejected']),
    version: z.number().int().min(0),
  })
  .strict();

export function createPublicReviewRouter() {
  const router = Router();

  router.get('/products/:slug/reviews', async (req, res, next) => {
    try {
      const slug = req.params.slug.trim().toLowerCase();
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

      const filter = { productSlug: slug, status: 'approved' };
      const [total, reviews] = await Promise.all([
        ReviewModel.countDocuments(filter),
        ReviewModel.find(filter)
          .sort({ createdAt: -1, _id: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      res.status(200).json({
        data: reviews.map((r) => ({
          id: String(r._id),
          authorName: r.authorName,
          rating: r.rating,
          text: r.text,
          createdAt: r.createdAt,
        })),
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/products/:slug/reviews',
    requireUser,
    validateBody(reviewCreateSchema),
    async (req, res, next) => {
      try {
        const slug = String(req.params.slug ?? '').trim().toLowerCase();
        const { orderReference, rating, text } = req.body as z.infer<typeof reviewCreateSchema>;
        const user = req.currentUser!;

        const product = await ProductModel.findOne({ slug }).lean();
        if (!product) {
          throw new AppError(404, 'NOT_FOUND', 'Product not found.');
        }

        const order = await OrderModel.findOne({
          reference: orderReference.trim(),
          userId: user.id,
        }).lean();

        if (!order) {
          throw new AppError(403, 'FORBIDDEN', 'You can only review products from your own completed orders.');
        }
        if (order.status !== 'completed') {
          throw new AppError(
            409,
            'INVALID_TRANSITION',
            'Reviews can only be submitted after an order is completed.',
          );
        }
        const boughtItem = order.items.some((i) => i.productSlug === slug);
        if (!boughtItem) {
          throw new AppError(403, 'FORBIDDEN', 'This order does not include that product.');
        }

        const existingReview = await ReviewModel.findOne({ productSlug: slug, userId: user.id }).lean();
        if (existingReview) {
          throw new AppError(409, 'CONFLICT', 'You have already submitted a review for this product.');
        }

        const created = await ReviewModel.create({
          productSlug: slug,
          userId: user.id,
          orderId: order._id,
          authorName: user.name,
          rating,
          text,
          status: 'pending',
        });

        res.status(201).json({
          data: {
            id: String(created._id),
            status: created.status,
          },
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}

export function createAdminReviewRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get('/reviews', async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
      const filter: Record<string, unknown> = {};
      if (req.query.status === 'pending' || req.query.status === 'approved' || req.query.status === 'rejected') {
        filter.status = req.query.status;
      }

      const [total, items] = await Promise.all([
        ReviewModel.countDocuments(filter),
        ReviewModel.find(filter)
          .sort({ createdAt: -1, _id: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      res.status(200).json({
        data: items.map((r) => ({
          id: String(r._id),
          productSlug: r.productSlug,
          authorName: r.authorName,
          rating: r.rating,
          text: r.text,
          status: r.status,
          version: r.version,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        })),
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/reviews/:id', validateBody(reviewModerateSchema), async (req, res, next) => {
    try {
      const { status, version } = req.body as z.infer<typeof reviewModerateSchema>;
      const updated = await ReviewModel.findOneAndUpdate(
        { _id: req.params.id, version },
        { $set: { status }, $inc: { version: 1 } },
        { new: true },
      ).lean();

      if (!updated) {
        const exists = await ReviewModel.exists({ _id: req.params.id }).catch(() => null);
        if (!exists) throw new AppError(404, 'NOT_FOUND', 'Review not found.');
        throw new AppError(409, 'VERSION_CONFLICT', 'Review was updated elsewhere. Refresh and retry.');
      }

      await recordAudit({
        actor: req.currentUser!.id,
        action: `review.${status}`,
        target: `review:${String(updated._id)}`,
        changes: { productSlug: updated.productSlug, status },
      });

      res.status(200).json({
        data: {
          id: String(updated._id),
          productSlug: updated.productSlug,
          authorName: updated.authorName,
          rating: updated.rating,
          text: updated.text,
          status: updated.status,
          version: updated.version,
          updatedAt: updated.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
