// Builds the website into site/: the pages from website/, with the demo inside site/app.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

import { fillPage } from './site-page.js';

const SITE = 'site';
/** The folder that GitHub Pages has the website in. Empty on Vercel and on this computer. */
const SITE_PATH = process.env.ROLLORA_SITE_PATH ?? '';

rmSync(SITE, { recursive: true, force: true });

const { status } = spawnSync(
  process.execPath,
  ['node_modules/expo/bin/cli', 'export', '--platform', 'web', '--output-dir', `${SITE}/app`],
  { stdio: 'inherit', env: { ...process.env, ROLLORA_DEMO: '1' } }
);
if (status !== 0) process.exit(status ?? 1);
if (!existsSync(`${SITE}/app/index.html`)) throw new Error('The export has no index.html');

cpSync('website', SITE, { recursive: true });
rmSync(`${SITE}/release.json`);
cpSync('assets/images/icon.png', `${SITE}/icon.png`);
const release = JSON.parse(readFileSync('website/release.json', 'utf8'));
if (process.argv.includes('--released')) {
  // Shows the Install button before there is a release. Only for looking at it on this computer.
  const { version } = JSON.parse(readFileSync('app.json', 'utf8')).expo;
  release.android ??= { version, size: '60 MB' };
}
for (const name of ['index.html', 'privacy.html']) {
  const html = readFileSync(`website/${name}`, 'utf8').replaceAll('\r\n', '\n');
  writeFileSync(`${SITE}/${name}`, fillPage(html, release));
}
const missing = readFileSync('website/404.html', 'utf8');
writeFileSync(`${SITE}/404.html`, missing.replace(/(['"])\/(app\/?)?\1/g, (path) => path[0] + SITE_PATH + path.slice(1)));
console.log(`Built ${SITE}/`);
