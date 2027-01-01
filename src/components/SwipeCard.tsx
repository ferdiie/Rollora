import { type Ref, useRef } from 'react';
import { type GestureResponderEvent, Pressable, StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';

import { PhotoCard } from './PhotoCard';
import { Swipeable, type SwipeableHandle } from './Swipeable';

/** A finger that moved further than this was swiping, not tapping. */
const TAP_DISTANCE = 10;

interface SwipeCardProps {
  photo: Photo;
  /** False for the next photo, which waits underneath. */
  active: boolean;
  /** Returns false if the decision was not recorded, which brings the photo back. */
  onDecide: (decision: Decision) => boolean;
  onOpen: () => void;
  /** Left out when there is nothing to compare with. */
  onCompare?: () => void;
  drag: SharedValue<number>;
  ref?: Ref<SwipeableHandle>;
}

export function SwipeCard({ photo, active, onOpen, onCompare, ...swipeable }: SwipeCardProps) {
  const touchedAt = useRef<{ x: number; y: number } | null>(null);

  const touch = ({ nativeEvent }: GestureResponderEvent) => {
    touchedAt.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
  };
  // A very quick swipe can be over before it is recognised as one.
  const tap = ({ nativeEvent }: GestureResponderEvent) => {
    const from = touchedAt.current;
    if (from && Math.hypot(nativeEvent.pageX - from.x, nativeEvent.pageY - from.y) > TAP_DISTANCE) return;
    onOpen();
  };

  return (
    <Swipeable active={active} onHold={onCompare} rightLabel="Keep" leftLabel="Trash" {...swipeable}>
      {/* The whole photo reacts too. VoiceOver uses the labelled buttons on the photo. */}
      <Pressable
        accessible={false}
        disabled={!active}
        onPressIn={touch}
        onPress={tap}
        style={styles.fill}>
        <PhotoCard
          photo={photo}
          caption={active}
          onOpen={active ? onOpen : undefined}
          onCompare={active ? onCompare : undefined}
        />
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
