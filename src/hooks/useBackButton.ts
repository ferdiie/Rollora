import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/** Replaces what Android's Back button does while this is on screen. `null` leaves it alone. */
export function useBackButton(onBack: (() => void) | null) {
  useEffect(() => {
    if (!onBack) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);
}
