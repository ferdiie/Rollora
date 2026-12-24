import type { SavedDecision, SavedReview } from '@/types/review';

/** Keeps the demo website's review progress until the page closes. */

const EMPTY: SavedReview = { decisions: new Map(), round: 1, roundDeleted: 0 };

let review = EMPTY;

function without(photoIds: string[]) {
  return new Map([...review.decisions].filter(([id]) => !photoIds.includes(id)));
}

export function loadReview(): SavedReview {
  return review;
}

export function saveDecision(photoId: string, decision: SavedDecision): void {
  review = { ...review, decisions: new Map([...review.decisions, [photoId, decision]]) };
}

export function removeDecision(photoId: string): void {
  review = { ...review, decisions: without([photoId]) };
}

export function saveRound(round: number): void {
  review = { ...review, round, roundDeleted: 0 };
}

export function saveDeletion(photoIds: string[], roundDeleted: number): void {
  review = { ...review, decisions: without(photoIds), roundDeleted };
}

export function clearReview(): void {
  review = EMPTY;
}
