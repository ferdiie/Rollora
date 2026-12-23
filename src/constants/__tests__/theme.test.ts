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
  const pairs = [
    ...[colors.text, colors.textSecondary, colors.accentText].flatMap((text) => [
      [text, colors.background],
      [text, colors.card],
    ]),
    [colors.text, colors.control],
    [colors.onAccent, colors.accent],
    [colors.onStrong, colors.strong],
    ['#FFFFFF', colors.destructive],
  ];
  for (const [text, behind] of pairs) {
    expect([text, behind, contrast(text, behind) >= 4.5]).toEqual([text, behind, true]);
  }
});
