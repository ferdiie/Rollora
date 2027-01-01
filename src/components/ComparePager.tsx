import { useEffect, useLayoutEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { palette } from '@/constants/colors';
import { deviceText } from '@/constants/deviceText';
import { radius, spacing } from '@/constants/theme';
import type { Photo } from '@/types/photo';
import type { Decision } from '@/types/review';
import { pageTurn } from '@/utils/nearby';

import { AppText } from './AppText';
import { GestureZoomView } from './GestureZoomView';
import { Icon } from './Icon';
import { PhotoImage } from './PhotoImage';
import { TextButton } from './TextButton';

const TURN_MS = 200;
/** Small versions of this many photos on each side are ready, for sliding past them quickly. */
const PREVIEWS = 4;
/** Full photos load once the same one has been on screen for this long. */
const REST_MS = 150;
/** How far the first and last photo follow a drag that leads nowhere. */
const RESISTANCE = 0.25;

interface ComparePagerProps {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number) => void;
  decisionOf: (photoId: string) => Decision | null;
  /** Describes a photo to screen readers. */
  describe: (index: number) => string;
}

/** One photo at a time, with its neighbours ready on both sides. Swiping only looks. */
export function ComparePager({ photos, index, onIndexChange, decisionOf, describe }: ComparePagerProps) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [zoomedId, setZoomedId] = useState<string | null>(null);
  const offset = useSharedValue(index * width);
  const start = useSharedValue(0);
  /** Where the last turn is heading, so that the effect below leaves it alone. */
  const target = useSharedValue(index * width);
  const last = photos.length - 1;
  const zoomed = zoomedId === photos[index].id;
  // A jump away from a zoomed photo.
  if (zoomedId && !zoomed) setZoomedId(null);

  const [restedAt, setRestedAt] = useState(index);
  useEffect(() => {
    const timer = setTimeout(() => setRestedAt(index), REST_MS);
    return () => clearTimeout(timer);
  }, [index]);

  // Jumps, a photo that disappeared, and a resized window. There is nothing to slide past.
  useLayoutEffect(() => {
    // Asking for the target from here would hold up a quick slide.
    scheduleOnUI(() => {
      'worklet';
      if (target.get() === index * width) return;
      target.set(index * width);
      offset.set(index * width);
    });
  }, [index, width, offset, target]);

  const pan = usePanGesture({
    testID: 'compare-pager',
    enabled: !zoomed,
    maxPointers: 1,
    activeOffsetX: [-12, 12],
    onActivate: () => {
      'worklet';
      start.set(offset.get());
    },
    onUpdate: ({ translationX }) => {
      'worklet';
      const wanted = start.get() - translationX;
      const inside = Math.max(0, Math.min(last * width, wanted));
      offset.set(inside + (wanted - inside) * RESISTANCE);
    },
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      'worklet';
      const turn = canceled ? 0 : pageTurn(translationX, velocityX, width);
      const next = Math.max(0, Math.min(last, index + turn));
      target.set(next * width);
      offset.set(reduceMotion ? next * width : withTiming(next * width, { duration: TURN_MS }));
      if (next !== index) scheduleOnRN(onIndexChange, next);
    },
  });

  const track = useAnimatedStyle(() => ({ transform: [{ translateX: -offset.get() }] }));

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.window}>
        <Animated.View style={[StyleSheet.absoluteFill, track]}>
          {photos.map((photo, position) => {
            if (Math.abs(position - index) > PREVIEWS) return null;
            const near = Math.abs(position - index) <= 1 && Math.abs(position - restedAt) <= 1;
            const active = position === index;
            const decision = decisionOf(photo.id);
            return (
              <View
                key={photo.id}
                testID={active ? 'compare-photo' : undefined}
                accessibilityElementsHidden={!active}
                importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
                style={[styles.page, { width, left: position * width }]}>
                <GestureZoomView
                  paging={{
                    active,
                    zoomed: active && zoomed,
                    onZoomChange: (isZoomed) => setZoomedId(isZoomed ? photo.id : null),
                  }}>
                  <PhotoImage
                    photo={photo}
                    contentFit="contain"
                    preview={near ? 'first' : 'only'}
                    style={styles.fill}
                    renderFailure={(retry) => (
                      <View style={styles.message}>
                        <AppText variant="statusTitle" style={styles.centered}>
                          {"This photo didn't load"}
                        </AppText>
                        <AppText style={styles.centered}>{deviceText.photoFailed}</AppText>
                        <TextButton underlined label="Try again" onPress={retry} />
                      </View>
                    )}>
                    <View
                      accessible
                      accessibilityRole="adjustable"
                      accessibilityLabel={describe(position)}
                      accessibilityActions={[
                        { name: 'increment', label: 'Next photo' },
                        { name: 'decrement', label: 'Previous photo' },
                      ]}
                      onAccessibilityAction={({ nativeEvent }) => {
                        const next = position + (nativeEvent.actionName === 'increment' ? 1 : -1);
                        if (next >= 0 && next <= last) onIndexChange(next);
                      }}
                      style={StyleSheet.absoluteFill}
                    />
                  </PhotoImage>
                </GestureZoomView>
                {decision && <Badge decision={decision} />}
              </View>
            );
          })}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function Badge({ decision }: { decision: Decision }) {
  const keep = decision === 'keep';
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.badge, { backgroundColor: keep ? palette.sage : palette.white }]}>
      <Icon name={keep ? 'heart' : 'trash'} size={17} color={keep ? palette.white : palette.ink} />
      <AppText variant="pill" style={{ color: keep ? palette.white : palette.ink }}>
        {keep ? 'Keeping' : 'In trash'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  window: { flex: 1, overflow: 'hidden' },
  page: { position: 'absolute', top: 0, bottom: 0 },
  fill: { flex: 1 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: spacing.lg },
  centered: { textAlign: 'center' },
  badge: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
});
