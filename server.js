// Zero-dependency static server for the built site (dist/).
// Behaves like the production hosts: real pages are 200, every unknown
// address gets dist/404.html with a genuine HTTP 404 status.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const ROOT = resolve(import.meta.dirname, 'dist');
const PORT = Number(process.env.PORT) || 4040;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8'
};

const isFile = async p => {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
};

async function resolveFile(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const safe = normalize(join(ROOT, decoded));
  if (!safe.startsWith(ROOT)) return null; // path traversal
  if (decoded.endsWith('/404.html')) return null; // the fallback is not a page
  for (const candidate of [safe, join(safe, 'index.html'), `${safe}.html`]) {
    if (await isFile(candidate)) return candidate;
  }
  return null;
}

// compress text like a real host does (brotli, then gzip)
const COMPRESSIBLE = /^(text\/|application\/(json|javascript|manifest)|image\/svg)/;
function send(req, res, status, headers, body) {
  const accept = String(req.headers['accept-encoding'] || '');
  if (body && COMPRESSIBLE.test(headers['Content-Type'] || '') && body.length > 1024) {
    if (accept.includes('br')) {
      body = brotliCompressSync(body);
      headers['Content-Encoding'] = 'br';
    } else if (accept.includes('gzip')) {
      body = gzipSync(body);
      headers['Content-Encoding'] = 'gzip';
    }
    headers.Vary = 'Accept-Encoding';
  }
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
}

export function createSiteServer() {
  return createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = await resolveFile(pathname);
    const headers = { 'X-Content-Type-Options': 'nosniff' };
    if (file) {
      const ext = extname(file);
      headers['Content-Type'] = TYPES[ext] || 'application/octet-stream';
      headers['Cache-Control'] = pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
      send(req, res, 200, headers, await readFile(file));
      return;
    }
    headers['Content-Type'] = TYPES['.html'];
    headers['Cache-Control'] = 'no-cache';
    send(req, res, 404, headers, await readFile(join(ROOT, '404.html')));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  createSiteServer().listen(PORT, () => {
    console.log(`KLWS receiver on http://localhost:${PORT}  (try http://localhost:${PORT}/weather/mars)`);
  });
}
