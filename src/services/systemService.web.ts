import type { AppearanceSetting } from '@/types/settings';

import { showDemoNote } from './demoNote';

export function openSettings(): void {
  showDemoNote('This opens Settings in the iPhone app.');
}

export function openLink(url: string): void {
  window.open(url, '_blank', 'noopener');
}

/** Makes the browser's own parts, such as scroll bars, match the app. */
export function applyAppearance(appearance: AppearanceSetting): void {
  document.documentElement.style.colorScheme = appearance === 'system' ? 'light dark' : appearance;
}
