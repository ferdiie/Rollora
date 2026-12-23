import type { Photo } from '@/types/photo';
import type { Decision, SavedDecision, SavedReview } from '@/types/review';

/** The review rules, as pure functions. A photo without a decision is pending. */

export interface ReviewState extends SavedReview {
  /** Photos decided since the app opened, oldest first. */
  history: readonly string[];
  /** The photo on screen, or the one Undo brought back. It stays current until decided. */
  heldId: string | null;
}

export function restarted(): ReviewState {
  return { decisions: new Map(), round: 1, roundDeleted: 0, history: [], heldId: null };
}

function firstPending(state: ReviewState, photos: Photo[], exceptId?: string): Photo | null {
  return photos.find(({ id }) => id !== exceptId && !state.decisions.has(id)) ?? null;
}

export function currentPhoto(state: ReviewState, photos: Photo[]): Photo | null {
  const held = photos.find(({ id }) => id === state.heldId && !state.decisions.has(id));
  return held ?? firstPending(state, photos);
}

export function nextPhoto(state: ReviewState, photos: Photo[]): Photo | null {
  return firstPending(state, photos, currentPhoto(state, photos)?.id);
}

function withDecision(state: ReviewState, photoId: string, decision: Decision) {
  const saved: SavedDecision = { decision, round: state.round };
  return new Map(state.decisions).set(photoId, saved);
}

export function decided(state: ReviewState, photoId: string, decision: Decision): ReviewState {
  return {
    ...state,
    decisions: withDecision(state, photoId, decision),
    history: [...state.history, photoId],
    heldId: null,
  };
}

/** The latest decided photo that can still be shown. */
export function undoTarget(state: ReviewState, photos: Photo[]): string | null {
  if (state.history.length === 0) return null;
  const accessible = new Set(photos.map(({ id }) => id));
  return state.history.findLast((id) => accessible.has(id)) ?? null;
}

/** Drops newer history entries too: their photos are gone, but their decisions stay. */
export function undone(state: ReviewState, photoId: string): ReviewState {
  const decisions = new Map(state.decisions);
  decisions.delete(photoId);
  return {
    ...state,
    decisions,
    history: state.history.slice(0, state.history.lastIndexOf(photoId)),
    heldId: photoId,
  };
}

/** Takes a photo out of the deletion queue by keeping it. */
export function unmarked(state: ReviewState, photoId: string): ReviewState {
  if (state.decisions.get(photoId)?.decision !== 'delete') return state;
  return { ...state, decisions: withDecision(state, photoId, 'keep') };
}

/** Forgets photos that are gone from the library. Undo can't go back past a deletion. */
export function deletionRecorded(state: ReviewState, photoIds: string[]): ReviewState {
  const deleted = new Set(photoIds);
  return {
    ...state,
    decisions: new Map([...state.decisions].filter(([id]) => !deleted.has(id))),
    roundDeleted: state.roundDeleted + photoIds.length,
    history: [],
  };
}

export function roundFinished(state: ReviewState): ReviewState {
  return { ...state, round: state.round + 1, roundDeleted: 0 };
}

export function summarize(state: ReviewState, photos: Photo[]) {
  const marked: Photo[] = [];
  let kept = 0;
  let roundKept = 0;
  for (const photo of photos) {
    const saved = state.decisions.get(photo.id);
    if (saved?.decision === 'delete') marked.push(photo);
    if (saved?.decision === 'keep') {
      kept++;
      if (saved.round === state.round) roundKept++;
    }
  }
  const reviewed = kept + marked.length;
  return { reviewed, kept, marked, roundKept, hasPending: reviewed < photos.length };
}
