import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { samplePhotos } from '@/testing/samplePhotos';
import { press, settle, swipe } from '@/testing/swipe';
import type { LibraryState } from '@/types/library';

let mockState: LibraryState;
const mockActions = { requestAccess: jest.fn(), changeSelection: jest.fn(), reload: jest.fn() };
const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
const handlers = { ...mockActions, openSettings };

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));
jest.mock('@/state/PhotoLibraryProvider', () => ({
  PhotoLibraryProvider: ({ children }: { children: React.ReactNode }) => children,
  usePhotoLibrary: () => ({ state: mockState, ...mockActions }),
}));

beforeEach(() => Object.values(handlers).forEach((handler) => handler.mockClear()));

const open = async (state: LibraryState, initialUrl = '/') => {
  mockState = state;
  await renderRouter('./src/app', { initialUrl });
};

/** Presses a button and checks that it does only the expected thing. */
async function expectPress(name: string, expected: keyof typeof handlers) {
  Object.values(handlers).forEach((handler) => handler.mockClear());
  await fireEvent.press(screen.getByRole('button', { name }));
  for (const [key, handler] of Object.entries(handlers)) {
    expect([key, handler.mock.calls.length]).toEqual([key, key === expected ? 1 : 0]);
  }
}

test('loading says so, without tabs or buttons', async () => {
  await open({ status: 'loading' });
  expect(screen.getByText('Loading your photos')).toBeTruthy();
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  expect(screen.queryAllByRole('tab')).toHaveLength(0);
});

test.each<[string, LibraryState, string, [string, keyof typeof handlers][]]>([
  ['access off', { status: 'denied' }, 'Photo access is off', [['Open iPhone Settings', 'openSettings']]],
  ['a failed read', { status: 'error' }, "Your photos didn't load", [['Try again', 'reload']]],
  ['an empty library', { status: 'ready', access: 'all', photos: [] }, 'No photos to swipe', [['Check again', 'reload']]],
  [
    'an empty selection',
    { status: 'ready', access: 'limited', photos: [] },
    'No photos picked yet',
    [
      ['Select photos', 'changeSelection'],
      ['Share all photos in Settings', 'openSettings'],
    ],
  ],
])('%s explains itself and offers a way forward', async (_name, state, title, buttons) => {
  await open(state);
  expect(screen.getByRole('header', { name: title })).toBeTruthy();
  expect(screen.queryAllByRole('tab')).toHaveLength(0);
  expect(screen.getAllByRole('button')).toHaveLength(buttons.length);
  for (const [name, handler] of buttons) await expectPress(name, handler);
});

describe('first launch', () => {
  const heading = (name: string) =>
    screen.queryByRole('header', { name, includeHiddenElements: false });
  const expectCard = (step: number, title: string) => {
    expect(screen.getByLabelText(`Step ${step} of 3`)).toBeTruthy();
    expect(heading(title)).toBeTruthy();
  };

  test('swiping right goes through the intro to photo access', async () => {
    await open({ status: 'needs-permission' });
    expectCard(1, 'Meet Rollora');
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    await swipe(600);
    expectCard(2, "You're always in control");
    expect(heading('Meet Rollora')).toBeNull();
    await swipe(600);
    expectCard(3, 'Ready to tidy up?');
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    await swipe(600);
    expect(heading('Left to trash.\nRight to keep.')).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await expectPress('Continue', 'requestAccess');
  });

  test('swiping left or too little stays on the card', async () => {
    await open({ status: 'needs-permission' });
    await swipe(-600);
    await swipe(30);
    expectCard(1, 'Meet Rollora');
    await swipe(600);
    expectCard(2, "You're always in control");
  });

  test('the buttons work without swiping, and a double tap moves one card', async () => {
    await open({ status: 'needs-permission' });
    const { onClick } = screen.getByRole('button', { name: 'Next' }).props;
    await act(async () => {
      onClick({ stopPropagation() {} });
      onClick({ stopPropagation() {} });
    });
    await settle();
    expectCard(2, "You're always in control");
    await press('Next');
    await press('Start');
    expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy();
    expect(mockActions.requestAccess).not.toHaveBeenCalled();
  });
});

test('limited access says so and can be changed', async () => {
  await open({ status: 'ready', access: 'limited', photos: samplePhotos });
  expect(screen.getByText('Only showing photos you selected')).toBeTruthy();
  await expectPress('Change', 'changeSelection');
});

test('full access shows no limited notice', async () => {
  await open({ status: 'ready', access: 'all', photos: samplePhotos });
  expect(screen.queryByText('Only showing photos you selected')).toBeNull();
});

test.each(['/preview?id=sample-1&from=swipe', '/trash', '/settings'])(
  '%s explains when photos are not available',
  async (initialUrl) => {
    await open({ status: 'denied' }, initialUrl);
    expect(screen.getByText('Photo access is off')).toBeTruthy();
  }
);
