import { createContext, type ReactNode, use, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import * as photoService from '@/services/photoService';
import type { LibraryState } from '@/types/library';

import { createLibrarySync } from './librarySync';

export interface PhotoLibrary {
  state: LibraryState;
  /** Shows the iOS permission prompt. */
  requestAccess: () => Promise<void>;
  /** Lets someone with limited access choose different photos. */
  changeSelection: () => Promise<void>;
  reload: () => Promise<void>;
}

const PhotoLibraryContext = createContext<PhotoLibrary | null>(null);

export function PhotoLibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LibraryState>({ status: 'loading' });
  const [sync] = useState(() => createLibrarySync(setState));

  useEffect(() => {
    sync.start();
    // Access can change in iPhone Settings while the app is in the background.
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') sync.refresh();
    });
    return () => {
      subscription.remove();
      sync.stop();
    };
  }, [sync]);

  const library = useMemo<PhotoLibrary>(() => {
    // The refresh afterwards reads the real access, so a failed prompt needs no handling of its own.
    const thenRefresh = (show: () => Promise<unknown>) => async () => {
      await show().catch(() => {});
      await sync.refresh();
    };
    return {
      state,
      reload: sync.refresh,
      requestAccess: thenRefresh(photoService.requestAccess),
      changeSelection: thenRefresh(photoService.openLimitedPicker),
    };
  }, [state, sync]);

  return <PhotoLibraryContext value={library}>{children}</PhotoLibraryContext>;
}

export function usePhotoLibrary(): PhotoLibrary {
  const library = use(PhotoLibraryContext);
  if (!library) throw new Error('usePhotoLibrary must be used inside PhotoLibraryProvider');
  return library;
}
