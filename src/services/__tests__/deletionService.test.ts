import * as photoService from '../photoService';
import { deleteMarkedPhotos } from '../deletionService';

jest.mock('../photoService');
const mocked = jest.mocked(photoService);

const library = (...ids: string[]) => ids.map((id) => ({ id, width: 1, height: 1, createdAt: 1 }));

beforeEach(() => {
  jest.resetAllMocks();
  mocked.getAccess.mockResolvedValue('all');
  mocked.deletePhotos.mockResolvedValue('done');
});

test('reports exactly what left the library', async () => {
  mocked.loadPhotos.mockResolvedValueOnce(library('a', 'b', 'c')).mockResolvedValueOnce(library('c'));
  expect(await deleteMarkedPhotos(['a', 'b'])).toEqual({
    status: 'deleted',
    deletedIds: ['a', 'b'],
    remaining: 0,
  });
  expect(mocked.deletePhotos.mock.calls).toEqual([[['a', 'b']]]);
});

test('counts from the library, not from the request', async () => {
  mocked.loadPhotos.mockResolvedValueOnce(library('a', 'b')).mockResolvedValueOnce(library('b'));
  expect(await deleteMarkedPhotos(['a', 'b'])).toEqual({
    status: 'deleted',
    deletedIds: ['a'],
    remaining: 1,
  });
});

test('never requests or counts a photo that was already gone', async () => {
  mocked.loadPhotos.mockResolvedValueOnce(library('b', 'c')).mockResolvedValueOnce(library('c'));
  expect(await deleteMarkedPhotos(['a', 'b'])).toEqual({
    status: 'deleted',
    deletedIds: ['b'],
    remaining: 0,
  });
  expect(mocked.deletePhotos.mock.calls).toEqual([[['b']]]);
});

test.each([[['a']], [[]]])('asks iOS nothing when no photo is left (%j)', async (ids) => {
  mocked.loadPhotos.mockResolvedValue(library('z'));
  expect(await deleteMarkedPhotos(ids)).toEqual({ status: 'unavailable' });
  expect(mocked.deletePhotos).not.toHaveBeenCalled();
});

test('a declined prompt is a cancel', async () => {
  mocked.loadPhotos.mockResolvedValue(library('a'));
  mocked.deletePhotos.mockResolvedValue('cancelled');
  expect(await deleteMarkedPhotos(['a'])).toEqual({ status: 'cancelled' });
});

test('an iOS error, or success that removed nothing, is a failure', async () => {
  mocked.loadPhotos.mockResolvedValue(library('a'));
  expect(await deleteMarkedPhotos(['a'])).toEqual({ status: 'failed' });
  mocked.deletePhotos.mockRejectedValue(new Error('no'));
  expect(await deleteMarkedPhotos(['a'])).toEqual({ status: 'failed' });
});

test('asks iOS nothing when the library cannot be checked first', async () => {
  mocked.getAccess.mockResolvedValue('denied');
  expect(await deleteMarkedPhotos(['a'])).toEqual({ status: 'failed' });
  mocked.getAccess.mockResolvedValue('all');
  mocked.loadPhotos.mockRejectedValue(new Error('no'));
  expect(await deleteMarkedPhotos(['a'])).toEqual({ status: 'failed' });
  expect(mocked.deletePhotos).not.toHaveBeenCalled();
});

test('claims nothing when the result cannot be checked', async () => {
  mocked.loadPhotos.mockResolvedValueOnce(library('a')).mockRejectedValueOnce(new Error('no'));
  expect(await deleteMarkedPhotos(['a'])).toEqual({ status: 'unverified' });

  // Photos hidden by a change of access must not be counted as deleted.
  mocked.getAccess.mockResolvedValueOnce('all').mockResolvedValueOnce('limited');
  mocked.loadPhotos.mockResolvedValueOnce(library('a')).mockResolvedValueOnce([]);
  expect(await deleteMarkedPhotos(['a'])).toEqual({ status: 'unverified' });
});
