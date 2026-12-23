import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { resetStorage } from '@/testing/mockReviewService';
import type { Photo } from '@/types/photo';
import type { SavedDecision } from '@/types/review';

import { ReviewProvider, useReview } from '../ReviewProvider';

const TOTAL = 20_000;
const REVIEWED = 18_000;
const idOf = (index: number) => `ph://${index}`;

let reads = 0;
const mockPhotos = Array.from({ length: TOTAL }, (_, index) => ({
  get id() {
    reads++;
    return idOf(index);
  },
  width: 1,
  height: 1,
  createdAt: index,
})) satisfies Photo[];
const mockState = { status: 'ready', access: 'all', photos: mockPhotos };

jest.mock('../PhotoLibraryProvider', () => ({ usePhotoLibrary: () => ({ state: mockState }) }));
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));

const service = jest.requireMock('@/services/reviewService');

test('a swipe in a large library goes through the photos at most twice, and renders once', async () => {
  resetStorage();
  const decisions = new Map<string, SavedDecision>();
  for (let index = 0; index < REVIEWED; index++) decisions.set(idOf(index), { decision: 'keep', round: 1 });
  service.loadReview.mockReturnValueOnce({ decisions, round: 1, roundDeleted: 0 });

  let renders = 0;
  const { result } = await renderHook(
    () => {
      renders++;
      return useReview();
    },
    { wrapper: ({ children }: { children: ReactNode }) => <ReviewProvider>{children}</ReviewProvider> }
  );
  expect(result.current.reviewed).toBe(REVIEWED);

  // The second swipe matters too: by then there is something to undo.
  for (const index of [REVIEWED, REVIEWED + 1]) {
    reads = 0;
    renders = 0;
    await act(async () => void result.current.decide(idOf(index), 'delete'));
    const [readsUsed, rendersUsed] = [reads, renders];
    expect(result.current.current?.id).toBe(idOf(index + 1));
    expect(result.current.next?.id).toBe(idOf(index + 2));
    expect(result.current.canUndo).toBe(true);
    // A little room for reading the photos on screen.
    expect(readsUsed).toBeLessThanOrEqual(2 * TOTAL + 10);
    expect(rendersUsed).toBe(1);
  }
});
