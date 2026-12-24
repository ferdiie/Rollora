import type { Photo } from '@/types/photo';

import * as demoReview from '../reviewService.web';
import * as demoSettings from '../settingsService.web';

const NAMES = ['beach', 'beach-blurry', 'receipt', 'coffee', 'coffee-again', 'parking', 'map', 'plant'];

/** Starts the demo as opening the page would. Browsers get an address for each picture. */
function openPage() {
  jest.resetModules();
  for (const name of NAMES) {
    jest.doMock(`../../../assets/demo/${name}.jpg`, () => ({ uri: `/${name}.jpg`, width: 720, height: 960 }));
  }
  const photos: typeof import('../photoService.web') = jest.requireActual('../photoService.web');
  return photos;
}

const ids = (photos: Photo[]) => photos.map(({ id }) => id);

test('offers the same functions as the iPhone services', () => {
  // The type checker does the comparing.
  const review = demoReview satisfies typeof import('../reviewService');
  const settings = demoSettings satisfies typeof import('../settingsService');
  const photos = openPage() satisfies typeof import('../photoService');
  const demoSystem: typeof import('../systemService.web') = jest.requireActual('../systemService.web');
  const system = demoSystem satisfies typeof import('../systemService');
  for (const service of [review, settings, photos, system]) expect(Object.keys(service)).not.toHaveLength(0);
});

describe('sample photos', () => {
  test('open after the introduction, without asking the visitor for anything', async () => {
    const photos = openPage();
    expect(await photos.getAccess()).toBe('undetermined');
    expect(await photos.requestAccess()).toBe('all');
    expect(await photos.getAccess()).toBe('all');
  });

  test('are eight different pictures, oldest first, from the last two years or so', async () => {
    const library = await openPage().loadPhotos();
    expect(ids(library)).toEqual(NAMES.map((name) => `/${name}.jpg`));
    const dates = library.map(({ createdAt }) => createdAt ?? 0);
    expect(dates).toEqual([...dates].sort((a, b) => a - b));
    expect(dates[0]).toBeGreaterThan(Date.now() - 750 * 86_400_000);
    expect(dates[7]).toBeLessThan(Date.now());
  });

  test('disappear only when deleted, and come back with a new visit', async () => {
    const photos = openPage();
    const before = ids(await photos.loadPhotos());
    expect(await photos.deletePhotos([before[1], before[4]])).toBe('done');
    expect(ids(await photos.loadPhotos())).toEqual(before.filter((_, index) => index !== 1 && index !== 4));
    expect(await openPage().loadPhotos()).toHaveLength(8);
  });

  test('an empty request is refused, as on the iPhone', async () => {
    await expect(openPage().deletePhotos([])).rejects.toThrow();
  });
});

test('review progress lasts for the visit', () => {
  demoReview.saveDecision('a', { decision: 'keep', round: 1 });
  demoReview.saveDecision('b', { decision: 'delete', round: 1 });
  demoReview.saveDecision('c', { decision: 'delete', round: 1 });
  demoReview.removeDecision('c');
  const earlier = demoReview.loadReview();
  demoReview.saveDeletion(['b'], 1);
  expect(demoReview.loadReview()).toEqual({
    decisions: new Map([['a', { decision: 'keep', round: 1 }]]),
    round: 1,
    roundDeleted: 1,
  });
  expect(earlier.decisions.size).toBe(2);
  demoReview.saveRound(2);
  expect(demoReview.loadReview()).toMatchObject({ round: 2, roundDeleted: 0 });
  demoReview.clearReview();
  expect(demoReview.loadReview()).toEqual({ decisions: new Map(), round: 1, roundDeleted: 0 });
});

test('settings last for the visit', () => {
  expect(demoSettings.loadSettings()).toEqual({ appearance: 'system', haptics: true });
  demoSettings.saveSettings({ appearance: 'dark', haptics: false });
  expect(demoSettings.loadSettings()).toEqual({ appearance: 'dark', haptics: false });
});
