/**
 * Runs an npm script across server/ and client/ sequentially.
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const scriptName = process.argv[2];

if (!scriptName) {
  console.error('Usage: node scripts/run-all.mjs <script>');
  process.exit(1);
}

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function runStep(dirName, script) {
  const cwd = path.join(root, dirName);
  console.log(`\n=== ${dirName}: npm run ${script} ===`);
  const res = spawnSync(npmCmd, ['run', script], {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

if (scriptName === 'build') {
  runStep('server', 'typecheck');
  runStep('server', 'lint');
  runStep('server', 'build');
  runStep('client', 'typecheck');
  runStep('client', 'lint');
  runStep('client', 'build');
} else {
  runStep('server', scriptName);
  runStep('client', scriptName);
}
