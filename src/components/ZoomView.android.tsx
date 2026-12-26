import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { limitOffset, limitZoom } from '@/utils/zoom';

/** Fills the space it is given, and zooms with two fingers. Android's own scroll view can't. */
export function ZoomView({ children }: { children: ReactNode }) {
  const size = useSharedValue({ width: 0, height: 0 });
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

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
    onUpdate: ({ changeX, changeY }) => {
      'worklet';
      place(x.get() + changeX, y.get() + changeY);
    },
  });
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
