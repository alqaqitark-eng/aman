// Tiny static server for the demo: node scripts/serve.mjs [port]  ->  http://localhost:8080/web/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const port = Number(process.argv[2] || 8080);
createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = join(root, p.endsWith('/') ? p + 'index.html' : p);
  if (!file.startsWith(root) || /\/(test\/fixtures|node_modules|\.git)\//.test(file)) { res.writeHead(403).end('forbidden'); return; }
  try { const d = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(d); }
  catch { res.writeHead(404).end('not found'); }
}).listen(port, () => console.log(`Aman demo: http://localhost:${port}/web/`));
