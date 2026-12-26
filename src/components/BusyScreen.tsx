import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { spacing } from '@/constants/theme';
import { useBackButton } from '@/hooks/useBackButton';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

function Ring() {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(0);

  useEffect(() => {
    // Slower with Reduced Motion, but still moving, so the app doesn't look stuck.
    turn.set(withRepeat(withTiming(360, { duration: reduceMotion ? 4000 : 1000, easing: Easing.linear }), -1));
  }, [turn, reduceMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

  return (
    <Animated.View style={style}>
      <Svg width={56} height={56} viewBox="0 0 56 56">
        <Circle cx={28} cy={28} r={24.5} stroke={colors.card} strokeWidth={7} fill="none" />
        <Circle
          cx={28}
          cy={28}
          r={24.5}
          stroke={colors.accentText}
          strokeWidth={7}
          strokeDasharray="36 200"
          fill="none"
          transform="rotate(-90 28 28)"
        />
      </Svg>
    </Animated.View>
  );
}

interface BusyScreenProps {
  title: string;
  body: string;
  /** Turns off Android's Back button, for work that must not be left. */
  blocksBack?: boolean;
}

const ignore = () => {};

/** Covers the screen while something is happening that can't be interrupted. */
export function BusyScreen({ title, body, blocksBack = false }: BusyScreenProps) {
  const { colors } = useTheme();
  useBackButton(blocksBack ? ignore : null);
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Ring />
      <View accessible accessibilityRole="progressbar" accessibilityLabel={`${title}. ${body}`} style={styles.text}>
        <AppText variant="statusTitle" style={styles.centered}>
          {title}
        </AppText>
        <AppText variant="bodySmall" color="textSecondary" style={styles.centered}>
          {body}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22, padding: spacing.lg },
  text: { gap: spacing.xs },
  centered: { textAlign: 'center' },
});
