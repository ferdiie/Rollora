import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useTheme } from '@/hooks/useTheme';
import { PhotoLibraryProvider } from '@/state/PhotoLibraryProvider';
import { ReviewProvider } from '@/state/ReviewProvider';

export default function RootLayout() {
  const { dark, colors } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.background,
          text: colors.text,
        },
      }}>
      <PhotoLibraryProvider>
        <ReviewProvider>
          <GestureHandlerRootView style={styles.root}>
            <StatusBar style="auto" />
            <Stack screenOptions={{ title: '', headerShadowVisible: false }}>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              {/* Swiping right means "keep" here, so it must not also mean "go back". */}
              <Stack.Screen name="review" options={{ headerShown: false, gestureEnabled: false }} />
              <Stack.Screen name="preview" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
              <Stack.Screen name="summary" options={{ headerShown: false, gestureEnabled: false }} />
            </Stack>
          </GestureHandlerRootView>
        </ReviewProvider>
      </PhotoLibraryProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
