// Native modules that every screen loads. Tests read and change these stand-ins directly.
jest.mock('expo-sqlite/kv-store', () => {
  const values = new Map();
  const Storage = {
    values,
    getItemSync: jest.fn((key) => values.get(key) ?? null),
    setItemSync: jest.fn((key, value) => void values.set(key, value)),
  };
  return { __esModule: true, default: Storage };
});
jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
  impactAsync: jest.fn(async () => {}),
  selectionAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
}));
// Loading a font takes a moment, and tests don't look at one.
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: jest.fn(() => [true, null]) }));
