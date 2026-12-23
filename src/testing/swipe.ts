import { act, fireEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

/** Lets a leaving photo finish. Needs fake timers, which renderRouter turns on. */
export function settle() {
  return act(() => jest.advanceTimersByTimeAsync(50));
}

export async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
  await settle();
}

export async function openTab(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('tab', { name }));
  await settle();
}

/** Drags the current photo sideways and lets go. */
export async function swipe(translationX: number, velocityX = 0) {
  await act(async () => {
    const gesture = createGestureController('swipe-card');
    gesture.begin();
    gesture.activate();
    gesture.update({ translationX, velocityX });
    gesture.end({ translationX, velocityX });
  });
  await settle();
}
