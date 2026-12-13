#!/usr/bin/env node
/* Local static preview server for the repository-root GitHub Pages site. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || process.env.PORT || 5173);
const HOST = '127.0.0.1';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.exe': 'application/octet-stream', '.zip': 'application/zip',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};
const ROOT_FILES = new Set(['index.html', 'app.js', 'style.css', 'data.js', '.nojekyll']);

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, `http://${HOST}`).pathname); }
  catch { return send(res, 400, 'Bad request'); }
  if (pathname === '/') pathname = '/index.html';
  const rel = pathname.replace(/^\/+/, '');
  const publicPath = ROOT_FILES.has(rel) || /^(data|challenges)\/[A-Za-z0-9._-]+$/.test(rel);
  if (!publicPath || rel.split(/[\\/]/).some(part => part.startsWith('.'))) return send(res, 404, 'Not found');
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found');
    send(res, 200, data, MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
}).listen(PORT, HOST, () => {
  if (!fs.existsSync(path.join(ROOT, 'data.js'))) console.log('[!] data.js is missing. Run build.cmd first.');
  console.log(`CrackMe Lab is ready at http://localhost:${PORT}`);
});
