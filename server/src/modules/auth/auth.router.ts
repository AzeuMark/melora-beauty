import { Router } from 'express';
import argon2 from 'argon2';
import { z } from 'zod';
import { UserModel } from './user.model';
import { AppError } from '../../lib/errors';
import { generateRandomToken, normalizeEmail } from '../../lib/reference';
import { ensureSessionTokens, noStoreMiddleware } from '../../middleware/csrf';
import { validateBody } from '../../middleware/validate';
import { SESSION_COOKIE_NAME } from '../../config/session';
import type { RequestHandler } from 'express';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter a name of at least 2 characters.').max(80),
    email: z.string().trim().email('Enter a valid email address.').max(254),
    password: z
      .string()
      .min(4, 'Password must be at least 4 characters.')
      .max(128, 'Password must be at most 128 characters.'),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().min(1, 'Enter your email or username.').max(254),
    password: z.string().min(1, 'Enter your password.').max(128),
  })
  .strict();

const emptyObjectSchema = z.object({}).strict();

// Dummy Argon2id hash to equalize timing when account doesn't exist
const DUMMY_HASH_PROMISE = argon2.hash('melora-dummy-timing-guard-2026', { type: argon2.argon2id });

function regenerateSession(req: Parameters<RequestHandler>[0]): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

function saveSession(req: Parameters<RequestHandler>[0]): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

export function createAuthRouter(limiters: { login: RequestHandler; register: RequestHandler }) {
  const router = Router();
  router.use(noStoreMiddleware);

  router.get('/session', async (req, res, next) => {
    try {
      const { csrfToken } = ensureSessionTokens(req);
      let user = null;
      if (req.session.userId) {
        const doc = await UserModel.findById(req.session.userId).lean();
        if (doc && doc.active) {
          user = {
            id: String(doc._id),
            name: doc.name,
            email: doc.email,
            role: doc.role,
          };
        } else {
          delete req.session.userId;
          delete req.session.role;
        }
      }
      await saveSession(req);
      res.status(200).json({ data: { user, csrfToken } });
    } catch (err) {
      next(err);
    }
  });

  router.post('/register', limiters.register, validateBody(registerSchema), async (req, res, next) => {
    try {
      const { name, password } = req.body as z.infer<typeof registerSchema>;
      const email = normalizeEmail(req.body.email);

      const existing = await UserModel.findOne({ email }).lean();
      if (existing) {
        throw new AppError(409, 'CONFLICT', 'An account with this email already exists.', {
          fields: { email: 'That email is already registered.' },
        });
      }

      const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
      const created = await UserModel.create({
        name,
        email,
        passwordHash,
        role: 'user',
        active: true,
      });

      await regenerateSession(req);
      const newCsrf = generateRandomToken(32);
      req.session.userId = String(created._id);
      req.session.role = 'user';
      req.session.csrfToken = newCsrf;
      req.session.anonScope = generateRandomToken(24);
      await saveSession(req);

      res.status(201).json({
        data: {
          user: {
            id: String(created._id),
            name: created.name,
            email: created.email,
            role: created.role,
          },
          csrfToken: newCsrf,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', limiters.login, validateBody(loginSchema), async (req, res, next) => {
    try {
      const email = normalizeEmail(req.body.email);
      const password = String(req.body.password);

      const user = await UserModel.findOne({ email }).select('+passwordHash');
      const dummyHash = await DUMMY_HASH_PROMISE;
      const hashToCheck = user?.passwordHash ?? dummyHash;
      const validPassword = await argon2.verify(hashToCheck, password).catch(() => false);

      if (!user || !user.active || !validPassword) {
        throw new AppError(401, 'UNAUTHORIZED', 'Invalid email or password.');
      }

      await regenerateSession(req);
      const newCsrf = generateRandomToken(32);
      req.session.userId = String(user._id);
      req.session.role = user.role;
      req.session.csrfToken = newCsrf;
      req.session.anonScope = generateRandomToken(24);
      await saveSession(req);

      res.status(200).json({
        data: {
          user: {
            id: String(user._id),
            name: user.name,
            email: user.email,
            role: user.role,
          },
          csrfToken: newCsrf,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', validateBody(emptyObjectSchema), (req, res, next) => {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
      res.status(200).json({ data: { signedOut: true } });
    });
  });

  return router;
}
