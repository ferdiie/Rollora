import { useRouter } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';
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

  // Phase 6 adds the real deletion. Until then, confirming only opens the summary.
  const confirm = () =>
    Alert.alert(
      `Delete ${formatPhotoCount(marked.length)}?`,
      "They'll be removed from your photo library. If you use iCloud Photos, they'll be removed from your other devices too. iOS usually keeps deleted photos in Recently Deleted for a limited time.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete Photos', style: 'destructive', onPress: () => router.push('/summary') },
      ]
    );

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
            <AppButton label="Delete Selected Photos" variant="destructive" onPress={confirm} />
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
  footer: { paddingHorizontal: spacing.lg },
});
