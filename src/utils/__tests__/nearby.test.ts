import { samplePhotos } from '@/testing/samplePhotos';

import { nearbyIds, pageTurn } from '../nearby';

const ids = samplePhotos.map(({ id }) => id);

test('takes the photos on both sides, and stops at the ends', () => {
  expect(nearbyIds(samplePhotos, ids[5], 2)).toEqual(ids.slice(3, 8));
  expect(nearbyIds(samplePhotos, ids[0], 2)).toEqual(ids.slice(0, 3));
  expect(nearbyIds(samplePhotos, ids[11], 2)).toEqual(ids.slice(9));
  expect(nearbyIds(samplePhotos.slice(0, 1), ids[0])).toEqual([ids[0]]);
});

test('an unknown photo has nothing nearby', () => {
  expect(nearbyIds(samplePhotos, 'ph://gone')).toEqual([]);
  expect(nearbyIds(samplePhotos, undefined)).toEqual([]);
});

test.each([
  ['a long drag left goes on', -100, 0, 1],
  ['a long drag right goes back', 100, 0, -1],
  ['a quick flick is enough', -20, -900, 1],
  ['a short slow drag stays', -40, -50, 0],
  ['turning back stays', -100, 600, 0],
  ['no movement stays', 0, 0, 0],
])('%s', (_name, x, velocity, turn) => {
  expect(pageTurn(x, velocity, 390)).toBe(turn);
});
