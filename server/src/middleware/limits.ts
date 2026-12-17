import rateLimit from 'express-rate-limit';
import type { Request, Response } from 'express';

function buildLimiter(options: {
  windowMs: number;
  limit: number;
  skipSuccessfulRequests?: boolean;
  keyGenerator?: (req: Request) => string;
  message: string;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: options.skipSuccessfulRequests ?? false,
    keyGenerator: options.keyGenerator,
    handler: (req: Request, res: Response) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: options.message,
          requestId: req.requestId,
        },
      });
    },
  });
}

export function createRateLimiters(isE2e = false) {
  const multiplier = isE2e ? 10 : 1;

  return {
    login: buildLimiter({
      windowMs: 15 * 60 * 1000,
      limit: 5 * multiplier,
      skipSuccessfulRequests: true,
      keyGenerator: (req) => {
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        return `${req.ip}:${email}`;
      },
      message: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.',
    }),
    track: buildLimiter({
      windowMs: 15 * 60 * 1000,
      limit: 5 * multiplier,
      skipSuccessfulRequests: true,
      keyGenerator: (req) => {
        const ref = typeof req.body?.reference === 'string' ? req.body.reference.trim().toUpperCase() : '';
        return `${req.ip}:${ref}`;
      },
      message: 'Too many failed tracking lookups. Please wait 15 minutes and try again.',
    }),
    register: buildLimiter({
      windowMs: 15 * 60 * 1000,
      limit: 10 * multiplier,
      message: 'Too many registration attempts. Please try again later.',
    }),
    inquiry: buildLimiter({
      windowMs: 15 * 60 * 1000,
      limit: 10 * multiplier,
      message: 'Too many messages sent. Please try again later.',
    }),
    checkout: buildLimiter({
      windowMs: 15 * 60 * 1000,
      limit: 30 * multiplier,
      message: 'Too many checkout requests. Please wait a moment and retry.',
    }),
    upload: buildLimiter({
      windowMs: 15 * 60 * 1000,
      limit: 20 * multiplier,
      message: 'Too many image uploads. Please try again shortly.',
    }),
  };
}
