import type * as reviewService from '@/services/reviewService';
import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';

import {
  cleared,
  decided,
  deletionRecorded,
  deriveReview,
  restarted,
  type ReviewState,
  roundFinished,
  undone,
  undoTarget,
  unmarked,
} from './reviewReducer';

type OnSaveError = (what: 'swipe' | 'change') => void;

export type ReviewSnapshot = { status: 'ready'; review: ReviewState } | { status: 'error' };

type DerivedReview = ReturnType<typeof deriveReview>;

/**
 * Holds the review outside React, so a second tap always sees the result of the first.
 * Every change is saved before it takes effect. If saving fails, nothing changes.
 */
export function createReviewStore(service: typeof reviewService, onSaveError: OnSaveError) {
  const listeners = new Set<() => void>();
  let snapshot = load();
  let latest: { review: ReviewState; photos: Photo[]; result: DerivedReview } | null = null;

  function load(): ReviewSnapshot {
    try {
      return { status: 'ready', review: { ...restarted(), ...service.loadReview() } };
    } catch {
      return { status: 'error' };
    }
  }

  /** Remembers the latest result, so a swipe and the render after it share the work. */
  function derive(review: ReviewState, photos: Photo[]): DerivedReview {
    if (latest?.review !== review || latest.photos !== photos) {
      latest = { review, photos, result: deriveReview(review, photos) };
    }
    return latest.result;
  }

  function set(next: ReviewSnapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  function commit(review: ReviewState, save: () => void, what: 'swipe' | 'change' = 'change'): boolean {
    try {
      save();
    } catch {
      onSaveError(what);
      return false;
    }
    set({ status: 'ready', review });
    return true;
  }

  return {
    getSnapshot: () => snapshot,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    derive,

    retry: () => set(load()),

    /** Keeps the photo on screen current, even if an older one appears in the library. */
    hold(photoId: string) {
      if (snapshot.status !== 'ready' || snapshot.review.heldId === photoId) return;
      set({ status: 'ready', review: { ...snapshot.review, heldId: photoId } });
    },

    /** Returns false if nothing was recorded. */
    decide(photos: Photo[], photoId: string, decision: Decision): boolean {
      if (snapshot.status !== 'ready') return false;
      const { review } = snapshot;
      const { current, next } = derive(review, photos);
      if (current?.id !== photoId) return false;
      return commit(
        decided(review, photoId, decision, next?.id),
        () => service.saveDecision(photoId, { decision, round: review.round }),
        'swipe'
      );
    },

    /** Decides any photo, or takes its decision back with null. Returns false if nothing changed. */
    choose(photos: Photo[], photoId: string, decision: Decision | null): boolean {
      if (snapshot.status !== 'ready') return false;
      const { review } = snapshot;
      if ((review.decisions.get(photoId)?.decision ?? null) === decision) return false;
      if (!photos.some(({ id }) => id === photoId)) return false;
      if (!decision) return commit(cleared(review, photoId), () => service.removeDecision(photoId));
      const { current, next } = derive(review, photos);
      const heldId = current?.id === photoId ? next?.id : current?.id;
      return commit(decided(review, photoId, decision, heldId), () =>
        service.saveDecision(photoId, { decision, round: review.round })
      );
    },

    /** Returns false if nothing was undone. */
    undo(photos: Photo[]): boolean {
      if (snapshot.status !== 'ready') return false;
      const step = undoTarget(snapshot.review, photos);
      if (!step) return false;
      const { photoId, previous } = step;
      return commit(undone(snapshot.review, step), () =>
        previous ? service.saveDecision(photoId, previous) : service.removeDecision(photoId)
      );
    },

    unmark(photoId: string): boolean {
      if (snapshot.status !== 'ready') return false;
      const { review } = snapshot;
      const next = unmarked(review, photoId);
      if (next === review) return false;
      return commit(next, () => service.saveDecision(photoId, { decision: 'keep', round: review.round }));
    },

    /** The given photos that are marked for deletion right now. */
    stillMarked(photoIds: string[]): string[] {
      if (snapshot.status !== 'ready') return [];
      const { decisions } = snapshot.review;
      return photoIds.filter((id) => decisions.get(id)?.decision === 'delete');
    },

    /** The photos are already gone, so this takes effect even if saving it fails. */
    recordDeletion(photoIds: string[]) {
      if (snapshot.status !== 'ready') return;
      const review = deletionRecorded(snapshot.review, photoIds);
      try {
        service.saveDeletion(photoIds, review.roundDeleted);
      } catch {
        // Leftover decisions are harmless: photos that no longer exist are never shown or counted.
      }
      set({ status: 'ready', review });
    },

    finishRound() {
      if (snapshot.status !== 'ready') return;
      const next = roundFinished(snapshot.review);
      commit(next, () => service.saveRound(next.round));
    },

    startOver() {
      if (snapshot.status === 'ready') commit(restarted(), service.clearReview);
    },
  };
}
