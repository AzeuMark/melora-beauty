/**
 * Cross-platform setup script (zero third-party dependencies).
 * - Checks Node version
 * - Installs server & client packages (npm ci when lockfile exists, else npm install)
 * - Creates missing .env files from .env.example (never overwrites existing .env)
 * - Generates a cryptographically random 32-byte SESSION_SECRET in server/.env if blank
 * - Runs kit seed/image verification
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const major = Number(process.versions.node.split('.')[0]);
if (Number.isNaN(major) || major < 20) {
  console.error(`Node.js 20 LTS or newer is required. Detected ${process.version}.`);
  process.exit(1);
}

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(cmd, args, cwd, useShell = process.platform === 'win32') {
  console.log(`\n> ${cmd} ${args.join(' ')} (in ${path.relative(root, cwd) || '.'})`);
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: useShell,
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

function installDir(dirName) {
  const dir = path.join(root, dirName);
  const hasLock = fs.existsSync(path.join(dir, 'package-lock.json'));
  run(npmCmd, [hasLock ? 'ci' : 'install'], dir);
}

function ensureEnv(dirName, fillSessionSecret = false) {
  const dir = path.join(root, dirName);
  const envPath = path.join(dir, '.env');
  const examplePath = path.join(dir, '.env.example');

  if (!fs.existsSync(envPath)) {
    let content = fs.readFileSync(examplePath, 'utf8');
    if (fillSessionSecret) {
      const secret = crypto.randomBytes(32).toString('hex');
      content = content.replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${secret}`);
    }
    fs.writeFileSync(envPath, content, 'utf8');
    console.log(`Created ${dirName}/.env from .env.example`);
  } else {
    console.log(`Kept existing ${dirName}/.env`);
  }
}

console.log('=== MÉLORA Beauty • Local Setup ===');
console.log(`Node.js ${process.version}`);

installDir('server');
installDir('client');

ensureEnv('server', true);
ensureEnv('client', false);

run(process.execPath, [path.join(root, 'scripts', 'verify.mjs')], root, false);

console.log('\nSetup complete! Run `npm run dev` to launch the local storefront and API.');
