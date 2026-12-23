import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/state/PhotoLibraryProvider', () => jest.requireActual('@/testing/mockLibrary'));
jest.mock('@/state/ReviewProvider', () => jest.requireActual('@/testing/mockReview'));

const APP_DIR = './src/app';

test.each([
  ['/', 'SwipeClean'],
  ['/review', '0 of 12 photos reviewed'],
  ['/preview', 'This photo is no longer available.'],
  ['/deletion-queue', 'Review Before Deleting'],
  ['/summary', 'Review Complete!'],
  ['/settings', 'Settings'],
])('%s opens its screen', async (initialUrl, text) => {
  await renderRouter(APP_DIR, { initialUrl });

  expect(screen).toHavePathname(initialUrl);
  expect(screen.getAllByText(text).length).toBeGreaterThan(0);
});

test('the main flow goes from Home to the summary and back', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
  await renderRouter(APP_DIR, { initialUrl: '/' });

  await press('Start Reviewing');
  expect(screen).toHavePathname('/review');
  await press(/3 photos marked/);
  expect(screen).toHavePathname('/deletion-queue');
  await press('Delete Selected Photos');
  await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());
  expect(screen).toHavePathname('/summary');
  await press('Back to Home');
  expect(screen).toHavePathname('/');
});

test('an unknown link shows the not-found screen', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/does-not-exist' });

  expect(screen.getByText('Unmatched Route')).toBeTruthy();
});
