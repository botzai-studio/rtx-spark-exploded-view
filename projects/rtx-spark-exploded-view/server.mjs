import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const PUBLIC_DIR = path.join(here, 'public');
export const DEFAULT_PORT = 3000;
const DEFAULT_CONTENT_TYPE = 'application/octet-stream';

export const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

export function resolvePort(value) {
  const port = Number.parseInt(value ?? '', 10);
  return Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT;
}

// Maps a request URL to a file path inside rootDir, or null when the request must get a 404.
// The path is decoded first, then resolved, so "%2e%2e" and literal ".." both hit the containment check.
export function resolveRequestPath(rootDir, requestUrl) {
  const rawPath = (requestUrl ?? '/').split(/[?#]/, 1)[0];
  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return null;
  }
  if (!decoded.startsWith('/') || decoded.includes('\0')) {
    return null;
  }
  if (decoded.endsWith('/')) {
    decoded += 'index.html';
  }
  const resolved = path.resolve(rootDir, `.${decoded}`);
  return resolved.startsWith(rootDir + path.sep) ? resolved : null;
}

function sendNotFound(res) {
  res.writeHead(404, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end('Not Found\n');
}

async function handleRequest(rootDir, req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {
      Allow: 'GET, HEAD',
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end('Method Not Allowed\n');
    return;
  }

  const file = resolveRequestPath(rootDir, req.url);
  if (file === null) {
    sendNotFound(res);
    return;
  }

  const info = await stat(file).catch(() => null);
  if (info === null || !info.isFile()) {
    sendNotFound(res);
    return;
  }

  const body = await readFile(file);
  const ext = path.extname(file).toLowerCase();
  const contentType = Object.hasOwn(MIME_TYPES, ext) ? MIME_TYPES[ext] : DEFAULT_CONTENT_TYPE;

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': body.length,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

export function createAppServer({ root = PUBLIC_DIR } = {}) {
  const rootDir = path.resolve(root);
  return http.createServer(async (req, res) => {
    try {
      await handleRequest(rootDir, req, res);
    } catch {
      if (res.headersSent) {
        res.end();
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error\n');
      }
    }
  });
}

const isMain =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const port = resolvePort(process.env.PORT);
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`RTX Spark Exploded View is running at http://localhost:${port}/`);
  });
}
