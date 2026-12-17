import express from 'express';
import helmet from 'helmet';
import type { AppEnv } from './config/env';
import { isDbReady } from './config/db';
import { createSessionMiddleware } from './config/session';
import { requestIdMiddleware } from './middleware/requestId';
import { createCsrfMiddleware } from './middleware/csrf';
import { sanitizeNoSqlMiddleware } from './middleware/validate';
import { createRateLimiters } from './middleware/limits';
import { errorMiddleware, notFoundMiddleware } from './middleware/errors';
import { createAuthRouter } from './modules/auth/auth.router';
import { createAdminCatalogRouter, createPublicCatalogRouter } from './modules/catalog/catalog.router';
import { createAdminOrdersRouter, createPublicOrdersRouter } from './modules/orders/orders.router';
import { createAdminVoucherRouter } from './modules/vouchers/voucher.router';
import { createAdminContentRouter, createPublicContentRouter } from './modules/content/content.router';
import { createAdminInquiryRouter, createPublicInquiryRouter } from './modules/inquiries/inquiry.router';
import { createAdminReviewRouter, createPublicReviewRouter } from './modules/reviews/review.router';
import { createLocationsRouter } from './modules/locations/locations.router';
import { createAdminMediaRouter, createPublicMediaRouter } from './modules/media/media.router';
import { createAdminAnalyticsRouter } from './modules/analytics/analytics.router';

export function createApp(env: AppEnv) {
  const app = express();

  // Trust single hosting proxy hop in production (Railway/Vercel same-origin proxy)
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: false, // SPA served by Vite/Vercel
      crossOriginResourcePolicy: { policy: 'same-origin' },
    }),
  );

  app.use(requestIdMiddleware);
  app.use(express.json({ limit: '64kb' }));
  app.use(sanitizeNoSqlMiddleware);

  // Health endpoint (works without session overhead)
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!isDbReady()) {
      res.status(503).json({
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database is initializing. Please try again in a moment.',
        },
      });
      return;
    }
    res.status(200).json({ data: { ok: true, db: 'ready' } });
  });

  // Session & CSRF
  app.use('/api', createSessionMiddleware(env));
  app.use('/api', createCsrfMiddleware(env));

  const limiters = createRateLimiters(env.E2E_MODE);

  // Public & customer routes
  app.use('/api/auth', createAuthRouter({ login: limiters.login, register: limiters.register }));
  app.use('/api', createPublicContentRouter());
  app.use('/api', createLocationsRouter());
  app.use('/api', createPublicCatalogRouter());
  app.use('/api', createPublicReviewRouter());
  app.use('/api', createPublicOrdersRouter({ checkout: limiters.checkout, track: limiters.track }));
  app.use('/api', createPublicInquiryRouter(limiters.inquiry));
  app.use('/api', createPublicMediaRouter());

  // Admin routes
  app.use('/api/admin', createAdminAnalyticsRouter());
  app.use('/api/admin', createAdminCatalogRouter());
  app.use('/api/admin', createAdminOrdersRouter());
  app.use('/api/admin', createAdminVoucherRouter());
  app.use('/api/admin', createAdminContentRouter());
  app.use('/api/admin', createAdminInquiryRouter());
  app.use('/api/admin', createAdminReviewRouter());
  app.use('/api/admin', createAdminMediaRouter(env, limiters.upload));

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
