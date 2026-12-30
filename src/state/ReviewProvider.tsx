import { createContext, type ReactNode, use, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import * as reviewService from '@/services/reviewService';
import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';

import { usePhotoLibrary } from './PhotoLibraryProvider';
import { restarted } from './reviewReducer';
import { createReviewStore } from './reviewStore';
import { reportSaveError } from './saveErrors';

interface Review {
  /** `error` means saved progress could not be read, so nothing may be decided. */
  status: 'ready' | 'error';
  retry: () => void;
  current: Photo | null;
  next: Photo | null;
  /** Accessible photos with a decision. */
  reviewed: number;
  kept: number;
  /** Accessible photos marked for deletion, oldest first. */
  marked: Photo[];
  /** Kept in the current round, for the summary. */
  roundKept: number;
  /** Deleted in the current round. */
  roundDeleted: number;
  /** Whether accessible photos are still waiting for review. */
  hasPending: boolean;
  canUndo: boolean;
  /** Returns false if nothing was recorded. */
  decide: (photoId: string, decision: Decision) => boolean;
  /** Decides any photo, or takes its decision back with null. Returns false if nothing changed. */
  choose: (photoId: string, decision: Decision | null) => boolean;
  decisionOf: (photoId: string) => Decision | null;
  /** Returns false if nothing was undone. */
  undo: () => boolean;
  /** Takes a photo out of the deletion queue by keeping it. Returns false if it was not saved. */
  unmark: (photoId: string) => boolean;
  /** The given photos that are marked right now, even if this screen has not updated yet. */
  stillMarked: (photoIds: string[]) => string[];
  /** Call only for photos confirmed gone from the library. */
  recordDeletion: (photoIds: string[]) => void;
  finishRound: () => void;
  startOver: () => void;
}

const ReviewContext = createContext<Review | null>(null);

const NO_PHOTOS: Photo[] = [];
const NO_REVIEW = restarted();

export function ReviewProvider({ children }: { children: ReactNode }) {
  const { state } = usePhotoLibrary();
  const photos = state.status === 'ready' ? state.photos : NO_PHOTOS;
  const [store] = useState(() => createReviewStore(reviewService, reportSaveError));
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);

  const review = useMemo<Review>(() => {
    const saved = snapshot.status === 'ready' ? snapshot.review : NO_REVIEW;
    return {
      status: snapshot.status,
      retry: store.retry,
      ...store.derive(saved, photos),
      roundDeleted: saved.roundDeleted,
      decide: (photoId, decision) => store.decide(photos, photoId, decision),
      choose: (photoId, decision) => store.choose(photos, photoId, decision),
      decisionOf: (photoId) => saved.decisions.get(photoId)?.decision ?? null,
      undo: () => store.undo(photos),
      unmark: store.unmark,
      stillMarked: store.stillMarked,
      recordDeletion: store.recordDeletion,
      finishRound: store.finishRound,
      startOver: store.startOver,
    };
  }, [snapshot, photos, store]);

  const currentId = review.current?.id;
  useEffect(() => {
    if (currentId) store.hold(currentId);
  }, [store, currentId]);

  return <ReviewContext value={review}>{children}</ReviewContext>;
}

export function useReview(): Review {
  const review = use(ReviewContext);
  if (!review) throw new Error('useReview must be used inside ReviewProvider');
  return review;
}
