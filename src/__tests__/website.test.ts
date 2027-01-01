const { fillPage } = jest.requireActual('../../scripts/site-page.js');
const fs = jest.requireActual('node:fs');

const read = (name: string): string => fs.readFileSync(`website/${name}`, 'utf8').replaceAll('\r\n', '\n');
const APK = 'https://github.com/ferdiie/Rollora/releases/latest/download/rollora.apk';

test('before the release, nothing offers a download', () => {
  const page = fillPage(read('index.html'), { android: null, compare: false });
  expect(page).not.toContain('.apk');
  expect(page).toContain('Coming soon');
  expect(page).not.toContain('install.js');
  expect(page).not.toContain('id="compare"');
  expect(page).not.toContain('compare.js');
});

test('after it, the download, its version and its size are there', () => {
  const page = fillPage(read('index.html'), { android: { version: '1.0.0', size: '60 MB' }, compare: true });
  expect(page).toContain(`href="${APK}"`);
  expect(page).toContain('Version 1.0.0, 60 MB');
  expect(page).not.toContain('Coming soon');
  expect(page).toContain('install.js');
  expect(page).toContain('id="compare"');
});

test('the published settings are complete', () => {
  const release = JSON.parse(read('release.json'));
  for (const name of ['index.html', 'privacy.html']) expect(() => fillPage(read(name), release)).not.toThrow();
});

test('a mistake stops the build instead of reaching visitors', () => {
  expect(() => fillPage('<!-- if ios -->a<!-- end -->', { android: null })).toThrow('no "ios"');
  expect(() => fillPage('{{android.size}}', { android: { version: '1' } })).toThrow('no "android.size"');
  expect(() => fillPage('<!-- if android -->a', { android: null })).toThrow('unfinished');
});

test('every picture on the page exists', () => {
  const names = [...read('index.html').matchAll(/src="(images\/[^"]+)"/g)].map((match) => match[1]);
  expect(names.length).toBeGreaterThan(15);
  expect(names.filter((name) => !fs.existsSync(`website/${name}`))).toEqual([]);
});

test('IDs are used once, and every link inside the page leads somewhere', () => {
  const page = read('index.html');
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  expect(new Set(ids).size).toBe(ids.length);
  const targets = [...page.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  expect(targets.filter((id) => !ids.includes(id))).toEqual([]);
});

test('the pop-up has advice for every device, and every download is the same file', () => {
  const page = read('index.html');
  const devices = [...page.matchAll(/data-for="([^"]+)"/g)].map((match) => match[1]);
  expect(devices.sort()).toEqual(['android', 'computer', 'in-app', 'iphone']);
  const files = [...page.matchAll(/href="([^"]+\.apk)"/g)].map((match) => match[1]);
  expect(new Set(files)).toEqual(new Set([APK]));
});

test('visitors see no links to the source code', () => {
  for (const name of ['index.html', 'privacy.html']) {
    const links = [...read(name).matchAll(/href="(https:\/\/github\.com[^"]*)"/g)].map((match) => match[1]);
    expect(links.filter((link) => !link.endsWith('.apk'))).toEqual([]);
  }
});
