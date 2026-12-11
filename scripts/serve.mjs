import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const directory = resolve(process.argv[2] ?? 'dist');
const types = { html: 'text/html; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png' };
const port = Number(process.env.PORT ?? 4173);
const routes = new Set(['index.html', 'app.mjs', 'ledger.mjs', 'sample.mjs', 'styles.css', 'favicon.png']);

createServer(async (request, response) => {
  const pathname = request.url.split('?')[0];
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!routes.has(file) || !['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(resolve(directory, file));
    response.writeHead(200, {
      'Content-Type': types[file.split('.').at(-1)],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('LedgerPulse ready at http://127.0.0.1:' + port));
