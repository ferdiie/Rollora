import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { StatTile } from '@/components/StatTile';
import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

/** Nothing can be decided or deleted yet. Phases 5 and 6 supply the real results. */
const kept: number = 0;
const deleted: number = 0;

export default function SummaryScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <SymbolView name="checkmark.circle.fill" size={72} tintColor={colors.keep} />
      <Text accessibilityRole="header" style={[typography.title, styles.text, { color: colors.text }]}>
        Review Complete!
      </Text>
      {deleted > 0 && (
        <Text style={[typography.body, styles.text, { color: colors.textSecondary }]}>
          Your gallery is now cleaner.
        </Text>
      )}
      <View style={styles.stats}>
        <StatTile label="Reviewed" value={kept + deleted} />
        <StatTile label="Kept" value={kept} />
        <StatTile label="Deleted" value={deleted} />
      </View>
      <View style={styles.button}>
        <AppButton label="Back to Home" onPress={() => router.dismissTo('/')} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  text: { textAlign: 'center' },
  stats: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.md },
  button: { alignSelf: 'stretch' },
});
