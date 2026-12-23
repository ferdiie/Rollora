import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import * as service from '@/services/photoService';
import { samplePhotos } from '@/testing/samplePhotos';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/services/photoService');
const mocked = jest.mocked(service);

let change: () => void;
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const shown = () =>
  screen.getAllByTestId('image', { includeHiddenElements: true }).map((image) => image.props.source.uri);

beforeEach(() => {
  mocked.getAccess.mockResolvedValue('all');
  mocked.loadPhotos.mockResolvedValue(samplePhotos);
  mocked.onLibraryChange.mockImplementation((listener) => {
    change = listener;
    return () => {};
  });
});

async function openHome() {
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByRole('button', { name: 'Start Reviewing' });
}

test('Home shows the real count, and nothing is reviewed or marked yet', async () => {
  await openHome();
  expect(screen.getByText('12 photos')).toBeTruthy();
  for (const label of ['Reviewed: 0', 'To Keep: 0', 'To Delete: 0']) {
    expect(screen.getByLabelText(label)).toBeTruthy();
  }
  await press('Start Reviewing');
  await press('0 photos marked for deletion');
  expect(screen.getByText('No photos marked for deletion.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Delete Selected Photos' })).toBeNull();
});

test('Review loads only the current photo and the next one', async () => {
  await openHome();
  await press('Start Reviewing');
  const ids = samplePhotos.map(({ id }) => id);
  expect(shown().sort()).toEqual([ids[0], ids[1]].sort());
  await press('Keep');
  expect(shown().sort()).toEqual([ids[1], ids[2]].sort());
  expect(screen.getAllByTestId('image')).toHaveLength(1);
  expect(screen.getByTestId('image').props.source.uri).toBe(ids[1]);
});

test('a library change during review keeps the same photo on screen', async () => {
  await openHome();
  await press('Start Reviewing');
  await press('Keep');
  await press('Keep');
  mocked.loadPhotos.mockResolvedValue(samplePhotos.slice(1));
  await act(async () => change());
  expect(await screen.findByText('1 of 11 photos reviewed')).toBeTruthy();
  expect(screen.getByTestId('image').props.source.uri).toBe(samplePhotos[2].id);
});

test('a real photo ID survives the trip to the full-screen preview', async () => {
  await openHome();
  await press('Start Reviewing');
  await press('View photo full screen');
  expect(screen).toHavePathname('/preview');
  expect(screen.queryByText('This photo is no longer available.')).toBeNull();
  expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy();
});
