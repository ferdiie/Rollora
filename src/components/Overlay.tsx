import { createContext, type ReactNode, use, useEffect, useId, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

interface Controls {
  show: (id: string, content: ReactNode) => void;
  hide: (id: string) => void;
}

const OverlayContext = createContext<Controls | null>(null);

/** Draws overlays above everything, including the tab bar. The latest one shows. */
export function OverlayHost({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<{ id: string; content: ReactNode } | null>(null);
  const controls = useMemo<Controls>(
    () => ({
      show: (id, content) => setCurrent({ id, content }),
      // An overlay that closes must not take down the one that replaced it.
      hide: (id) => setCurrent((shown) => (shown?.id === id ? null : shown)),
    }),
    []
  );

  return (
    <OverlayContext value={controls}>
      <View
        style={styles.fill}
        accessibilityElementsHidden={current !== null}
        importantForAccessibility={current ? 'no-hide-descendants' : 'auto'}>
        {children}
      </View>
      {current && (
        <View key={current.id} style={StyleSheet.absoluteFill} accessibilityViewIsModal>
          {current.content}
        </View>
      )}
    </OverlayContext>
  );
}

/** Shows its children above the whole app for as long as it is rendered. */
export function Overlay({ children }: { children: ReactNode }) {
  const id = useId();
  const controls = use(OverlayContext);
  if (!controls) throw new Error('Overlay must be used inside OverlayHost');
  useEffect(() => controls.show(id, children), [controls, id, children]);
  useEffect(() => () => controls.hide(id), [controls, id]);
  return null;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
