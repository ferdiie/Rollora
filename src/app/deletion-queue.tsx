import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { EmptyState } from '@/components/EmptyState';
import { PhotoGrid } from '@/components/PhotoGrid';
import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useReview } from '@/state/ReviewProvider';
import { formatPhotoCount } from '@/utils/format';

export default function DeletionQueueScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { marked, unmark } = useReview();

  return (
    <SafeAreaView edges={['bottom']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[typography.title, { color: colors.text }]}>
          Review Before Deleting
        </Text>
        {marked.length > 0 && (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {`${formatPhotoCount(marked.length)} marked for deletion`}
          </Text>
        )}
      </View>
      {marked.length > 0 ? (
        <>
          <View style={styles.fill}>
            <PhotoGrid
              photos={marked}
              onOpen={(id) => router.push({ pathname: '/preview', params: { id, from: 'queue' } })}
              onRemove={unmark}
            />
          </View>
          <View style={styles.footer}>
            <Text style={[typography.secondary, styles.note, { color: colors.textSecondary }]}>
              {"Deleting isn't available yet. Your marked photos are saved."}
            </Text>
            {/* Phase 6 adds the confirmation and the deletion itself. */}
            <AppButton label="Delete Selected Photos" variant="destructive" disabled onPress={() => {}} />
          </View>
        </>
      ) : (
        <EmptyState symbol="tray" title="No photos marked for deletion." />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, paddingBottom: spacing.sm },
  header: { paddingHorizontal: spacing.lg, gap: spacing.xs },
  fill: { flex: 1 },
  footer: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  note: { textAlign: 'center' },
});
