// Shows site/ on this computer and Wi-Fi network, at the same path as on GitHub Pages.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

const SITE = resolve('site');
const PATH = '/Rollora/';
const PORT = 5000;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};

if (!existsSync(join(SITE, 'index.html'))) {
  console.error('Run "npm run site" first.');
  process.exit(1);
}

function findFile(path) {
  const file = resolve(SITE, `.${sep}${path.slice(PATH.length)}`);
  // Never serve anything outside site/.
  if (file !== SITE && !file.startsWith(SITE + sep)) return null;
  if (!existsSync(file)) return null;
  return statSync(file).isDirectory() ? join(file, 'index.html') : file;
}

createServer((request, response) => {
  let path;
  try {
    path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }
  if (path === '/' || path === '/Rollora' || path === '/Rollora/app') {
    response.writeHead(302, { location: path === '/' ? PATH : `${path}/` }).end();
    return;
  }
  const found = path.startsWith(PATH) ? findFile(path) : null;
  const file = found && existsSync(found) ? found : join(SITE, '404.html');
  response.writeHead(file === found ? 200 : 404, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(response);
}).listen(PORT, () => {
  console.log(`On this computer: http://localhost:${PORT}${PATH}`);
  for (const { address, family, internal } of Object.values(networkInterfaces()).flat()) {
    if (family === 'IPv4' && !internal) console.log(`On your phone:    http://${address}:${PORT}${PATH}`);
  }
});
