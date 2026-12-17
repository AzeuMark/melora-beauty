/**
 * Launches isolated test-only server + Vite client and runs Playwright E2E tests.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const E2E_API_PORT = '4010';
const E2E_CLIENT_PORT = '5174';
const E2E_ADMIN_EMAIL = 'admin';
const E2E_ADMIN_PASSWORD = 'admin';

async function waitForUrl(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const serverEnv = {
  ...process.env,
  NODE_ENV: 'development',
  PORT: E2E_API_PORT,
  CLIENT_ORIGIN: `http://localhost:${E2E_CLIENT_PORT}`,
  DB_MODE: 'memory',
  SESSION_SECRET: crypto.randomBytes(32).toString('hex'),
  SEED_ON_START: 'true',
  E2E_MODE: 'true',
};

const clientEnv = {
  ...process.env,
  VITE_API_BASE: '/api',
  DEV_API_TARGET: `http://127.0.0.1:${E2E_API_PORT}`,
};

// Use compiled server/dist/index.js if available, otherwise tsx
const compiledEntry = path.join(root, 'server', 'dist', 'index.js');
const serverArgs = fs.existsSync(compiledEntry)
  ? [compiledEntry]
  : [path.join(root, 'server', 'node_modules', 'tsx', 'dist', 'cli.mjs'), 'src/index.ts'];

console.log('Starting isolated E2E server and storefront...');
const serverProc = spawn(process.execPath, serverArgs, {
  cwd: path.join(root, 'server'),
  env: serverEnv,
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: false,
});

serverProc.stdout.on('data', (d) => process.stdout.write(`[api] ${d}`));
serverProc.stderr.on('data', (d) => process.stderr.write(`[api] ${d}`));

const clientProc = spawn(
  process.execPath,
  [
    path.join(root, 'client', 'node_modules', 'vite', 'bin', 'vite.js'),
    '--port',
    E2E_CLIENT_PORT,
    '--strictPort',
    '--host',
    'localhost',
  ],
  {
    cwd: path.join(root, 'client'),
    env: clientEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
  },
);

clientProc.stdout.on('data', (d) => process.stdout.write(`[web] ${d}`));
clientProc.stderr.on('data', (d) => process.stderr.write(`[web] ${d}`));

function cleanup() {
  for (const proc of [clientProc, serverProc]) {
    if (proc && !proc.killed && proc.pid) {
      try {
        if (process.platform === 'win32') {
          spawnSync('taskkill', ['/pid', String(proc.pid), '/f', '/t'], { stdio: 'ignore' });
        } else {
          proc.kill('SIGTERM');
        }
      } catch {
        // ignore
      }
    }
  }
}

process.on('SIGINT', () => {
  cleanup();
  process.exit(130);
});

try {
  await waitForUrl(`http://127.0.0.1:${E2E_API_PORT}/api/health`);
  await waitForUrl(`http://localhost:${E2E_CLIENT_PORT}`);
  console.log('Services ready! Running Playwright E2E suite...');

  const exitCode = await new Promise((resolve, reject) => {
    const pwProc = spawn(
      process.execPath,
      [
        path.join(root, 'client', 'node_modules', '@playwright', 'test', 'cli.js'),
        'test',
        '--reporter=line',
      ],
      {
        cwd: path.join(root, 'client'),
        env: {
          ...process.env,
          E2E_BASE_URL: `http://localhost:${E2E_CLIENT_PORT}`,
          E2E_ADMIN_EMAIL,
          E2E_ADMIN_PASSWORD,
        },
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: false,
      },
    );
    pwProc.stdout.on('data', (d) => process.stdout.write(d));
    pwProc.stderr.on('data', (d) => process.stderr.write(d));
    pwProc.on('error', reject);
    pwProc.on('exit', (code) => resolve(code ?? 1));
  });

  cleanup();
  process.exit(exitCode);
} catch (err) {
  console.error(err);
  cleanup();
  process.exit(1);
}
