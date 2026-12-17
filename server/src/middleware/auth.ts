import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/errors';
import { UserModel } from '../modules/auth/user.model';

async function loadSessionUser(req: Request) {
  const userId = req.session?.userId;
  if (!userId) return null;
  const user = await UserModel.findById(userId).lean();
  if (!user || !user.active) {
    return null;
  }
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.setHeader('Cache-Control', 'no-store, private');
    const user = await loadSessionUser(req);
    if (!user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Please sign in to continue.'));
    }
    req.currentUser = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.setHeader('Cache-Control', 'no-store, private');
    const user = await loadSessionUser(req);
    if (!user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Please sign in to continue.'));
    }
    if (user.role !== 'admin') {
      return next(new AppError(403, 'FORBIDDEN', 'Administrator access is required.'));
    }
    req.currentUser = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
