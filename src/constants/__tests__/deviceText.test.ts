import { deviceText as android } from '../deviceText.android';

const IPHONE_ONLY = /iPhone|iCloud|\bApple\b|Recently Deleted|Photos app|Don't Allow|\bburst\b/;

/** Files that never run on Android, or that hold the iPhone's text on purpose. */
const EXCEPTIONS = /\.web\.tsx?$|^constants\/deviceText\.ts$/;

test("Android's text never mentions the iPhone", () => {
  const texts = Object.values(android).flatMap((text) => (typeof text === 'function' ? [text(1), text(2)] : text));
  expect(texts.length).toBeGreaterThan(20);
  expect(texts.filter((text) => IPHONE_ONLY.test(text))).toEqual([]);
});

// On a Realme C55, the gallery's own Recently Deleted didn't show them, but Google Photos did.
test('Android names Google Photos first wherever it says how to restore', () => {
  const restoring = [android.deleteDetails[0], android.deleteUnverifiedAdvice, android.recover, android.cloud[1]];
  for (const text of restoring) {
    expect(text).toContain('Google Photos');
    expect(text.indexOf('Google Photos')).toBeLessThan(text.indexOf('gallery'));
  }
});

test('texts about the phone are only in deviceText, so Android never shows them', () => {
  const fs = jest.requireActual('node:fs');
  const files = (fs.readdirSync('src', { recursive: true }) as string[])
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => /\.tsx?$/.test(name) && !/__tests__|^testing\//.test(name) && !EXCEPTIONS.test(name));
  expect(files.length).toBeGreaterThan(30);
  const mentions = files.filter((name) => {
    const text: string = fs.readFileSync(`src/${name}`, 'utf8');
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    return IPHONE_ONLY.test(code);
  });
  expect(mentions).toEqual([]);
});
