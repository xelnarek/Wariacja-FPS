import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.wasm':'application/wasm', '.glb':'model/gltf-binary' };
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = path.slice('/Wariacja-FPS/'.length) || 'index.html';
  if (path.startsWith('/Wariacja-FPS/')) {
    try {
      const body = await readFile(new URL('../dist/' + file, import.meta.url));
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
      return res.end(body);
    } catch { /* Missing production file. */ }
  }
  res.writeHead(404).end();
}).listen(4262, '127.0.0.1');

// Source imports for deterministic combat testing, never shipped with dist.
const { createServer: createVite } = await import('vite');
const dev = await createVite({
  base: '/',
  server: { host: '127.0.0.1', port: 4263, strictPort: true, hmr: false },
});
await dev.listen();
