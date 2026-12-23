import { samplePhotos } from '@/testing/samplePhotos';

import { resolvePosition } from '../reviewPosition';

const [a, b, c, d] = samplePhotos;

test.each([
  ['stays put when nothing changed', [a, b, c], b.id, 1, 1],
  ['follows the photo when one is added before it', [d, a, b, c], b.id, 1, 2],
  ['follows the photo when one is removed before it', [b, c], b.id, 1, 0],
  ['moves to the following photo when it is gone', [a, c], b.id, 1, 1],
  ['finishes when the last photo is gone', [a, b], c.id, 2, 2],
  ['never goes past the end', [a], c.id, 2, 1],
  ['handles an empty library', [], b.id, 1, 0],
  ['starts at the beginning', [a, b], null, 0, 0],
  ['picks up a photo added after finishing', [a, b, c], null, 2, 2],
])('%s', (_name, photos, currentId, lastIndex, expected) => {
  expect(resolvePosition(photos, currentId, lastIndex)).toBe(expected);
});
