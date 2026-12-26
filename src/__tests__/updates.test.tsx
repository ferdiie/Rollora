import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { updatesUrl as androidUrl } from '@/constants/deviceText.android';
import { settle } from '@/testing/swipe';

let mockUrl: string | null = null;

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/state/PhotoLibraryProvider', () => jest.requireActual('@/testing/mockLibrary'));
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));
jest.mock('@/constants/deviceText', () =>
  Object.defineProperty({ ...jest.requireActual('@/constants/deviceText') }, 'updatesUrl', { get: () => mockUrl })
);

const openURL = jest.spyOn(Linking, 'openURL');
const row = () => screen.queryByRole('button', { name: 'Check for updates' });
const openSettingsTab = (url: string | null) => {
  mockUrl = url;
  return renderRouter('./src/app', { initialUrl: '/settings' });
};

beforeEach(() => openURL.mockReset().mockResolvedValue());

test('Android opens the newest release, only when tapped', async () => {
  await openSettingsTab(androidUrl);
  expect(openURL).not.toHaveBeenCalled();
  await fireEvent.press(row()!);
  expect(openURL.mock.calls).toEqual([['https://github.com/ferdiie/Rollora/releases/latest']]);
});

test('a phone that cannot open the link stays on Settings', async () => {
  openURL.mockRejectedValue(new Error('No browser'));
  await openSettingsTab(androidUrl);
  await fireEvent.press(row()!);
  await settle();
  expect(row()).toBeTruthy();
});

test('iPhone has no such row, because the App Store updates apps', async () => {
  expect(jest.requireActual('@/constants/deviceText').updatesUrl).toBeNull();
  await openSettingsTab(null);
  expect(screen.getByRole('button', { name: 'Start over' })).toBeTruthy();
  expect(row()).toBeNull();
});

test('the website downloads from the same place', () => {
  const page: string = jest.requireActual('node:fs').readFileSync('website/index.html', 'utf8');
  expect(page).toContain(`href="${androidUrl}/download/rollora.apk"`);
});
