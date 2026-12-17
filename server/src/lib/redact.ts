import pino from 'pino';

export const logger = pino({
  level: process.env.NODE_ENV === 'test' ? 'silent' : process.env.LOG_LEVEL || 'info',
  redact: {
    paths: [
      'req.headers.cookie',
      'req.headers["x-csrf-token"]',
      'req.headers.authorization',
      '*.password',
      '*.passwordHash',
      '*.csrfToken',
      '*.quoteToken',
      '*.email',
      '*.mobile',
      '*.customer',
      '*.address',
      '*.SESSION_SECRET',
      '*.MONGODB_URI',
      '*.CLOUDINARY_URL',
    ],
    censor: '[REDACTED]',
  },
  base: undefined,
});
