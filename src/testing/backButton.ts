import { act } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

type Handler = Parameters<typeof BackHandler.addEventListener>[1];

let handlers: Handler[] = [];

/** Lets tests press Android's Back button. Call it before each test. */
export function mockBackButton() {
  handlers = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    handlers.push(handler);
    return { remove: () => void (handlers = handlers.filter((other) => other !== handler)) };
  });
}

/** Asks the newest handler first, as Android does. Returns false if nothing handled it. */
export async function pressBack(): Promise<boolean> {
  let handled = false;
  await act(async () => {
    const event = {} as Parameters<Handler>[0];
    handled = [...handlers].reverse().some((handler) => handler(event));
    await jest.advanceTimersByTimeAsync(50);
  });
  return handled;
}
