import type { Settings } from '@/types/settings';

/** Keeps the demo website's settings until the page closes. */
let current: Settings = { appearance: 'system', haptics: true };

export function loadSettings(): Settings {
  return current;
}

export function saveSettings(settings: Settings): void {
  current = settings;
}
