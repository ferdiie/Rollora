import { createContext, type ReactNode, use } from 'react';

import { samplePhotos } from '@/data/samplePhotos';
import type { LibraryState } from '@/types/library';

export interface PhotoLibrary {
  state: LibraryState;
  /** Shows the iOS permission prompt. */
  requestAccess: () => Promise<void>;
  /** Lets someone with limited access choose different photos. */
  changeSelection: () => Promise<void>;
  reload: () => Promise<void>;
}

const nothingToDo = async () => {};

/** Sample data until Phase 4 connects the real library behind the same interface. */
const sampleLibrary: PhotoLibrary = {
  state: { status: 'ready', access: 'all', photos: samplePhotos },
  requestAccess: nothingToDo,
  changeSelection: nothingToDo,
  reload: nothingToDo,
};

const PhotoLibraryContext = createContext<PhotoLibrary | null>(null);

export function PhotoLibraryProvider({ children }: { children: ReactNode }) {
  return <PhotoLibraryContext value={sampleLibrary}>{children}</PhotoLibraryContext>;
}

export function usePhotoLibrary(): PhotoLibrary {
  const library = use(PhotoLibraryContext);
  if (!library) throw new Error('usePhotoLibrary must be used inside PhotoLibraryProvider');
  return library;
}
