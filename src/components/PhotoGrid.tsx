import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { Photo } from '@/types/photo';
import { formatDate } from '@/utils/format';

import { IconButton } from './IconButton';
import { PhotoImage } from './PhotoImage';

interface PhotoGridProps {
  photos: Photo[];
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}

export function PhotoGrid({ photos, onOpen, onRemove }: PhotoGridProps) {
  const { colors } = useTheme();

  return (
    <FlatList
      data={photos}
      numColumns={3}
      keyExtractor={(photo) => photo.id}
      contentContainerStyle={styles.grid}
      renderItem={({ item, index }) => {
        const taken = item.createdAt === null ? '' : `, ${formatDate(item.createdAt)}`;
        const name = `photo ${index + 1}${taken}`;
        return (
          <View style={styles.cell}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View ${name}`}
              onPress={() => onOpen(item.id)}
              style={[styles.tile, { backgroundColor: colors.surface }]}>
              <PhotoImage photo={item} contentFit="cover" compact style={styles.image} />
            </Pressable>
            <View style={styles.remove}>
              <IconButton symbol="xmark" label={`Remove ${name}`} onPress={() => onRemove(item.id)} />
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  grid: { paddingHorizontal: spacing.md },
  cell: { width: '33.333%', aspectRatio: 1, padding: spacing.xs },
  tile: { flex: 1, borderRadius: radius.sm, overflow: 'hidden' },
  image: { flex: 1 },
  remove: { position: 'absolute', top: spacing.sm, right: spacing.sm },
});
