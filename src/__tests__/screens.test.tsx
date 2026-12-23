import { act, fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { samplePhotos } from '@/testing/samplePhotos';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/state/PhotoLibraryProvider', () => jest.requireActual('@/testing/mockLibrary'));
jest.mock('@/state/ReviewProvider', () => jest.requireActual('@/testing/mockReview'));
jest.mock('expo-constants', () => {
  const actual = jest.requireActual('expo-constants');
  const Constants = Object.create(actual.default, { expoConfig: { value: { version: '1.0.0' } } });
  return { ...actual, __esModule: true, default: Constants };
});

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

beforeEach(() => alert.mockClear());

test('Home shows the library overview', async () => {
  await open('/');
  expect(screen.getByRole('header', { name: 'SwipeClean' })).toBeTruthy();
  expect(screen.getByText('Clean your camera roll, one swipe at a time.')).toBeTruthy();
  expect(screen.getByText('12 photos')).toBeTruthy();
  for (const label of [/^Reviewed: /, /^To Keep: /, /^To Delete: 3/]) {
    expect(screen.getByLabelText(label)).toBeTruthy();
  }
  expect(screen.getByText('SwipeClean never uploads your photos.')).toBeTruthy();
  await press(/3 photos marked/);
  expect(screen).toHavePathname('/deletion-queue');
});

test.each(['Keep', 'Delete'])('%s moves through the photos to the end', async (action) => {
  await open('/review');
  expect(screen.getByText("Preview: choices aren't saved yet.")).toBeTruthy();
  for (let done = 0; done < samplePhotos.length; done++) {
    expect(screen.getByText(`${done} of 12 photos reviewed`)).toBeTruthy();
    await press(action);
  }
  expect(screen.getByText("You've reviewed all available photos.")).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull();
});

test('a double tap on the last photo does not count past the total', async () => {
  await open('/review');
  for (let done = 0; done < samplePhotos.length - 1; done++) await press('Keep');
  const { onClick } = screen.getByRole('button', { name: 'Keep' }).props;
  await act(async () => {
    onClick({ stopPropagation() {} });
    onClick({ stopPropagation() {} });
  });
  expect(screen.getByText('12 of 12 photos reviewed')).toBeTruthy();
});

test('Close returns Home, and Start Reviewing begins again', async () => {
  await open('/');
  await press('Start Reviewing');
  await press('Keep');
  await press('Close');
  expect(screen).toHavePathname('/');
  await press('Start Reviewing');
  expect(screen.getByText('0 of 12 photos reviewed')).toBeTruthy();
});

test('Preview from review decides once and returns to the next photo', async () => {
  await open('/review');
  await press('View photo full screen');
  expect(screen).toHavePathname('/preview');
  const keep = screen.getByRole('button', { name: 'Keep' });
  await fireEvent.press(keep);
  expect(screen).toHavePathname('/review');
  expect(screen.getByText('1 of 12 photos reviewed')).toBeTruthy();
});

test('Preview from the queue offers Keep but not Delete', async () => {
  await open('/deletion-queue');
  await fireEvent.press(screen.getAllByRole('button', { name: /^View photo/ })[0]);
  expect(screen).toHavePathname('/preview');
  expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  await press('Keep');
  expect(screen).toHavePathname('/deletion-queue');
  expect(screen.getByText('2 photos marked for deletion')).toBeTruthy();
});

test('Preview handles a photo that no longer exists', async () => {
  await open('/preview?id=missing&from=review');
  expect(screen.getByText('This photo is no longer available.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
});

const MESSAGE =
  "They'll be removed from your photo library. If you use iCloud Photos, they'll be removed from your other devices too. iOS usually keeps deleted photos in Recently Deleted for a limited time.";

test('Deleting asks first, and Cancel changes nothing', async () => {
  await open('/deletion-queue');
  await press('Delete Selected Photos');
  expect(alert).toHaveBeenCalledTimes(1);
  const [title, message, buttons] = alert.mock.calls[0];
  expect(title).toBe('Delete 3 photos?');
  expect(message).toBe(MESSAGE);
  expect(buttons?.map(({ text, style }) => [text, style])).toEqual([
    ['Cancel', 'cancel'],
    ['Delete Photos', 'destructive'],
  ]);
  expect(buttons?.[0].onPress).toBeUndefined();
  expect(screen).toHavePathname('/deletion-queue');
});

test('Photos can be removed from the queue until it is empty', async () => {
  await open('/deletion-queue');
  const removeFirst = () =>
    fireEvent.press(screen.getAllByRole('button', { name: /^Remove photo/ })[0]);
  await removeFirst();
  await removeFirst();
  expect(screen.getByText('1 photo marked for deletion')).toBeTruthy();
  await press('Delete Selected Photos');
  expect(alert.mock.calls[0][0]).toBe('Delete 1 photo?');
  await removeFirst();
  expect(screen.getByText('No photos marked for deletion.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Delete Selected Photos' })).toBeNull();
});

test('Summary claims nothing was deleted when nothing was', async () => {
  await open('/summary');
  expect(screen.getByText('Review Complete!')).toBeTruthy();
  expect(screen.queryByText('Your gallery is now cleaner.')).toBeNull();
  for (const label of ['Reviewed: 0', 'Kept: 0', 'Deleted: 0']) {
    expect(screen.getByLabelText(label)).toBeTruthy();
  }
});

test('Settings lists its options, with unfinished ones disabled', async () => {
  await open('/settings');
  expect(screen.getByText('Appearance')).toBeTruthy();
  expect(screen.getByRole('switch', { name: 'Haptic Feedback' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Start Over' })).toBeDisabled();
  expect(screen.getByText(/never uploads your photos/)).toBeTruthy();
  expect(within(screen.getByLabelText('Version: 1.0.0')).getByText('1.0.0')).toBeTruthy();
});
