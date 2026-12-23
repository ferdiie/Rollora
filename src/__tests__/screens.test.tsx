import { act, fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { impactAsync, selectionAsync } from 'expo-haptics';
import { Alert, Linking, StyleSheet } from 'react-native';

import { darkTheme, lightTheme } from '@/constants/theme';
import { updateSettings } from '@/state/settingsStore';
import { failSaves, loadReview, resetStorage } from '@/testing/mockReviewService';
import { samplePhotos } from '@/testing/samplePhotos';
import { press, settle, swipe } from '@/testing/swipe';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/state/PhotoLibraryProvider', () => jest.requireActual('@/testing/mockLibrary'));
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));
jest.mock('expo-constants', () => {
  const actual = jest.requireActual('expo-constants');
  const Constants = Object.create(actual.default, { expoConfig: { value: { version: '1.0.0' } } });
  return { ...actual, __esModule: true, default: Constants };
});

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const progress = (count: number) => screen.getByText(`${count} of 12 photos reviewed`);
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const all = (decision: 'keep' | 'delete') => samplePhotos.map(() => decision);

beforeEach(() => {
  alert.mockClear();
  resetStorage();
  updateSettings({ appearance: 'system', haptics: true });
  jest.mocked(impactAsync).mockClear();
  jest.mocked(selectionAsync).mockClear();
});

describe('Home', () => {
  test('starts at zero and offers to start', async () => {
    await open('/');
    expect(screen.getByRole('header', { name: 'SwipeClean' })).toBeTruthy();
    for (const label of ['Reviewed: 0', 'To Keep: 0', 'To Delete: 0']) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    expect(button('Start Reviewing')).toBeTruthy();
    expect(screen.getByText('SwipeClean never uploads your photos.')).toBeTruthy();
  });

  test('shows saved progress and continues from it', async () => {
    resetStorage('keep', 'delete', 'delete');
    await open('/');
    for (const label of ['Reviewed: 3', 'To Keep: 1', 'To Delete: 2']) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    await press('Continue Reviewing');
    expect(progress(3)).toBeTruthy();
    expect(screen.getByTestId('image').props.source.uri).toBe(samplePhotos[3].id);
  });

  test('never presents unreadable progress as a fresh start', async () => {
    resetStorage('keep');
    loadReview.mockImplementationOnce(() => {
      throw new Error('unreadable');
    });
    await open('/');
    expect(screen.getByText('Unable to load your saved progress. Please try again.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Reviewing/ })).toBeNull();
    await press('Try Again');
    expect(button('Continue Reviewing')).toBeTruthy();
  });
});

describe('Review', () => {
  test('swipes, buttons and the preview share one count', async () => {
    await open('/review');
    await swipe(600);
    expect(progress(1)).toBeTruthy();
    await swipe(-600);
    expect(progress(2)).toBeTruthy();
    await press('Keep');
    await press('Delete');
    expect(progress(4)).toBeTruthy();
    await press('View photo full screen');
    expect(screen).toHavePathname('/preview');
    await press('Delete');
    expect(screen).toHavePathname('/review');
    expect(progress(5)).toBeTruthy();
    expect(button('3 photos marked for deletion')).toBeTruthy();
  });

  test('marked photos are still there after a restart', async () => {
    const { unmount } = await open('/review');
    await press('Delete');
    await press('Delete');
    await unmount();
    await open('/');
    expect(button('Continue Reviewing')).toBeTruthy();
    await press('2 photos marked for deletion');
    expect(screen.getAllByRole('button', { name: /^Remove photo/ })).toHaveLength(2);
  });

  test('Undo is available only after a decision, and steps back', async () => {
    await open('/review');
    expect(button('Undo')).toBeDisabled();
    await press('Keep');
    await press('Delete');
    await press('Undo');
    expect(progress(1)).toBeTruthy();
    expect(screen.getByTestId('image').props.source.uri).toBe(samplePhotos[1].id);
    await press('Undo');
    expect(progress(0)).toBeTruthy();
    expect(button('Undo')).toBeDisabled();
  });

  test('a decision that cannot be saved is reported and not counted', async () => {
    await open('/review');
    failSaves(true);
    await press('Delete');
    expect(alert).toHaveBeenCalledWith(
      "Your choice wasn't saved",
      'Your iPhone may be low on storage. Please try again.'
    );
    expect(progress(0)).toBeTruthy();
    failSaves(false);
    await press('Delete');
    expect(progress(1)).toBeTruthy();
  });

  test('a double tap on the last photo counts once', async () => {
    resetStorage(...all('keep').slice(1));
    await open('/review');
    const { onClick } = button('Keep').props;
    await act(async () => {
      onClick({ stopPropagation() {} });
      onClick({ stopPropagation() {} });
    });
    await settle();
    expect(progress(12)).toBeTruthy();
    expect(screen.getByText("You've reviewed all available photos.")).toBeTruthy();
  });

  test('the end offers Undo, and the queue when photos are marked', async () => {
    resetStorage(...all('keep').slice(1));
    await open('/review');
    await press('Delete');
    expect(button('Review Before Deleting')).toBeTruthy();
    await press('Undo');
    expect(progress(11)).toBeTruthy();
    expect(screen.getByTestId('image').props.source.uri).toBe(samplePhotos[11].id);
  });

  test('the end leads to the summary once, then Home', async () => {
    resetStorage(...all('keep'));
    await open('/review');
    await press('See Summary');
    for (const label of ['Reviewed: 12', 'Kept: 12', 'Deleted: 0']) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    expect(screen.queryByText('Your gallery is now cleaner.')).toBeNull();
    await press('Back to Home');
    expect(screen).toHavePathname('/');
    await press('Continue Reviewing');
    expect(screen.queryByRole('button', { name: 'See Summary' })).toBeNull();
    expect(button('Back to Home')).toBeTruthy();
  });
});

test('haptics follow recorded choices only', async () => {
  await open('/review');
  failSaves(true);
  await press('Keep');
  expect(impactAsync).not.toHaveBeenCalled();
  failSaves(false);
  await press('Keep');
  await press('Delete');
  await press('View photo full screen');
  await press('Keep');
  expect(jest.mocked(impactAsync).mock.calls.flat()).toEqual(['light', 'medium', 'light']);
  await press('Undo');
  expect(selectionAsync).toHaveBeenCalledTimes(1);
});

describe('iCloud', () => {
  const notice =
    'If you use iCloud Photos, these photos will also be deleted from iCloud and your other devices.';

  test('the queue warns about iCloud whenever photos are marked', async () => {
    resetStorage('delete');
    await open('/deletion-queue');
    expect(screen.getByText(notice)).toBeTruthy();
    await press(/^Remove photo 1/);
    expect(screen.queryByText(notice)).toBeNull();
  });

  test('the summary mentions recovery only when photos were deleted', async () => {
    resetStorage('keep');
    await open('/summary');
    expect(screen.queryByText(/Recently Deleted/)).toBeNull();
  });

  test('Settings explains what deleting does', async () => {
    await open('/settings');
    expect(screen.getByText('iCloud and Deleting')).toBeTruthy();
    for (const text of [
      'Swiping never deletes anything. Photos are deleted only after you confirm in the deletion queue.',
      'With iCloud Photos on, deleting a photo here also deletes it from iCloud and your other devices. To keep a photo, save a copy somewhere else first.',
      "To check if it's on, open the iPhone's Settings, tap your name, then iCloud, then Photos.",
      'In an iCloud Shared Photo Library, only the person who added a photo can recover it.',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });
});

describe('Large text', () => {
  test('the end of a review can scroll to its buttons', async () => {
    resetStorage(...all('delete'));
    await open('/review');
    const end = within(screen.getByTestId('review-end'));
    expect(screen.getByTestId('review-end').type).toBe('RCTScrollView');
    expect(end.getByRole('button', { name: 'Review Before Deleting' })).toBeTruthy();
  });

  test('the queue title leaves room for the delete button', async () => {
    resetStorage('delete');
    await open('/deletion-queue');
    for (const text of ['Review Before Deleting', '1 photo marked for deletion']) {
      expect(screen.getByText(text).props.maxFontSizeMultiplier).toBe(1.5);
    }
  });
});

describe('Preview', () => {
  test('stays open when the decision was not saved', async () => {
    await open('/review');
    await press('View photo full screen');
    failSaves(true);
    await press('Keep');
    expect(screen).toHavePathname('/preview');
    failSaves(false);
    await press('Keep');
    expect(screen).toHavePathname('/review');
    expect(progress(1)).toBeTruthy();
  });

  test('from the queue offers Keep but not Delete', async () => {
    resetStorage('delete', 'delete', 'delete');
    await open('/deletion-queue');
    await fireEvent.press(screen.getAllByRole('button', { name: /^View photo/ })[0]);
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
    await press('Keep');
    expect(screen).toHavePathname('/deletion-queue');
    expect(screen.getByText('2 photos marked for deletion')).toBeTruthy();
  });

  test('handles a photo that no longer exists', async () => {
    await open('/preview?id=missing&from=review');
    expect(screen.getByText('This photo is no longer available.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull();
    expect(button('Close')).toBeTruthy();
  });
});

test('Removing a photo from the queue keeps it', async () => {
  resetStorage('delete', 'delete');
  await open('/');
  await press('2 photos marked for deletion');
  const removeFirst = () =>
    fireEvent.press(screen.getAllByRole('button', { name: /^Remove photo/ })[0]);
  await removeFirst();
  expect(screen.getByText('1 photo marked for deletion')).toBeTruthy();
  await removeFirst();
  expect(screen.getByText('No photos marked for deletion.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Delete Selected Photos' })).toBeNull();
});

describe('Settings', () => {
  test('explains privacy and shows the version', async () => {
    await open('/settings');
    for (const text of [
      'SwipeClean never uploads your photos. There is no account, and the app has no server.',
      'It saves only your choices, your settings, and the photo IDs it needs to remember them. Start Over clears your choices.',
      'Photos stored in iCloud are downloaded by iOS when you view them.',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await press('Open iPhone Settings');
    expect(openSettings).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/later version/)).toBeNull();
    expect(within(screen.getByLabelText('Version: 1.0.0')).getByText('1.0.0')).toBeTruthy();
  });

  test('changes the appearance at once', async () => {
    await open('/settings');
    const option = (name: string) => screen.getByRole('radio', { name });
    const titleColor = () =>
      StyleSheet.flatten(screen.getByRole('header', { name: 'Settings' }).props.style).color;
    expect(option('System')).toBeSelected();
    await fireEvent.press(option('Dark'));
    expect(option('Dark')).toBeSelected();
    expect(option('System')).not.toBeSelected();
    expect(titleColor()).toBe(darkTheme.colors.text);
    await fireEvent.press(option('Light'));
    expect(titleColor()).toBe(lightTheme.colors.text);
  });

  test('turns haptics off and on, with a tap to confirm', async () => {
    await open('/settings');
    const toggle = () => screen.getByRole('switch', { name: 'Haptic Feedback' });
    await fireEvent(toggle(), 'valueChange', false);
    expect(toggle().props.value).toBe(false);
    expect(impactAsync).not.toHaveBeenCalled();
    await fireEvent(toggle(), 'valueChange', true);
    expect(impactAsync).toHaveBeenCalledTimes(1);
  });

  test('Start Over asks first, then clears every choice', async () => {
    resetStorage('keep', 'delete');
    await open('/');
    await press('Settings');
    await press('Start Over');
    const [title, message, buttons] = alert.mock.calls[0];
    expect(title).toBe('Start over?');
    expect(message).toBe(
      "This clears all your choices, including photos marked for deletion. Your photos won't be changed."
    );
    expect(buttons?.map(({ text, style }) => [text, style])).toEqual([
      ['Cancel', 'cancel'],
      ['Start Over', 'destructive'],
    ]);
    expect(buttons?.[0].onPress).toBeUndefined();
    expect(loadReview().decisions.size).toBe(2);
    await act(async () => buttons?.[1].onPress?.());
    expect(loadReview().decisions.size).toBe(0);
  });
});
