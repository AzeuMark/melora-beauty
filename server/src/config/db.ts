import mongoose from 'mongoose';
import type { MongoMemoryReplSet } from 'mongodb-memory-server';
import type { AppEnv } from './env';
import { logger } from '../lib/redact';

export interface DatabaseHandle {
  uri: string;
  mode: 'memory' | 'atlas';
  close: () => Promise<void>;
}

let activeReplSet: MongoMemoryReplSet | null = null;
let dbReady = false;

export function isDbReady(): boolean {
  return dbReady && mongoose.connection.readyState === 1;
}

export function setDbReady(ready: boolean): void {
  dbReady = ready;
}

export async function connectDatabase(env: AppEnv): Promise<DatabaseHandle> {
  dbReady = false;
  let uri = env.MONGODB_URI;

  if (env.DB_MODE === 'memory') {
    if (env.NODE_ENV === 'production') {
      throw new Error('Cannot start in-memory MongoDB in production.');
    }
    const { MongoMemoryReplSet: ReplSetClass } = await import('mongodb-memory-server');
    if (env.NODE_ENV === 'development') {
      console.log(
        'Starting local in-memory MongoDB replica set (first run may download the MongoDB binary; data resets on shutdown).',
      );
      console.log('To persist records across restarts, follow server/deployment.md to configure MongoDB Atlas.');
    }
    try {
      activeReplSet = await ReplSetClass.create({
        replSet: {
          count: 1,
          storageEngine: 'wiredTiger',
        },
      });
      uri = activeReplSet.getUri('melora_demo');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(
        `Failed to start local MongoMemoryReplSet: ${msg}. If binary download failed, set DB_MODE=atlas and MONGODB_URI in server/.env (see server/deployment.md).`,
      );
    }
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000,
    maxPoolSize: 20,
  });

  logger.info({ mode: env.DB_MODE }, 'Connected to MongoDB');

  return {
    uri,
    mode: env.DB_MODE,
    close: async () => {
      dbReady = false;
      await mongoose.disconnect();
      if (activeReplSet) {
        const rs = activeReplSet;
        activeReplSet = null;
        await rs.stop();
      }
    },
  };
}
