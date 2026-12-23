import { useRouter } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { HomeContent } from '@/components/HomeContent';
import { IconButton } from '@/components/IconButton';
import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { state, requestAccess, changeSelection, reload } = usePhotoLibrary();
  const { marked, restart } = useReview();

  const start = () => {
    restart();
    router.push('/review');
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[typography.title, styles.fill, { color: colors.text }]}>
          SwipeClean
        </Text>
        <IconButton symbol="gearshape" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <Text style={[typography.body, { color: colors.textSecondary }]}>
        Clean your camera roll, one swipe at a time.
      </Text>
      <HomeContent
        state={state}
        // Phase 5 fills in reviewed and kept once decisions are recorded.
        counts={{ reviewed: 0, kept: 0, marked: marked.length }}
        onStart={start}
        onRequestAccess={requestAccess}
        onOpenSettings={() => Linking.openSettings()}
        onChangeSelection={changeSelection}
        onReload={reload}
        onOpenQueue={() => router.push('/deletion-queue')}
      />
      <Text style={[typography.secondary, styles.privacy, { color: colors.textSecondary }]}>
        SwipeClean never uploads your photos.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fill: { flex: 1 },
  privacy: { textAlign: 'center', marginTop: spacing.sm },
});
