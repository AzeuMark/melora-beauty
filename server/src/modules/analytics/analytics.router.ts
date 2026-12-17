import { Router } from 'express';
import { OrderModel } from '../orders/order.model';
import { ProductModel } from '../catalog/product.model';
import { ReviewModel } from '../reviews/review.model';
import { InquiryModel } from '../inquiries/inquiry.model';
import { AuditModel } from './audit.model';
import { LOW_STOCK_THRESHOLD } from '../../lib/money';
import { requireAdmin } from '../../middleware/auth';

function parseManilaBound(raw: unknown, isEnd: boolean): Date | null {
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const iso = isEnd ? `${raw}T23:59:59.999+08:00` : `${raw}T00:00:00+08:00`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function createAdminAnalyticsRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get('/metrics', async (req, res, next) => {
    try {
      const fromDate = parseManilaBound(req.query.from, false);
      const toDate = parseManilaBound(req.query.to, true);

      const dateMatch: Record<string, Date> = {};
      if (fromDate) dateMatch.$gte = fromDate;
      if (toDate) dateMatch.$lte = toDate;

      const orderFilter: Record<string, unknown> =
        Object.keys(dateMatch).length > 0 ? { createdAt: dateMatch } : {};

      const completedFilter: Record<string, unknown> = {
        ...orderFilter,
        status: 'completed',
      };

      const [
        statusCountsAgg,
        completedTotalsAgg,
        topSkusAgg,
        byDayAgg,
        products,
        pendingReviewsCount,
        openInquiriesCount,
      ] = await Promise.all([
        OrderModel.aggregate<{ _id: string; count: number }>([
          { $match: orderFilter },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        OrderModel.aggregate<{ _id: null; value: number }>([
          { $match: completedFilter },
          { $group: { _id: null, value: { $sum: '$totals.totalCentavos' } } },
        ]),
        OrderModel.aggregate<{
          _id: string;
          name: string;
          label: string;
          productSlug: string;
          qty: number;
          valueCentavos: number;
        }>([
          { $match: completedFilter },
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.sku',
              name: { $first: '$items.name' },
              label: { $first: '$items.label' },
              productSlug: { $first: '$items.productSlug' },
              qty: { $sum: '$items.qty' },
              valueCentavos: { $sum: '$items.lineCentavos' },
            },
          },
          { $sort: { qty: -1, _id: 1 } },
          { $limit: 10 },
        ]),
        OrderModel.aggregate<{ _id: string; valueCentavos: number; orders: number }>([
          { $match: completedFilter },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: '$createdAt',
                  timezone: 'Asia/Manila',
                },
              },
              valueCentavos: { $sum: '$totals.totalCentavos' },
              orders: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        ProductModel.find({ active: true }).select('variants').lean(),
        ReviewModel.countDocuments({ status: 'pending' }),
        InquiryModel.countDocuments({ status: 'open' }),
      ]);

      const orderCounts: Record<string, number> = {
        placed: 0,
        confirmed: 0,
        dispatched: 0,
        ready: 0,
        completed: 0,
        cancelled: 0,
      };
      for (const row of statusCountsAgg) {
        orderCounts[row._id] = row.count;
      }

      let lowStockCount = 0;
      for (const p of products) {
        for (const v of p.variants) {
          if (v.active !== false && v.stock <= LOW_STOCK_THRESHOLD) {
            lowStockCount += 1;
          }
        }
      }

      res.status(200).json({
        data: {
          completedValueCentavos: completedTotalsAgg[0]?.value ?? 0,
          orderCounts,
          topSkus: topSkusAgg.map((t) => ({
            sku: t._id,
            productSlug: t.productSlug,
            name: t.name,
            label: t.label,
            qty: t.qty,
            valueCentavos: t.valueCentavos,
          })),
          byDay: byDayAgg.map((d) => ({
            date: d._id,
            valueCentavos: d.valueCentavos,
            orders: d.orders,
          })),
          lowStockCount,
          pendingReviewsCount,
          openInquiriesCount,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/audit', async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 25));

      const [total, entries] = await Promise.all([
        AuditModel.countDocuments(),
        AuditModel.find()
          .sort({ createdAt: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      res.status(200).json({
        data: entries.map((e) => ({
          id: String(e._id),
          action: e.action,
          target: e.target,
          reason: e.reason ?? null,
          changes: e.changes ?? null,
          createdAt: e.createdAt,
        })),
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
