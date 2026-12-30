import type { Photo } from '@/types/photo';
import type { Decision, SavedDecision, SavedReview } from '@/types/review';

/** The review rules, as pure functions. A photo without a decision is pending. */

interface UndoStep {
  photoId: string;
  /** What Undo brings back. Null if the photo had no decision. */
  previous: SavedDecision | null;
}

export interface ReviewState extends SavedReview {
  /** Decisions made since the app opened, oldest first. */
  history: readonly UndoStep[];
  /** The photo on screen, or the one Undo brought back. It stays current until decided. */
  heldId: string | null;
}

export function restarted(): ReviewState {
  return { decisions: new Map(), round: 1, roundDeleted: 0, history: [], heldId: null };
}

function withDecision(state: ReviewState, photoId: string, decision: Decision) {
  const saved: SavedDecision = { decision, round: state.round };
  return new Map(state.decisions).set(photoId, saved);
}

function withStep(state: ReviewState, photoId: string): readonly UndoStep[] {
  return [...state.history, { photoId, previous: state.decisions.get(photoId) ?? null }];
}

/** `nextId` is the photo that comes on screen, which then stays current until it is decided. */
export function decided(
  state: ReviewState,
  photoId: string,
  decision: Decision,
  nextId: string | null = null
): ReviewState {
  return {
    ...state,
    decisions: withDecision(state, photoId, decision),
    history: withStep(state, photoId),
    heldId: nextId,
  };
}

/** Takes a decision back, and returns to the oldest pending photo. */
export function cleared(state: ReviewState, photoId: string): ReviewState {
  const decisions = new Map(state.decisions);
  decisions.delete(photoId);
  return { ...state, decisions, history: withStep(state, photoId), heldId: null };
}

/** The latest decided photo that can still be shown. */
export function undoTarget(state: ReviewState, photos: Photo[]): UndoStep | null {
  if (state.history.length === 0) return null;
  const accessible = new Set(photos.map(({ id }) => id));
  return state.history.findLast(({ photoId }) => accessible.has(photoId)) ?? null;
}

/** Drops newer history entries too: their photos are gone, but their decisions stay. */
export function undone(state: ReviewState, step: UndoStep): ReviewState {
  const { photoId, previous } = step;
  const decisions = new Map(state.decisions);
  if (previous) decisions.set(photoId, previous);
  else decisions.delete(photoId);
  return {
    ...state,
    decisions,
    history: state.history.slice(0, state.history.lastIndexOf(step)),
    // A photo that still has a decision doesn't need another one.
    heldId: previous ? state.heldId : photoId,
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

/**
 * Everything the screens need to know. It runs on every swipe and libraries can be huge, so it
 * goes through the photos only once.
 */
export function deriveReview(state: ReviewState, photos: Photo[]) {
  const lastDecided = state.history.at(-1)?.photoId;
  const marked: Photo[] = [];
  let kept = 0;
  let roundKept = 0;
  let canUndo = false;
  let held: Photo | null = null;
  let first: Photo | null = null;
  let second: Photo | null = null;

  for (const photo of photos) {
    const { id } = photo;
    const saved = state.decisions.get(id);
    if (id === lastDecided) canUndo = true;
    if (!saved) {
      if (id === state.heldId) held = photo;
      else if (!first) first = photo;
      else second ??= photo;
    } else if (saved.decision === 'delete') {
      marked.push(photo);
    } else {
      kept++;
      if (saved.round === state.round) roundKept++;
    }
  }

  const reviewed = kept + marked.length;
  return {
    current: held ?? first,
    next: held ? first : second,
    reviewed,
    kept,
    marked,
    roundKept,
    hasPending: reviewed < photos.length,
    // The last decided photo is almost always still there. If not, look for an earlier one.
    canUndo: canUndo || undoTarget(state, photos) !== null,
  };
}
