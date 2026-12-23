import { useSyncExternalStore } from 'react';

import { getSettings, subscribe, updateSettings } from '@/state/settingsStore';

export function useSettings() {
  const settings = useSyncExternalStore(subscribe, getSettings);
  return { settings, update: updateSettings };
}
