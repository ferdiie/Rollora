import { type SFSymbol, SymbolView } from 'expo-symbols';
import { type Ref, useImperativeHandle } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';
import { swipeOutcome } from '@/utils/swipe';

import { PhotoCard } from './PhotoCard';

const LEAVE_MS = 180;
const MAX_TILT_DEGREES = 8;

export interface SwipeCardHandle {
  /** Slides the photo away as if it had been swiped. */
  swipe: (decision: Decision) => void;
}

interface SwipeCardProps {
  photo: Photo;
  /** False for the next photo, which waits underneath. */
  active: boolean;
  /** Returns false if the decision was not recorded, which brings the photo back. */
  onDecide: (decision: Decision) => boolean;
  onOpen: () => void;
  ref?: Ref<SwipeCardHandle>;
}

export function SwipeCard({ photo, active, onDecide, onOpen, ref }: SwipeCardProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);
  const leaving = useSharedValue(false);

  const finish = (decision: Decision) => {
    if (onDecide(decision)) return;
    leaving.set(false);
    x.set(withSpring(0));
  };

  const leave = (decision: Decision) => {
    'worklet';
    if (leaving.get()) return;
    leaving.set(true);
    if (reduceMotion) {
      scheduleOnRN(finish, decision);
      return;
    }
    const target = (decision === 'keep' ? 1 : -1) * width * 1.3;
    x.set(
      withTiming(target, { duration: LEAVE_MS }, (finished) => {
        if (finished) scheduleOnRN(finish, decision);
      })
    );
  };

  useImperativeHandle(ref, () => ({
    swipe: (decision) => {
      if (active) scheduleOnUI(leave, decision);
    },
  }));

  const pan = usePanGesture({
    testID: active ? 'swipe-card' : undefined,
    enabled: active,
    // Small movements still count as a tap, which opens the photo.
    activeOffsetX: [-12, 12],
    onUpdate: ({ translationX }) => {
      'worklet';
      if (!leaving.get()) x.set(translationX);
    },
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      'worklet';
      if (leaving.get()) return;
      const decision = canceled ? null : swipeOutcome(translationX, velocityX, width);
      if (decision) leave(decision);
      else x.set(withSpring(0));
    },
  });

  const cardStyle = useAnimatedStyle(() => {
    const tilt = reduceMotion ? 0 : (x.get() / width) * MAX_TILT_DEGREES;
    return { transform: [{ translateX: x.get() }, { rotate: `${tilt}deg` }] };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityElementsHidden={!active}
        style={[StyleSheet.absoluteFill, cardStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View photo full screen"
          disabled={!active}
          onPress={onOpen}
          style={styles.fill}>
          <PhotoCard photo={photo} />
        </Pressable>
        <Badge x={x} width={width} direction={1} symbol="checkmark" color={colors.keep} />
        <Badge x={x} width={width} direction={-1} symbol="trash.fill" color={colors.delete} />
      </Animated.View>
    </GestureDetector>
  );
}

interface BadgeProps {
  x: SharedValue<number>;
  width: number;
  direction: 1 | -1;
  symbol: SFSymbol;
  color: string;
}

/** Shows what letting go would do. */
function Badge({ x, width, direction, symbol, color }: BadgeProps) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(x.get() * direction, [0, width * 0.3], [0, 1], 'clamp'),
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.badge,
        // The badge sits on the trailing side, which stays on screen the longest.
        direction > 0 ? { left: spacing.lg } : { right: spacing.lg },
        { backgroundColor: color },
        style,
      ]}>
      <SymbolView name={symbol} size={32} weight="bold" tintColor={colors.onPrimary} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  badge: {
    position: 'absolute',
    top: spacing.lg,
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
