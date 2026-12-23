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
import { ThemeOverride } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';

export default function PreviewScreen() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: 'review' | 'queue' }>();
  const router = useRouter();
  const { advance, unmark } = useReview();
  const closing = useRef(false);
  const { state } = usePhotoLibrary();

  if (state.status !== 'ready') return <ReturnHome />;
  const photo = state.photos.find((item) => item.id === id);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  /** A second tap while the screen is closing must not count again. */
  const decide = (action: () => void) => () => {
    if (closing.current) return;
    closing.current = true;
    action();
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
              <ReviewControls showUndo={false} onKeep={decide(() => unmark(photo.id))} />
            ) : (
              <ReviewControls showUndo={false} onDelete={decide(advance)} onKeep={decide(advance)} />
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
