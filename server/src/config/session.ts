import session from 'express-session';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import type { AppEnv } from './env';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    role?: 'admin' | 'user';
    csrfToken?: string;
    anonScope?: string;
  }
}

export const SESSION_COOKIE_NAME = 'melora.sid';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function createSessionMiddleware(env: AppEnv) {
  const isProd = env.NODE_ENV === 'production';

  const store = MongoStore.create({
    client: mongoose.connection.getClient() as unknown as Parameters<typeof MongoStore.create>[0]['client'],
    collectionName: 'sessions',
    ttl: SESSION_TTL_SECONDS,
    autoRemove: 'native',
    stringify: true,
  });

  return session({
    name: SESSION_COOKIE_NAME,
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    proxy: isProd,
    store,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isProd,
      maxAge: SESSION_TTL_SECONDS * 1000,
    },
  });
}
