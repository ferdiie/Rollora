import { useRouter } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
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
  const { status, retry, reviewed, kept, marked } = useReview();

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
      {status === 'error' ? (
        <EmptyState
          symbol="exclamationmark.triangle"
          title="Something went wrong"
          description="Unable to load your saved progress. Please try again."
          action={{ label: 'Try Again', onPress: retry }}
        />
      ) : (
        <HomeContent
          state={state}
          counts={{ reviewed, kept, marked: marked.length }}
          onStart={() => router.push('/review')}
          onRequestAccess={requestAccess}
          onOpenSettings={() => Linking.openSettings()}
          onChangeSelection={changeSelection}
          onReload={reload}
          onOpenQueue={() => router.push('/deletion-queue')}
        />
      )}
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
