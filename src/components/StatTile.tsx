import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { formatNumber } from '@/utils/format';

export function StatTile({ label, value }: { label: string; value: number }) {
  const { colors } = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${formatNumber(value)}`}
      style={[styles.tile, { backgroundColor: colors.surface }]}>
      <Text style={[typography.section, { color: colors.text }]}>{formatNumber(value)}</Text>
      <Text style={[typography.secondary, styles.label, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, alignItems: 'center', gap: spacing.xs, padding: spacing.md, borderRadius: radius.md },
  label: { textAlign: 'center' },
});
