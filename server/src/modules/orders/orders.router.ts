import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { OrderModel } from './order.model';
import {
  createPersistedQuote,
  getAllowedNextStatuses,
  placeDemoOrder,
  serializeOrderReceipt,
  transitionOrderStatus,
} from './orders.service';
import { AppError } from '../../lib/errors';
import { escapeRegex, normalizeEmail } from '../../lib/reference';
import { getSessionScopeHash, noStoreMiddleware } from '../../middleware/csrf';
import { requireAdmin, requireUser } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const cartItemSchema = z
  .object({
    sku: z.string().trim().min(2).max(40),
    qty: z.number().int().min(1).max(10),
  })
  .strict();

const quoteSchema = z
  .object({
    items: z.array(cartItemSchema).min(1).max(48),
    fulfillment: z.enum(['delivery', 'pickup']),
    voucherCode: z.string().trim().max(40).optional().nullable(),
  })
  .strict();

const addressSchema = z
  .object({
    region: z.string().trim().min(1, 'Region is required.').max(120),
    province: z.string().trim().min(1).max(120).nullable(),
    city: z.string().trim().min(1, 'City or municipality is required.').max(120),
    barangay: z.string().trim().min(1, 'Barangay is required.').max(120),
    street: z.string().trim().min(1, 'Street address is required.').max(120),
    postalCode: z.string().trim().regex(/^\d{4}$/, 'Postal code must be exactly 4 digits.'),
  })
  .strict();

const placeOrderSchema = z
  .object({
    quoteToken: z.string().trim().min(16).max(128),
    items: z.array(cartItemSchema).min(1).max(48),
    fulfillment: z.enum(['delivery', 'pickup']),
    voucherCode: z.string().trim().max(40).optional().nullable(),
    customer: z
      .object({
        name: z.string().trim().min(2, 'Enter a fictional recipient name.').max(80),
        email: z.string().trim().email('Enter a valid fictional email.').max(254),
        mobile: z.string().trim().min(10, 'Enter a Philippine mobile number.').max(20),
      })
      .strict(),
    address: addressSchema.optional(),
    method: z.enum(['cod', 'gcash', 'card']),
    simulationAccepted: z.literal(true, {
      errorMap: () => ({ message: 'You must acknowledge that this is a classroom simulation.' }),
    }),
  })
  .strict();

const trackSchema = z
  .object({
    reference: z.string().trim().min(4).max(80),
    email: z.string().trim().email().max(254),
  })
  .strict();

const adminStatusSchema = z
  .object({
    status: z.enum(['placed', 'confirmed', 'dispatched', 'ready', 'completed', 'cancelled']),
    version: z.number().int().min(0),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export function createPublicOrdersRouter(limiters: { checkout: RequestHandler; track: RequestHandler }) {
  const router = Router();
  router.use(noStoreMiddleware);

  router.post('/quotes', limiters.checkout, validateBody(quoteSchema), async (req, res, next) => {
    try {
      const scopeHash = getSessionScopeHash(req);
      const { items, fulfillment, voucherCode } = req.body as z.infer<typeof quoteSchema>;
      const quote = await createPersistedQuote({
        scopeHash,
        items,
        fulfillment,
        voucherCode: voucherCode ?? undefined,
      });
      res.status(201).json({ data: quote });
    } catch (err) {
      next(err);
    }
  });

  router.post('/orders', limiters.checkout, validateBody(placeOrderSchema), async (req, res, next) => {
    try {
      const rawKey = req.headers['idempotency-key'];
      const idempotencyKey = Array.isArray(rawKey) ? rawKey[0] : rawKey;
      if (!idempotencyKey || !UUID_RE.test(idempotencyKey.trim())) {
        throw new AppError(422, 'VALIDATION_ERROR', 'A valid UUID Idempotency-Key header is required.', {
          fields: { 'Idempotency-Key': 'Must be a valid UUID.' },
        });
      }

      const body = req.body as z.infer<typeof placeOrderSchema>;
      const scopeHash = getSessionScopeHash(req);
      const userId = req.session?.userId;

      const { order, replayed } = await placeDemoOrder({
        scopeHash,
        userId,
        idempotencyKey: idempotencyKey.trim(),
        quoteToken: body.quoteToken,
        items: body.items,
        fulfillment: body.fulfillment,
        voucherCode: body.voucherCode ?? undefined,
        customer: body.customer,
        address: body.address,
        method: body.method,
        simulationAccepted: body.simulationAccepted,
      });

      res.status(replayed ? 200 : 201).json({ data: order });
    } catch (err) {
      next(err);
    }
  });

  router.post('/orders/track', limiters.track, validateBody(trackSchema), async (req, res, next) => {
    try {
      const reference = String(req.body.reference).trim();
      const email = normalizeEmail(String(req.body.email));

      const order = await OrderModel.findOne({
        reference,
        'customer.email': email,
      }).lean();

      if (!order) {
        throw new AppError(
          404,
          'NOT_FOUND',
          'We could not find a practice order matching that reference and email.',
        );
      }

      // Guest tracker reveals status, dates, fulfillment and total ONLY (no customer contact, no actors, no internal notes)
      res.status(200).json({
        data: {
          reference: order.reference,
          status: order.status,
          fulfillment: order.fulfillment,
          history: order.history.map((h) => ({ status: h.status, at: h.at })),
          totalCentavos: order.totals.totalCentavos,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Signed-in user order history & receipts
  router.get('/me/orders', requireUser, async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
      const filter = { userId: req.currentUser!.id };

      const [total, orders] = await Promise.all([
        OrderModel.countDocuments(filter),
        OrderModel.find(filter)
          .sort({ createdAt: -1, _id: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      res.status(200).json({
        data: orders.map((o) => ({
          reference: o.reference,
          status: o.status,
          fulfillment: o.fulfillment,
          method: o.method,
          itemCount: o.items.reduce((sum, i) => sum + i.qty, 0),
          totals: o.totals,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
        })),
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me/orders/:reference', requireUser, async (req, res, next) => {
    try {
      const reference = String(req.params.reference ?? '').trim();
      const order = await OrderModel.findOne({
        reference,
        userId: req.currentUser!.id,
      }).lean();

      if (!order) {
        throw new AppError(404, 'NOT_FOUND', 'Order not found.');
      }

      res.status(200).json({
        data: serializeOrderReceipt(order, true),
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

function manilaDateToUtcBounds(dateStr: string): { start: Date; end: Date } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const start = new Date(`${dateStr}T00:00:00+08:00`);
  const end = new Date(`${dateStr}T23:59:59.999+08:00`);
  if (Number.isNaN(start.getTime())) return null;
  return { start, end };
}

export function createAdminOrdersRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get('/orders', async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
      const filter: Record<string, unknown> = {};

      if (
        typeof req.query.status === 'string' &&
        ['placed', 'confirmed', 'dispatched', 'ready', 'completed', 'cancelled'].includes(req.query.status)
      ) {
        filter.status = req.query.status;
      }

      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const re = new RegExp(escapeRegex(req.query.q.trim().slice(0, 80)), 'i');
        filter.$or = [{ reference: re }, { 'items.sku': re }, { 'items.name': re }];
      }

      const createdAtRange: Record<string, Date> = {};
      if (typeof req.query.from === 'string') {
        const b = manilaDateToUtcBounds(req.query.from);
        if (b) createdAtRange.$gte = b.start;
      }
      if (typeof req.query.to === 'string') {
        const b = manilaDateToUtcBounds(req.query.to);
        if (b) createdAtRange.$lte = b.end;
      }
      if (Object.keys(createdAtRange).length > 0) {
        filter.createdAt = createdAtRange;
      }

      const [total, orders] = await Promise.all([
        OrderModel.countDocuments(filter),
        OrderModel.find(filter)
          .sort({ updatedAt: -1, _id: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      // Summary list omits customer personal contact — open detail to inspect fictional contact
      res.status(200).json({
        data: orders.map((o) => ({
          reference: o.reference,
          status: o.status,
          fulfillment: o.fulfillment,
          method: o.method,
          itemCount: o.items.reduce((sum, i) => sum + i.qty, 0),
          totals: o.totals,
          version: o.version,
          allowedNextStatuses: getAllowedNextStatuses(o.fulfillment, o.status),
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
        })),
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/orders/:reference', async (req, res, next) => {
    try {
      const order = await OrderModel.findOne({ reference: String(req.params.reference ?? '').trim() }).lean();
      if (!order) {
        throw new AppError(404, 'NOT_FOUND', 'Order not found.');
      }

      res.status(200).json({
        data: {
          reference: order.reference,
          status: order.status,
          simulated: order.simulated,
          fulfillment: order.fulfillment,
          method: order.method,
          customer: order.customer,
          address: order.address ?? null,
          voucherCode: order.voucherCode ?? null,
          items: order.items,
          totals: order.totals,
          history: order.history.map((h) => ({
            status: h.status,
            at: h.at,
            reason: h.reason ?? null,
          })),
          version: order.version,
          allowedNextStatuses: getAllowedNextStatuses(order.fulfillment, order.status),
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/orders/:reference/status', validateBody(adminStatusSchema), async (req, res, next) => {
    try {
      const { status, version, reason } = req.body as z.infer<typeof adminStatusSchema>;
      const updated = await transitionOrderStatus({
        reference: String(req.params.reference ?? '').trim(),
        nextStatus: status,
        version,
        actorId: req.currentUser!.id,
        reason,
      });

      res.status(200).json({
        data: {
          reference: updated.reference,
          status: updated.status,
          fulfillment: updated.fulfillment,
          history: updated.history.map((h) => ({
            status: h.status,
            at: h.at,
            reason: h.reason ?? null,
          })),
          version: updated.version,
          allowedNextStatuses: getAllowedNextStatuses(updated.fulfillment, updated.status),
          updatedAt: updated.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
