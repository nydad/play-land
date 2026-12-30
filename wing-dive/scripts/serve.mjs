import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.otf': 'font/otf',
  '.txt': 'text/plain',
  '.bin': 'application/octet-stream',
};
const port = Number(process.argv[2] || 3000);
http
  .createServer((req, res) => {
    const p = new URL(req.url, 'http://localhost').pathname;
    const name = p === '/' ? 'index.html' : p.slice(1);
    if (!/^(assets\/)?[a-zA-Z0-9._-]+$/.test(name) || !types[extname(name)]) return res.writeHead(404).end();
    const file = join(root, name);
    const info = statSync(file, { throwIfNoEntry: false });
    if (!info?.isFile()) return res.writeHead(404).end();
    const tag = '"' + info.mtimeMs.toString(36) + '"';
    if (req.headers['if-none-match'] === tag) return res.writeHead(304).end();
    res.writeHead(200, {
      'Content-Type': types[extname(name)],
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
      ETag: tag,
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  })
  .listen(port, '0.0.0.0', () => console.log('Wing Dive listening on ' + port));
