import Storage from 'expo-sqlite/kv-store';

import { loadSettings, saveSettings } from '../settingsService';

const getItem = jest.mocked(Storage.getItemSync);
const DEFAULTS = { appearance: 'system', haptics: true };

test.each([
  ['nothing saved', null, DEFAULTS],
  ['damaged data', '{oops', DEFAULTS],
  ['data of the wrong kind', 'null', DEFAULTS],
  ['an unknown appearance', '{"appearance":"blue","haptics":false}', { ...DEFAULTS, haptics: false }],
  ['an invalid switch', '{"appearance":"dark","haptics":"no"}', { ...DEFAULTS, appearance: 'dark' }],
])('%s falls back to the defaults', (_name, stored, expected) => {
  getItem.mockReturnValueOnce(stored);
  expect(loadSettings()).toEqual(expected);
});

test('unreadable storage falls back to the defaults', () => {
  getItem.mockImplementationOnce(() => {
    throw new Error('disk');
  });
  expect(loadSettings()).toEqual(DEFAULTS);
});

test('settings are remembered', () => {
  saveSettings({ appearance: 'dark', haptics: false });
  expect(loadSettings()).toEqual({ appearance: 'dark', haptics: false });
});
