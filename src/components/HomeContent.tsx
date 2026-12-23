import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { LibraryState } from '@/types/library';
import { formatPhotoCount } from '@/utils/format';

import { AppButton } from './AppButton';
import { EmptyState } from './EmptyState';
import { StatTile } from './StatTile';

interface HomeContentProps {
  state: LibraryState;
  counts: { reviewed: number; kept: number; marked: number };
  onStart: () => void;
  onRequestAccess: () => void;
  onOpenSettings: () => void;
  onChangeSelection: () => void;
  onReload: () => void;
  onOpenQueue: () => void;
}

/** The part of Home that depends on photo access. */
export function HomeContent({
  state,
  counts,
  onStart,
  onRequestAccess,
  onOpenSettings,
  onChangeSelection,
  onReload,
  onOpenQueue,
}: HomeContentProps) {
  const { colors } = useTheme();

  switch (state.status) {
    case 'loading':
      return (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.textSecondary} />
          <Text style={[typography.body, { color: colors.textSecondary }]}>Loading your photos…</Text>
        </View>
      );
    case 'needs-permission':
      return (
        <EmptyState
          symbol="photo.on.rectangle"
          title="See your photos here"
          description="SwipeClean needs access to your photos so you can review them. Your photos are never uploaded."
          action={{ label: 'Continue', onPress: onRequestAccess }}
        />
      );
    case 'denied':
      return (
        <EmptyState
          symbol="lock"
          title="No photo access"
          description="Photo access is required to review your gallery."
          action={{ label: 'Open iPhone Settings', onPress: onOpenSettings }}
        />
      );
    case 'error':
      return (
        <EmptyState
          symbol="exclamationmark.triangle"
          title="Something went wrong"
          description="Unable to load your photos. Please try again."
          action={{ label: 'Try Again', onPress: onReload }}
        />
      );
  }

  const limited = state.access === 'limited';

  if (state.photos.length === 0) {
    return (
      <EmptyState
        symbol="photo"
        title="Your gallery is empty."
        description="There are no photos available to review."
        action={limited ? { label: 'Change Selection', onPress: onChangeSelection } : undefined}
      />
    );
  }

  return (
    <View style={styles.dashboard}>
      <Text style={[typography.section, { color: colors.text }]}>{formatPhotoCount(state.photos.length)}</Text>
      {limited && (
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {"You're viewing only the photos you've selected."}
        </Text>
      )}
      <View style={styles.stats}>
        <StatTile label="Reviewed" value={counts.reviewed} />
        <StatTile label="To Keep" value={counts.kept} />
        <StatTile label="To Delete" value={counts.marked} />
      </View>
      <AppButton label={counts.reviewed > 0 ? 'Continue Reviewing' : 'Start Reviewing'} onPress={onStart} />
      {counts.marked > 0 && (
        <AppButton
          label={`${formatPhotoCount(counts.marked)} marked for deletion`}
          variant="secondary"
          onPress={onOpenQueue}
        />
      )}
      {limited && <AppButton label="Change Selection" variant="secondary" onPress={onChangeSelection} />}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  dashboard: { gap: spacing.md, marginTop: spacing.lg },
  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
});
