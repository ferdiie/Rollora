import type { ReactNode } from 'react';

import type { PhotoLibrary } from '@/state/PhotoLibraryProvider';

import { samplePhotos } from './samplePhotos';

const nothing = async () => {};
const library: PhotoLibrary = {
  state: { status: 'ready', access: 'all', photos: samplePhotos },
  requestAccess: nothing,
  changeSelection: nothing,
  reload: nothing,
};

/** Stands in for PhotoLibraryProvider with full access to the sample photos. */
export const PhotoLibraryProvider = ({ children }: { children: ReactNode }) => children;
export const usePhotoLibrary = () => library;
