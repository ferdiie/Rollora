import * as MediaLibrary from 'expo-media-library';

import { deletePhotos, getAccess, loadPhotos, onLibraryChange, requestAccess } from '../photoService';

const mockEq = jest.fn();
const mockExe = jest.fn();
const mockDelete = jest.fn();

jest.mock('expo-media-library', () => ({
  Asset: class {
    static delete(assets: { id: string }[]): Promise<void> {
      return mockDelete(assets.map(({ id }) => id));
    }
    id: string;
    constructor(id: string) {
      this.id = id;
    }
  },
  AssetField: { MEDIA_TYPE: 'mediaType' },
  MediaType: { IMAGE: 'image' },
  Query: class {
    eq(...args: unknown[]) {
      mockEq(...args);
      return this;
    }
    exeForMetadata = () => mockExe();
  },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  presentPermissionsPicker: jest.fn(),
  addListener: jest.fn(),
}));

const asset = (id: string, creationTime: number | null) => ({
  id,
  creationTime,
  filename: 'IMG_0001.HEIC',
  mediaType: 'image',
  width: 30,
  height: 40,
  duration: null,
  modificationTime: 5,
  isFavorite: false,
});

test.each([
  ['undetermined', { status: 'undetermined', granted: false, accessPrivileges: 'none' }],
  ['denied', { status: 'denied', granted: false, accessPrivileges: 'none' }],
  ['limited', { status: 'granted', granted: true, accessPrivileges: 'limited' }],
  ['all', { status: 'granted', granted: true, accessPrivileges: 'all' }],
])('reports %s access', async (access, response) => {
  jest.mocked(MediaLibrary.getPermissionsAsync).mockResolvedValue(response as never);
  jest.mocked(MediaLibrary.requestPermissionsAsync).mockResolvedValue(response as never);
  expect(await getAccess()).toBe(access);
  expect(await requestAccess()).toBe(access);
});

test('loads images only, oldest first, with undated photos last', async () => {
  mockExe.mockResolvedValue([asset('d', null), asset('c', 200), asset('b', 100), asset('a', 200), asset('e', 0)]);
  const photos = await loadPhotos();
  expect(mockEq.mock.calls).toEqual([['mediaType', 'image']]);
  expect(photos.map(({ id }) => id)).toEqual(['e', 'b', 'a', 'c', 'd']);
});

test('keeps only what the app needs, so no filename', async () => {
  mockExe.mockResolvedValue([asset('a', 100)]);
  expect(await loadPhotos()).toEqual([{ id: 'a', width: 30, height: 40, createdAt: 100 }]);
});

test('stops listening when asked', () => {
  const remove = jest.fn();
  jest.mocked(MediaLibrary.addListener).mockReturnValue({ remove } as never);
  const stop = onLibraryChange(() => {});
  expect(remove).not.toHaveBeenCalled();
  stop();
  expect(remove).toHaveBeenCalledTimes(1);
});

describe('deletePhotos', () => {
  beforeEach(() => mockDelete.mockReset());

  test('makes one request with exactly the given photos', async () => {
    mockDelete.mockResolvedValue(undefined);
    expect(await deletePhotos(['ph://a', 'ph://b'])).toBe('done');
    expect(mockDelete.mock.calls).toEqual([[['ph://a', 'ph://b']]]);
  });

  test('recognizes a declined iOS prompt', async () => {
    mockDelete.mockRejectedValue(
      new Error('The operation couldn’t be completed. (PHPhotosErrorDomain error 3072.)')
    );
    expect(await deletePhotos(['ph://a'])).toBe('cancelled');
  });

  test.each(['(PHPhotosErrorDomain error 3300.)', 'error 3072', '(PHPhotosErrorDomain error 30720.)'])(
    'passes on any other error: %s',
    async (message) => {
      mockDelete.mockRejectedValue(new Error(message));
      await expect(deletePhotos(['ph://a'])).rejects.toThrow(message);
    }
  );

  test('refuses an empty request', async () => {
    await expect(deletePhotos([])).rejects.toThrow();
    expect(mockDelete).not.toHaveBeenCalled();
  });
});
