// Local preview: npm run dev
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
process.chdir(root);
process.env.ADMIN_PASSWORD ||= 'admin';
const api = {
  '/api/content': await import('./api/content.js'),
  '/api/upload': await import('./api/upload.js'),
};
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const port = Number(process.env.PORT) || 3000;

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const handler = api[url.pathname]?.[req.method];
    if (handler) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const out = await handler(new Request(url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }));
      res.writeHead(out.status, Object.fromEntries(out.headers));
      return res.end(Buffer.from(await out.arrayBuffer()));
    }
    const file = normalize(join(root, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
    const hidden = file.slice(root.length).split(sep).some((part) => part.startsWith('.'));
    if (!file.startsWith(root) || hidden || !types[extname(file)]) throw new Error('not found');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Site:      http://localhost:${port}`);
  console.log(`Dashboard: http://localhost:${port}/admin.html  (password: ${process.env.ADMIN_PASSWORD})`);
});
