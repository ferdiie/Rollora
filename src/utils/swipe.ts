import type { Decision } from '@/types/review';

/** Adjust these to change how a swipe feels. */
const DISTANCE = 0.3; // share of the width
const FLICK_VELOCITY = 800; // points per second
const FLICK_DISTANCE = 40; // points
const TURNING_BACK_VELOCITY = 500; // points per second

/** What letting go of a photo means, or null to put it back. */
export function swipeOutcome(translationX: number, velocityX: number, width: number): Decision | null {
  'worklet';
  const direction = Math.sign(translationX);
  const distance = Math.abs(translationX);
  const velocity = velocityX * direction; // positive when still moving outward
  const dragged = distance > width * DISTANCE && velocity > -TURNING_BACK_VELOCITY;
  const flicked = distance >= FLICK_DISTANCE && velocity > FLICK_VELOCITY;
  if (!dragged && !flicked) return null;
  return direction > 0 ? 'keep' : 'delete';
}
