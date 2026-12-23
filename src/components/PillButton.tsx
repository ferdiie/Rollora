import { Pressable, StyleSheet } from 'react-native';

import { palette } from '@/constants/colors';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

interface PillButtonProps {
  label: string;
  onPress: () => void;
  /** `inverse` is for green backgrounds, and `photo` for the full photo. */
  tone?: 'accent' | 'strong' | 'destructive' | 'inverse' | 'photo';
  /** The slightly lower button used inside cards. */
  small?: boolean;
}

export function PillButton({ label, onPress, tone = 'accent', small = false }: PillButtonProps) {
  const { colors } = useTheme();
  const [backgroundColor, color] = {
    accent: [colors.accent, colors.onAccent],
    strong: [colors.strong, colors.onStrong],
    destructive: [colors.destructive, palette.white],
    inverse: [palette.white, palette.sage],
    photo: ['#2A2A2E', palette.white],
  }[tone];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { minHeight: small ? 56 : 60, backgroundColor, opacity: pressed ? 0.75 : 1 },
      ]}>
      <AppText variant={small ? 'buttonSmall' : 'button'} style={[styles.label, { color }]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  label: { textAlign: 'center' },
});
