import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { radius } from '@/constants/theme';

interface StackEdgesProps {
  color: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** A card with the top edges of two more behind it. */
export function CardStack({ color, children, style }: StackEdgesProps) {
  return (
    <View style={[styles.stack, style]}>
      <View style={[styles.edge, styles.back, { backgroundColor: color }]} />
      <View style={[styles.edge, styles.middle, { backgroundColor: color }]} />
      <View style={[styles.front, { backgroundColor: color }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { flex: 1, marginHorizontal: 12, paddingTop: 20 },
  edge: { position: 'absolute', height: 80, borderRadius: radius.photo },
  back: { top: 0, left: 22, right: 22, opacity: 0.3 },
  middle: { top: 10, left: 11, right: 11, opacity: 0.55 },
  front: { flex: 1, borderRadius: radius.photo, overflow: 'hidden' },
});
