import { limitOffset, limitZoom } from '../zoom';

test('zooms from the whole photo up to four times', () => {
  expect([0.5, 1, 2.5, 9].map(limitZoom)).toEqual([1, 1, 2.5, 4]);
});

test('a photo that is not zoomed cannot move', () => {
  expect(Math.abs(limitOffset(50, 400, 1))).toBe(0);
});

test('a zoomed photo stops at its edges', () => {
  expect(limitOffset(90, 400, 2)).toBe(90);
  expect(limitOffset(900, 400, 2)).toBe(200);
  expect(limitOffset(-900, 400, 2)).toBe(-200);
});
