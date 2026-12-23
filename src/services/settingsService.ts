import Storage from 'expo-sqlite/kv-store';

import type { AppearanceSetting, Settings } from '@/types/settings';

const KEY = 'settings';
const APPEARANCES: unknown[] = ['system', 'light', 'dark'] satisfies AppearanceSetting[];

function isAppearance(value: unknown): value is AppearanceSetting {
  return APPEARANCES.includes(value);
}

/** Uses the default for anything missing or unreadable, so settings can never block the app. */
export function loadSettings(): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    saved = JSON.parse(Storage.getItemSync(KEY) ?? '{}') ?? {};
  } catch {
    // Fall through to the defaults.
  }
  return {
    appearance: isAppearance(saved.appearance) ? saved.appearance : 'system',
    haptics: typeof saved.haptics === 'boolean' ? saved.haptics : true,
  };
}

/** Throws if saving fails. */
export function saveSettings(settings: Settings): void {
  Storage.setItemSync(KEY, JSON.stringify(settings));
}
