import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Photo } from '@/types/photo';

import { MessageCard } from '../MessageCard';
import { Overlay, OverlayHost } from '../Overlay';
import { PhotoCard } from '../PhotoCard';
import { PhotoImage } from '../PhotoImage';
import { PillButton } from '../PillButton';
import { Sheet } from '../Sheet';

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));

const photo: Photo = {
  id: 'ph://a',
  width: 300,
  height: 400,
  createdAt: new Date(2024, 2, 4, 12).getTime(),
};

test('PillButton calls its handler once', async () => {
  const onPress = jest.fn();
  await render(<PillButton label="Go" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('MessageCard explains, lists steps in order and offers both actions', async () => {
  const [first, second] = [jest.fn(), jest.fn()];
  await render(
    <MessageCard
      icon="lock"
      title="Title"
      body="Body"
      steps={{ title: 'Do this', items: ['One', 'Two'] }}
      action={{ label: 'Main', onPress: first }}
      secondary={{ label: 'Other', onPress: second }}
    />
  );
  expect(screen.getByRole('header', { name: 'Title' })).toBeTruthy();
  expect(screen.getByLabelText('Step 1: One')).toBeTruthy();
  expect(screen.getByLabelText('Step 2: Two')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Main' }));
  expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 0]);
  await fireEvent.press(screen.getByRole('button', { name: 'Other' }));
  expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1]);
});

test('closing a Sheet never does what its main button does', async () => {
  const [action, cancel, onClose] = [jest.fn(), jest.fn(), jest.fn()];
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, right: 0, bottom: 34, left: 0 },
      }}>
      <Sheet
        title="Sure?"
        body="Body"
        details={['Detail']}
        action={{ label: 'Do it', onPress: action }}
        cancel={{ label: 'No', onPress: cancel }}
        onClose={onClose}
      />
    </SafeAreaProvider>
  );
  await fireEvent.press(screen.getByTestId('sheet-backdrop'));
  await fireEvent.press(screen.getByRole('button', { name: 'No' }));
  expect([action, cancel, onClose].map((mock) => mock.mock.calls.length)).toEqual([0, 1, 1]);
});

test('an overlay hides the app from VoiceOver, and leaves with its owner', async () => {
  const app = (open: boolean) => (
    <OverlayHost>
      <Text>App</Text>
      {open && (
        <Overlay>
          <Text>Question</Text>
        </Overlay>
      )}
    </OverlayHost>
  );
  await render(app(true));
  expect(screen.getByText('Question')).toBeTruthy();
  expect(screen.queryByText('App', { includeHiddenElements: false })).toBeNull();
  await screen.rerender(app(false));
  expect(screen.queryByText('Question')).toBeNull();
  expect(screen.getByText('App', { includeHiddenElements: false })).toBeTruthy();
});

describe('PhotoCard', () => {
  test('shows how old an upright photo is, and fills the card', async () => {
    await render(<PhotoCard photo={photo} />);
    expect(screen.getByText('March 4, 2024')).toBeTruthy();
    expect(screen.getByText(/ago$/)).toBeTruthy();
    expect(screen.getByTestId('image').props.contentFit).toBe('cover');
  });

  test('shows a wide photo whole, and no date when there is none', async () => {
    await render(<PhotoCard photo={{ ...photo, width: 400, height: 300, createdAt: null }} />);
    expect(screen.getByTestId('image').props.contentFit).toBe('contain');
    expect(screen.queryByText(/ago|2024/)).toBeNull();
  });

  test('explains a photo that did not load, and tries again', async () => {
    await render(<PhotoCard photo={photo} onOpen={jest.fn()} />);
    await fireEvent(screen.getByTestId('image'), 'error');
    expect(screen.getByText("This photo didn't load")).toBeTruthy();
    expect(screen.queryByText('March 4, 2024')).toBeNull();
    expect(screen.queryByTestId('image')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByTestId('image')).toBeTruthy();
  });
});

describe('PhotoImage', () => {
  const failure = () => <Text>Failed</Text>;
  const image = (item = photo) => <PhotoImage photo={item} contentFit="contain" renderFailure={failure} />;

  test('shows a spinner until loaded, and never caches to disk', async () => {
    await render(image());
    expect(screen.getByLabelText('Loading photo')).toBeTruthy();
    expect(screen.getByTestId('image').props.cachePolicy).toBe('memory');
    await fireEvent(screen.getByTestId('image'), 'load');
    expect(screen.queryByLabelText('Loading photo')).toBeNull();
  });

  test('gives up after 15 seconds without progress', async () => {
    jest.useFakeTimers();
    await render(image());
    await act(async () => jest.advanceTimersByTime(14_000));
    await fireEvent(screen.getByTestId('image'), 'progress', { loaded: 1, total: 2 });
    await act(async () => jest.advanceTimersByTime(14_000));
    expect(screen.queryByText('Failed')).toBeNull();
    await act(async () => jest.advanceTimersByTime(1_000));
    expect(screen.getByText('Failed')).toBeTruthy();
    jest.useRealTimers();
  });

  test('starts fresh for a different photo', async () => {
    await render(image());
    await fireEvent(screen.getByTestId('image'), 'error');
    await screen.rerender(image({ ...photo, id: 'ph://b' }));
    expect(screen.getByTestId('image').props.source.uri).toBe('ph://b');
  });
});
