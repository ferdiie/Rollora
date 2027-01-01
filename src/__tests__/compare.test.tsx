import { act, fireEvent, within } from '@testing-library/react-native';
import { impactAsync } from 'expo-haptics';
import { renderRouter, screen } from 'expo-router/testing-library';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import type { PhotoLibrary } from '@/state/PhotoLibraryProvider';
import { dismissSaveError } from '@/state/saveErrors';
import { failSaves, loadReview, resetStorage } from '@/testing/mockReviewService';
import { samplePhotos } from '@/testing/samplePhotos';
import { hold, press, settle, swipe } from '@/testing/swipe';
import type { Photo } from '@/types/photo';

let mockPhotos: Photo[] = [];
let mockRender = () => {};

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));
jest.mock('@/state/PhotoLibraryProvider', () => {
  const { useReducer } = jest.requireActual('react');
  return {
    PhotoLibraryProvider: ({ children }: { children: React.ReactNode }) => children,
    usePhotoLibrary: (): Partial<PhotoLibrary> => {
      const [, render] = useReducer((count: number) => count + 1, 0);
      const before = mockRender;
      mockRender = () => {
        before();
        render();
      };
      return { state: { status: 'ready', access: 'all', photos: mockPhotos } };
    },
  };
});

beforeEach(() => {
  mockPhotos = samplePhotos;
  mockRender = () => {};
  resetStorage();
  dismissSaveError();
  jest.mocked(impactAsync).mockClear();
});

const idOf = (number: number) => samplePhotos[number - 1].id;
const open = (number: number) => renderRouter('./src/app', { initialUrl: `/compare?id=${encodeURIComponent(idOf(number))}` });
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const pictures = (testID = 'compare-photo') => within(screen.getByTestId(testID)).getAllByTestId('image');
const shown = () => pictures()[0].props.source.uri;
const saved = (number: number) => loadReview().decisions.get(idOf(number))?.decision;
const card = () => screen.getByTestId('image', { includeHiddenElements: false });

async function turn(translationX: number, velocityX = 0) {
  await act(async () => {
    const gesture = createGestureController('compare-pager');
    gesture.begin();
    gesture.activate();
    gesture.update({ translationX, velocityX });
    gesture.end({ translationX, velocityX });
  });
  await settle();
}

describe('opening', () => {
  test('holding the photo opens it there, and decides nothing', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await hold();
    expect(screen).toHavePathname('/compare');
    expect(shown()).toBe(idOf(1));
    expect(impactAsync).toHaveBeenCalledTimes(1);
    expect(loadReview().decisions.size).toBe(0);
    await press('Close');
    expect(screen).toHavePathname('/');
    expect(screen.getByText('12 left')).toBeTruthy();
  });

  test('a photo being swiped is not being held, however slow the phone is', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await act(async () => {
      const pan = createGestureController('swipe-card');
      pan.begin();
      pan.activate();
      pan.update({ translationX: 60 });
    });
    await fireEvent(card(), 'longPress');
    await hold();
    expect(screen).toHavePathname('/');
  });

  test('so does the button', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await swipe(600);
    await press('Compare nearby photos');
    expect(shown()).toBe(idOf(2));
  });

  test('a tap still opens the full photo', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await fireEvent.press(card());
    await settle();
    expect(screen).toHavePathname('/preview');
  });

  test('a single photo has nothing to compare with', async () => {
    mockPhotos = samplePhotos.slice(0, 1);
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(screen.queryByRole('button', { name: 'Compare nearby photos' })).toBeNull();
    await hold();
    expect(screen).toHavePathname('/');
  });
});

describe('looking', () => {
  test('swiping goes both ways, stops at the ends, and never decides', async () => {
    await open(2);
    expect(screen.getByText('2 of 12')).toBeTruthy();
    await turn(-200);
    expect(shown()).toBe(idOf(3));
    await turn(200);
    await turn(20, 900);
    expect(shown()).toBe(idOf(1));
    await turn(200);
    expect(shown()).toBe(idOf(1));
    await turn(-10);
    expect(shown()).toBe(idOf(1));
    expect(loadReview().decisions.size).toBe(0);
  });

  test('the small photos jump', async () => {
    await open(2);
    await press(/^Go to photo 5 of 12/);
    expect(shown()).toBe(idOf(5));
    expect(button(/^Go to photo 5 of 12/)).toBeSelected();
    expect(screen.getByText('5 of 12')).toBeTruthy();
  });

  test('sliding the small photos shows whichever is in the middle, without a tap', async () => {
    await open(2);
    const strip = screen.getByTestId('compare-strip');
    const slideTo = async (x: number) => {
      await fireEvent.scroll(strip, { nativeEvent: { contentOffset: { x, y: 0 } } });
      await settle();
    };
    await fireEvent(strip, 'scrollBeginDrag');
    await slideTo(3 * 58 - 20);
    expect(shown()).toBe(idOf(4));
    expect(button(/^Go to photo 4 of 12/)).toBeSelected();
    await slideTo(5 * 58 + 10);
    expect(shown()).toBe(idOf(6));
    // Phones let a list be pulled past its ends.
    await slideTo(-80);
    expect(shown()).toBe(idOf(1));
    await slideTo(5000);
    expect(shown()).toBe(idOf(12));
    expect(loadReview().decisions.size).toBe(0);
  });

  test('sliding shows small versions, and loads full photos only where it rests', async () => {
    await open(2);
    expect(pictures()).toHaveLength(2);
    const strip = screen.getByTestId('compare-strip');
    await fireEvent(strip, 'scrollBeginDrag');
    for (const number of [3, 4, 5, 6, 7]) {
      await fireEvent.scroll(strip, { nativeEvent: { contentOffset: { x: (number - 1) * 58, y: 0 } } });
      expect(shown()).toBe(idOf(number));
    }
    expect(pictures()).toHaveLength(1);
    await act(() => jest.advanceTimersByTimeAsync(300));
    expect(pictures()).toHaveLength(2);
  });

  test('the row moving by itself does not change the photo', async () => {
    await open(2);
    await turn(-200);
    // On its way from the second photo to the third.
    await fireEvent.scroll(screen.getByTestId('compare-strip'), { nativeEvent: { contentOffset: { x: 60, y: 0 } } });
    await settle();
    expect(shown()).toBe(idOf(3));
  });

  test('screen readers can move and hear the choice', async () => {
    await open(2);
    const photo = () => screen.getByRole('adjustable');
    await fireEvent(photo(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    await press('Trash');
    expect(photo().props.accessibilityLabel).toBe('photo 1 of 12, March 4, 2024, in trash');
    await fireEvent(photo(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(shown()).toBe(idOf(1));
  });

  test('an interrupted swipe stays', async () => {
    await open(2);
    await act(async () => {
      const gesture = createGestureController('compare-pager');
      gesture.begin();
      gesture.activate();
      gesture.update({ translationX: -300 });
      gesture.cancel();
    });
    await settle();
    expect(shown()).toBe(idOf(2));
  });
});

describe('choosing', () => {
  test('buttons decide the photo on screen, which stays there', async () => {
    await open(1);
    await turn(-200);
    await press('Trash');
    expect(shown()).toBe(idOf(2));
    expect(screen.getByText('In trash', { includeHiddenElements: true })).toBeTruthy();
    expect(button('Trash')).toBeSelected();
    await turn(200);
    expect(button('Trash')).not.toBeSelected();
    await press('Keep');
    expect([saved(1), saved(2), saved(3)]).toEqual(['keep', 'delete', undefined]);
  });

  test('a choice can be changed, and taken back', async () => {
    await open(1);
    await press('Keep');
    await press('Trash');
    expect(saved(1)).toBe('delete');
    await press('Trash');
    expect(saved(1)).toBeUndefined();
    expect(button('Trash')).not.toBeSelected();
  });

  test('swiping goes on with the first photo without a choice', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await press('Compare nearby photos');
    await press('Keep');
    await turn(-200);
    await press('Trash');
    await press('Close');
    expect(card().props.source.uri).toBe(idOf(3));
    expect(screen.getByText('10 left')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Trash, 1 photo' })).toBeTruthy();
    await press('Undo');
    expect(card().props.source.uri).toBe(idOf(2));
  });

  test('a choice that was not saved is not shown', async () => {
    await open(1);
    failSaves(true);
    await press('Keep');
    expect(screen.getByText("That change wasn't saved")).toBeTruthy();
    await press('Got it');
    expect(button('Keep')).not.toBeSelected();
  });
});

describe('when the library changes', () => {
  const change = (photos: Photo[]) =>
    act(async () => {
      mockPhotos = photos;
      mockRender();
    });

  test('a photo that disappears gives way to the one after it, and choices follow', async () => {
    await open(2);
    await change(samplePhotos.filter(({ id }) => id !== idOf(2)));
    expect(shown()).toBe(idOf(3));
    await press('Trash');
    expect([saved(2), saved(3), saved(4)]).toEqual([undefined, 'delete', undefined]);
  });

  test('losing the last photo, or all of them, is survived', async () => {
    await open(12);
    await change(samplePhotos.slice(0, 11));
    expect(shown()).toBe(idOf(11));
    await change([{ ...samplePhotos[0], id: 'ph://new' }]);
    expect(screen.getByText('This photo is no longer available')).toBeTruthy();
    await press('Close');
    expect(screen).toHavePathname('/');
  });
});
