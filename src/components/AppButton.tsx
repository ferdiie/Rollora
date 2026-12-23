import { Pressable, StyleSheet, Text } from 'react-native';

import { radius, spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'destructive';
  disabled?: boolean;
}

export function AppButton({ label, onPress, variant = 'primary', disabled = false }: AppButtonProps) {
  const { colors } = useTheme();
  const backgroundColor = {
    primary: colors.primary,
    secondary: colors.surface,
    destructive: colors.delete,
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}>
      <Text
        style={[
          typography.button,
          styles.label,
          { color: variant === 'secondary' ? colors.text : colors.onPrimary },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  label: { textAlign: 'center' },
});
