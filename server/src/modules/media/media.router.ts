import { Router, type RequestHandler } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { v2 as cloudinary } from 'cloudinary';
import mongoose from 'mongoose';
import { MediaModel } from './media.model';
import { AppError } from '../../lib/errors';
import { generateRandomToken } from '../../lib/reference';
import { requireAdmin } from '../../middleware/auth';
import { recordAudit } from '../analytics/audit.model';
import type { AppEnv } from '../../config/env';

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB raw upload limit
const MAX_MONGO_MEDIA_BYTES = 1 * 1024 * 1024; // 1 MB normalized DB storage limit
const MAX_PIXELS = 25_000_000; // 25 megapixels max input

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
});

function detectMagicMime(buf: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function createPublicMediaRouter() {
  const router = Router();

  router.get('/media/:id', async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new AppError(404, 'NOT_FOUND', 'Image not found.');
      }
      const media = await MediaModel.findById(id).lean();
      if (!media) {
        throw new AppError(404, 'NOT_FOUND', 'Image not found.');
      }

      const rawBytes = media.bytes as unknown as Buffer | { buffer: Uint8Array };
      const buf = Buffer.isBuffer(rawBytes) ? rawBytes : Buffer.from(rawBytes.buffer);

      res.setHeader('Content-Type', media.mime);
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).end(buf);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createAdminMediaRouter(env: AppEnv, uploadLimiter: RequestHandler) {
  const router = Router();
  router.use(requireAdmin);

  const hasCloudinary = Boolean(env.CLOUDINARY_URL && env.CLOUDINARY_URL.startsWith('cloudinary://'));
  if (hasCloudinary) {
    cloudinary.config({ secure: true });
  }

  router.post('/media', uploadLimiter, upload.single('file'), async (req, res, next) => {
    try {
      const file = req.file;
      const alt = typeof req.body?.alt === 'string' ? req.body.alt.trim() : '';

      if (!file) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Choose a JPEG, PNG or WebP image to upload.', {
          fields: { file: 'Image file is required.' },
        });
      }
      if (alt.length < 3 || alt.length > 240) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Provide descriptive alt text (3–240 characters).', {
          fields: { alt: 'Alt text must be between 3 and 240 characters.' },
        });
      }

      const detectedMime = detectMagicMime(file.buffer);
      if (!detectedMime) {
        throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Only valid JPEG, PNG or WebP images are supported.');
      }

      let meta: sharp.Metadata;
      try {
        meta = await sharp(file.buffer, { limitInputPixels: MAX_PIXELS }).metadata();
      } catch {
        throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'The uploaded file could not be decoded as an image.');
      }

      if (!meta.width || !meta.height || meta.width > 6000 || meta.height > 6000) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Image dimensions must be 6000×6000 pixels or smaller.');
      }

      // Re-encode with sharp to strip EXIF/metadata and normalize size
      const normalized = await sharp(file.buffer, { limitInputPixels: MAX_PIXELS })
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();

      const outMime = 'image/webp' as const;

      if (hasCloudinary) {
        const publicId = `melora/${generateRandomToken(12)}`;
        const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { public_id: publicId, resource_type: 'image', format: 'webp' },
            (err, result) => {
              if (err || !result?.secure_url) return reject(err ?? new Error('Cloudinary upload failed'));
              resolve({ secure_url: result.secure_url });
            },
          );
          stream.end(normalized);
        });

        await recordAudit({
          actor: req.currentUser!.id,
          action: 'media.upload',
          target: `cloudinary:${publicId}`,
          changes: { storage: 'cloudinary', alt },
        });

        res.status(201).json({ data: { url: uploadResult.secure_url, alt } });
        return;
      }

      if (normalized.length > MAX_MONGO_MEDIA_BYTES) {
        throw new AppError(
          413,
          'PAYLOAD_TOO_LARGE',
          'Normalized image still exceeds the 1 MB local database limit. Please upload a smaller photo.',
        );
      }

      const saved = await MediaModel.create({
        mime: outMime,
        bytes: normalized,
        alt,
        uploadedBy: req.currentUser!.id,
      });

      const url = `/api/media/${String(saved._id)}`;
      await recordAudit({
        actor: req.currentUser!.id,
        action: 'media.upload',
        target: `media:${String(saved._id)}`,
        changes: { storage: 'mongodb', alt, bytes: normalized.length },
      });

      res.status(201).json({ data: { url, alt } });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
