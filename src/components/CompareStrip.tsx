import { memo, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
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

  /**
   * Photos this row asked for that are not on screen yet, oldest first. It must not scroll to them
   * again under the finger, and a busy phone can be a few behind.
   */
  const asked = useRef<number[]>([]);
  /** Until then the row is moving by itself, past photos that nobody chose. */
  const followingUntil = useRef(0);

  useEffect(() => {
    const arrived = asked.current.lastIndexOf(index);
    asked.current = asked.current.slice(arrived + 1);
    if (arrived >= 0) return;
    asked.current = [];
    followingUntil.current = Date.now() + FOLLOW_MS;
    list.current?.scrollToOffset({ offset: index * STEP });
  }, [index]);

  /** Going there and straight back changes nothing on screen, so nothing else clears it. */
  const forgetArrived = () => {
    if (asked.current.at(-1) === index) asked.current = [];
  };

  const slide = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Date.now() < followingUntil.current) return;
    const middle = Math.round(nativeEvent.contentOffset.x / STEP);
    const next = Math.max(0, Math.min(photos.length - 1, middle));
    if (next === (asked.current.at(-1) ?? index)) return;
    asked.current.push(next);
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
      onScrollBeginDrag={() => {
        followingUntil.current = 0;
        forgetArrived();
      }}
      onMomentumScrollEnd={forgetArrived}
      onScroll={slide}
      scrollEventThrottle={16}
      // Always comes to rest with a photo in the middle.
      snapToInterval={STEP}
      // Android's normal glide runs far past the finger, and past photos too fast to see them.
      decelerationRate={Platform.OS === 'android' ? 'fast' : 'normal'}
      testID="compare-strip"
      style={styles.strip}
      contentContainerStyle={{ paddingHorizontal: (width - SIZE) / 2 }}
      renderItem={({ item, index: position }) => (
        <SmallPhoto
          photo={item}
          position={position}
          selected={position === index}
          decision={decisionOf(item.id)}
          label={`Go to ${describe(position)}`}
          onPress={onIndexChange}
        />
      )}
    />
  );
}

interface SmallPhotoProps {
  photo: Photo;
  position: number;
  selected: boolean;
  decision: Decision | null;
  label: string;
  onPress: (position: number) => void;
}

/** Skips the work when nothing about it changed, which keeps the row smooth under a quick finger. */
const SmallPhoto = memo(function SmallPhoto({ photo, position, selected, decision, label, onPress }: SmallPhotoProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => onPress(position)}
      style={[styles.small, { borderColor: selected ? palette.white : 'transparent' }]}>
      <PhotoImage
        photo={photo}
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
});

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
