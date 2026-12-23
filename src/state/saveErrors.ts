import { useSyncExternalStore } from 'react';

/** What could not be saved, so that the app can say so accurately. */
export type SaveError = 'swipe' | 'change' | 'setting';

let current: SaveError | null = null;
let listeners: (() => void)[] = [];

function set(next: SaveError | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

export const reportSaveError = (error: SaveError) => set(error);
export const dismissSaveError = () => set(null);
export const getSaveError = () => current;

function subscribe(listener: () => void) {
  listeners = [...listeners, listener];
  return () => {
    listeners = listeners.filter((other) => other !== listener);
  };
}

export function useSaveError(): SaveError | null {
  return useSyncExternalStore(subscribe, getSaveError);
}
