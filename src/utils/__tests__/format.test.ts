import { formatAge, formatDate } from '../format';

const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour).getTime();
const NOW = at(2026, 12, 23, 9);

test.each([
  [at(2026, 12, 23, 1), 'Today'],
  [at(2026, 12, 22, 23), 'Yesterday'],
  [at(2026, 12, 20), '3 days ago'],
  [at(2026, 12, 16), '1 week ago'],
  [at(2026, 11, 24), '4 weeks ago'],
  [at(2026, 11, 23), '1 month ago'],
  [at(2026, 1, 1), '11 months ago'],
  [at(2025, 12, 24), '11 months ago'],
  [at(2025, 12, 23), '1 year ago'],
  [at(2024, 4, 9), '2 years ago'],
  [at(2027, 1, 1), null],
])('%d is %s', (then, expected) => {
  expect(formatAge(then, NOW)).toBe(expected);
});

test('dates are written out', () => {
  expect(formatDate(at(2024, 4, 9))).toBe('April 9, 2024');
});
