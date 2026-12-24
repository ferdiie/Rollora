import type { AppearanceSetting } from '@/types/settings';

import { showDemoNote } from './demoNote';

export function openSettings(): void {
  showDemoNote('This opens Settings in the iPhone app.');
}

/** Makes the browser's own parts, such as scroll bars, match the app. */
export function applyAppearance(appearance: AppearanceSetting): void {
  document.documentElement.style.colorScheme = appearance === 'system' ? 'light dark' : appearance;
}
