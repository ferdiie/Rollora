import type { Decision, SavedDecision, SavedReview } from '@/types/review';

import { samplePhotos } from './samplePhotos';

/** Stands in for reviewService. What it holds survives a rebuilt app, like real storage. */
let decisions = new Map<string, SavedDecision>();
let round = 1;
let roundDeleted = 0;
let failing = false;

function write(change: () => void) {
  if (failing) throw new Error('disk full');
  change();
}

export const loadReview = jest.fn((): SavedReview => ({ decisions: new Map(decisions), round, roundDeleted }));
export const saveDecision = (id: string, saved: SavedDecision) => write(() => decisions.set(id, saved));
export const removeDecision = (id: string) => write(() => decisions.delete(id));
export const saveRound = (next: number) =>
  write(() => {
    round = next;
    roundDeleted = 0;
  });
export const saveDeletion = (ids: string[], total: number) =>
  write(() => {
    ids.forEach((id) => decisions.delete(id));
    roundDeleted = total;
  });
export const clearReview = () => write(() => resetStorage());

/** Starts a test with these decisions for the first sample photos, in order. */
export function resetStorage(...initial: Decision[]) {
  decisions = new Map(
    initial.map((decision, index) => [samplePhotos[index].id, { decision, round: 1 }] as const)
  );
  round = 1;
  roundDeleted = 0;
  failing = false;
}

export function failSaves(fail: boolean) {
  failing = fail;
}
