import { useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette } from '@/constants/colors';
import { spacing } from '@/constants/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { Intro } from './Intro';
import { PillButton } from './PillButton';

/** Sizes in the design, which is 390 points wide. */
const ART = { width: 390, height: 360 };

/** The example photos. They come with the app, and are not from the user's library. */
function Artwork() {
  const { width, height } = useWindowDimensions();
  const scale = Math.min(1, width / ART.width, height / 844);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: ART.width * scale, height: ART.height * scale, alignSelf: 'center' }}>
      <View style={[styles.art, { transform: [{ scale }] }]}>
        <Image source={require('../../assets/onboarding/receipt.jpg')} style={[styles.photo, styles.left]} />
        <Image source={require('../../assets/onboarding/coffee.jpg')} style={[styles.photo, styles.right]} />
        <Image source={require('../../assets/onboarding/beach.jpg')} style={[styles.photo, styles.front]} />
        <View style={[styles.circle, styles.trash]}>
          <Icon name="trash" size={30} color={palette.white} />
        </View>
        <View style={[styles.circle, styles.keep]}>
          <Icon name="heart" size={32} color={palette.sage} />
        </View>
      </View>
    </View>
  );
}

/** The first launch. `onContinue` shows Apple's question about photo access. */
export function Onboarding({ onContinue }: { onContinue: () => void }) {
  const [introduced, setIntroduced] = useState(false);
  if (!introduced) return <Intro onDone={() => setIntroduced(true)} />;

  return (
    <SafeAreaView edges={{ top: 'additive', bottom: 'maximum' }} style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.content}>
        <Artwork />
        <View style={styles.text}>
          <AppText variant="hero" accessibilityRole="header" style={styles.white}>
            {'Left to trash.\nRight to keep.'}
          </AppText>
          <AppText style={styles.white}>
            Swipe through your camera roll one photo at a time. Nothing is deleted until you empty the trash.
          </AppText>
          <AppText variant="caption" style={styles.white}>
            Your photos are never uploaded.
          </AppText>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PillButton tone="inverse" label="Continue" onPress={onContinue} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // iPhones with a Home button have no space of their own below the buttons.
  screen: { flex: 1, paddingBottom: spacing.md, backgroundColor: palette.sage },
  content: { flexGrow: 1, paddingBottom: spacing.md },
  white: { color: palette.white },
  text: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, gap: 12 },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  art: { ...ART, transformOrigin: 'top left' },
  photo: { position: 'absolute', borderWidth: 5, borderColor: palette.white, borderRadius: 24 },
  left: { width: 171, height: 228, left: 30, top: 67, transform: [{ rotate: '-14deg' }] },
  right: { width: 171, height: 228, left: 189, top: 67, transform: [{ rotate: '14deg' }] },
  front: { width: 196, height: 262, left: 97, top: 36 },
  circle: {
    position: 'absolute',
    top: 285,
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 5,
    borderColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trash: { left: 24, backgroundColor: palette.ink },
  keep: { right: 24, backgroundColor: palette.white },
});
