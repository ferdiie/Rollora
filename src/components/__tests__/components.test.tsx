import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { Photo } from '@/types/photo';

import { AppButton } from '../AppButton';
import { EmptyState } from '../EmptyState';
import { IconButton } from '../IconButton';
import { PhotoCard } from '../PhotoCard';
import { PhotoImage } from '../PhotoImage';
import { ReviewControls } from '../ReviewControls';
import { StatTile } from '../StatTile';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));

const photo: Photo = {
  id: 'ph://a',
  width: 300,
  height: 400,
  createdAt: new Date(2024, 2, 4, 12).getTime(),
};

test('AppButton calls its handler once, unless disabled', async () => {
  const onPress = jest.fn();
  await render(<AppButton label="Go" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
  expect(onPress).toHaveBeenCalledTimes(1);

  await screen.rerender(<AppButton label="Go" onPress={onPress} disabled />);
  await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Go' })).toBeDisabled();
});

test('IconButton is named for VoiceOver and calls its handler once', async () => {
  const onPress = jest.fn();
  await render(<IconButton symbol="xmark" label="Close" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('ReviewControls names each action and disables Undo without a handler', async () => {
  const onDelete = jest.fn();
  const onKeep = jest.fn();
  await render(<ReviewControls onDelete={onDelete} onKeep={onKeep} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Keep' }));
  expect(onDelete).toHaveBeenCalledTimes(1);
  expect(onKeep).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();

  const onUndo = jest.fn();
  await screen.rerender(<ReviewControls onDelete={onDelete} onKeep={onKeep} onUndo={onUndo} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
  expect(onUndo).toHaveBeenCalledTimes(1);
});

test('StatTile reads its label and value together', async () => {
  await render(<StatTile label="To Keep" value={1234} />);
  expect(screen.getByLabelText('To Keep: 1,234')).toBeTruthy();
});

test('StatTile never splits a word or number at large text sizes', async () => {
  await render(<StatTile label="Reviewed" value={12345} />);
  for (const text of ['Reviewed', '12,345']) {
    expect(screen.getByText(text).props).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
  }
});

test('EmptyState shows its text and action', async () => {
  const onPress = jest.fn();
  await render(
    <EmptyState symbol="photo" title="None" description="Nothing here" action={{ label: 'Retry', onPress }} />
  );
  expect(screen.getByText('None')).toBeTruthy();
  expect(screen.getByText('Nothing here')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('PhotoCard shows the date only when there is one, without cropping', async () => {
  await render(<PhotoCard photo={photo} />);
  expect(screen.getByText('Mar 4, 2024')).toBeTruthy();
  expect(screen.getByTestId('image').props.contentFit).toBe('contain');

  await screen.rerender(<PhotoCard photo={{ ...photo, createdAt: null }} />);
  expect(screen.queryByText(/\d{4}/)).toBeNull();
});

describe('PhotoImage', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
  const show = () => render(<PhotoImage photo={photo} contentFit="contain" />);

  test('shows a spinner until loaded, and never caches to disk', async () => {
    await show();
    expect(screen.getByLabelText('Loading photo')).toBeTruthy();
    expect(screen.getByTestId('image').props.cachePolicy).toBe('memory');
    await fireEvent(screen.getByTestId('image'), 'load');
    expect(screen.queryByLabelText('Loading photo')).toBeNull();
    await wait(20_000);
    expect(screen.queryByText('Unable to load this photo.')).toBeNull();
  });

  test('offers a retry after an error, which loads the image again', async () => {
    await show();
    await fireEvent(screen.getByTestId('image'), 'error', { error: 'offline' });
    expect(screen.getByText('Unable to load this photo.')).toBeTruthy();
    expect(screen.queryByTestId('image')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Try Again' }));
    expect(screen.getByTestId('image')).toBeTruthy();
    expect(screen.getByLabelText('Loading photo')).toBeTruthy();
  });

  test('offers a retry after 15 seconds without progress', async () => {
    await show();
    await wait(14_000);
    await fireEvent(screen.getByTestId('image'), 'progress', { progress: 0.5 });
    await wait(14_000);
    expect(screen.queryByText('Unable to load this photo.')).toBeNull();
    await wait(1_000);
    expect(screen.getByText('Unable to load this photo.')).toBeTruthy();
  });

  test('starts fresh for a different photo', async () => {
    await show();
    await fireEvent(screen.getByTestId('image'), 'error', { error: 'offline' });
    await screen.rerender(<PhotoImage photo={{ ...photo, id: 'b' }} contentFit="contain" />);
    expect(screen.getByTestId('image')).toBeTruthy();
  });
});
