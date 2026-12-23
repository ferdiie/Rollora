import { swipeOutcome } from '../swipe';

const WIDTH = 400;

test.each([
  ['just past 30%', 121, 0, 'keep'],
  ['just short of 30%', 119, 0, null],
  ['past 30% but moving back fast', 200, -501, null],
  ['past 30% and drifting back slowly', 200, -499, 'keep'],
  ['a quick flick', 40, 801, 'keep'],
  ['a flick that barely moved', 39, 2000, null],
  ['a short, slow drag', 60, 799, null],
  ['a flick back the other way', 60, -2000, null],
  ['no movement', 0, 0, null],
] as const)('%s', (_name, x, velocity, expected) => {
  expect(swipeOutcome(x, velocity, WIDTH)).toBe(expected);
  // The same swipe to the left marks for deletion.
  expect(swipeOutcome(-x, -velocity, WIDTH)).toBe(expected && 'delete');
});
