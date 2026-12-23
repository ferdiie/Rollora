import { samplePhotos } from '@/testing/samplePhotos';
import type { Decision } from '@/types/review';

import {
  currentPhoto,
  decided,
  nextPhoto,
  type ReviewState,
  restarted,
  roundFinished,
  summarize,
  undone,
  undoTarget,
  unmarked,
} from '../reviewReducer';

const [a, b, c, d] = samplePhotos;
const empty: ReviewState = { decisions: new Map(), round: 1, history: [], heldId: null };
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
    expect(undoTarget(state, [a, b, c])).toBe(photo.id);
    state = undone(state, photo.id);
    expect(currentPhoto(state, [a, b, c])).toBe(photo);
  }
  expect(undoTarget(state, [a, b, c])).toBeNull();
  expect(state.decisions.size).toBe(0);
});

test('an older photo appearing after Undo waits its turn', () => {
  const state = undone(choose([b.id, 'keep']), b.id);
  expect(currentPhoto(state, [a, b, c])).toBe(b);
  expect(nextPhoto(state, [a, b, c])).toBe(a);
  expect(currentPhoto(decided(state, b.id, 'keep'), [a, b, c])).toBe(a);
});

test('Undo skips a photo that is gone and keeps its saved decision', () => {
  const state = choose([a.id, 'keep'], [b.id, 'delete']);
  expect(undoTarget(state, [a, c])).toBe(a.id);
  const after = undone(state, a.id);
  expect(after.decisions.get(b.id)?.decision).toBe('delete');
  expect(after.history).toEqual([]);
});

test('counts only accessible photos, and remembers the rest', () => {
  const state = choose([a.id, 'keep'], [b.id, 'delete'], [c.id, 'delete']);
  expect(summarize(state, [a, b, c, d])).toEqual({ reviewed: 3, kept: 1, marked: [b, c], roundKept: 1 });
  expect(summarize(state, [a, c, d])).toEqual({ reviewed: 2, kept: 1, marked: [c], roundKept: 1 });
});

test('removing from the queue keeps the photo and is not an Undo step', () => {
  const state = unmarked(choose([a.id, 'delete'], [b.id, 'keep']), a.id);
  expect(summarize(state, [a, b])).toMatchObject({ kept: 2, marked: [] });
  expect(undoTarget(state, [a, b])).toBe(b.id);
  expect(unmarked(state, 'ph://unknown')).toBe(state);
});

test('a new round counts kept photos from zero without forgetting them', () => {
  const state = decided(roundFinished(choose([a.id, 'keep'])), b.id, 'keep');
  expect(summarize(state, [a, b])).toMatchObject({ kept: 2, roundKept: 1 });
});

test('starting over forgets everything', () => {
  expect(restarted()).toEqual(empty);
});
