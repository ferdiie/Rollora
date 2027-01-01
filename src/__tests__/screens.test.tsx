import { act, fireEvent } from '@testing-library/react-native';
import { impactAsync, selectionAsync } from 'expo-haptics';
import { renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';
import { Linking, StyleSheet } from 'react-native';

import { darkTheme, lightTheme } from '@/constants/theme';
import { dismissSaveError } from '@/state/saveErrors';
import { updateSettings } from '@/state/settingsStore';
import { failSaves, loadReview, resetStorage } from '@/testing/mockReviewService';
import { samplePhotos } from '@/testing/samplePhotos';
import { flick, openTab, press, settle, swipe } from '@/testing/swipe';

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
const left = (count: number) => screen.getByText(`${count} left`);
/** The photo that can be swiped, not the one waiting underneath. */
const currentImage = () => screen.getByTestId('image', { includeHiddenElements: false }).props.source.uri;
const all = (decision: 'keep' | 'delete') => samplePhotos.map(() => decision);
const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();

beforeEach(() => {
  resetStorage();
  updateSettings({ appearance: 'system', haptics: true });
  dismissSaveError();
  openSettings.mockClear();
  jest.mocked(impactAsync).mockClear();
  jest.mocked(selectionAsync).mockClear();
});

describe('Swipe', () => {
  test('swipes, buttons and the full photo share one count', async () => {
    await open('/');
    expect(left(12)).toBeTruthy();
    await swipe(600);
    await swipe(-600);
    expect(left(10)).toBeTruthy();
    await press('Keep');
    await press('Trash');
    expect(left(8)).toBeTruthy();
    await press('View photo full screen');
    expect(screen).toHavePathname('/preview');
    await press('Trash');
    expect(screen).toHavePathname('/');
    expect(left(7)).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Trash, 3 photos' })).toBeTruthy();
  });

  test('a second swipe counts while the first photo is still leaving', async () => {
    await open('/');
    await flick(600);
    await flick(-90, -1500, 'next-swipe-card');
    await settle();
    expect(left(10)).toBeTruthy();
    expect(currentImage()).toBe(samplePhotos[2].id);
    expect([...loadReview().decisions.values()].map(({ decision }) => decision)).toEqual(['keep', 'delete']);
    await swipe(600);
    expect(left(9)).toBeTruthy();
  });

  test('choices are still there after a restart', async () => {
    const { unmount } = await open('/');
    await press('Trash');
    await press('Trash');
    await unmount();
    await open('/');
    expect(left(10)).toBeTruthy();
    expect(currentImage()).toBe(samplePhotos[2].id);
    await openTab('Trash, 2 photos');
    expect(screen.getAllByRole('button', { name: /^Keep photo/ })).toHaveLength(2);
  });

  test('Undo is available only after a decision, and steps back', async () => {
    await open('/');
    expect(button('Undo')).toBeDisabled();
    await press('Keep');
    await press('Trash');
    await press('Undo');
    expect(left(11)).toBeTruthy();
    expect(currentImage()).toBe(samplePhotos[1].id);
    await press('Undo');
    expect(left(12)).toBeTruthy();
    expect(button('Undo')).toBeDisabled();
  });

  test('a double tap on the last photo counts once', async () => {
    resetStorage(...all('keep').slice(1));
    await open('/');
    const { onClick } = button('Keep').props;
    await act(async () => {
      onClick({ stopPropagation() {} });
      onClick({ stopPropagation() {} });
    });
    await settle();
    expect(screen.getByText("That's every photo!")).toBeTruthy();
    expect(loadReview().decisions.size).toBe(12);
  });

  test('the end leads to the trash, and can be undone', async () => {
    resetStorage(...all('keep').slice(1));
    await open('/');
    await press('Trash');
    expect(screen.getByText('1 photo in your trash. Take a last look, then empty it.')).toBeTruthy();
    await press('Check the trash');
    expect(screen).toHavePathname('/trash');
    await openTab('Swipe');
    await press('Undo last swipe');
    expect(left(1)).toBeTruthy();
    expect(currentImage()).toBe(samplePhotos[11].id);
  });

  test('the end with an empty trash does not send anyone there', async () => {
    resetStorage(...all('keep'));
    await open('/');
    expect(screen.getByText("Your trash is empty, so there's nothing left to do.")).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('haptics follow recorded choices only', async () => {
    await open('/');
    failSaves(true);
    await press('Keep');
    expect(impactAsync).not.toHaveBeenCalled();
    failSaves(false);
    await press('Swipe again');
    await press('Keep');
    await press('Trash');
    await press('View photo full screen');
    await press('Keep');
    expect(jest.mocked(impactAsync).mock.calls.flat()).toEqual(['light', 'medium', 'light']);
    await press('Undo');
    expect(selectionAsync).toHaveBeenCalledTimes(1);
  });
});

describe('Choices that were not saved', () => {
  test('a swipe is reported, not counted, and can be made again', async () => {
    await open('/');
    failSaves(true);
    await press('Trash');
    expect(screen.getByText("That swipe wasn't saved")).toBeTruthy();
    failSaves(false);
    await press('Swipe again');
    expect(screen.queryByText("That swipe wasn't saved")).toBeNull();
    expect(left(12)).toBeTruthy();
    await press('Trash');
    expect(left(11)).toBeTruthy();
  });

  test('the full photo stays open', async () => {
    await open(`/preview?id=${encodeURIComponent(samplePhotos[0].id)}&from=swipe`);
    failSaves(true);
    await press('Trash');
    expect(screen).toHavePathname('/preview');
    expect(screen.getByText("That swipe wasn't saved")).toBeTruthy();
    failSaves(false);
    await press('Swipe again');
    await press('Trash');
    expect(screen).toHavePathname('/');
  });

  test('keeping a photo from the trash is not called a swipe', async () => {
    resetStorage('delete');
    await open('/trash');
    failSaves(true);
    await press(/^Keep photo 1/);
    expect(screen.getByText("That change wasn't saved")).toBeTruthy();
    await press('Got it');
    expect(screen.getByText('1 photo in trash')).toBeTruthy();
  });

  test('unreadable progress is never presented as a fresh start', async () => {
    resetStorage('keep');
    loadReview.mockImplementationOnce(() => {
      throw new Error('unreadable');
    });
    await open('/');
    expect(screen.getByText("Your progress didn't open")).toBeTruthy();
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    await press('Try again');
    expect(left(11)).toBeTruthy();
  });
});

describe('Trash', () => {
  test('the heart keeps a photo, and the last one leaves it empty', async () => {
    resetStorage('delete', 'delete');
    await open('/trash');
    expect(screen.getByText('2 photos in trash')).toBeTruthy();
    await press(/^Keep photo 1/);
    expect(screen.getByText('1 photo in trash')).toBeTruthy();
    expect(loadReview().decisions.get(samplePhotos[0].id)?.decision).toBe('keep');
    await press(/^Keep photo 1/);
    expect(screen.getByText('Your trash is empty')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Empty trash' })).toBeNull();
    await press('Keep swiping');
    expect(screen).toHavePathname('/');
  });

  test('the full photo from the trash can only be kept', async () => {
    resetStorage('delete');
    await open('/trash');
    await press(/^View photo 1/);
    expect(screen).toHavePathname('/preview');
    expect(screen.queryByRole('button', { name: 'Trash' })).toBeNull();
    await press('Keep');
    expect(screen.getByText('Your trash is empty')).toBeTruthy();
  });
});

describe('Settings', () => {
  test('explains progress, privacy and iCloud', async () => {
    resetStorage('keep', 'delete');
    await open('/settings');
    for (const text of [
      '2 of 12 photos sorted',
      'Rollora never uploads your photos. No account, no server. It saves only your choices, your settings, and the photo IDs it needs to remember them. Photos in iCloud are downloaded by your iPhone when you view them.',
      'Swiping never deletes anything. Photos are deleted only after you empty the trash and confirm.',
      'With iCloud Photos on, deleting a photo here also deletes it from iCloud and your other devices. To keep a photo, save a copy somewhere else first.',
      "To check if it's on, open the iPhone's Settings, tap your name, then iCloud, then Photos.",
      'In an iCloud Shared Photo Library, only the person who added a photo can recover it.',
      'Version 1.0.0',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    await press('Photo access');
    expect(openSettings).toHaveBeenCalledTimes(1);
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

  test('turns vibration off and on, with a tap to confirm', async () => {
    await open('/settings');
    const toggle = () => screen.getByRole('switch', { name: 'Vibrate when I swipe' });
    await fireEvent(toggle(), 'valueChange', false);
    expect(toggle().props.value).toBe(false);
    expect(impactAsync).not.toHaveBeenCalled();
    await fireEvent(toggle(), 'valueChange', true);
    expect(impactAsync).toHaveBeenCalledTimes(1);
  });

  test('says when a setting was not saved', async () => {
    await open('/settings');
    jest.mocked(Storage.setItemSync).mockImplementationOnce(() => {
      throw new Error('full');
    });
    await fireEvent.press(screen.getByRole('radio', { name: 'Dark' }));
    expect(screen.getByText("Your setting wasn't saved")).toBeTruthy();
    await press('Got it');
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeSelected();
  });

  test('Start over asks first, then clears every choice', async () => {
    resetStorage('keep', 'delete');
    await open('/settings');
    await press('Start over');
    expect(screen.getByText('This clears all 2 choices and takes everything out of the trash.')).toBeTruthy();
    await press('Cancel');
    expect(screen.queryByText('Start over?')).toBeNull();
    expect(loadReview().decisions.size).toBe(2);
    await press('Start over');
    await press('Clear my choices');
    expect(loadReview().decisions.size).toBe(0);
    expect(screen.getByText('0 of 12 photos sorted')).toBeTruthy();
  });
});
