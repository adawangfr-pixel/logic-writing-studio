// Tiny local server, no dependencies:  node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('..', import.meta.url))), port = +(process.argv[2] || process.env.PORT || 5173);
const type = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
createServer(async (q, r) => {
  try {
    const p = normalize(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')));
    if (!p.startsWith(root + sep)) throw 0;
    const b = await readFile(p); r.writeHead(200, { 'content-type': (type[extname(p)] || 'application/octet-stream') + (/html|css|js/.test(extname(p)) ? '; charset=utf-8' : ''), 'cache-control': 'no-store' }); r.end(b);
  } catch { r.writeHead(404); r.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Logic & Writing Studio: http://localhost:${port}`));
