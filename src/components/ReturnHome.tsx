import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';

/** Rendered in place of a screen that can't work without photos. Home explains what to do. */
export function ReturnHome() {
  const router = useRouter();
  useFocusEffect(useCallback(() => router.dismissTo('/'), [router]));
  return null;
}
