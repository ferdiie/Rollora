import { renderRouter, screen } from 'expo-router/testing-library';

import { resetStorage } from '@/testing/mockReviewService';
import { openTab } from '@/testing/swipe';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/state/PhotoLibraryProvider', () => jest.requireActual('@/testing/mockLibrary'));
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));

const APP_DIR = './src/app';
beforeEach(() => resetStorage());

test.each([
  ['/', '12 left'],
  ['/trash', 'Your trash is empty'],
  ['/settings', '0 of 12 photos sorted'],
  ['/preview', 'This photo is no longer available'],
])('%s opens its screen', async (initialUrl, text) => {
  await renderRouter(APP_DIR, { initialUrl });
  expect(screen).toHavePathname(initialUrl);
  expect(screen.getByText(text)).toBeTruthy();
});

test('the deleted screen needs a deletion', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/deleted' });
  expect(screen).toHavePathname('/');
  expect(screen.getByText('12 left')).toBeTruthy();
});

test('the tabs lead everywhere and show how much is in the trash', async () => {
  resetStorage('delete', 'delete');
  await renderRouter(APP_DIR, { initialUrl: '/' });
  expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual([
    'Swipe',
    'Trash, 2 photos',
    'Settings',
  ]);
  await openTab(/^Trash/);
  expect(screen).toHavePathname('/trash');
  expect(screen.getByRole('tab', { name: /^Trash/ })).toBeSelected();
  await openTab('Settings');
  expect(screen).toHavePathname('/settings');
  await openTab('Swipe');
  expect(screen).toHavePathname('/');
});

test('an unknown link shows the not-found screen', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/does-not-exist' });
  expect(screen.getByText('Unmatched Route')).toBeTruthy();
});
