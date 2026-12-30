import * as Haptics from 'expo-haptics';
import { useMemo } from 'react';

import type { Decision } from '@/types/review';

import { useSettings } from './useSettings';

/** Haptics are a bonus: if the phone can't play them, carry on without. */
async function play(feedback: () => Promise<void>) {
  try {
    await feedback();
  } catch {
    // Nothing to do.
  }
}

/** Vibration for things that really happened, when the user wants it. */
export function useHaptics() {
  const { haptics } = useSettings().settings;

  return useMemo(() => {
    const feedback = (start: () => Promise<void>) => {
      if (haptics) void play(start);
    };
    return {
      /** Marking for deletion feels stronger than keeping. */
      decided: (decision: Decision) =>
        feedback(() =>
          Haptics.impactAsync(
            decision === 'keep' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium
          )
        ),
      /** A long press was long enough. */
      held: () => feedback(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
      undone: () => feedback(() => Haptics.selectionAsync()),
      deleted: () =>
        feedback(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
      /** Shows what haptics feel like when they are switched on. */
      sample: () => void play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
    };
  }, [haptics]);
}
