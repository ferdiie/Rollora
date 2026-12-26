import { Appearance, Linking } from 'react-native';

import type { AppearanceSetting } from '@/types/settings';

/** Opens Rollora's page in iPhone Settings. */
export function openSettings(): void {
  void Linking.openSettings();
}

/** Opens a web page in the browser. A phone without one simply stays in the app. */
export function openLink(url: string): void {
  Linking.openURL(url).catch(() => {});
}

/** Makes iOS's own parts, such as alerts, match the app. */
export function applyAppearance(appearance: AppearanceSetting): void {
  Appearance.setColorScheme(appearance === 'system' ? 'auto' : appearance);
}
