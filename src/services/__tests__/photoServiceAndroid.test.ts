import * as MediaLibrary from 'expo-media-library';

import { trash } from '../../../modules/photo-trash';
import * as service from '../photoService.android';

const mockExe = jest.fn();

jest.mock('../../../modules/photo-trash', () => ({ trash: jest.fn() }));
jest.mock('expo-media-library', () => ({
  AssetField: { MEDIA_TYPE: 'mediaType' },
  MediaType: { IMAGE: 'image' },
  Query: class {
    eq = () => this;
    exeForMetadata = () => mockExe();
  },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  presentPermissionsPicker: jest.fn(),
  addListener: jest.fn(),
}));

const mockTrash = jest.mocked(trash);
beforeEach(() => mockTrash.mockReset().mockResolvedValue(true));

test('offers the same functions as the iPhone service', () => {
  expect(service satisfies typeof import('../photoService')).toBeDefined();
});

test.each([
  ['undetermined', { status: 'undetermined', granted: false, accessPrivileges: 'none' }],
  ['denied', { status: 'denied', granted: false, accessPrivileges: 'none' }],
  ['limited', { status: 'granted', granted: true, accessPrivileges: 'limited' }],
  ['all', { status: 'granted', granted: true, accessPrivileges: 'all' }],
])('reports %s access, and asks for photos only', async (access, response) => {
  const { getPermissionsAsync, requestPermissionsAsync } = jest.mocked(MediaLibrary);
  getPermissionsAsync.mockResolvedValue(response as never);
  requestPermissionsAsync.mockResolvedValue(response as never);
  expect(await service.getAccess()).toBe(access);
  expect(await service.requestAccess()).toBe(access);
  expect(getPermissionsAsync).toHaveBeenLastCalledWith(false, ['photo']);
  expect(requestPermissionsAsync).toHaveBeenLastCalledWith(false, ['photo']);
});

test('loads photos oldest first, with undated photos last', async () => {
  const asset = (id: string, creationTime: number | null) => ({ id, creationTime, width: 30, height: 40, filename: 'a' });
  mockExe.mockResolvedValue([asset('d', null), asset('c', 200), asset('a', 100)]);
  expect(await service.loadPhotos()).toEqual([
    { id: 'a', width: 30, height: 40, createdAt: 100 },
    { id: 'c', width: 30, height: 40, createdAt: 200 },
    { id: 'd', width: 30, height: 40, createdAt: null },
  ]);
});

describe('deletePhotos', () => {
  test('moves exactly the given photos to the trash with one request', async () => {
    expect(await service.deletePhotos(['content://a', 'content://b'])).toBe('done');
    expect(mockTrash.mock.calls).toEqual([[['content://a', 'content://b']]]);
  });

  test('reports a declined question', async () => {
    mockTrash.mockResolvedValue(false);
    expect(await service.deletePhotos(['content://a'])).toBe('cancelled');
  });

  test('passes on an error', async () => {
    mockTrash.mockRejectedValue(new Error('broken'));
    await expect(service.deletePhotos(['content://a'])).rejects.toThrow('broken');
  });

  test('refuses an empty request', async () => {
    await expect(service.deletePhotos([])).rejects.toThrow();
    expect(mockTrash).not.toHaveBeenCalled();
  });

  test('stays within the 2,000 photos that Android accepts', async () => {
    const ids = Array.from({ length: 2001 }, (_, index) => `content://${index}`);
    expect(await service.deletePhotos(ids)).toBe('done');
    expect(mockTrash.mock.calls).toEqual([[ids.slice(0, 2000)]]);
  });
});
