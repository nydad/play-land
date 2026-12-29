// A static server for the built site, like GitHub Pages under a subpath: '/play-land/' answers with
// site-dist/index.html, a folder without its slash moves there (301). Used by tests/site.mjs and scripts/shots.mjs.
//   mounts     { '/play-land/': '<dir>', ... }
//   override   (pathname, { body, type, cache, status } | null): answer one path with something else (an old site,
//              a missing file, a server error)
//   down       true cuts the network: every request's connection is dropped
//   log        every request as 'METHOD /path'
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.otf': 'font/otf', '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8', '.apk': 'application/vnd.android.package-archive',
};

export async function startServer({ port = 5303, host = '127.0.0.1', mounts }) {
  const overrides = new Map();
  const site = { down: false, log: [], origin: `http://localhost:${port}`, server: null,
    override(pathname, answer) { if (answer) overrides.set(pathname, answer); else overrides.delete(pathname); },
    clearOverrides() { overrides.clear(); },
    close() { return new Promise(resolve => { site.server.closeAllConnections(); site.server.close(() => resolve()); }); },
  };
  site.server = http.createServer(async (req, res) => {
    site.log.push(`${req.method} ${req.url}`);
    if (site.down) { req.socket.destroy(); return; }
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
    catch { res.writeHead(400).end(); return; }
    const answer = overrides.get(pathname);
    if (answer) {
      res.writeHead(answer.status || 200, { 'Content-Type': answer.type || 'text/plain', 'Cache-Control': answer.cache || 'no-cache' })
        .end(answer.body ?? '');
      return;
    }
    const mount = Object.keys(mounts).find(prefix => pathname.startsWith(prefix) || pathname === prefix.slice(0, -1));
    if (!mount || pathname.split('/').includes('..') || /[\\\0]/.test(pathname)) { res.writeHead(404).end(); return; }
    if (pathname === mount.slice(0, -1)) { res.writeHead(301, { Location: mount }).end(); return; }
    let file = path.join(mounts[mount], pathname.slice(mount.length));
    try {
      if ((await stat(file)).isDirectory()) {
        if (!pathname.endsWith('/')) { res.writeHead(301, { Location: pathname + '/' }).end(); return; }
        file = path.join(file, 'index.html');
      }
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
        .end(req.method === 'HEAD' ? undefined : body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
    }
  });
  await new Promise((resolve, reject) => {
    site.server.once('error', reject);
    site.server.listen(port, host, resolve);
  });
  return site;
}
