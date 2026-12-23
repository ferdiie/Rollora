import * as photoService from '@/services/photoService';
import type { LibraryState } from '@/types/library';

type Update = (next: (previous: LibraryState) => LibraryState) => void;

/** Keeps the library state current. It never runs two reads at the same time. */
export function createLibrarySync(update: Update) {
  let stopped = true;
  let stale = false;
  let running: Promise<void> | null = null;
  let stopListening: (() => void) | null = null;

  function setListening(listening: boolean) {
    if (listening) {
      stopListening ??= photoService.onLibraryChange(refresh);
    } else {
      stopListening?.();
      stopListening = null;
    }
  }

  async function readOnce() {
    try {
      const access = await photoService.getAccess();
      if (stopped) return;
      if (access === 'undetermined' || access === 'denied') {
        setListening(false);
        update(() => ({ status: access === 'denied' ? 'denied' : 'needs-permission' }));
        return;
      }
      setListening(true);
      update((previous) => (previous.status === 'ready' ? previous : { status: 'loading' }));
      const photos = await photoService.loadPhotos();
      if (!stopped) update(() => ({ status: 'ready', access, photos }));
    } catch {
      // Keep showing photos that already loaded. The next change or return to the app reads again.
      if (!stopped) update((previous) => (previous.status === 'ready' ? previous : { status: 'error' }));
    }
  }

  async function readUntilCurrent() {
    do {
      stale = false;
      await readOnce();
    } while (stale && !stopped);
    running = null;
  }

  /** Reads the library, or marks the read in progress as out of date so it runs once more. */
  function refresh(): Promise<void> {
    if (stopped) return Promise.resolve();
    stale = true;
    running ??= readUntilCurrent();
    return running;
  }

  function start() {
    stopped = false;
    return refresh();
  }

  function stop() {
    stopped = true;
    setListening(false);
  }

  return { start, stop, refresh };
}
