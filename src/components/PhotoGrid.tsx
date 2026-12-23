import type { ReactElement } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { palette } from '@/constants/colors';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { Photo } from '@/types/photo';
import { formatDate } from '@/utils/format';

import { CircleButton } from './CircleButton';
import { PhotoImage } from './PhotoImage';

interface PhotoGridProps {
  photos: Photo[];
  header: ReactElement;
  onOpen: (id: string) => void;
  onKeep: (id: string) => void;
}

export function PhotoGrid({ photos, header, onOpen, onKeep }: PhotoGridProps) {
  const { colors } = useTheme();

  return (
    <FlatList
      data={photos}
      numColumns={2}
      keyExtractor={(photo) => photo.id}
      ListHeaderComponent={header}
      contentContainerStyle={styles.grid}
      columnWrapperStyle={styles.row}
      renderItem={({ item, index }) => {
        const taken = item.createdAt === null ? '' : `, ${formatDate(item.createdAt)}`;
        const name = `photo ${index + 1}${taken}`;
        return (
          <View style={styles.cell}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View ${name}`}
              onPress={() => onOpen(item.id)}
              style={[styles.tile, { backgroundColor: colors.card }]}>
              <PhotoImage
                photo={item}
                contentFit="cover"
                style={styles.fill}
                renderFailure={(retry) => (
                  <View style={styles.failure}>
                    <CircleButton
                      icon="refresh"
                      label={`Try loading ${name} again`}
                      onPress={retry}
                      size={46}
                      iconSize={24}
                      color={colors.text}
                      backgroundColor={colors.control}
                    />
                  </View>
                )}
              />
            </Pressable>
            <View style={styles.heart}>
              <CircleButton
                icon="heart"
                label={`Keep ${name}`}
                onPress={() => onKeep(item.id)}
                size={46}
                iconSize={21}
                color={palette.sage}
                backgroundColor={palette.white}
                shadow
              />
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  grid: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: 10 },
  row: { gap: 10 },
  // Half the width, so that a single last photo keeps its size.
  cell: { flex: 1, maxWidth: '48.6%', aspectRatio: 174 / 208 },
  tile: { flex: 1, borderRadius: radius.tile, overflow: 'hidden' },
  fill: { flex: 1 },
  failure: { flex: 1, alignItems: 'center', paddingTop: spacing.xl },
  heart: { position: 'absolute', right: 8, bottom: 8 },
});
