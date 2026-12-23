import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { StatTile } from '@/components/StatTile';
import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useReview } from '@/state/ReviewProvider';

/** Nothing can be deleted until Phase 6 supplies the real result. */
const deleted: number = 0;

export default function SummaryScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { roundKept, finishRound } = useReview();

  const leave = () => {
    finishRound();
    router.dismissTo('/');
  };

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
        <StatTile label="Reviewed" value={roundKept + deleted} />
        <StatTile label="Kept" value={roundKept} />
        <StatTile label="Deleted" value={deleted} />
      </View>
      <View style={styles.button}>
        <AppButton label="Back to Home" onPress={leave} />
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
