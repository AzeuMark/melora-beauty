/**
 * Starts server and client dev servers together, prefixes output,
 * handles Ctrl+C cleanly, and prints local URLs.
 */
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function prefixStream(stream, prefix, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${prefix} ${buffer}\n`);
    }
  });
}

console.log('=== MÉLORA Beauty • Local Development ===');
console.log('Storefront: http://localhost:5173');
console.log('API proxy:  http://localhost:5173/api/health');
console.log('Direct API: http://127.0.0.1:4000/api/health');
console.log('Press Ctrl+C to stop both services.\n');

const serverProc = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(root, 'server'),
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: process.platform === 'win32',
});

const clientProc = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(root, 'client'),
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: process.platform === 'win32',
});

prefixStream(serverProc.stdout, '[server]', process.stdout);
prefixStream(serverProc.stderr, '[server]', process.stderr);
prefixStream(clientProc.stdout, '[client]', process.stdout);
prefixStream(clientProc.stderr, '[client]', process.stderr);

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\nStopping MÉLORA Beauty services...');
  for (const proc of [clientProc, serverProc]) {
    if (proc && !proc.killed) {
      try {
        proc.kill('SIGINT');
      } catch {
        // ignore
      }
    }
  }
  setTimeout(() => process.exit(code), 800);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

serverProc.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[server] exited unexpectedly with code ${code}`);
    shutdown(code ?? 1);
  }
});

clientProc.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[client] exited unexpectedly with code ${code}`);
    shutdown(code ?? 1);
  }
});
