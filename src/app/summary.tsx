import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { StatTile } from '@/components/StatTile';
import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useReview } from '@/state/ReviewProvider';

export default function SummaryScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { roundKept, roundDeleted, hasPending, finishRound } = useReview();
  // Leaving starts a new round, which must not reset the numbers while the screen closes.
  const [result] = useState({ kept: roundKept, deleted: roundDeleted, hasPending });

  const leaveTo = (href: '/' | '/review') => () => {
    finishRound();
    router.dismissTo(href);
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <SymbolView name="checkmark.circle.fill" size={72} tintColor={colors.keep} />
      <Text accessibilityRole="header" style={[typography.title, styles.text, { color: colors.text }]}>
        {result.hasPending && result.deleted > 0 ? 'Photos Deleted' : 'Review Complete!'}
      </Text>
      {result.deleted > 0 && (
        <Text style={[typography.body, styles.text, { color: colors.textSecondary }]}>
          Your gallery is now cleaner.
        </Text>
      )}
      <View style={styles.stats}>
        <StatTile label="Reviewed" value={result.kept + result.deleted} />
        <StatTile label="Kept" value={result.kept} />
        <StatTile label="Deleted" value={result.deleted} />
      </View>
      {result.deleted > 0 && (
        <Text style={[typography.secondary, styles.text, { color: colors.textSecondary }]}>
          Changed your mind? You can usually recover deleted photos for 30 days from Recently Deleted in
          the Photos app.
        </Text>
      )}
      <View style={styles.buttons}>
        {result.hasPending && <AppButton label="Continue Reviewing" onPress={leaveTo('/review')} />}
        <AppButton
          label="Back to Home"
          variant={result.hasPending ? 'secondary' : 'primary'}
          onPress={leaveTo('/')}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  text: { textAlign: 'center' },
  stats: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.md },
  buttons: { alignSelf: 'stretch', gap: spacing.sm },
});
