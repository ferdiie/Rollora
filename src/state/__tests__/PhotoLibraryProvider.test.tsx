import { act, render } from '@testing-library/react-native';
import { AppState } from 'react-native';

import * as service from '@/services/photoService';
import { samplePhotos } from '@/testing/samplePhotos';
import type { Photo } from '@/types/photo';

import { type PhotoLibrary, PhotoLibraryProvider, usePhotoLibrary } from '../PhotoLibraryProvider';

jest.mock('@/services/photoService');
const mocked = jest.mocked(service);

let seen: PhotoLibrary[];
let change: () => void;
let foreground: () => void;
const stopListening = jest.fn();
const library = () => seen[seen.length - 1];
const settle = () => act(async () => {});

function Probe() {
  seen.push(usePhotoLibrary());
  return null;
}
const start = () =>
  render(
    <PhotoLibraryProvider>
      <Probe />
    </PhotoLibraryProvider>
  );

/** A read that finishes only when told to. */
function holdRead() {
  let finish!: (photos: Photo[]) => void;
  mocked.loadPhotos.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  return (photos: Photo[]) => act(async () => finish(photos));
}

beforeEach(() => {
  jest.resetAllMocks();
  seen = [];
  mocked.getAccess.mockResolvedValue('all');
  mocked.loadPhotos.mockResolvedValue(samplePhotos);
  mocked.openLimitedPicker.mockResolvedValue();
  mocked.onLibraryChange.mockImplementation((listener) => {
    change = listener;
    return stopListening;
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    foreground = () => listener('active');
    return { remove: jest.fn() };
  });
});

test('asks for access only when told to, and listens only once it has access', async () => {
  mocked.getAccess.mockResolvedValue('undetermined');
  await start();
  await settle();
  expect(library().state).toEqual({ status: 'needs-permission' });
  expect(mocked.requestAccess).not.toHaveBeenCalled();
  expect(mocked.onLibraryChange).not.toHaveBeenCalled();
  expect(mocked.loadPhotos).not.toHaveBeenCalled();

  mocked.requestAccess.mockImplementation(async () => {
    mocked.getAccess.mockResolvedValue('limited');
    return 'limited';
  });
  await act(() => library().requestAccess());
  expect(library().state).toEqual({ status: 'ready', access: 'limited', photos: samplePhotos });
  expect(mocked.onLibraryChange).toHaveBeenCalledTimes(1);
});

test('stops listening when closed', async () => {
  const { unmount } = await start();
  await settle();
  await unmount();
  expect(stopListening).toHaveBeenCalledTimes(1);
});

test('many changes during one read cause one more read, and the newest list wins', async () => {
  await start();
  await settle();
  expect(mocked.loadPhotos).toHaveBeenCalledTimes(1);

  const finish = holdRead();
  await act(async () => void change());
  const newest = samplePhotos.slice(0, 2);
  mocked.loadPhotos.mockResolvedValue(newest);
  await act(async () => {
    for (let i = 0; i < 5; i++) change();
  });
  expect(mocked.loadPhotos).toHaveBeenCalledTimes(2);
  expect(library().state).toMatchObject({ status: 'ready', photos: samplePhotos });

  await finish(samplePhotos.slice(0, 5));
  await settle();
  expect(mocked.loadPhotos).toHaveBeenCalledTimes(3);
  expect(library().state).toMatchObject({ status: 'ready', photos: newest });
});

test('re-reading never flashes the loading state', async () => {
  await start();
  await settle();
  seen = [];
  await act(async () => void change());
  await settle();
  expect(seen.filter(({ state }) => state.status !== 'ready')).toEqual([]);
});

test('returning to the app notices access turned off and on', async () => {
  await start();
  await settle();
  mocked.getAccess.mockResolvedValue('denied');
  await act(async () => void foreground());
  expect(library().state).toEqual({ status: 'denied' });
  expect(stopListening).toHaveBeenCalledTimes(1);

  mocked.getAccess.mockResolvedValue('all');
  await act(async () => void foreground());
  await settle();
  expect(library().state).toMatchObject({ status: 'ready' });
  expect(mocked.onLibraryChange).toHaveBeenCalledTimes(2);
});

test('a failed first read can be retried', async () => {
  mocked.loadPhotos.mockRejectedValueOnce(new Error('failed'));
  await start();
  await settle();
  expect(library().state).toEqual({ status: 'error' });
  await act(() => library().reload());
  expect(library().state).toMatchObject({ status: 'ready' });
});

test('a failed re-read keeps the photos already shown', async () => {
  await start();
  await settle();
  mocked.loadPhotos.mockRejectedValueOnce(new Error('failed'));
  await act(async () => void change());
  await settle();
  expect(library().state).toMatchObject({ status: 'ready', photos: samplePhotos });
});

test('changing the selection reads the new photos', async () => {
  mocked.getAccess.mockResolvedValue('limited');
  await start();
  await settle();
  mocked.loadPhotos.mockResolvedValue(samplePhotos.slice(0, 4));
  await act(() => library().changeSelection());
  expect(mocked.openLimitedPicker).toHaveBeenCalledTimes(1);
  expect(library().state).toMatchObject({ access: 'limited', photos: samplePhotos.slice(0, 4) });
});
