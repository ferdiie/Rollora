import { Text, type TextProps } from 'react-native';

import { type Theme, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export type TextVariant = keyof typeof typography;

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: keyof Theme['colors'];
}

/** Headings and labels in tight places grow less, so that large text never hides a button. */
const MAX_SCALE: Partial<Record<TextVariant, number>> = {
  display: 1.4,
  hero: 1.4,
  title: 1.4,
  cardTitle: 1.4,
  sheetTitle: 1.4,
  statusTitle: 1.5,
  noticeTitle: 1.6,
  button: 1.5,
  buttonSmall: 1.5,
  pill: 1.5,
  control: 1.5,
  tab: 1.3,
  stamp: 1,
  photoDate: 1.5,
};

export function AppText({ variant = 'body', color = 'text', style, ...props }: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={MAX_SCALE[variant] ?? 2.2}
      {...props}
      style={[typography[variant], { color: colors[color] }, style]}
    />
  );
}
