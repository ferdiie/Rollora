import type { Photo } from '@/types/photo';

/**
 * Finds the photo being reviewed after the library changes. If that photo is gone, its old
 * position now holds the photo after it. Returns the list length when there is nothing left.
 */
export function resolvePosition(photos: Photo[], currentId: string | null, lastIndex: number): number {
  const index = photos.findIndex((photo) => photo.id === currentId);
  return index >= 0 ? index : Math.min(lastIndex, photos.length);
}
