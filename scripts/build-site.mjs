// Builds the demo website into site/: the landing page, with the app inside site/app.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';

const SITE = 'site';

rmSync(SITE, { recursive: true, force: true });

const { status } = spawnSync(
  process.execPath,
  ['node_modules/expo/bin/cli', 'export', '--platform', 'web', '--output-dir', `${SITE}/app`],
  { stdio: 'inherit', env: { ...process.env, ROLLORA_DEMO: '1' } }
);
if (status !== 0) process.exit(status ?? 1);
if (!existsSync(`${SITE}/app/index.html`)) throw new Error('The export has no index.html');

cpSync('website', SITE, { recursive: true });
cpSync('assets/images/icon.png', `${SITE}/icon.png`);
mkdirSync(`${SITE}/images`);
for (const name of ['beach', 'coffee', 'receipt']) {
  cpSync(`assets/onboarding/${name}.jpg`, `${SITE}/images/${name}.jpg`);
}
mkdirSync(`${SITE}/fonts`);
for (const [folder, name] of [
  ['500Medium', 'Nunito_500Medium'],
  ['800ExtraBold', 'Nunito_800ExtraBold'],
  ['900Black', 'Nunito_900Black'],
]) {
  cpSync(`node_modules/@expo-google-fonts/nunito/${folder}/${name}.ttf`, `${SITE}/fonts/${name}.ttf`);
}
console.log(`Built ${SITE}/`);
