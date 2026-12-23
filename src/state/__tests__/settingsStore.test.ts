import type * as SaveErrors from '../saveErrors';
import type * as SettingsStore from '../settingsStore';

/** Starts the store as a fresh app launch would, with these saved settings. */
function launch(saved?: object) {
  jest.resetModules();
  const storage = jest.requireMock('expo-sqlite/kv-store').default;
  if (saved) storage.values.set('settings', JSON.stringify(saved));
  const { Appearance } = jest.requireActual('react-native');
  const setColorScheme = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
  const store: typeof SettingsStore = jest.requireActual('../settingsStore');
  const { getSaveError }: typeof SaveErrors = jest.requireActual('../saveErrors');
  return { store, storage, setColorScheme, getSaveError };
}

test.each([
  ['dark', 'dark'],
  ['light', 'light'],
  ['system', 'auto'],
])('a saved %s appearance is applied while loading', (appearance, scheme) => {
  const { store, setColorScheme } = launch({ appearance, haptics: true });
  expect(setColorScheme.mock.calls).toEqual([[scheme]]);
  expect(store.getSettings().appearance).toBe(appearance);
});

test('changes apply at once, are saved, and leave other settings alone', () => {
  const { store, storage, setColorScheme } = launch({ appearance: 'dark', haptics: false });
  const listener = jest.fn();
  store.subscribe(listener);
  store.updateSettings({ appearance: 'system' });
  expect(setColorScheme).toHaveBeenLastCalledWith('auto');
  expect(listener).toHaveBeenCalledTimes(1);
  expect(store.getSettings()).toEqual({ appearance: 'system', haptics: false });
  expect(JSON.parse(storage.values.get('settings'))).toEqual({ appearance: 'system', haptics: false });
});

test('a setting that cannot be saved still applies, and says so', () => {
  const { store, storage, getSaveError } = launch();
  storage.setItemSync.mockImplementationOnce(() => {
    throw new Error('full');
  });
  store.updateSettings({ haptics: false });
  expect(store.getSettings().haptics).toBe(false);
  expect(getSaveError()).toBe('setting');
});
