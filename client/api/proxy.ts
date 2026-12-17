import type { IncomingMessage, ServerResponse } from 'node:http';

export const config = {
  api: {
    bodyParser: false,
  },
};

function readRawBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const apiOrigin = (process.env.API_ORIGIN || '').trim().replace(/\/+$/, '');
  if (!apiOrigin) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: {
          code: 'CONFIG_MISSING',
          message: 'API_ORIGIN environment variable is not set on Vercel.',
        },
      }),
    );
    return;
  }

  const reqUrl = new URL(req.url || '/', 'http://localhost');
  const rawPath = reqUrl.searchParams.get('path') || '';
  reqUrl.searchParams.delete('path');

  const cleanPath = rawPath.replace(/^\/+/, '');
  const qs = reqUrl.searchParams.toString();
  const targetUrl = `${apiOrigin}/api/${cleanPath}${qs ? `?${qs}` : ''}`;

  const forwardHeaders = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value) continue;
    const lower = key.toLowerCase();
    if (
      lower === 'host' ||
      lower === 'connection' ||
      lower === 'content-length' ||
      lower === 'accept-encoding'
    ) {
      continue;
    }
    forwardHeaders.set(key, Array.isArray(value) ? value.join(', ') : value);
  }

  // Ensure Origin header is always forwarded accurately to Express CSRF guard
  if (!forwardHeaders.has('origin')) {
    const forwardedHost = req.headers['x-forwarded-host'] || req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    if (forwardedHost) {
      const hostStr = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost;
      const protoStr = Array.isArray(proto) ? proto[0] : proto;
      forwardHeaders.set('origin', `${protoStr}://${hostStr}`);
    }
  }

  const method = (req.method || 'GET').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? await readRawBody(req) : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body: body && body.length > 0 ? new Uint8Array(body) : undefined,
      redirect: 'manual',
    });

    res.statusCode = upstream.status;

    const setCookies =
      typeof upstream.headers.getSetCookie === 'function'
        ? upstream.headers.getSetCookie()
        : [];
    if (setCookies.length > 0) {
      res.setHeader('set-cookie', setCookies);
    }

    upstream.headers.forEach((val, key) => {
      const lower = key.toLowerCase();
      if (
        lower === 'set-cookie' ||
        lower === 'content-encoding' ||
        lower === 'content-length' ||
        lower === 'transfer-encoding' ||
        lower === 'connection'
      ) {
        return;
      }
      res.setHeader(key, val);
    });

    const responseBuffer = Buffer.from(await upstream.arrayBuffer());
    res.end(responseBuffer);
  } catch {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: {
          code: 'UPSTREAM_UNAVAILABLE',
          message: 'Unable to reach the backend API. Please try again shortly.',
        },
      }),
    );
  }
}
