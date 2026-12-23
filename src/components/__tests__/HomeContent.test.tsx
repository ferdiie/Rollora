import { fireEvent, render, screen } from '@testing-library/react-native';

import { samplePhotos } from '@/testing/samplePhotos';
import type { LibraryState } from '@/types/library';

import { HomeContent } from '../HomeContent';

const handlers = {
  onStart: jest.fn(),
  onRequestAccess: jest.fn(),
  onOpenSettings: jest.fn(),
  onChangeSelection: jest.fn(),
  onReload: jest.fn(),
  onOpenQueue: jest.fn(),
};
const noCounts = { reviewed: 0, kept: 0, marked: 0 };

const show = (state: LibraryState, counts = noCounts) =>
  render(<HomeContent state={state} counts={counts} {...handlers} />);
const buttons = () => screen.queryAllByRole('button').map((button) => button.props.accessibilityLabel);

/** Presses a button and checks that it calls only the expected handler. */
async function expectPress(name: string, expected: keyof typeof handlers) {
  jest.clearAllMocks();
  await fireEvent.press(screen.getByRole('button', { name }));
  for (const [key, handler] of Object.entries(handlers)) {
    expect([key, handler.mock.calls.length]).toEqual([key, key === expected ? 1 : 0]);
  }
}

test('loading', async () => {
  await show({ status: 'loading' });
  expect(screen.getByText('Loading your photos…')).toBeTruthy();
  expect(buttons()).toHaveLength(0);
});

test.each([
  [
    'needs-permission',
    'SwipeClean needs access to your photos so you can review them. Your photos are never uploaded.',
    'Continue',
    'onRequestAccess',
  ],
  ['denied', 'Photo access is required to review your gallery.', 'Open iPhone Settings', 'onOpenSettings'],
  ['error', 'Unable to load your photos. Please try again.', 'Try Again', 'onReload'],
] as const)('%s explains itself and offers one way forward', async (status, text, button, handler) => {
  await show({ status });
  expect(screen.getByText(text)).toBeTruthy();
  expect(buttons()).toHaveLength(1);
  await expectPress(button, handler);
});

test('an empty library with full access has nothing to start', async () => {
  await show({ status: 'ready', access: 'all', photos: [] });
  expect(screen.getByText('Your gallery is empty.')).toBeTruthy();
  expect(screen.getByText('There are no photos available to review.')).toBeTruthy();
  expect(buttons()).toHaveLength(0);
});

test('an empty selection with limited access can be changed', async () => {
  await show({ status: 'ready', access: 'limited', photos: [] });
  expect(screen.getByText('Your gallery is empty.')).toBeTruthy();
  expect(buttons()).toHaveLength(1);
  await expectPress('Change Selection', 'onChangeSelection');
});

test('limited access says so and can be changed', async () => {
  await show({ status: 'ready', access: 'limited', photos: samplePhotos });
  expect(screen.getByText("You're viewing only the photos you've selected.")).toBeTruthy();
  await expectPress('Change Selection', 'onChangeSelection');
  await expectPress('Start Reviewing', 'onStart');
});

test('full access shows the dashboard without a limited notice', async () => {
  await show({ status: 'ready', access: 'all', photos: samplePhotos });
  expect(screen.getByText('12 photos')).toBeTruthy();
  expect(screen.queryByText(/only the photos/)).toBeNull();
  expect(buttons()).toHaveLength(1);
  await expectPress('Start Reviewing', 'onStart');
});

test('progress changes the button, fills the tiles and links to the queue', async () => {
  await show(
    { status: 'ready', access: 'all', photos: samplePhotos },
    { reviewed: 5, kept: 4, marked: 1 }
  );
  for (const label of ['Reviewed: 5', 'To Keep: 4', 'To Delete: 1']) {
    expect(screen.getByLabelText(label)).toBeTruthy();
  }
  expect(screen.queryByRole('button', { name: 'Start Reviewing' })).toBeNull();
  await expectPress('Continue Reviewing', 'onStart');
  await expectPress('1 photo marked for deletion', 'onOpenQueue');
});
