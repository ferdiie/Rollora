import { samplePhotos } from '@/testing/samplePhotos';
import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';

import {
  decided,
  deletionRecorded,
  deriveReview,
  type ReviewState,
  restarted,
  roundFinished,
  undone,
  undoTarget,
  unmarked,
} from '../reviewReducer';

const [a, b, c, d] = samplePhotos;
const empty: ReviewState = { decisions: new Map(), round: 1, roundDeleted: 0, history: [], heldId: null };
const currentPhoto = (state: ReviewState, photos: Photo[]) => deriveReview(state, photos).current;
const nextPhoto = (state: ReviewState, photos: Photo[]) => deriveReview(state, photos).next;
const summarize = (state: ReviewState, photos: Photo[]) => {
  const { reviewed, kept, marked, roundKept, hasPending } = deriveReview(state, photos);
  return { reviewed, kept, marked, roundKept, hasPending };
};
const undoLast = (state: ReviewState, photos: Photo[]) => undone(state, undoTarget(state, photos)!);
const choose = (...choices: [string, Decision][]) =>
  choices.reduce((state, [id, decision]) => decided(state, id, decision), empty);

test('reviews the oldest pending photo first, skipping decided ones', () => {
  expect(currentPhoto(empty, [a, b, c])).toBe(a);
  expect(nextPhoto(empty, [a, b, c])).toBe(b);
  const state = choose([a.id, 'keep'], [b.id, 'delete']);
  expect(currentPhoto(state, [a, b, c])).toBe(c);
  expect(nextPhoto(state, [a, b, c])).toBeNull();
  expect(currentPhoto(choose([a.id, 'keep']), [a])).toBeNull();
});

test('three Undos restore three photos in reverse order', () => {
  let state = choose([a.id, 'keep'], [b.id, 'delete'], [c.id, 'keep']);
  for (const photo of [c, b, a]) {
    expect(undoTarget(state, [a, b, c])?.photoId).toBe(photo.id);
    state = undoLast(state, [a, b, c]);
    expect(currentPhoto(state, [a, b, c])).toBe(photo);
  }
  expect(undoTarget(state, [a, b, c])).toBeNull();
  expect(state.decisions.size).toBe(0);
});

test('an older photo appearing after Undo waits its turn', () => {
  const state = undoLast(choose([b.id, 'keep']), [b]);
  expect(currentPhoto(state, [a, b, c])).toBe(b);
  expect(nextPhoto(state, [a, b, c])).toBe(a);
  expect(currentPhoto(decided(state, b.id, 'keep'), [a, b, c])).toBe(a);
});

test('Undo skips a photo that is gone and keeps its saved decision', () => {
  const state = choose([a.id, 'keep'], [b.id, 'delete']);
  expect(undoTarget(state, [a, c])?.photoId).toBe(a.id);
  const after = undoLast(state, [a, c]);
  expect(after.decisions.get(b.id)?.decision).toBe('delete');
  expect(after.history).toEqual([]);
});

test('counts only accessible photos, and remembers the rest', () => {
  const state = choose([a.id, 'keep'], [b.id, 'delete'], [c.id, 'delete']);
  expect(summarize(state, [a, b, c, d])).toEqual({ reviewed: 3, kept: 1, marked: [b, c], roundKept: 1, hasPending: true });
  expect(summarize(state, [a, c, d])).toEqual({ reviewed: 2, kept: 1, marked: [c], roundKept: 1, hasPending: true });
});

test('removing from the queue keeps the photo and is not an Undo step', () => {
  const state = unmarked(choose([a.id, 'delete'], [b.id, 'keep']), a.id);
  expect(summarize(state, [a, b])).toMatchObject({ kept: 2, marked: [] });
  expect(undoTarget(state, [a, b])?.photoId).toBe(b.id);
  expect(unmarked(state, 'ph://unknown')).toBe(state);
});

test('a new round counts kept photos from zero without forgetting them', () => {
  const state = decided(roundFinished(choose([a.id, 'keep'])), b.id, 'keep');
  expect(summarize(state, [a, b])).toMatchObject({ kept: 2, roundKept: 1 });
});

test('starting over forgets everything', () => {
  expect(restarted()).toEqual(empty);
});

test('recording a deletion forgets the photos, counts them and ends Undo', () => {
  let state = choose([a.id, 'delete'], [b.id, 'keep'], [c.id, 'delete']);
  state = deletionRecorded(state, [a.id]);
  expect(state.roundDeleted).toBe(1);
  expect(state.history).toEqual([]);
  expect(summarize(state, [b, c])).toMatchObject({ kept: 1, marked: [c], hasPending: false });
  state = deletionRecorded(state, [c.id]);
  expect(state.roundDeleted).toBe(2);
  expect(roundFinished(state).roundDeleted).toBe(0);
  // Restored from Recently Deleted: not reviewed, and certainly not marked.
  expect(currentPhoto(state, [a, b])).toBe(a);
});

test('a photo deleted just before the app closed is not counted or shown', () => {
  const state = choose([a.id, 'delete'], [b.id, 'delete']);
  expect(summarize(state, [b])).toMatchObject({ reviewed: 1, marked: [b] });
});

test('Undo is offered only while a decided photo is still there', () => {
  const state = choose([a.id, 'keep'], [b.id, 'delete']);
  expect(deriveReview(empty, [a, b]).canUndo).toBe(false);
  expect(deriveReview(state, [a, b]).canUndo).toBe(true);
  expect(deriveReview(state, [a, c]).canUndo).toBe(true);
  expect(deriveReview(state, [c]).canUndo).toBe(false);
});
