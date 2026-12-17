import type { Request, Response, NextFunction } from 'express';
import type { ZodTypeAny, ZodError } from 'zod';
import { AppError } from '../lib/errors';

function hasMongoOperators(value: unknown, depth = 0): boolean {
  if (depth > 10 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasMongoOperators(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k.startsWith('$') || k.includes('.')) {
      return true;
    }
    if (hasMongoOperators(v, depth + 1)) {
      return true;
    }
  }
  return false;
}

export function sanitizeNoSqlMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (hasMongoOperators(req.body) || hasMongoOperators(req.query) || hasMongoOperators(req.params)) {
    return next(new AppError(400, 'BAD_REQUEST', 'Invalid characters in request parameters.'));
  }
  return next();
}

function formatZodFields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'body';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export function validateBody<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(
        new AppError(422, 'VALIDATION_ERROR', 'Please review the highlighted fields.', {
          fields: formatZodFields(result.error),
        }),
      );
    }
    req.body = result.data;
    return next();
  };
}

export function validateQuery<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(
        new AppError(422, 'VALIDATION_ERROR', 'Invalid query parameters.', {
          fields: formatZodFields(result.error),
        }),
      );
    }
    (req as Request & { validatedQuery?: unknown }).validatedQuery = result.data;
    return next();
  };
}
