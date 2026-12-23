import type { ColorSchemeName, TextStyle } from 'react-native';

import { palette } from './colors';

export interface Theme {
  dark: boolean;
  colors: {
    background: string;
    /** Cards and quiet areas. */
    card: string;
    /** Controls that sit on a card. */
    control: string;
    text: string;
    textSecondary: string;
    /** Filled areas and buttons, with `onAccent` text. */
    accent: string;
    onAccent: string;
    /** Green text and icons on the background or a card. */
    accentText: string;
    /** The strongest button, used for the trash. */
    strong: string;
    onStrong: string;
    destructive: string;
    /** Covers the screen behind a sheet. */
    scrim: string;
  };
}

const sharedColors = {
  accent: palette.sage,
  onAccent: palette.white,
  destructive: palette.red,
  scrim: 'rgba(10, 10, 30, 0.6)',
};

export const lightTheme: Theme = {
  dark: false,
  colors: {
    ...sharedColors,
    background: palette.white,
    card: palette.mist,
    control: palette.white,
    text: palette.ink,
    textSecondary: palette.slate,
    accentText: palette.sage,
    strong: palette.ink,
    onStrong: palette.white,
  },
};

export const darkTheme: Theme = {
  dark: true,
  colors: {
    ...sharedColors,
    background: palette.night,
    card: palette.charcoal,
    control: palette.coal,
    text: palette.white,
    textSecondary: palette.silver,
    accentText: palette.mint,
    strong: palette.white,
    onStrong: palette.ink,
  },
};

export function getTheme(scheme: ColorSchemeName | null | undefined): Theme {
  return scheme === 'dark' ? darkTheme : lightTheme;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { md: 16, tile: 20, card: 22, photo: 26, sheet: 32, pill: 999 } as const;

/** One font per weight, because that is how the font files are named. */
const font = {
  medium: 'Nunito_500Medium',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

function heading(fontSize: number, lineHeight: number, tracking: number): TextStyle {
  return { fontFamily: font.black, fontSize, lineHeight, letterSpacing: fontSize * tracking };
}

export const typography = {
  /** The number of photos deleted. */
  display: heading(48, 50, -0.03),
  hero: heading(42, 43, -0.03),
  title: heading(36, 40, -0.03),
  cardTitle: heading(34, 36, -0.025),
  sheetTitle: heading(30, 32, -0.025),
  statusTitle: heading(28, 32, -0.02),
  noticeTitle: heading(23, 28, -0.02),
  body: { fontFamily: font.medium, fontSize: 18, lineHeight: 24 },
  bodySmall: { fontFamily: font.medium, fontSize: 17, lineHeight: 23 },
  caption: { fontFamily: font.medium, fontSize: 16, lineHeight: 21.5 },
  version: { fontFamily: font.medium, fontSize: 14, lineHeight: 20 },
  strong: { fontFamily: font.extraBold, fontSize: 17, lineHeight: 23 },
  photoDate: { fontFamily: font.bold, fontSize: 17, lineHeight: 22 },
  button: { fontFamily: font.black, fontSize: 19, lineHeight: 24 },
  buttonSmall: { fontFamily: font.black, fontSize: 18, lineHeight: 24 },
  pill: { fontFamily: font.extraBold, fontSize: 15, lineHeight: 20 },
  control: { fontFamily: font.extraBold, fontSize: 14, lineHeight: 18 },
  tab: { fontFamily: font.bold, fontSize: 13, lineHeight: 17 },
  stamp: heading(38, 44, 0),
} as const satisfies Record<string, TextStyle>;
