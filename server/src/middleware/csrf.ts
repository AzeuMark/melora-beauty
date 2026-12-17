import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { AppEnv } from '../config/env';
import { AppError } from '../lib/errors';
import { generateRandomToken, sha256 } from '../lib/reference';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function ensureSessionTokens(req: Request): { csrfToken: string; scopeHash: string } {
  if (!req.session.csrfToken) {
    req.session.csrfToken = generateRandomToken(32);
  }
  if (!req.session.anonScope) {
    req.session.anonScope = generateRandomToken(24);
  }
  const scopeRaw = req.session.userId ? `user:${req.session.userId}` : `anon:${req.session.anonScope}`;
  return {
    csrfToken: req.session.csrfToken,
    scopeHash: sha256(scopeRaw),
  };
}

export function getSessionScopeHash(req: Request): string {
  if (req.session.userId) {
    return sha256(`user:${req.session.userId}`);
  }
  if (!req.session.anonScope) {
    req.session.anonScope = generateRandomToken(24);
  }
  return sha256(`anon:${req.session.anonScope}`);
}

function getAllowedOrigins(env: AppEnv): Set<string> {
  const allowed = new Set<string>();
  for (const part of env.CLIENT_ORIGIN.split(',')) {
    const cleaned = part.trim().replace(/\/+$/, '');
    if (cleaned) allowed.add(cleaned);
  }
  if (env.NODE_ENV !== 'production') {
    for (const entry of Array.from(allowed)) {
      try {
        const url = new URL(entry);
        if (url.hostname === 'localhost') {
          allowed.add(`${url.protocol}//127.0.0.1${url.port ? `:${url.port}` : ''}`);
        } else if (url.hostname === '127.0.0.1') {
          allowed.add(`${url.protocol}//localhost${url.port ? `:${url.port}` : ''}`);
        }
      } catch {
        // ignore invalid origin parsing
      }
    }
  }
  return allowed;
}

function extractRequestOrigin(req: Request): string | null {
  const rawOrigin = req.headers.origin;
  if (rawOrigin) return rawOrigin.replace(/\/+$/, '');
  const rawReferer = req.headers.referer;
  if (rawReferer) {
    try {
      return new URL(rawReferer).origin.replace(/\/+$/, '');
    } catch {
      return null;
    }
  }
  return null;
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createCsrfMiddleware(env: AppEnv) {
  const allowedOrigins = getAllowedOrigins(env);

  return function csrfGuard(req: Request, res: Response, next: NextFunction): void {
    if (SAFE_METHODS.has(req.method)) {
      return next();
    }

    res.setHeader('Cache-Control', 'no-store');

    const origin = extractRequestOrigin(req);
    if (!origin || !allowedOrigins.has(origin)) {
      return next(new AppError(403, 'INVALID_CSRF', 'Origin check failed. Reload the page and try again.'));
    }

    const expectedToken = req.session?.csrfToken;
    const providedHeader = req.headers['x-csrf-token'];
    const providedToken = Array.isArray(providedHeader) ? providedHeader[0] : providedHeader;

    if (!expectedToken || !providedToken || !safeCompare(expectedToken, providedToken)) {
      return next(
        new AppError(403, 'INVALID_CSRF', 'Your session security token expired. Please reload and retry.'),
      );
    }

    return next();
  };
}

export function noStoreMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
}
