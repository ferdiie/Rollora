import { act, renderHook } from '@testing-library/react-native';
import * as ExpoHaptics from 'expo-haptics';

import { updateSettings } from '@/state/settingsStore';

import { useHaptics } from '../useHaptics';

const mocked = jest.mocked(ExpoHaptics);
const calls = () => ({
  impact: mocked.impactAsync.mock.calls.flat(),
  selection: mocked.selectionAsync.mock.calls.length,
  notification: mocked.notificationAsync.mock.calls.flat(),
});

beforeEach(() => {
  jest.clearAllMocks();
  updateSettings({ haptics: true });
});

test('each moment has its own feedback', async () => {
  const { result } = await renderHook(() => useHaptics());
  result.current.decided('keep');
  result.current.decided('delete');
  result.current.undone();
  result.current.deleted();
  expect(calls()).toEqual({ impact: ['light', 'medium'], selection: 1, notification: ['success'] });
});

test('nothing happens when turned off', async () => {
  const { result } = await renderHook(() => useHaptics());
  await act(async () => updateSettings({ haptics: false }));
  result.current.decided('keep');
  result.current.undone();
  result.current.deleted();
  expect(calls()).toEqual({ impact: [], selection: 0, notification: [] });
});

test('a phone without haptics causes no error', async () => {
  const { result } = await renderHook(() => useHaptics());
  mocked.impactAsync.mockRejectedValueOnce(new Error('no'));
  result.current.decided('keep');
  mocked.impactAsync.mockImplementationOnce(() => {
    throw new Error('missing');
  });
  expect(() => result.current.decided('keep')).not.toThrow();
  await act(async () => {});
});
