import type * as reviewService from '@/services/reviewService';
import { samplePhotos } from '@/testing/samplePhotos';
import type { SavedDecision } from '@/types/review';

import { createReviewStore } from '../reviewStore';

const [a, b] = samplePhotos;
const photos = [a, b];

function fakeService() {
  const decisions = new Map<string, SavedDecision>();
  let round = 1;
  let roundDeleted = 0;
  return {
    loadReview: jest.fn(() => ({ decisions: new Map(decisions), round, roundDeleted })),
    saveDecision: jest.fn((id: string, saved: SavedDecision) => void decisions.set(id, saved)),
    removeDecision: jest.fn((id: string) => void decisions.delete(id)),
    saveRound: jest.fn((next: number) => void (round = next)),
    saveDeletion: jest.fn((ids: string[], total: number) => {
      ids.forEach((id) => decisions.delete(id));
      roundDeleted = total;
    }),
    clearReview: jest.fn(() => {
      decisions.clear();
      round = 1;
    }),
  } satisfies typeof reviewService;
}

const full = () => {
  throw new Error('disk full');
};
const onSaveError = jest.fn();
beforeEach(() => onSaveError.mockClear());

test('two decisions for one photo save once', () => {
  const service = fakeService();
  const store = createReviewStore(service, onSaveError);
  expect(store.decide(photos, a.id, 'delete')).toBe(true);
  expect(store.decide(photos, a.id, 'keep')).toBe(false);
  expect(service.saveDecision.mock.calls).toEqual([[a.id, { decision: 'delete', round: 1 }]]);
});

test('only the current photo can be decided', () => {
  const service = fakeService();
  const store = createReviewStore(service, onSaveError);
  expect(store.decide(photos, b.id, 'keep')).toBe(false);
  expect(service.saveDecision).not.toHaveBeenCalled();
});

test('a failed save changes nothing and says so', () => {
  const service = fakeService();
  const store = createReviewStore(service, onSaveError);
  store.decide(photos, a.id, 'delete');
  const before = store.getSnapshot();
  service.saveDecision.mockImplementation(full);
  service.removeDecision.mockImplementation(full);
  service.saveRound.mockImplementation(full);
  service.clearReview.mockImplementation(full);

  expect(store.decide(photos, b.id, 'keep')).toBe(false);
  store.undo(photos);
  store.unmark(a.id);
  store.finishRound();
  store.startOver();
  expect(onSaveError.mock.calls.flat()).toEqual(['swipe', 'change', 'change', 'change', 'change']);
  expect(store.getSnapshot()).toBe(before);
});

test('unreadable decisions are an error, never an empty start', () => {
  const service = fakeService();
  service.loadReview.mockImplementationOnce(full);
  const store = createReviewStore(service, onSaveError);
  expect(store.getSnapshot()).toEqual({ status: 'error' });
  expect(store.decide(photos, a.id, 'keep')).toBe(false);
  store.startOver();
  expect(service.saveDecision).not.toHaveBeenCalled();
  expect(service.clearReview).not.toHaveBeenCalled();

  const listener = jest.fn();
  store.subscribe(listener);
  store.retry();
  expect(listener).toHaveBeenCalledTimes(1);
  expect(store.getSnapshot().status).toBe('ready');
});

test('a relaunch keeps decisions but not Undo', () => {
  const service = fakeService();
  createReviewStore(service, onSaveError).decide(photos, a.id, 'delete');
  const store = createReviewStore(service, onSaveError);
  expect(store.getSnapshot()).toMatchObject({
    status: 'ready',
    review: { decisions: new Map([[a.id, { decision: 'delete', round: 1 }]]), history: [] },
  });
  store.undo(photos);
  expect(service.removeDecision).not.toHaveBeenCalled();
});

test('undo, unmark, rounds and starting over are all saved', () => {
  const service = fakeService();
  const store = createReviewStore(service, onSaveError);
  store.decide(photos, a.id, 'delete');
  store.finishRound();
  store.unmark(a.id);
  expect(service.loadReview()).toEqual({
    decisions: new Map([[a.id, { decision: 'keep', round: 2 }]]),
    round: 2,
    roundDeleted: 0,
  });
  store.undo(photos);
  expect(service.loadReview().decisions.size).toBe(0);
  store.decide(photos, a.id, 'keep');
  store.startOver();
  expect(service.loadReview()).toEqual({ decisions: new Map(), round: 1, roundDeleted: 0 });
});

test('the photo on screen stays put when an older one appears', () => {
  const store = createReviewStore(fakeService(), onSaveError);
  store.hold(b.id);
  expect(store.decide(photos, a.id, 'delete')).toBe(false);
  expect(store.decide(photos, b.id, 'keep')).toBe(true);
  expect(store.decide(photos, a.id, 'keep')).toBe(true);
});

test('a deletion is recorded even if saving fails, because the photos are gone', () => {
  const service = fakeService();
  const store = createReviewStore(service, onSaveError);
  store.decide(photos, a.id, 'delete');
  service.saveDeletion.mockImplementation(full);
  store.recordDeletion([a.id]);
  expect(store.getSnapshot()).toMatchObject({ review: { decisions: new Map(), roundDeleted: 1 } });
  expect(onSaveError).not.toHaveBeenCalled();
});

test('stillMarked always reflects the latest choices', () => {
  const store = createReviewStore(fakeService(), onSaveError);
  store.decide(photos, a.id, 'delete');
  store.decide(photos, b.id, 'keep');
  expect(store.stillMarked([a.id, b.id, 'ph://other'])).toEqual([a.id]);
  store.unmark(a.id);
  expect(store.stillMarked([a.id])).toEqual([]);
});

test('the next photo stays put when an older one appears right after a decision', () => {
  const store = createReviewStore(fakeService(), onSaveError);
  const [older, first, second] = samplePhotos;
  store.decide([first, second], first.id, 'keep');
  expect(store.decide([older, first, second], older.id, 'delete')).toBe(false);
  expect(store.decide([older, first, second], second.id, 'keep')).toBe(true);
});

test('a held photo that disappears gives way to the next pending one', () => {
  const store = createReviewStore(fakeService(), onSaveError);
  const [first, second, third] = samplePhotos;
  store.decide([first, second, third], first.id, 'keep');
  expect(store.decide([first, third], third.id, 'keep')).toBe(true);
});

describe('choosing in Compare', () => {
  const [first, second, third] = samplePhotos;
  const three = [first, second, third];
  const open = () => {
    const service = fakeService();
    const store = createReviewStore(service, onSaveError);
    const derived = () => {
      const snapshot = store.getSnapshot();
      if (snapshot.status !== 'ready') throw new Error('not ready');
      return store.derive(snapshot.review, three);
    };
    const saved = (id: string) => service.loadReview().decisions.get(id)?.decision ?? null;
    return { service, store, derived, saved };
  };

  test('a later photo leaves the one on the Swipe screen alone', () => {
    const { store, derived, saved } = open();
    expect(store.choose(three, second.id, 'delete')).toBe(true);
    expect(saved(second.id)).toBe('delete');
    expect(derived()).toMatchObject({ current: first, next: third, marked: [second] });
  });

  test('the photo on the Swipe screen makes way for the next', () => {
    const { store, derived } = open();
    store.choose(three, first.id, 'keep');
    expect(derived()).toMatchObject({ current: second, next: third });
  });

  test('the same choice twice is one Undo step', () => {
    const { service, store } = open();
    expect(store.choose(three, second.id, 'keep')).toBe(true);
    expect(store.choose(three, second.id, 'keep')).toBe(false);
    expect(service.saveDecision).toHaveBeenCalledTimes(1);
    expect(store.undo(three)).toBe(true);
    expect(store.undo(three)).toBe(false);
  });

  test('clearing puts the photo back in line, in order', () => {
    const { store, derived, saved } = open();
    store.choose(three, first.id, 'keep');
    store.hold(second.id);
    expect(store.choose(three, first.id, null)).toBe(true);
    expect(saved(first.id)).toBeNull();
    expect(derived()).toMatchObject({ current: first, next: second, reviewed: 0 });
    expect(store.choose(three, first.id, null)).toBe(false);
  });

  test('Undo brings back the choice before it, on screen and saved', () => {
    const { store, derived, saved } = open();
    store.decide(three, first.id, 'keep');
    store.choose(three, first.id, 'delete');
    store.choose(three, first.id, null);
    store.undo(three);
    expect(saved(first.id)).toBe('delete');
    store.undo(three);
    expect(saved(first.id)).toBe('keep');
    expect(derived()).toMatchObject({ current: second, kept: 1, marked: [] });
    store.undo(three);
    expect(saved(first.id)).toBeNull();
    expect(derived().current).toBe(first);
  });

  test('a failed save changes nothing', () => {
    const { service, store } = open();
    const before = store.getSnapshot();
    service.saveDecision.mockImplementation(full);
    expect(store.choose(three, second.id, 'delete')).toBe(false);
    expect(store.getSnapshot()).toBe(before);
    expect(onSaveError).toHaveBeenCalledWith('change');
  });

  test('a photo that is gone from the library is refused', () => {
    const { service, store } = open();
    expect(store.choose([first, third], second.id, 'delete')).toBe(false);
    expect(service.saveDecision).not.toHaveBeenCalled();
  });
});
