import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { CircleButton } from '@/components/CircleButton';
import { ComparePager } from '@/components/ComparePager';
import { CompareStrip } from '@/components/CompareStrip';
import { Icon } from '@/components/Icon';
import { ReturnHome } from '@/components/ReturnHome';
import { palette } from '@/constants/colors';
import { darkTheme, radius, spacing } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { ThemeOverride } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';
import { formatDate } from '@/utils/format';
import { nearbyIds } from '@/utils/nearby';

export default function CompareScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state } = usePhotoLibrary();
  const { status } = useReview();
  if (state.status !== 'ready' || status === 'error') return <ReturnHome />;
  return <Compare library={state.photos} startId={id} />;
}

/** Looks through the photos around one, to choose between them. Nothing is deleted here. */
function Compare({ library, startId }: { library: Photo[]; startId?: string }) {
  const router = useRouter();
  const haptics = useHaptics();
  const { choose, decisionOf } = useReview();
  // Fixed when it opens, so that new photos can't move the ones being compared.
  const [ids] = useState(() => nearbyIds(library, startId));
  const [position, setPosition] = useState(() => Math.max(0, ids.indexOf(startId ?? '')));

  const byId = useMemo(() => {
    const wanted = new Set(ids);
    return new Map(library.filter((photo) => wanted.has(photo.id)).map((photo) => [photo.id, photo]));
  }, [library, ids]);
  const photos = ids.flatMap((id) => byId.get(id) ?? []);
  // If the photo on screen is gone, the one after it takes its place, or else the last one.
  const following = ids.slice(position).find((id) => byId.has(id));
  const index = following ? photos.findIndex(({ id }) => id === following) : photos.length - 1;
  const photo = photos.at(index);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const show = (next: number) => setPosition(ids.indexOf(photos[next].id));

  const describe = (at: number) => {
    const { id, createdAt } = photos[at];
    const decision = decisionOf(id);
    return [
      `photo ${at + 1} of ${photos.length}`,
      createdAt !== null && formatDate(createdAt),
      decision && (decision === 'keep' ? 'keeping' : 'in trash'),
    ]
      .filter(Boolean)
      .join(', ');
  };

  return (
    <ThemeOverride value={darkTheme}>
      <StatusBar style="light" />
      <SafeAreaView edges={{ top: 'additive', bottom: 'maximum' }} style={styles.screen}>
        <View style={styles.topBar}>
          <CircleButton
            icon="close"
            label="Close"
            onPress={close}
            size={44}
            iconSize={22}
            strokeWidth={2}
            color={palette.white}
            backgroundColor="#2A2A2E"
          />
          <AppText variant="photoDate" style={styles.fill}>
            {photo && photo.createdAt !== null ? formatDate(photo.createdAt) : ''}
          </AppText>
          {photo && <AppText variant="pill" color="textSecondary">{`${index + 1} of ${photos.length}`}</AppText>}
        </View>
        {photo ? (
          <>
            <ComparePager {...{ photos, index, decisionOf, describe }} onIndexChange={show} />
            <CompareStrip {...{ photos, index, decisionOf, describe }} onIndexChange={show} />
            <View style={styles.actions}>
              {(['delete', 'keep'] as const).map((decision) => {
                const selected = decisionOf(photo.id) === decision;
                return (
                  <Choice
                    key={decision}
                    decision={decision}
                    selected={selected}
                    onPress={() => {
                      if (!choose(photo.id, selected ? null : decision)) return;
                      if (selected) haptics.undone();
                      else haptics.decided(decision);
                    }}
                  />
                );
              })}
            </View>
          </>
        ) : (
          <View style={styles.message}>
            <AppText variant="statusTitle" accessibilityRole="header" style={styles.centered}>
              This photo is no longer available
            </AppText>
          </View>
        )}
      </SafeAreaView>
    </ThemeOverride>
  );
}

interface ChoiceProps {
  decision: Decision;
  selected: boolean;
  onPress: () => void;
}

/** Stays on when chosen. Pressing it again takes the choice back. */
function Choice({ decision, selected, onPress }: ChoiceProps) {
  const keep = decision === 'keep';
  const color = selected && !keep ? palette.ink : palette.white;
  const backgroundColor = !selected ? '#2A2A2E' : keep ? palette.sage : palette.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={keep ? 'Keep' : 'Trash'}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, { backgroundColor, opacity: pressed ? 0.75 : 1 }]}>
      <Icon name={selected ? 'check' : keep ? 'heart' : 'trash'} size={22} color={color} />
      <AppText variant="buttonSmall" style={{ color }}>
        {keep ? 'Keep' : 'Trash'}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // iPhones with a Home button have no space of their own below the buttons.
  screen: { flex: 1, paddingBottom: spacing.md, backgroundColor: palette.black, gap: 12 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.md, paddingTop: 5 },
  fill: { flex: 1 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  centered: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  choice: {
    flex: 1,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: radius.pill,
  },
});
