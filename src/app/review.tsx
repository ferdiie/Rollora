import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { PhotoCard } from '@/components/PhotoCard';
import { ReturnHome } from '@/components/ReturnHome';
import { ReviewControls } from '@/components/ReviewControls';
import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import { formatNumber, formatPhotoCount } from '@/utils/format';

export default function ReviewScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { index, advance, marked } = useReview();
  const { state } = usePhotoLibrary();

  if (state.status !== 'ready') return <ReturnHome />;
  const { photos } = state;
  const photo = photos.at(index);
  const next = photos.at(index + 1);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        <IconButton symbol="xmark" label="Close" onPress={() => router.dismissTo('/')} />
        <Text
          maxFontSizeMultiplier={1.5}
          style={[typography.secondary, styles.progress, { color: colors.textSecondary }]}>
          {`${formatNumber(index)} of ${formatPhotoCount(photos.length)} reviewed`}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${formatPhotoCount(marked.length)} marked for deletion`}
          onPress={() => router.push('/deletion-queue')}
          style={({ pressed }) => [
            styles.marked,
            { backgroundColor: colors.surface, opacity: pressed ? 0.6 : 1 },
          ]}>
          <SymbolView name="trash" size={18} weight="semibold" tintColor={colors.text} />
          <Text maxFontSizeMultiplier={1.5} style={[typography.button, { color: colors.text }]}>
            {formatNumber(marked.length)}
          </Text>
        </Pressable>
      </View>

      {photo ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View photo full screen"
            onPress={() => router.push({ pathname: '/preview', params: { id: photo.id, from: 'review' } })}
            style={styles.card}>
            {/* The next photo loads unseen underneath, so it is ready when its turn comes. */}
            {[next, photo].map(
              (item) =>
                item && (
                  <View
                    key={item.id}
                    accessibilityElementsHidden={item !== photo}
                    style={[StyleSheet.absoluteFill, item !== photo && styles.hidden]}>
                    <PhotoCard photo={item} />
                  </View>
                )
            )}
          </Pressable>
          <Text style={[typography.secondary, styles.note, { color: colors.textSecondary }]}>
            {"Preview: choices aren't saved yet."}
          </Text>
          <ReviewControls onDelete={advance} onKeep={advance} />
        </>
      ) : (
        <EmptyState
          symbol="checkmark.circle"
          title="You've reviewed all available photos."
          action={
            marked.length > 0
              ? { label: 'Review Before Deleting', onPress: () => router.push('/deletion-queue') }
              : { label: 'See Summary', onPress: () => router.push('/summary') }
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: spacing.md },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  progress: { flex: 1, textAlign: 'center' },
  marked: {
    minWidth: 44,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
  },
  card: { flex: 1 },
  hidden: { opacity: 0 },
  note: { textAlign: 'center' },
});
