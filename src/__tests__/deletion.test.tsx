import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { notificationAsync } from 'expo-haptics';
import { Alert } from 'react-native';

import * as photoService from '@/services/photoService';
import { loadReview, resetStorage } from '@/testing/mockReviewService';
import { samplePhotos } from '@/testing/samplePhotos';
import { press, settle } from '@/testing/swipe';
import type { Photo } from '@/types/photo';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/services/photoService');
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));

const mocked = jest.mocked(photoService);
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const ids = samplePhotos.map(({ id }) => id);

let library: Photo[];
let change: () => void;

/** Behaves like iOS: removes the photos, then announces the change. */
async function deleteFromLibrary(requested: string[]): Promise<'done'> {
  library = library.filter(({ id }) => !requested.includes(id));
  change();
  return 'done';
}

beforeEach(() => {
  alert.mockClear();
  jest.mocked(notificationAsync).mockClear();
  mocked.deletePhotos.mockReset().mockImplementation(deleteFromLibrary);
  library = samplePhotos;
  mocked.getAccess.mockResolvedValue('all');
  mocked.loadPhotos.mockImplementation(async () => library);
  mocked.onLibraryChange.mockImplementation((listener) => {
    change = listener;
    return () => {};
  });
});

async function openQueue(...decisions: Parameters<typeof resetStorage>) {
  resetStorage(...decisions);
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByRole('button', { name: /Reviewing$/ });
  await press(/marked for deletion/);
  await press('Delete Selected Photos');
}
const confirmation = () => alert.mock.calls[0][2]?.[1].onPress;
async function confirm() {
  await act(async () => confirmation()?.());
  await settle();
}
const lastAlert = () => alert.mock.calls[alert.mock.calls.length - 1].slice(0, 2);

test('asks first with the agreed words, and Cancel requests nothing', async () => {
  await openQueue('delete', 'keep', 'delete');
  const [title, message, buttons] = alert.mock.calls[0];
  expect(title).toBe('Delete 2 photos?');
  expect(message).toBe(
    "If you use iCloud Photos, they'll also be deleted from iCloud and all your devices. iCloud doesn't keep a separate copy.\n\nYou can usually recover them for 30 days from Recently Deleted in the Photos app.\n\nIf a photo is part of a burst, the whole burst is deleted."
  );
  expect(buttons?.map(({ text, style }) => [text, style])).toEqual([
    ['Cancel', 'cancel'],
    ['Delete Photos', 'destructive'],
  ]);
  expect(buttons?.[0].onPress).toBeUndefined();
  expect(mocked.deletePhotos).not.toHaveBeenCalled();
});

test('deleting partway through reports it and continues the review', async () => {
  await openQueue('delete', 'delete', 'keep');
  await confirm();
  expect(mocked.deletePhotos.mock.calls).toEqual([[[ids[0], ids[1]]]]);
  expect(screen).toHavePathname('/summary');
  expect(notificationAsync).toHaveBeenCalledTimes(1);
  expect(
    screen.getByText(
      'Changed your mind? You can usually recover deleted photos for 30 days from Recently Deleted in the Photos app.'
    )
  ).toBeTruthy();
  expect(screen.getByText('Photos Deleted')).toBeTruthy();
  expect(screen.queryByText('Review Complete!')).toBeNull();
  for (const label of ['Reviewed: 3', 'Kept: 1', 'Deleted: 2']) {
    expect(screen.getByLabelText(label)).toBeTruthy();
  }
  await press('Continue Reviewing');
  expect(screen).toHavePathname('/review');
  expect(screen.getByText('1 of 10 photos reviewed')).toBeTruthy();
  expect(screen.getByTestId('image').props.source.uri).toBe(ids[3]);
  expect(loadReview()).toMatchObject({ round: 2, roundDeleted: 0 });
});

test('deleting at the end completes the review', async () => {
  await openQueue(...samplePhotos.map((_, index) => (index < 3 ? 'delete' : 'keep')));
  await confirm();
  expect(screen.getByText('Review Complete!')).toBeTruthy();
  expect(screen.getByText('Your gallery is now cleaner.')).toBeTruthy();
  expect(screen.getByLabelText('Deleted: 3')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Continue Reviewing' })).toBeNull();
  await press('Back to Home');
  expect(screen.getByText('9 photos')).toBeTruthy();
});

test('confirming twice makes one request, and the queue is locked meanwhile', async () => {
  let finish!: () => void;
  mocked.deletePhotos.mockImplementation(async (requested) => {
    await new Promise<void>((resolve) => (finish = resolve));
    return deleteFromLibrary(requested);
  });
  await openQueue('delete');
  const press1 = confirmation();
  await act(async () => {
    press1?.();
    press1?.();
  });
  expect(mocked.deletePhotos).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Deleting…')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^Remove photo/ })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Delete Selected Photos' })).toBeNull();
  await act(async () => finish());
  await settle();
  expect(screen.getByLabelText('Deleted: 1')).toBeTruthy();
  expect(mocked.deletePhotos).toHaveBeenCalledTimes(1);
});

test('a photo removed from the queue after asking is not requested', async () => {
  await openQueue('delete', 'delete');
  await fireEvent.press(screen.getAllByRole('button', { name: /^Remove photo/ })[0]);
  await confirm();
  expect(mocked.deletePhotos.mock.calls).toEqual([[[ids[1]]]]);
});

test('some photos left behind stay in the queue', async () => {
  mocked.deletePhotos.mockImplementation(async (requested) => deleteFromLibrary(requested.slice(1)));
  await openQueue('delete', 'delete');
  await confirm();
  expect(screen).toHavePathname('/deletion-queue');
  expect(lastAlert()).toEqual(["Some photos couldn't be deleted", 'Please try again.']);
  expect(screen.getByText('1 photo marked for deletion')).toBeTruthy();
  expect(loadReview().roundDeleted).toBe(1);
});

test.each([
  ['cancelled', async () => 'cancelled' as const, ['No photos were deleted.', undefined]],
  [
    'failed',
    async () => {
      throw new Error('no');
    },
    [
      'No photos were deleted',
      'Your selection is saved. If this keeps happening, try deleting fewer photos at a time.',
    ],
  ],
])('%s leaves the queue unchanged', async (_name, response, expected) => {
  mocked.deletePhotos.mockImplementation(response);
  await openQueue('delete', 'delete');
  await confirm();
  expect(screen).toHavePathname('/deletion-queue');
  expect([lastAlert()[0], lastAlert()[1]]).toEqual(expected);
  expect(notificationAsync).not.toHaveBeenCalled();
  expect(screen.getByText('2 photos marked for deletion')).toBeTruthy();
  expect(loadReview().decisions.size).toBe(2);
});

test('photos that disappeared before confirming are reported, not counted', async () => {
  await openQueue('delete');
  library = samplePhotos.slice(1);
  await confirm();
  expect(lastAlert()).toEqual(['These photos are no longer available.']);
  expect(mocked.deletePhotos).not.toHaveBeenCalled();
  expect(loadReview().roundDeleted).toBe(0);
});

test('an unchecked result claims nothing', async () => {
  mocked.deletePhotos.mockImplementation(async (requested) => {
    mocked.getAccess.mockResolvedValue('limited');
    return deleteFromLibrary(requested);
  });
  await openQueue('delete');
  await confirm();
  expect(screen).toHavePathname('/deletion-queue');
  expect(lastAlert()).toEqual([
    "SwipeClean couldn't check the result",
    'Open the Photos app to see what was deleted.',
  ]);
  expect(loadReview().roundDeleted).toBe(0);
});
