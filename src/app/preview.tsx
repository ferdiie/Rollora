import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { CircleButton } from '@/components/CircleButton';
import { PhotoImage } from '@/components/PhotoImage';
import { PillButton } from '@/components/PillButton';
import { ReturnHome } from '@/components/ReturnHome';
import { TextButton } from '@/components/TextButton';
import { palette } from '@/constants/colors';
import { darkTheme, spacing } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { ThemeOverride } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import type { Decision } from '@/types/review';
import { formatDate } from '@/utils/format';

export default function PreviewScreen() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: 'swipe' | 'trash' }>();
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
          {photo && photo.createdAt !== null && (
            <AppText variant="photoDate">{formatDate(photo.createdAt)}</AppText>
          )}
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
              <PhotoImage
                photo={photo}
                contentFit="contain"
                style={styles.fill}
                renderFailure={(retry) => (
                  <View style={styles.message}>
                    <AppText variant="statusTitle" accessibilityRole="header" style={styles.centered}>
                      {"This photo didn't load"}
                    </AppText>
                    <AppText style={styles.centered}>
                      It may still be in iCloud. Check your internet connection, then try again.
                    </AppText>
                    <TextButton underlined label="Try again" onPress={retry} />
                  </View>
                )}
              />
            </ScrollView>
            <View style={styles.actions}>
              {from !== 'trash' && (
                <View style={styles.fill}>
                  <PillButton
                    small
                    tone="photo"
                    label="Trash"
                    onPress={closeAfter('delete', () => decide(photo.id, 'delete'))}
                  />
                </View>
              )}
              <View style={styles.fill}>
                <PillButton
                  small
                  label="Keep"
                  onPress={closeAfter('keep', () =>
                    from === 'trash' ? unmark(photo.id) : decide(photo.id, 'keep')
                  )}
                />
              </View>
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

const styles = StyleSheet.create({
  // iPhones with a Home button have no space of their own below the buttons.
  screen: { flex: 1, paddingBottom: spacing.md, backgroundColor: palette.black, gap: spacing.md },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.md, paddingTop: 5 },
  fill: { flex: 1 },
  zoom: { width: '100%', height: '100%' },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: spacing.lg },
  centered: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
});
