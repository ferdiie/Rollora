import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

const APP_DIR = './src/app';

test.each([
  ['/', 'SwipeClean'],
  ['/review', 'Photo Review'],
  ['/preview', 'Photo Preview'],
  ['/deletion-queue', 'Review Before Deleting'],
  ['/summary', 'Review Complete!'],
  ['/settings', 'Settings'],
])('%s opens the %s screen', async (initialUrl, title) => {
  await renderRouter(APP_DIR, { initialUrl });

  expect(screen).toHavePathname(initialUrl);
  expect(screen.getByRole('header', { name: title })).toBeTruthy();
});

test('the main flow goes from Home to the summary and back', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/' });

  for (const [label, pathname] of [
    ['Start Reviewing', '/review'],
    ['Deletion Queue', '/deletion-queue'],
    ['Finish', '/summary'],
    ['Back to Home', '/'],
  ]) {
    await fireEvent.press(screen.getByRole('button', { name: label }));
    expect(screen).toHavePathname(pathname);
  }
});

test('an unknown link shows the not-found screen', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/does-not-exist' });

  expect(screen.getByText('Unmatched Route')).toBeTruthy();
});
