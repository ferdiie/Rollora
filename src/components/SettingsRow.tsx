import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

interface SettingsRowProps {
  label: string;
  value?: string;
  /** A control shown at the end of the row, which names itself for VoiceOver. */
  children?: ReactNode;
  disabled?: boolean;
}

export function SettingsRow({ label, value, children, disabled = false }: SettingsRowProps) {
  const { colors } = useTheme();

  return (
    <View
      accessible={!children}
      accessibilityLabel={value ? `${label}: ${value}` : undefined}
      accessibilityState={{ disabled }}
      style={[styles.row, { opacity: disabled ? 0.5 : 1 }]}>
      <Text style={[typography.body, styles.label, { color: colors.text }]}>{label}</Text>
      {value && <Text style={[typography.body, { color: colors.textSecondary }]}>{value}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  label: { flex: 1 },
});
