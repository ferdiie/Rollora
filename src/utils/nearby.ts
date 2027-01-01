import type { Photo } from '@/types/photo';

/** The IDs around a photo, in library order. Empty if the photo isn't there. */
export function nearbyIds(photos: Photo[], id: string | undefined, reach = 25): string[] {
  const index = photos.findIndex((photo) => photo.id === id);
  if (index < 0) return [];
  return photos.slice(Math.max(0, index - reach), index + reach + 1).map((photo) => photo.id);
}

/** Adjust these to change how easily a page turns. Nothing is decided by it, so less is enough. */
const DISTANCE = 0.2; // share of the width
const FLICK_VELOCITY = 350; // points per second

/** Which way a drag turns the page: 1 is on to a newer photo, -1 is back, and 0 stays. */
export function pageTurn(translationX: number, velocityX: number, width: number): -1 | 0 | 1 {
  'worklet';
  const direction = Math.sign(translationX);
  const velocity = velocityX * direction; // positive when still moving outward
  const dragged = Math.abs(translationX) > width * DISTANCE && velocity > -FLICK_VELOCITY;
  if (direction === 0 || (!dragged && velocity <= FLICK_VELOCITY)) return 0;
  return direction > 0 ? -1 : 1;
}
