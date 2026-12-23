import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { ReturnHome } from '@/components/ReturnHome';
import { ReviewControls } from '@/components/ReviewControls';
import { SwipeCard, type SwipeCardHandle } from '@/components/SwipeCard';
import { spacing, typography } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import type { Decision } from '@/types/review';
import { formatNumber, formatPhotoCount } from '@/utils/format';

export default function ReviewScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { state } = usePhotoLibrary();
  const { status, current, next, reviewed, marked, roundKept, canUndo, decide, undo } = useReview();
  const haptics = useHaptics();
  const card = useRef<SwipeCardHandle>(null);

  if (state.status !== 'ready' || status === 'error') return <ReturnHome />;

  const record = (photoId: string, decision: Decision) => {
    const recorded = decide(photoId, decision);
    if (recorded) haptics.decided(decision);
    return recorded;
  };
  const stepBack = () => {
    if (undo()) haptics.undone();
  };
  const openQueue = () => router.push('/deletion-queue');
  const whatNext =
    marked.length > 0
      ? { label: 'Review Before Deleting', onPress: openQueue }
      : roundKept > 0
        ? { label: 'See Summary', onPress: () => router.push('/summary') }
        : { label: 'Back to Home', onPress: () => router.dismissTo('/') };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        <IconButton symbol="xmark" label="Close" onPress={() => router.dismissTo('/')} />
        <Text
          maxFontSizeMultiplier={1.5}
          style={[typography.secondary, styles.progress, { color: colors.textSecondary }]}>
          {`${formatNumber(reviewed)} of ${formatPhotoCount(state.photos.length)} reviewed`}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${formatPhotoCount(marked.length)} marked for deletion`}
          onPress={openQueue}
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

      {current ? (
        <>
          <View style={styles.cards}>
            {/* The next photo waits underneath, so it is already loaded when its turn comes. */}
            {[next, current].map(
              (photo) =>
                photo && (
                  <SwipeCard
                    key={photo.id}
                    ref={photo === current ? card : undefined}
                    photo={photo}
                    active={photo === current}
                    onDecide={(decision) => record(photo.id, decision)}
                    onOpen={() =>
                      router.push({ pathname: '/preview', params: { id: photo.id, from: 'review' } })
                    }
                  />
                )
            )}
          </View>
          <ReviewControls
            onDelete={() => card.current?.swipe('delete')}
            onUndo={canUndo ? stepBack : undefined}
            onKeep={() => card.current?.swipe('keep')}
          />
        </>
      ) : (
        <ScrollView testID="review-end" contentContainerStyle={styles.end}>
          <EmptyState
            symbol="checkmark.circle"
            title="You've reviewed all available photos."
            action={whatNext}
          />
          {canUndo && <AppButton label="Undo" variant="secondary" onPress={stepBack} />}
        </ScrollView>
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
  cards: { flex: 1 },
  end: { flexGrow: 1 },
});
