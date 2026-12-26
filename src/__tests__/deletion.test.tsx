import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { notificationAsync } from 'expo-haptics';

import * as photoService from '@/services/photoService';
import { loadReview, resetStorage } from '@/testing/mockReviewService';
import { samplePhotos } from '@/testing/samplePhotos';
import { mockBackButton, pressBack } from '@/testing/backButton';
import { openTab, press, settle } from '@/testing/swipe';
import type { Photo } from '@/types/photo';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/services/photoService');
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));

const mocked = jest.mocked(photoService);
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
  mockBackButton();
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

/** Opens the trash with these choices made, and asks to empty it. */
async function emptyTrash(...decisions: Parameters<typeof resetStorage>) {
  resetStorage(...decisions);
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByRole('tab', { name: /^Trash, / });
  await openTab(/^Trash, /);
  await press('Empty trash');
}
const confirm = () => press(/^Delete \d+ photo/);

test('asks first with the agreed words', async () => {
  await emptyTrash('delete', 'keep', 'delete');
  for (const text of [
    'Delete 2 photos?',
    "They'll be removed from your photo library.",
    "Using iCloud Photos? They're also deleted from iCloud and all your devices. iCloud doesn't keep a separate copy.",
    'You can usually recover them for 30 days from Recently Deleted in the Photos app.',
    'If a photo is part of a burst, the whole burst is deleted.',
  ]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(mocked.deletePhotos).not.toHaveBeenCalled();
});

test.each([
  ['Not yet', () => press('Not yet')],
  ['tapping outside', () => fireEvent.press(screen.getByTestId('sheet-backdrop'))],
])('%s requests nothing and keeps the trash', async (_name, leave) => {
  await emptyTrash('delete');
  await leave();
  await settle();
  expect(screen.queryByText('Delete 1 photo?')).toBeNull();
  expect(mocked.deletePhotos).not.toHaveBeenCalled();
  expect(screen.getByText('1 photo in trash')).toBeTruthy();
});

test('deleting partway through reports it and continues the review', async () => {
  await emptyTrash('delete', 'delete', 'keep');
  await confirm();
  expect(mocked.deletePhotos.mock.calls).toEqual([[[ids[0], ids[1]]]]);
  expect(screen).toHavePathname('/deleted');
  expect(notificationAsync).toHaveBeenCalledTimes(1);
  expect(screen.getByText('2 photos\ndeleted')).toBeTruthy();
  expect(screen.getByText('You kept 1 photo this time.')).toBeTruthy();
  expect(screen.getByText(/^Want one back\? Look in Recently Deleted/)).toBeTruthy();
  await press('Keep swiping');
  expect(screen).toHavePathname('/');
  expect(screen.getByText('9 left')).toBeTruthy();
  expect(loadReview()).toMatchObject({ round: 2, roundDeleted: 0 });
});

test('the next deletion starts counting from zero', async () => {
  await emptyTrash('delete', 'keep');
  await confirm();
  await press('Keep swiping');
  await press('Trash');
  await openTab(/^Trash, /);
  await press('Empty trash');
  await confirm();
  expect(screen.getByText('1 photo\ndeleted')).toBeTruthy();
  expect(screen.queryByText(/^You kept/)).toBeNull();
});

test('deleting everything leaves an empty library, not an error', async () => {
  await emptyTrash(...samplePhotos.map(() => 'delete' as const));
  await confirm();
  expect(screen.getByText('12 photos\ndeleted')).toBeTruthy();
  await press('Keep swiping');
  expect(screen.getByText('No photos to swipe')).toBeTruthy();
});

test('confirming twice makes one request, and the app is locked meanwhile', async () => {
  let finish!: () => void;
  mocked.deletePhotos.mockImplementation(async (requested) => {
    await new Promise<void>((resolve) => (finish = resolve));
    return deleteFromLibrary(requested);
  });
  await emptyTrash('delete');
  const { onClick } = screen.getByRole('button', { name: 'Delete 1 photo' }).props;
  await act(async () => {
    onClick({ stopPropagation() {} });
    onClick({ stopPropagation() {} });
  });
  await settle();
  expect(mocked.deletePhotos).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Deleting 1 photo')).toBeTruthy();
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  expect(screen.queryAllByRole('tab')).toHaveLength(0);
  await act(async () => finish());
  await settle();
  expect(screen.getByText('1 photo\ndeleted')).toBeTruthy();
  expect(screen.queryByText('Deleting 1 photo')).toBeNull();
  expect(mocked.deletePhotos).toHaveBeenCalledTimes(1);
});

test('some photos left behind stay in the trash', async () => {
  mocked.deletePhotos.mockImplementation(async (requested) => deleteFromLibrary(requested.slice(1)));
  await emptyTrash('delete', 'delete', 'delete');
  await confirm();
  expect(screen).toHavePathname('/trash');
  expect(screen.getByText('2 of 3 photos were deleted')).toBeTruthy();
  expect(screen.getByText('1 photo in trash')).toBeTruthy();
  expect(loadReview().roundDeleted).toBe(2);
  await press('Got it');
  expect(screen.queryByText('2 of 3 photos were deleted')).toBeNull();
});

test.each([
  ['declined', async () => 'cancelled' as const, /^You tapped Don't Allow/],
  [
    'failed',
    async () => {
      throw new Error('no');
    },
    /^Your iPhone couldn't finish/,
  ],
])('%s leaves the trash unchanged', async (_name, response, reason) => {
  mocked.deletePhotos.mockImplementation(response);
  await emptyTrash('delete', 'delete');
  await confirm();
  expect(screen).toHavePathname('/trash');
  expect(screen.getByText('Nothing was deleted')).toBeTruthy();
  expect(screen.getByText(reason)).toBeTruthy();
  expect(notificationAsync).not.toHaveBeenCalled();
  expect(screen.getByText('2 photos in trash')).toBeTruthy();
  expect(loadReview().decisions.size).toBe(2);
});

test('photos that disappeared before confirming are reported, not counted', async () => {
  await emptyTrash('delete');
  library = samplePhotos.slice(1);
  await confirm();
  expect(screen.getByText("These photos aren't here anymore")).toBeTruthy();
  expect(mocked.deletePhotos).not.toHaveBeenCalled();
  expect(loadReview().roundDeleted).toBe(0);
  await press('Back to swiping');
  expect(screen).toHavePathname('/');
  await openTab('Trash');
  expect(screen.getByText('Your trash is empty')).toBeTruthy();
});

test.each([
  ['a notice', async () => 'cancelled' as const, 'Nothing was deleted'],
  ['the missing photos message', null, "These photos aren't here anymore"],
])('%s is gone after leaving the trash', async (_name, response, message) => {
  if (response) mocked.deletePhotos.mockImplementation(response);
  await emptyTrash('delete');
  if (!response) library = samplePhotos.slice(1);
  await confirm();
  expect(screen.getByText(message)).toBeTruthy();
  await openTab('Swipe');
  await press('Trash');
  await openTab(/^Trash, /);
  expect(screen.queryByText(message)).toBeNull();
  expect(screen.getByText(response ? '2 photos in trash' : '1 photo in trash')).toBeTruthy();
});

test('an unchecked result claims nothing', async () => {
  mocked.deletePhotos.mockImplementation(async (requested) => {
    mocked.getAccess.mockResolvedValue('limited');
    return deleteFromLibrary(requested);
  });
  await emptyTrash('delete');
  await confirm();
  expect(screen).toHavePathname('/trash');
  expect(screen.getByText('Check what was deleted')).toBeTruthy();
  expect(loadReview().roundDeleted).toBe(0);
});

describe("Android's Back button", () => {
  test('closes the question and deletes nothing', async () => {
    await emptyTrash('delete', 'delete');
    expect(await pressBack()).toBe(true);
    expect(screen.queryByText('Delete 2 photos?')).toBeNull();
    expect(screen.getByText('2 photos in trash')).toBeTruthy();
    expect(mocked.deletePhotos).not.toHaveBeenCalled();
  });

  test('does nothing while photos are being deleted', async () => {
    mocked.deletePhotos.mockImplementation(() => new Promise(() => {}));
    await emptyTrash('delete', 'delete');
    await confirm();
    expect(await pressBack()).toBe(true);
    expect(screen.getByText('Deleting 2 photos')).toBeTruthy();
    // Still on the trash behind it, and not taken to another tab.
    expect(screen.getByRole('tab', { name: /^Trash/, hidden: true })).toBeSelected();
  });

  test('leaves the result as its button does, which starts a new round', async () => {
    await emptyTrash('delete', 'keep');
    await confirm();
    expect(screen.getByText('1 photo\ndeleted')).toBeTruthy();
    expect(await pressBack()).toBe(true);
    expect(screen.queryByText('1 photo\ndeleted')).toBeNull();
    expect(loadReview()).toMatchObject({ round: 2, roundDeleted: 0 });
  });
});
