import { Nunito_500Medium } from '@expo-google-fonts/nunito/500Medium';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DemoBar } from '@/components/DemoBar';
import { OverlayHost } from '@/components/Overlay';
import { SaveErrorSheet } from '@/components/SaveErrorSheet';
import { useTheme } from '@/hooks/useTheme';
import { PhotoLibraryProvider } from '@/state/PhotoLibraryProvider';
import { ReviewProvider } from '@/state/ReviewProvider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { dark, colors } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  const [fontsLoaded, fontError] = useFonts({
    Nunito_500Medium,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });
  // Without its font the app still works, using the system one.
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: colors.accent,
          background: colors.background,
          card: colors.background,
          text: colors.text,
        },
      }}>
      <PhotoLibraryProvider>
        <ReviewProvider>
          <GestureHandlerRootView style={styles.root}>
            <StatusBar style={dark ? 'light' : 'dark'} />
            <DemoBar />
            <OverlayHost>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                {/* Not a modal, because modals would cover the sheets. */}
                <Stack.Screen name="preview" options={{ animation: 'fade', gestureEnabled: false }} />
                <Stack.Screen name="compare" options={{ animation: 'fade', gestureEnabled: false }} />
                <Stack.Screen name="deleted" options={{ animation: 'fade', gestureEnabled: false }} />
              </Stack>
              <SaveErrorSheet />
            </OverlayHost>
          </GestureHandlerRootView>
        </ReviewProvider>
      </PhotoLibraryProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
