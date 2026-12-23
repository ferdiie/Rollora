import { act } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import * as service from '@/services/photoService';
import { resetStorage } from '@/testing/mockReviewService';
import { samplePhotos } from '@/testing/samplePhotos';
import { press } from '@/testing/swipe';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));
jest.mock('@/services/photoService');
const mocked = jest.mocked(service);

let change: () => void;
const shown = () =>
  screen.getAllByTestId('image', { includeHiddenElements: true }).map((image) => image.props.source.uri);

beforeEach(() => {
  resetStorage();
  mocked.getAccess.mockResolvedValue('all');
  mocked.loadPhotos.mockResolvedValue(samplePhotos);
  mocked.onLibraryChange.mockImplementation((listener) => {
    change = listener;
    return () => {};
  });
});

async function openHome(count = 12) {
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByText(`${count} left`);
}

test('starts with the real count and an empty trash', async () => {
  await openHome();
  expect(screen.getByRole('tab', { name: 'Trash' })).toBeTruthy();
});

test('Review loads only the current photo and the next one', async () => {
  await openHome();
  const ids = samplePhotos.map(({ id }) => id);
  expect(shown().sort()).toEqual([ids[0], ids[1]].sort());
  await press('Keep');
  expect(shown().sort()).toEqual([ids[1], ids[2]].sort());
  expect(screen.getAllByTestId('image', { includeHiddenElements: false })).toHaveLength(1);
  expect(screen.getByTestId('image', { includeHiddenElements: false }).props.source.uri).toBe(ids[1]);
});

test('a library change during review keeps the same photo on screen', async () => {
  await openHome();
  await press('Keep');
  mocked.loadPhotos.mockResolvedValue(samplePhotos.slice(1));
  await act(async () => change());
  expect(await screen.findByText('11 left')).toBeTruthy();
  expect(screen.getByTestId('image', { includeHiddenElements: false }).props.source.uri).toBe(samplePhotos[1].id);
});

test('a real photo ID survives the trip to the full-screen preview', async () => {
  await openHome();
  await press('View photo full screen');
  expect(screen).toHavePathname('/preview');
  expect(screen.queryByText('This photo is no longer available')).toBeNull();
  expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy();
});

test('an older photo arriving does not replace the one on screen', async () => {
  mocked.loadPhotos.mockResolvedValue(samplePhotos.slice(1));
  await openHome(11);
  mocked.loadPhotos.mockResolvedValue(samplePhotos);
  await act(async () => change());
  expect(await screen.findByText('12 left')).toBeTruthy();
  expect(screen.getByTestId('image', { includeHiddenElements: false }).props.source.uri).toBe(samplePhotos[1].id);
  await press('Trash');
  expect(screen.getByTestId('image', { includeHiddenElements: false }).props.source.uri).toBe(samplePhotos[0].id);
});
