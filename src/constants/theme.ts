import type { ColorSchemeName, TextStyle } from 'react-native';

import { palette } from './colors';

export interface Theme {
  dark: boolean;
  colors: {
    primary: string;
    onPrimary: string;
    keep: string;
    delete: string;
    /** Borders and icons only: too faint for text on light backgrounds. */
    neutral: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
  };
}

const sharedColors = {
  primary: palette.blue,
  onPrimary: palette.white,
  keep: palette.green,
  delete: palette.red,
  neutral: palette.gray,
};

export const lightTheme: Theme = {
  dark: false,
  colors: {
    ...sharedColors,
    background: palette.white,
    surface: palette.lightGray,
    text: palette.nearBlack,
    textSecondary: '#4B5563',
  },
};

export const darkTheme: Theme = {
  dark: true,
  colors: {
    ...sharedColors,
    background: palette.nearBlack,
    surface: palette.darkGray,
    text: palette.white,
    textSecondary: palette.gray,
  },
};

export function getTheme(scheme: ColorSchemeName | null | undefined): Theme {
  return scheme === 'dark' ? darkTheme : lightTheme;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 20 } as const;

/** Uses the system font (SF Pro) because no font family is set. */
export const typography = {
  title: { fontSize: 28, fontWeight: '700' },
  section: { fontSize: 20, fontWeight: '600' },
  body: { fontSize: 17, fontWeight: '400' },
  secondary: { fontSize: 14, fontWeight: '400' },
  button: { fontSize: 17, fontWeight: '600' },
} as const satisfies Record<string, TextStyle>;
