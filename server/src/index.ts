import http from 'node:http';
import { loadEnv } from './config/env';
import { connectDatabase, setDbReady } from './config/db';
import { ensureAdminAccount, ensureAllIndexes, seedDatabase } from './scripts/seed';
import { createApp } from './app';
import { logger } from './lib/redact';

async function start() {
  const env = loadEnv();
  const db = await connectDatabase(env);

  await ensureAllIndexes();

  if (env.SEED_ON_START) {
    const seedSummary = await seedDatabase();
    logger.info(seedSummary, 'Database seed checked');
  }

  const adminResult = await ensureAdminAccount(env);
  if (adminResult.created && adminResult.disposablePassword) {
    process.stdout.write('\n============================================================\n');
    process.stdout.write('  MÉLORA Beauty • Local Admin Credentials\n');
    process.stdout.write(`  Username: ${adminResult.email}\n`);
    process.stdout.write(`  Password: ${adminResult.disposablePassword}\n`);
    process.stdout.write('============================================================\n\n');
  } else if (adminResult.created) {
    logger.info('Initial administrator account created from bootstrap environment variables');
  }

  setDbReady(true);

  const app = createApp(env);
  const host = env.DB_MODE === 'memory' && env.NODE_ENV !== 'production' ? '127.0.0.1' : '0.0.0.0';
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(env.PORT, host, () => resolve());
  });

  logger.info({ host, port: env.PORT, env: env.NODE_ENV, dbMode: env.DB_MODE }, 'MÉLORA API listening');

  let shuttingDown = false;
  async function shutdown(signal: string) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Graceful shutdown initiated');
    setDbReady(false);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.close();
    process.exit(0);
  }

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('Server startup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
