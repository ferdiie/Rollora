import { type ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { limitOffset, limitZoom } from '@/utils/zoom';

interface GestureZoomViewProps {
  children: ReactNode;
  /**
   * For a photo between others. Until it is zoomed in, one finger is left for moving between them,
   * and it returns to its normal size when another one is shown.
   */
  paging?: { active: boolean; zoomed: boolean; onZoomChange: (zoomed: boolean) => void };
}

/** Fills the space it is given, and zooms with two fingers. */
export function GestureZoomView({ children, paging }: GestureZoomViewProps) {
  const size = useSharedValue({ width: 0, height: 0 });
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  const waiting = paging?.active === false;
  useEffect(() => {
    if (!waiting) return;
    zoom.set(1);
    x.set(0);
    y.set(0);
  }, [waiting, x, y, zoom]);

  /** Keeps the photo's edges from coming loose, also when zooming out. */
  const place = (nextX: number, nextY: number) => {
    'worklet';
    const { width, height } = size.get();
    x.set(limitOffset(nextX, width, zoom.get()));
    y.set(limitOffset(nextY, height, zoom.get()));
  };

  const pinch = usePinchGesture({
    onUpdate: ({ scaleChange }) => {
      'worklet';
      const before = zoom.get();
      zoom.set(limitZoom(before * scaleChange));
      const change = zoom.get() / before;
      place(x.get() * change, y.get() * change);
    },
  });
  const pan = usePanGesture({
    minPointers: paging && !paging.zoomed ? 2 : 1,
    onUpdate: ({ changeX, changeY }) => {
      'worklet';
      place(x.get() + changeX, y.get() + changeY);
    },
  });
  const onZoomChange = paging?.onZoomChange;
  useAnimatedReaction(
    () => zoom.get() > 1.01,
    (zoomed, before) => {
      if (onZoomChange && before !== null && zoomed !== before) scheduleOnRN(onZoomChange, zoomed);
    }
  );
  const gesture = useSimultaneousGestures(pinch, pan);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.window} onLayout={({ nativeEvent }) => size.set(nativeEvent.layout)}>
        <Animated.View style={[styles.fill, style]}>{children}</Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  window: { flex: 1, overflow: 'hidden' },
  fill: { flex: 1 },
});
