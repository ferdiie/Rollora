import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { palette } from '@/constants/colors';
import { spacing } from '@/constants/theme';
import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';

import { Icon } from './Icon';
import { PhotoImage } from './PhotoImage';

const SIZE = 52;
const GAP = 6;
const STEP = SIZE + GAP;
/** Enough for the row to reach the current photo by itself. */
const FOLLOW_MS = 400;

interface CompareStripProps {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number) => void;
  decisionOf: (photoId: string) => Decision | null;
  describe: (index: number) => string;
}

/** Small photos to slide or jump between. The one in the middle is the one on screen. */
export function CompareStrip({ photos, index, onIndexChange, decisionOf, describe }: CompareStripProps) {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Photo>>(null);
  const [first] = useState(index);

  /** The photo this row put on screen, which it must not scroll to again under the finger. */
  const slidTo = useRef<number | null>(null);
  /** Until then the row is moving by itself, past photos that nobody chose. */
  const followingUntil = useRef(0);

  useEffect(() => {
    if (slidTo.current === index) return;
    slidTo.current = null;
    followingUntil.current = Date.now() + FOLLOW_MS;
    list.current?.scrollToOffset({ offset: index * STEP });
  }, [index]);

  const slide = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Date.now() < followingUntil.current) return;
    const middle = Math.round(nativeEvent.contentOffset.x / STEP);
    const next = Math.max(0, Math.min(photos.length - 1, middle));
    if (next === index) return;
    slidTo.current = next;
    onIndexChange(next);
  };

  return (
    <FlatList
      ref={list}
      horizontal
      data={photos}
      // Choices change what the small photos show.
      extraData={[index, decisionOf]}
      keyExtractor={(photo) => photo.id}
      initialScrollIndex={first}
      getItemLayout={(_, position) => ({ length: STEP, offset: position * STEP, index: position })}
      showsHorizontalScrollIndicator={false}
      onScrollBeginDrag={() => void (followingUntil.current = 0)}
      onScroll={slide}
      scrollEventThrottle={16}
      // Always comes to rest with a photo in the middle.
      snapToInterval={STEP}
      testID="compare-strip"
      style={styles.strip}
      contentContainerStyle={{ paddingHorizontal: (width - SIZE) / 2 }}
      renderItem={({ item, index: position }) => {
        const decision = decisionOf(item.id);
        const selected = position === index;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Go to ${describe(position)}`}
            accessibilityState={{ selected }}
            onPress={() => onIndexChange(position)}
            style={[styles.small, { borderColor: selected ? palette.white : 'transparent' }]}>
            <PhotoImage
              photo={item}
              contentFit="cover"
              style={[styles.image, decision === 'delete' && styles.trashed]}
              renderFailure={() => (
                <View style={styles.failure}>
                  <Icon name="photoGone" size={22} color={palette.silver} />
                </View>
              )}
            />
            {decision && (
              <View style={[styles.mark, { backgroundColor: decision === 'keep' ? palette.sage : palette.white }]}>
                <Icon
                  name={decision === 'keep' ? 'heart' : 'trash'}
                  size={11}
                  color={decision === 'keep' ? palette.white : palette.ink}
                />
              </View>
            )}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, height: SIZE + spacing.xs },
  small: { width: SIZE, height: SIZE, marginRight: GAP, borderWidth: 2, borderRadius: 12, padding: 2 },
  image: { flex: 1, borderRadius: 8, backgroundColor: palette.charcoal },
  trashed: { opacity: 0.45 },
  failure: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mark: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 19,
    height: 19,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
