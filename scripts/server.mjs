import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/',import.meta.url));
const host = '127.0.0.1';
const port = Number(process.env.PROMRESERVE_PORT || 4173);
const types = { '.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8',
  '.webp':'image/webp','.mp4':'video/mp4','.svg':'image/svg+xml','.woff2':'font/woff2' };

const server = createServer(async (request,response) => {
  try {
    if (!['GET','HEAD'].includes(request.method)) { response.writeHead(405, { Allow:'GET, HEAD' }).end(); return; }
    const pathname = decodeURIComponent(new URL(request.url, 'http://' + host).pathname);
    const file = resolve(root,'.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(resolve(root)+sep) || !types[extname(file)]) { response.writeHead(404).end(); return; }
    const info = await stat(file);
    if (!info.isFile()) { response.writeHead(404).end(); return; }
    const headers = { 'Content-Type':types[extname(file)], 'Accept-Ranges':'bytes','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff' };
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Math.min(Number(range[2]),info.size-1) : info.size-1;
    if (start > end || start >= info.size) { response.writeHead(416,{'Content-Range':'bytes *'+'/'+info.size}).end(); return; }
    if (range) headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
    response.writeHead(range ? 206 : 200,{...headers,'Content-Length':end-start+1});
    if (request.method === 'HEAD') response.end();
    else {
      const stream = createReadStream(file,{start,end});
      stream.on('error', () => response.destroy());
      response.on('close', () => stream.destroy());
      stream.pipe(response);
    }
  } catch { if (!response.headersSent) response.writeHead(404).end(); else response.end(); }
});
server.listen(port,host,() => console.log(`Промрезерв · http://${host}:${port}/`));
