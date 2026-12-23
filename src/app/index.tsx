import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { IconButton } from '@/components/IconButton';
import { StatTile } from '@/components/StatTile';
import { spacing, typography } from '@/constants/theme';
import { samplePhotos } from '@/data/samplePhotos';
import { useTheme } from '@/hooks/useTheme';
import { useReview } from '@/state/ReviewProvider';
import { formatPhotoCount } from '@/utils/format';

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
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

      <Text style={[typography.section, styles.count, { color: colors.text }]}>
        {formatPhotoCount(samplePhotos.length)}
      </Text>
      <View style={styles.stats}>
        <StatTile label="Reviewed" value={0} />
        <StatTile label="To Keep" value={0} />
        <StatTile label="To Delete" value={marked.length} />
      </View>

      <AppButton label="Start Reviewing" onPress={start} />
      {marked.length > 0 && (
        <AppButton
          label={`${formatPhotoCount(marked.length)} marked for deletion`}
          variant="secondary"
          onPress={() => router.push('/deletion-queue')}
        />
      )}
      <Text style={[typography.secondary, styles.privacy, { color: colors.textSecondary }]}>
        SwipeClean never uploads your photos.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fill: { flex: 1 },
  count: { marginTop: spacing.lg },
  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  privacy: { textAlign: 'center', marginTop: spacing.sm },
});
