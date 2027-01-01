import 'expo-router/testing-library';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';

import { samplePhotos } from '@/testing/samplePhotos';
import { settle, swipe } from '@/testing/swipe';

import { SwipeCard } from '../SwipeCard';
import type { SwipeableHandle } from '../Swipeable';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));

const onDecide = jest.fn();
const onOpen = jest.fn();
const ref = createRef<SwipeableHandle>();
function Deck({ active }: { active: boolean }) {
  const drag = useSharedValue(0);
  return (
    <GestureHandlerRootView>
      <SwipeCard ref={ref} photo={samplePhotos[0]} active={active} drag={drag} onDecide={onDecide} onOpen={onOpen} />
    </GestureHandlerRootView>
  );
}
const show = (active = true) => render(<Deck active={active} />);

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

test('a finger that moved was swiping, so it opens nothing', async () => {
  await show();
  const at = (pageX: number) => ({ nativeEvent: { pageX, pageY: 300 } });
  const photo = screen.getByTestId('image');
  await fireEvent(photo, 'pressIn', at(200));
  await fireEvent(photo, 'press', at(150));
  expect(onOpen).not.toHaveBeenCalled();
  await fireEvent(photo, 'pressIn', at(200));
  await fireEvent(photo, 'press', at(204));
  expect(onOpen).toHaveBeenCalledTimes(1);
});

test('the waiting card ignores swipes and VoiceOver', async () => {
  await show(false);
  expect(screen.queryByRole('button')).toBeNull();
  await act(async () => ref.current?.swipe('keep'));
  await settle();
  await swipe(600, 0, 'next-swipe-card');
  expect(onDecide).not.toHaveBeenCalled();
});

test('only the current photo shows its date', async () => {
  await show();
  expect(screen.getByText('March 4, 2024')).toBeTruthy();
  await screen.rerender(<Deck active={false} />);
  expect(screen.queryByText('March 4, 2024', { includeHiddenElements: true })).toBeNull();
});
