import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { MessageCard } from '@/components/MessageCard';
import { SwipeCard } from '@/components/SwipeCard';
import type { SwipeableHandle } from '@/components/Swipeable';
import { SwipeControls } from '@/components/SwipeControls';
import { TextButton } from '@/components/TextButton';
import { radius, spacing } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import type { Decision } from '@/types/review';
import { formatNumber, formatPhotoCount } from '@/utils/format';

export default function SwipeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { state, changeSelection } = usePhotoLibrary();
  const { current, next, reviewed, marked, canUndo, decide, undo } = useReview();
  const haptics = useHaptics();
  const card = useRef<SwipeableHandle>(null);
  const drag = useSharedValue(0);

  if (state.status !== 'ready') return null;
  const left = state.photos.length - reviewed;

  const record = (photoId: string, decision: Decision) => {
    const recorded = decide(photoId, decision);
    if (recorded) haptics.decided(decision);
    return recorded;
  };
  const stepBack = () => {
    if (undo()) haptics.undone();
  };

  const compare = (id: string) => {
    haptics.held();
    router.push({ pathname: '/compare', params: { id } });
  };

  const limitedNotice = state.access === 'limited' && (
    <View style={[styles.limited, { backgroundColor: colors.card }]}>
      <AppText variant="pill" style={styles.fill}>
        Only showing photos you selected
      </AppText>
      <TextButton underlined label="Change" onPress={() => void changeSelection()} />
    </View>
  );

  if (!current) {
    return (
      <SafeAreaView edges={['top']} style={[styles.done, { backgroundColor: colors.background }]}>
        <MessageCard
          accent
          icon="check"
          title="That's every photo!"
          body={
            marked.length > 0
              ? `${formatPhotoCount(marked.length)} in your trash. Take a last look, then empty it.`
              : "Your trash is empty, so there's nothing left to do."
          }
          action={
            marked.length > 0
              ? { label: 'Check the trash', onPress: () => router.navigate('/trash') }
              : undefined
          }
          secondary={canUndo ? { label: 'Undo last swipe', onPress: stepBack } : undefined}>
          {limitedNotice}
        </MessageCard>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Logo />
        <View style={[styles.left, { backgroundColor: colors.card }]}>
          <AppText variant="pill" accessibilityLabel={`${formatPhotoCount(left)} left`}>
            {`${formatNumber(left)} left`}
          </AppText>
        </View>
      </View>
      {limitedNotice}
      <View style={styles.deck}>
        {left > 2 && <View style={[styles.third, { backgroundColor: colors.textSecondary }]} />}
        {/* The next photo waits underneath, so it is already loaded when its turn comes. */}
        {[next, current].map(
          (photo) =>
            photo && (
              <SwipeCard
                key={photo.id}
                ref={photo === current ? card : undefined}
                photo={photo}
                active={photo === current}
                drag={drag}
                onDecide={(decision) => record(photo.id, decision)}
                onOpen={() => router.push({ pathname: '/preview', params: { id: photo.id, from: 'swipe' } })}
                onCompare={state.photos.length > 1 ? () => compare(photo.id) : undefined}
              />
            )
        )}
      </View>
      <SwipeControls
        drag={drag}
        onTrash={() => card.current?.swipe('delete')}
        onUndo={canUndo ? stepBack : undefined}
        onKeep={() => card.current?.swipe('keep')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingBottom: spacing.xs },
  done: { flex: 1, paddingBottom: 12 },
  fill: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
    marginTop: 9,
    paddingLeft: 22,
    paddingRight: 20,
  },
  left: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 13, borderRadius: radius.pill },
  limited: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: 12,
    marginTop: 12,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  // The room above the cards shows the edges of the ones behind.
  deck: { flex: 1, marginHorizontal: 12, marginTop: 30 },
  third: {
    position: 'absolute',
    top: -19,
    left: '6%',
    right: '6%',
    height: 80,
    borderRadius: radius.photo,
    opacity: 0.35,
  },
});
