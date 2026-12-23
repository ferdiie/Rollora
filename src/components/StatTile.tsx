import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { formatNumber } from '@/utils/format';

/** Tiles are narrow, so shrink large text to fit instead of splitting words. */
const oneLine = { numberOfLines: 1, adjustsFontSizeToFit: true, maxFontSizeMultiplier: 1.5 } as const;

export function StatTile({ label, value }: { label: string; value: number }) {
  const { colors } = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${formatNumber(value)}`}
      style={[styles.tile, { backgroundColor: colors.surface }]}>
      <Text {...oneLine} style={[typography.section, { color: colors.text }]}>
        {formatNumber(value)}
      </Text>
      <Text {...oneLine} style={[typography.secondary, styles.label, { color: colors.textSecondary }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md, paddingHorizontal: spacing.sm, borderRadius: radius.md },
  label: { textAlign: 'center' },
});
