import { palette } from '../colors';
import { darkTheme, getTheme, lightTheme } from '../theme';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

test('palette matches the PRD', () => {
  expect(palette).toEqual({
    blue: '#2563EB',
    green: '#16A34A',
    red: '#DC2626',
    gray: '#9CA3AF',
    white: '#FFFFFF',
    nearBlack: '#111111',
    lightGray: '#F3F4F6',
    darkGray: '#1F2937',
  });
});

test('uses the dark theme only when the iPhone reports dark', () => {
  expect(getTheme('dark')).toBe(darkTheme);
  expect(getTheme('light')).toBe(lightTheme);
  expect(getTheme(null)).toBe(lightTheme);
  expect(getTheme(undefined)).toBe(lightTheme);
});

test.each([
  ['light', lightTheme],
  ['dark', darkTheme],
])('%s theme text is readable', (_name, { colors }) => {
  for (const text of [colors.text, colors.textSecondary]) {
    for (const behind of [colors.background, colors.surface]) {
      expect(contrast(text, behind)).toBeGreaterThanOrEqual(4.5);
    }
  }
  expect(contrast(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(4.5);
});
