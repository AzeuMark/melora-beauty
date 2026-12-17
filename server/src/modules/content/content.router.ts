import { Router } from 'express';
import { z } from 'zod';
import { SettingsModel } from './settings.model';
import { DEFAULT_HOME_SETTINGS, settingsUpdateSchema } from './content.schema';
import { AppError } from '../../lib/errors';
import { requireAdmin } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { recordAudit } from '../analytics/audit.model';

export function createPublicContentRouter() {
  const router = Router();

  router.get('/settings', async (_req, res, next) => {
    try {
      const settings = (await SettingsModel.findOne({ key: 'home' }).lean()) ?? {
        ...DEFAULT_HOME_SETTINGS,
        version: 0,
      };
      res.status(200).json({
        data: {
          announcement: settings.announcement,
          banners: settings.banners,
          contacts: settings.contacts ?? {},
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createAdminContentRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get('/settings', async (_req, res, next) => {
    try {
      const settings = await SettingsModel.findOne({ key: 'home' }).lean();
      if (!settings) {
        throw new AppError(404, 'NOT_FOUND', 'Home settings not initialized.');
      }
      res.status(200).json({
        data: {
          announcement: settings.announcement,
          banners: settings.banners,
          contacts: settings.contacts ?? {},
          version: settings.version,
          updatedAt: settings.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/settings', validateBody(settingsUpdateSchema), async (req, res, next) => {
    try {
      const { version, ...updates } = req.body as z.infer<typeof settingsUpdateSchema>;
      const updated = await SettingsModel.findOneAndUpdate(
        { key: 'home', version },
        { $set: updates, $inc: { version: 1 } },
        { new: true },
      ).lean();

      if (!updated) {
        throw new AppError(409, 'VERSION_CONFLICT', 'Settings were changed elsewhere. Refresh and retry.');
      }

      await recordAudit({
        actor: req.currentUser!.id,
        action: 'settings.update',
        target: 'settings:home',
        changes: {
          announcementChanged: updates.announcement !== undefined,
          bannersCount: updates.banners?.length,
          contactsChanged: updates.contacts !== undefined,
        },
      });

      res.status(200).json({
        data: {
          announcement: updated.announcement,
          banners: updated.banners,
          contacts: updated.contacts ?? {},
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
