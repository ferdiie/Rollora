/**
 * Fails if the app gains another way to delete photos. Changing a list here changes a safety
 * rule, so it needs the same care as changing the deletion code.
 */
interface SourceFile {
  path: string;
  text: string;
}

/** Every `.delete(` in the app. The last two only touch in-memory collections. */
const ALLOWED_DELETES: Record<string, string[]> = {
  'services/photoService.ts': ['Asset.delete('],
  'state/reviewReducer.ts': ['decisions.delete('],
  'state/reviewStore.ts': ['listeners.delete('],
};

/** Names that lead to a deletion, and the only files that may mention them. */
const RESTRICTED: Record<string, string[]> = {
  'expo-media-library': ['services/photoService.ts'],
  // The website's version only forgets sample pictures.
  deletePhotos: ['services/photoService.ts', 'services/photoService.web.ts', 'services/deletionService.ts'],
  deleteMarkedPhotos: ['services/deletionService.ts', 'app/(tabs)/trash.tsx'],
  deleteAssets: [],
};

function findProblems(files: SourceFile[]): string[] {
  return files.flatMap(({ path, text }) => {
    const deletes = text.match(/[\w$)\]]*\s*(\?\.|\.)\s*delete\s*\(|\[\s*['"`]delete['"`]\s*\]/g) ?? [];
    const allowed = ALLOWED_DELETES[path] ?? [];
    return [
      ...deletes.filter((call) => !allowed.includes(call.trim())).map((call) => `${path}: ${call.trim()}`),
      ...Object.entries(RESTRICTED)
        .filter(([name, paths]) => text.includes(name) && !paths.includes(path))
        .map(([name]) => `${path}: ${name}`),
    ];
  });
}

function readSource(): SourceFile[] {
  const fs = jest.requireActual('node:fs');
  const names: string[] = fs.readdirSync('src', { recursive: true });
  return names
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => /\.tsx?$/.test(name) && !/__tests__|^testing\//.test(name))
    .map((path) => ({ path, text: fs.readFileSync(`src/${path}`, 'utf8') }));
}

test('the app has exactly one way to delete a photo', () => {
  const files = readSource();
  expect(files.length).toBeGreaterThan(30);
  expect(findProblems(files)).toEqual([]);
  const calls = files.flatMap(({ text }) => text.match(/Asset\.delete\(/g) ?? []);
  expect(calls).toHaveLength(1);
});

test('the demo website never touches a real photo library', () => {
  const website = readSource().filter(({ path }) => path.includes('.web.'));
  expect(website.map(({ path }) => path)).toContain('services/photoService.web.ts');
  const connected = website.filter(({ text }) => /expo-media-library|['"/]photoService['"]/.test(text));
  expect(connected).toEqual([]);
});

test.each([
  'await asset.delete();',
  'await Album.delete([album], true);',
  'Asset.delete(all);',
  'new Asset(id).delete()',
  "Asset['delete'](all)",
  'photoService.deletePhotos(ids)',
  'deleteMarkedPhotos(ids)',
  "import { Asset } from 'expo-media-library';",
])('would catch: %s', (text) => {
  expect(findProblems([{ path: 'app/index.tsx', text }])).not.toEqual([]);
});
