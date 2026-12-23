import { Alert, Appearance } from 'react-native';

import { loadSettings, saveSettings } from '@/services/settingsService';
import type { AppearanceSetting, Settings } from '@/types/settings';

/** Settings load and apply when the app first imports this file, before anything is drawn. */
let listeners: (() => void)[] = [];
let settings = loadSettings();
applyAppearance(settings.appearance);

/** Makes iOS's own parts, such as alerts, match the app. */
function applyAppearance(appearance: AppearanceSetting) {
  Appearance.setColorScheme(appearance === 'system' ? 'auto' : appearance);
}

export function getSettings(): Settings {
  return settings;
}

export function subscribe(listener: () => void) {
  listeners = [...listeners, listener];
  return () => {
    listeners = listeners.filter((other) => other !== listener);
  };
}

export function updateSettings(change: Partial<Settings>) {
  settings = { ...settings, ...change };
  if (change.appearance) applyAppearance(change.appearance);
  listeners.forEach((listener) => listener());
  try {
    saveSettings(settings);
  } catch {
    Alert.alert("Your setting wasn't saved", 'It will reset when you close the app.');
  }
}
