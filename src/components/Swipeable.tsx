import { type ReactNode, type Ref, useEffect, useImperativeHandle } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { GestureDetector, useCompetingGestures, useLongPressGesture, usePanGesture } from 'react-native-gesture-handler';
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

import { palette } from '@/constants/colors';
import { radius, spacing } from '@/constants/theme';
import type { Decision } from '@/types/review';
import { swipeOutcome } from '@/utils/swipe';

import { AppText } from './AppText';

const LEAVE_MS = 180;
const HOLD_MS = 350;
const MAX_TILT_DEGREES = 13;
/** How far a card follows a swipe that leads nowhere. */
const RESISTANCE = 0.25;
/** How the next card peeks out above the current one. */
const WAITING_SCALE = 0.94;
const WAITING_OFFSET = -10;

export interface SwipeableHandle {
  /** Slides the card away as if it had been swiped. */
  swipe: (decision: Decision) => void;
}

interface SwipeableProps {
  children: ReactNode;
  /** False for the next card, which waits underneath. */
  active: boolean;
  /** Returns false if the decision was not recorded, which brings the card back. */
  onDecide: (decision: Decision) => boolean;
  /** Called when the card is held still. */
  onHold?: () => void;
  /** From -1 (left) to 1 (right). The current card writes it, and the rest of the screen follows. */
  drag: SharedValue<number>;
  /** What each side does. A card without a left side springs back from it. */
  rightLabel: string;
  leftLabel?: string;
  ref?: Ref<SwipeableHandle>;
}

/** A card that can be swiped away. Fills its parent. */
export function Swipeable({ children, active, onDecide, onHold, drag, rightLabel, leftLabel, ref }: SwipeableProps) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);
  const leaving = useSharedValue(false);
  const rightOnly = leftLabel === undefined;

  useEffect(() => {
    if (!active) return;
    scheduleOnUI(() => {
      'worklet';
      drag.set(0);
      // A quick swipe can be under way, or over, before the card before it made room.
      if (leaving.get()) drag.set(withTiming(Math.sign(x.get()), { duration: LEAVE_MS }));
    });
  }, [active, drag, leaving, x]);

  const finish = (decision: Decision) => {
    if (onDecide(decision)) return;
    leaving.set(false);
    x.set(withSpring(0));
    drag.set(withSpring(0));
  };

  const leave = (decision: Decision) => {
    'worklet';
    if (leaving.get()) return;
    leaving.set(true);
    if (reduceMotion) {
      scheduleOnRN(finish, decision);
      return;
    }
    const side = decision === 'keep' ? 1 : -1;
    if (active) drag.set(withTiming(side, { duration: LEAVE_MS }));
    x.set(
      withTiming(side * width * 1.3, { duration: LEAVE_MS }, (finished) => {
        if (finished) scheduleOnRN(finish, decision);
      })
    );
  };

  useImperativeHandle(ref, () => ({
    swipe: (decision) => {
      if (active) scheduleOnUI(leave, decision);
    },
  }));

  /** The waiting card can be swiped as soon as the one above it is on its way out. */
  const swipeable = () => {
    'worklet';
    return !leaving.get() && (active || drag.get() !== 0 || x.get() !== 0);
  };

  const pan = usePanGesture({
    testID: active ? 'swipe-card' : 'next-swipe-card',
    // Small movements still count as a tap, which can open the card.
    activeOffsetX: [-12, 12],
    onUpdate: ({ translationX }) => {
      'worklet';
      if (!swipeable()) return;
      const moved = rightOnly && translationX < 0 ? translationX * RESISTANCE : translationX;
      x.set(moved);
      if (active) drag.set(Math.max(-1, Math.min(1, moved / (width * 0.4))));
    },
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      'worklet';
      if (!swipeable()) return;
      const decision = canceled ? null : swipeOutcome(translationX, velocityX, width);
      if (decision && !(rightOnly && decision === 'delete')) {
        leave(decision);
        return;
      }
      x.set(withSpring(0));
      if (active) drag.set(withSpring(0));
    },
  });

  // Recognised together with the swipe: a timer of its own could go off in the middle of a quick one.
  const hold = useLongPressGesture({
    testID: active ? 'hold-card' : undefined,
    minDuration: HOLD_MS,
    maxDistance: 10,
    onActivate: () => {
      'worklet';
      if (active && onHold && !leaving.get() && x.get() === 0) scheduleOnRN(onHold);
    },
  });
  const either = useCompetingGestures(pan, hold);
  // Left out rather than disabled: in browsers, a disabled one lets the page scroll under the swipe.
  const gesture = onHold ? either : pan;

  const cardStyle = useAnimatedStyle(() => {
    const tilt = reduceMotion ? 0 : (x.get() / width) * MAX_TILT_DEGREES;
    if (!active) {
      const progress = Math.min(1, Math.abs(drag.get()));
      return {
        transform: [
          { translateX: x.get() },
          { translateY: WAITING_OFFSET * (1 - progress) },
          { rotate: `${tilt}deg` },
          { scale: WAITING_SCALE + (1 - WAITING_SCALE) * progress },
        ],
      };
    }
    return { transform: [{ translateX: x.get() }, { rotate: `${tilt}deg` }] };
  });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        accessibilityElementsHidden={!active}
        importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
        style={[StyleSheet.absoluteFill, !active && styles.waiting, cardStyle]}>
        {children}
        <Stamp x={x} width={width} direction={1} label={rightLabel} color={palette.sage} />
        {leftLabel && <Stamp x={x} width={width} direction={-1} label={leftLabel} color={palette.ink} />}
      </Animated.View>
    </GestureDetector>
  );
}

interface StampProps {
  x: SharedValue<number>;
  width: number;
  direction: 1 | -1;
  label: string;
  color: string;
}

/** Shows what letting go would do. */
function Stamp({ x, width, direction, label, color }: StampProps) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(x.get() * direction, [0, width * 0.25], [0, 1], 'clamp'),
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.stamp,
        // On the trailing side, which stays on screen the longest.
        direction > 0 ? styles.right : styles.left,
        { backgroundColor: color },
        style,
      ]}>
      <AppText variant="stamp" style={styles.stampText}>
        {label}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  waiting: { transformOrigin: 'top' },
  stamp: {
    position: 'absolute',
    top: 28,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  right: { left: spacing.lg, transform: [{ rotate: '-10deg' }] },
  left: { right: spacing.lg, transform: [{ rotate: '6deg' }] },
  stampText: { color: palette.white },
});
