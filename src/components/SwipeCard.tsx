import type { Ref } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';

import { PhotoCard } from './PhotoCard';
import { Swipeable, type SwipeableHandle } from './Swipeable';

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
  return (
    <Swipeable active={active} rightLabel="Keep" leftLabel="Trash" {...swipeable}>
      {/* The whole photo reacts too. VoiceOver uses the labelled buttons on the photo. */}
      <Pressable
        accessible={false}
        disabled={!active}
        onPress={onOpen}
        onLongPress={onCompare}
        delayLongPress={350}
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
