import { createContext, use } from 'react';
import { useColorScheme } from 'react-native';

import { getTheme, type Theme } from '@/constants/theme';

import { useSettings } from './useSettings';

/** Fixes the theme for part of the app, such as the always-dark photo preview. */
export const ThemeOverride = createContext<Theme | null>(null);

export function useTheme(): Theme {
  const override = use(ThemeOverride);
  const { appearance } = useSettings().settings;
  const scheme = useColorScheme();
  return override ?? getTheme(appearance === 'system' ? scheme : appearance);
}
