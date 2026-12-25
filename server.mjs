import http from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, relative, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
};
// Another version of a file has another size or time.
const version = (s) => s.size.toString(36) + '-' + Math.round(s.mtimeMs).toString(36);
// Which version of every file there is, for sw.js, which keeps them on the player's computer.
async function files() {
  const out = {};
  for (const e of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || e.name.startsWith('.') || /\.(md|txt)$/.test(e.name) || e.name === 'sw.js') continue;
    const path = resolve(e.parentPath || e.path, e.name);
    out[relative(root, path).split(sep).join('/')] = version(await stat(path));
  }
  return JSON.stringify({ game: 'human-imposter', files: out });
}
const port = Number(process.env.PORT || 8000);

http
  .createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let path = resolve(root, '.' + pathname);
      if (path !== resolve(root) && !path.startsWith(resolve(root) + sep)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      if (pathname === '/files.json') {
        res.writeHead(200, { 'Content-Type': mime['.json'], 'Cache-Control': 'no-store' }).end(await files());
        return;
      }
      let s = await stat(path);
      if (s.isDirectory()) s = await stat((path = resolve(path, 'index.html')));
      // The browser asks every time, and gets the file only if it has another version.
      const tag = '"' + version(s) + '"';
      if (req.headers['if-none-match'] === tag) {
        res.writeHead(304, { ETag: tag, 'Cache-Control': 'no-cache' }).end();
        return;
      }
      const data = await readFile(path);
      res.writeHead(200, {
        'Content-Type': mime[extname(path)] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        ETag: tag,
      });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(404).end('Not found');
    }
  })
  .listen(port, '127.0.0.1', () => console.log('Human Imposter: http://localhost:' + port));
