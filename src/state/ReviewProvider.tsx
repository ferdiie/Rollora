import { createContext, type ReactNode, use, useMemo, useState } from 'react';

import { samplePhotos } from '@/data/samplePhotos';
import type { Photo } from '@/types/photo';

interface Review {
  /** Position in the photo list. Equal to the list length when finished. */
  index: number;
  /** Move to the next photo. Phase 5 replaces this with recorded decisions. */
  advance: () => void;
  restart: () => void;
  marked: Photo[];
  unmark: (id: string) => void;
}

const ReviewContext = createContext<Review | null>(null);

export function ReviewProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [marked, setMarked] = useState(() => samplePhotos.slice(0, 3));

  const value = useMemo<Review>(
    () => ({
      index,
      advance: () => setIndex((current) => Math.min(current + 1, samplePhotos.length)),
      restart: () => setIndex(0),
      marked,
      unmark: (id) => setMarked((photos) => photos.filter((photo) => photo.id !== id)),
    }),
    [index, marked]
  );

  return <ReviewContext value={value}>{children}</ReviewContext>;
}

export function useReview(): Review {
  const review = use(ReviewContext);
  if (!review) throw new Error('useReview must be used inside ReviewProvider');
  return review;
}
