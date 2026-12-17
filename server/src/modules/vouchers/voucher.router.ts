import { Router } from 'express';
import { z } from 'zod';
import { VoucherModel } from './voucher.model';
import { AppError } from '../../lib/errors';
import { requireAdmin } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { voucherCreateSchema, voucherUpdateSchema } from './voucher.schema';
import { recordAudit } from '../analytics/audit.model';

export function createAdminVoucherRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get('/vouchers', async (_req, res, next) => {
    try {
      const vouchers = await VoucherModel.find().sort({ code: 1 }).lean();
      res.status(200).json({
        data: vouchers.map((v) => ({
          code: v.code,
          kind: v.kind,
          value: v.value,
          minCentavos: v.minCentavos,
          capCentavos: v.capCentavos,
          active: v.active,
          version: v.version,
          createdAt: v.createdAt,
          updatedAt: v.updatedAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/vouchers', validateBody(voucherCreateSchema), async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof voucherCreateSchema>;
      const existing = await VoucherModel.findOne({ code: body.code }).lean();
      if (existing) {
        throw new AppError(409, 'CONFLICT', `Voucher ${body.code} already exists.`);
      }
      const created = await VoucherModel.create({ ...body, version: 0 });
      await recordAudit({
        actor: req.currentUser!.id,
        action: 'voucher.create',
        target: `voucher:${created.code}`,
        changes: body,
      });
      res.status(201).json({
        data: {
          code: created.code,
          kind: created.kind,
          value: created.value,
          minCentavos: created.minCentavos,
          capCentavos: created.capCentavos,
          active: created.active,
          version: created.version,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/vouchers/:code', validateBody(voucherUpdateSchema), async (req, res, next) => {
    try {
      const code = String(req.params.code ?? '').trim().toUpperCase();
      const { version, ...updates } = req.body as z.infer<typeof voucherUpdateSchema>;

      const existing = await VoucherModel.findOne({ code }).lean();
      if (!existing) throw new AppError(404, 'NOT_FOUND', 'Voucher not found.');

      const nextKind = updates.kind ?? existing.kind;
      const nextValue = updates.value ?? existing.value;
      if (nextKind === 'percent' && nextValue > 100) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Percent discount must be between 1 and 100.', {
          fields: { value: 'Must be 100 or less for percentage vouchers.' },
        });
      }

      const updated = await VoucherModel.findOneAndUpdate(
        { code, version },
        { $set: updates, $inc: { version: 1 } },
        { new: true },
      ).lean();

      if (!updated) {
        throw new AppError(409, 'VERSION_CONFLICT', 'Voucher was modified elsewhere. Refresh and try again.');
      }

      await recordAudit({
        actor: req.currentUser!.id,
        action: 'voucher.update',
        target: `voucher:${code}`,
        changes: updates,
      });

      res.status(200).json({
        data: {
          code: updated.code,
          kind: updated.kind,
          value: updated.value,
          minCentavos: updated.minCentavos,
          capCentavos: updated.capCentavos,
          active: updated.active,
          version: updated.version,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
