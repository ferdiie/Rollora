import type { ReactNode } from 'react';

import type * as ReviewModule from '@/state/ReviewProvider';

import { samplePhotos } from './samplePhotos';

const actual = jest.requireActual<typeof ReviewModule>('@/state/ReviewProvider');

/** The real review state, starting with three photos already marked. */
export const ReviewProvider = ({ children }: { children: ReactNode }) => (
  <actual.ReviewProvider initialMarked={samplePhotos.slice(0, 3)}>{children}</actual.ReviewProvider>
);
export const useReview = actual.useReview;
