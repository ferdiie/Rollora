import 'expo-router/testing-library';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { samplePhotos } from '@/testing/samplePhotos';
import { settle, swipe } from '@/testing/swipe';

import { SwipeCard, type SwipeCardHandle } from '../SwipeCard';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));

const onDecide = jest.fn();
const onOpen = jest.fn();
const ref = createRef<SwipeCardHandle>();
const show = (active = true) =>
  render(
    <GestureHandlerRootView>
      <SwipeCard ref={ref} photo={samplePhotos[0]} active={active} onDecide={onDecide} onOpen={onOpen} />
    </GestureHandlerRootView>
  );

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  onDecide.mockReturnValue(true);
});

test.each([
  [600, 'keep'],
  [-600, 'delete'],
])('a swipe of %d decides once', async (distance, decision) => {
  await show();
  await swipe(distance);
  expect(onDecide.mock.calls).toEqual([[decision]]);
});

test('a short swipe decides nothing', async () => {
  await show();
  await swipe(30);
  expect(onDecide).not.toHaveBeenCalled();
});

test('a leaving card accepts no more decisions', async () => {
  await show();
  await act(async () => {
    ref.current?.swipe('delete');
    ref.current?.swipe('keep');
  });
  await settle();
  await swipe(600);
  expect(onDecide.mock.calls).toEqual([['delete']]);
});

test('a decision that was not saved can be made again', async () => {
  onDecide.mockReturnValueOnce(false);
  await show();
  await swipe(600);
  await swipe(600);
  expect(onDecide).toHaveBeenCalledTimes(2);
});

test('tapping opens the photo', async () => {
  await show();
  await fireEvent.press(screen.getByRole('button', { name: 'View photo full screen' }));
  expect(onOpen).toHaveBeenCalledTimes(1);
});

test('the waiting card ignores swipes and VoiceOver', async () => {
  await show(false);
  expect(screen.queryByRole('button')).toBeNull();
  await act(async () => ref.current?.swipe('keep'));
  await settle();
  expect(onDecide).not.toHaveBeenCalled();
});
