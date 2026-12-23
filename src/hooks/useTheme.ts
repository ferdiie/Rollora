import { useColorScheme } from 'react-native';

import { getTheme, type Theme } from '@/constants/theme';

export function useTheme(): Theme {
  return getTheme(useColorScheme());
}
