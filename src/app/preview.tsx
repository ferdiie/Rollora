import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { PhotoImage } from '@/components/PhotoImage';
import { ReturnHome } from '@/components/ReturnHome';
import { ReviewControls } from '@/components/ReviewControls';
import { darkTheme, spacing } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { ThemeOverride } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import type { Decision } from '@/types/review';

export default function PreviewScreen() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: 'review' | 'queue' }>();
  const router = useRouter();
  const { status, decide, unmark } = useReview();
  const haptics = useHaptics();
  const closing = useRef(false);
  const { state } = usePhotoLibrary();

  if (state.status !== 'ready' || status === 'error') return <ReturnHome />;
  const photo = state.photos.find((item) => item.id === id);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  /** A second tap while the screen is closing must not count again. */
  const closeAfter = (decision: Decision, save: () => boolean) => () => {
    if (closing.current || !save()) return;
    closing.current = true;
    haptics.decided(decision);
    close();
  };

  return (
    <ThemeOverride value={darkTheme}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.screen}>
        <View style={styles.topBar}>
          <IconButton symbol="xmark" label="Close" onPress={close} />
        </View>
        {photo ? (
          <>
            <ScrollView
              style={styles.fill}
              contentContainerStyle={styles.zoom}
              maximumZoomScale={4}
              centerContent
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}>
              <PhotoImage photo={photo} contentFit="contain" style={styles.fill} />
            </ScrollView>
            {from === 'queue' ? (
              <ReviewControls showUndo={false} onKeep={closeAfter('keep', () => unmark(photo.id))} />
            ) : (
              <ReviewControls
                showUndo={false}
                onDelete={closeAfter('delete', () => decide(photo.id, 'delete'))}
                onKeep={closeAfter('keep', () => decide(photo.id, 'keep'))}
              />
            )}
          </>
        ) : (
          <EmptyState symbol="photo" title="This photo is no longer available." />
        )}
      </SafeAreaView>
    </ThemeOverride>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: darkTheme.colors.background, paddingBottom: spacing.sm, gap: spacing.md },
  topBar: { paddingHorizontal: spacing.md },
  fill: { flex: 1 },
  zoom: { width: '100%', height: '100%' },
});
