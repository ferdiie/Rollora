import { createContext, type ReactNode, use, useMemo, useState } from 'react';

import type { Photo } from '@/types/photo';
import { resolvePosition } from '@/utils/reviewPosition';

import { usePhotoLibrary } from './PhotoLibraryProvider';

interface Review {
  /** Position in the photo list. Equal to the list length when finished. */
  index: number;
  /** Move to the next photo. Phase 5 replaces this with recorded decisions. */
  advance: () => void;
  restart: () => void;
  marked: Photo[];
  unmark: (id: string) => void;
}

interface ReviewProviderProps {
  children: ReactNode;
  /** Nothing can be marked until Phase 5, so only tests set this. */
  initialMarked?: Photo[];
}

const ReviewContext = createContext<Review | null>(null);

const START = { id: null, index: 0 };
const NO_PHOTOS: Photo[] = [];

export function ReviewProvider({ children, initialMarked = NO_PHOTOS }: ReviewProviderProps) {
  const { state } = usePhotoLibrary();
  const [position, setPosition] = useState<{ id: string | null; index: number }>(START);
  const [marked, setMarked] = useState(initialMarked);

  // Follow the current photo when the library changes, so review never jumps.
  if (state.status === 'ready') {
    const index = resolvePosition(state.photos, position.id, position.index);
    const id = state.photos.at(index)?.id ?? null;
    if (index !== position.index || id !== position.id) setPosition({ id, index });
  }

  const value = useMemo<Review>(
    () => ({
      index: position.index,
      advance: () => setPosition(({ index }) => ({ id: null, index: index + 1 })),
      restart: () => setPosition(START),
      marked,
      unmark: (id) => setMarked((photos) => photos.filter((photo) => photo.id !== id)),
    }),
    [position, marked]
  );

  return <ReviewContext value={value}>{children}</ReviewContext>;
}

export function useReview(): Review {
  const review = use(ReviewContext);
  if (!review) throw new Error('useReview must be used inside ReviewProvider');
  return review;
}
