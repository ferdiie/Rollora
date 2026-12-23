import { Stack, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { EmptyState } from '@/components/EmptyState';
import { PhotoGrid } from '@/components/PhotoGrid';
import { spacing, typography } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { deleteMarkedPhotos } from '@/services/deletionService';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import { formatPhotoCount } from '@/utils/format';

export default function DeletionQueueScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { reload } = usePhotoLibrary();
  const { marked, unmark, stillMarked, recordDeletion } = useReview();
  const [deleting, setDeleting] = useState(false);
  const haptics = useHaptics();
  const running = useRef(false);

  const runDeletion = async (confirmedIds: string[]) => {
    if (running.current) return;
    running.current = true;
    setDeleting(true);

    // The queue may have changed since the question was asked. Delete fewer photos, never more.
    const result = await deleteMarkedPhotos(stillMarked(confirmedIds));
    // Drop deleted photos from the list first, so they can't come up for review again.
    await reload();

    switch (result.status) {
      case 'deleted':
        recordDeletion(result.deletedIds);
        haptics.deleted();
        if (result.remaining === 0) router.push('/summary');
        else Alert.alert("Some photos couldn't be deleted", 'Please try again.');
        break;
      case 'cancelled':
        Alert.alert('No photos were deleted.');
        break;
      case 'failed':
        Alert.alert(
          'No photos were deleted',
          'Your selection is saved. If this keeps happening, try deleting fewer photos at a time.'
        );
        break;
      case 'unavailable':
        Alert.alert('These photos are no longer available.');
        break;
      case 'unverified':
        Alert.alert(
          "SwipeClean couldn't check the result",
          'Open the Photos app to see what was deleted.'
        );
        break;
    }
    running.current = false;
    setDeleting(false);
  };

  const confirm = () => {
    const shownIds = marked.map(({ id }) => id);
    Alert.alert(
      `Delete ${formatPhotoCount(shownIds.length)}?`,
      "If you use iCloud Photos, they'll also be deleted from iCloud and all your devices. iCloud doesn't keep a separate copy.\n\nYou can usually recover them for 30 days from Recently Deleted in the Photos app.\n\nIf a photo is part of a burst, the whole burst is deleted.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete Photos', style: 'destructive', onPress: () => void runDeletion(shownIds) },
      ]
    );
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerBackVisible: !deleting, gestureEnabled: !deleting }} />
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.5}
          style={[typography.title, { color: colors.text }]}>
          Review Before Deleting
        </Text>
        {!deleting && marked.length > 0 && (
          <Text maxFontSizeMultiplier={1.5} style={[typography.body, { color: colors.textSecondary }]}>
            {`${formatPhotoCount(marked.length)} marked for deletion`}
          </Text>
        )}
      </View>
      {deleting ? (
        <View style={styles.deleting}>
          <ActivityIndicator color={colors.textSecondary} />
          <Text style={[typography.body, { color: colors.textSecondary }]}>Deleting…</Text>
        </View>
      ) : marked.length > 0 ? (
        <>
          <View style={styles.fill}>
            <PhotoGrid
              photos={marked}
              onOpen={(id) => router.push({ pathname: '/preview', params: { id, from: 'queue' } })}
              onRemove={unmark}
            />
          </View>
          <View style={styles.footer}>
            <Text
              maxFontSizeMultiplier={1.5}
              style={[typography.secondary, styles.notice, { color: colors.textSecondary }]}>
              If you use iCloud Photos, these photos will also be deleted from iCloud and your other devices.
            </Text>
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
  deleting: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  footer: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  notice: { textAlign: 'center' },
});
