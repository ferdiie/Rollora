import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { Photo } from '@/types/photo';
import { formatDate } from '@/utils/format';

import { PhotoImage } from './PhotoImage';

export function PhotoCard({ photo }: { photo: Photo }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <PhotoImage photo={photo} contentFit="contain" style={styles.image} />
      {photo.createdAt !== null && (
        <Text style={[typography.secondary, styles.date, { color: colors.textSecondary }]}>
          {formatDate(photo.createdAt)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.lg, overflow: 'hidden' },
  image: { flex: 1 },
  date: { textAlign: 'center', padding: spacing.sm },
});
