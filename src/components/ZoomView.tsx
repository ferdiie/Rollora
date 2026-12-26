import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

/** Fills the space it is given, and zooms with two fingers. */
export function ZoomView({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={styles.content}
      maximumZoomScale={4}
      centerContent
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { width: '100%', height: '100%' },
});
