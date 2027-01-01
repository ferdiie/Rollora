import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { Image, type ImageSourcePropType, ScrollView, StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette } from '@/constants/colors';
import { radius, spacing } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { balanceTitle } from '@/utils/format';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { Logo } from './Logo';
import { Swipeable, type SwipeableHandle } from './Swipeable';
import { TextButton } from './TextButton';

interface IntroCard {
  title: string;
  body: string;
  hint?: string;
  image: ImageSourcePropType;
  icon?: IconName;
  /** On the button, and on the card while it is swiped. */
  action: string;
}

const CARDS: IntroCard[] = [
  {
    title: 'Meet Rollora',
    body: 'Tidy up your camera roll, one photo at a time.',
    hint: 'Swipe right to continue',
    image: require('../../assets/onboarding/beach.jpg'),
    action: 'Next',
  },
  {
    title: "You're always in control",
    body: "Photos you don't want wait in the trash. Nothing is deleted until you empty it and confirm.",
    hint: 'Swipe right to continue',
    image: require('../../assets/onboarding/receipt.jpg'),
    icon: 'trash',
    action: 'Next',
  },
  {
    title: 'Ready to tidy up?',
    body: 'Swipe right to start.',
    image: require('../../assets/onboarding/coffee.jpg'),
    icon: 'heart',
    action: 'Start',
  },
];

/** Introduces the app with cards that swipe like the photos do. Only right leads on. */
export function Intro({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const haptics = useHaptics();
  const card = useRef<SwipeableHandle>(null);
  const drag = useSharedValue(0);

  const advance = (from: number) => {
    haptics.decided('keep');
    if (from === CARDS.length - 1) onDone();
    else setIndex(from + 1);
    return true;
  };

  return (
    <SafeAreaView edges={{ top: 'additive', bottom: 'maximum' }} style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Logo color={palette.white} />
      </View>
      <View style={styles.deck}>
        {index + 2 < CARDS.length && <View style={styles.third} />}
        {/* The next card waits underneath, so it comes first. */}
        {[index + 1, index].map(
          (position) =>
            position < CARDS.length && (
              <Swipeable
                key={position}
                ref={position === index ? card : undefined}
                active={position === index}
                drag={drag}
                rightLabel={CARDS[position].action}
                onDecide={() => advance(position)}>
                <CardContent {...CARDS[position]} />
              </Swipeable>
            )
        )}
      </View>
      <View accessible accessibilityLabel={`Step ${index + 1} of ${CARDS.length}`} style={styles.dots}>
        {CARDS.map(({ title }, position) => (
          <View key={title} style={[styles.dot, position === index && styles.currentDot]} />
        ))}
      </View>
      <TextButton color={palette.white} label={CARDS[index].action} onPress={() => card.current?.swipe('keep')} />
    </SafeAreaView>
  );
}

function CardContent({ title, body, hint, image, icon }: IntroCard) {
  return (
    <View style={styles.card}>
      {/* Scrolls when large text makes it taller than the card. */}
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.content}>
        <View style={styles.picture} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Image source={image} style={styles.image} />
          {icon && (
            <View style={[styles.badge, { backgroundColor: icon === 'trash' ? palette.ink : palette.sage }]}>
              <Icon name={icon} size={30} color={palette.white} />
            </View>
          )}
        </View>
        <View style={styles.text}>
          <AppText variant="cardTitle" accessibilityRole="header" style={styles.ink}>
            {balanceTitle(title)}
          </AppText>
          <AppText style={styles.ink}>{body}</AppText>
          {hint && (
            <AppText variant="strong" style={styles.hint}>
              {hint}
            </AppText>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Always green and white, like the screen that follows.
  screen: { flex: 1, paddingBottom: spacing.md, backgroundColor: palette.sage },
  header: { minHeight: 32, justifyContent: 'center', marginTop: 9, paddingHorizontal: 22 },
  deck: { flex: 1, marginHorizontal: 12, marginTop: 30 },
  third: {
    position: 'absolute',
    top: -19,
    left: '6%',
    right: '6%',
    height: 80,
    borderRadius: radius.photo,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  card: { flex: 1, borderRadius: radius.photo, overflow: 'hidden', backgroundColor: palette.white },
  content: { flexGrow: 1 },
  picture: { flexGrow: 1, minHeight: 180 },
  image: { position: 'absolute', width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    right: spacing.lg,
    bottom: -36,
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 5,
    borderColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { padding: spacing.lg, paddingTop: 44, gap: 10 },
  ink: { color: palette.ink },
  hint: { color: palette.sage, marginTop: spacing.xs },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, paddingTop: 20, paddingBottom: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255, 255, 255, 0.4)' },
  currentDot: { width: 24, backgroundColor: palette.white },
});
