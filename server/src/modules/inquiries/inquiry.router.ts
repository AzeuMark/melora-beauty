import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { InquiryModel } from './inquiry.model';
import { AppError } from '../../lib/errors';
import { generateInquiryReference, normalizeEmail } from '../../lib/reference';
import { requireAdmin } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { recordAudit } from '../analytics/audit.model';

const inquiryCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter a name of at least 2 characters.').max(80),
    email: z.string().trim().email('Enter a valid fictional email address.').max(254),
    message: z
      .string()
      .trim()
      .min(10, 'Message must be at least 10 characters.')
      .max(1500, 'Message must be at most 1500 characters.'),
  })
  .strict();

const inquiryUpdateSchema = z
  .object({
    status: z.enum(['open', 'resolved']),
    version: z.number().int().min(0),
  })
  .strict();

export function createPublicInquiryRouter(limiter: RequestHandler) {
  const router = Router();

  router.post('/inquiries', limiter, validateBody(inquiryCreateSchema), async (req, res, next) => {
    try {
      const { name, message } = req.body as z.infer<typeof inquiryCreateSchema>;
      const email = normalizeEmail(req.body.email);
      const reference = generateInquiryReference();

      const created = await InquiryModel.create({
        reference,
        name,
        email,
        message,
        status: 'open',
      });

      res.status(201).json({
        data: {
          reference: created.reference,
          status: created.status,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createAdminInquiryRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get('/inquiries', async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
      const filter: Record<string, unknown> = {};
      if (req.query.status === 'open' || req.query.status === 'resolved') {
        filter.status = req.query.status;
      }

      const [total, items] = await Promise.all([
        InquiryModel.countDocuments(filter),
        InquiryModel.find(filter)
          .sort({ status: 1, createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      res.status(200).json({
        data: items.map((i) => ({
          id: String(i._id),
          reference: i.reference,
          name: i.name,
          email: i.email,
          message: i.message,
          status: i.status,
          version: i.version,
          createdAt: i.createdAt,
          updatedAt: i.updatedAt,
        })),
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/inquiries/:id', validateBody(inquiryUpdateSchema), async (req, res, next) => {
    try {
      const { status, version } = req.body as z.infer<typeof inquiryUpdateSchema>;
      const updated = await InquiryModel.findOneAndUpdate(
        { _id: req.params.id, version },
        { $set: { status }, $inc: { version: 1 } },
        { new: true },
      ).lean();

      if (!updated) {
        const exists = await InquiryModel.exists({ _id: req.params.id }).catch(() => null);
        if (!exists) throw new AppError(404, 'NOT_FOUND', 'Inquiry not found.');
        throw new AppError(409, 'VERSION_CONFLICT', 'Inquiry was updated elsewhere. Refresh and retry.');
      }

      await recordAudit({
        actor: req.currentUser!.id,
        action: 'inquiry.update',
        target: `inquiry:${updated.reference}`,
        changes: { status },
      });

      res.status(200).json({
        data: {
          id: String(updated._id),
          reference: updated.reference,
          name: updated.name,
          email: updated.email,
          message: updated.message,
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
