import { useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { getDemoNote, subscribeToDemoNote } from '@/services/demoNote';

import { AppText } from './AppText';
import { TextButton } from './TextButton';

/** The address of the demo itself, saved before the visitor opens another screen. */
const START = window.location.href;

// Browsers drag pictures and select text, which would stop a mouse from swiping a card.
document.addEventListener('dragstart', (event) => event.preventDefault());
document.documentElement.style.userSelect = 'none';
// Holding a picture opens the browser's menu, which would cover Compare.
document.addEventListener('contextmenu', (event) => event.preventDefault());
document.documentElement.style.setProperty('-webkit-touch-callout', 'none');

// Browsers also count a drag as a click, which would open the photo that was just swiped.
const DRAG_DISTANCE = 12;
let pressedAt = { x: 0, y: 0 };
document.addEventListener('pointerdown', ({ clientX, clientY }) => {
  pressedAt = { x: clientX, y: clientY };
}, true);
document.addEventListener('click', (event) => {
  // Keyboards and screen readers click without a pointer, which has a detail of 0.
  if (event.detail === 0) return;
  if (Math.hypot(event.clientX - pressedAt.x, event.clientY - pressedAt.y) > DRAG_DISTANCE) event.stopPropagation();
}, true);

/** Reminds visitors that nothing here is real, and starts over because nothing is saved. */
export function DemoBar() {
  const { colors } = useTheme();
  const note = useSyncExternalStore(subscribeToDemoNote, getDemoNote);

  return (
    <View style={[styles.bar, { backgroundColor: colors.card }]}>
      <AppText variant="control" accessibilityLiveRegion="polite" style={styles.text}>
        {note ?? 'Demo with sample photos'}
      </AppText>
      <TextButton underlined label="Restart" onPress={() => window.location.replace(START)} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  text: { flex: 1 },
});
