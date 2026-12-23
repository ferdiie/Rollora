import type { Photo } from '@/types/photo';

const DAY = 24 * 60 * 60 * 1000;
const FIRST = new Date(2024, 2, 4, 12).getTime();

/** Twelve photos for tests, with IDs shaped like the real ones. The third has no date. */
export const samplePhotos: Photo[] = Array.from({ length: 12 }, (_, index) => ({
  id: `ph://SAMPLE-${index + 1}/L0/001`,
  width: 300,
  height: 400,
  createdAt: index === 2 ? null : FIRST + index * 9 * DAY,
}));
