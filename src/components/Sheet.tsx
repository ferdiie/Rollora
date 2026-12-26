import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useBackButton } from '@/hooks/useBackButton';
import { balanceTitle } from '@/utils/format';

import { AppText } from './AppText';
import type { MessageAction } from './MessageCard';
import { PillButton } from './PillButton';
import { TextButton } from './TextButton';

export interface SheetProps {
  title: string;
  body: ReactNode;
  details: string[];
  action: MessageAction;
  destructive?: boolean;
  cancel: MessageAction;
  /** Tapping outside, Android's Back button, or the VoiceOver escape gesture. Never does what `action` does. */
  onClose: () => void;
}

/** A question at the bottom of the screen. Render it inside an Overlay. */
export function Sheet({ title, body, details, action, destructive = false, cancel, onClose }: SheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  useBackButton(onClose);

  return (
    <View style={styles.screen} onAccessibilityEscape={onClose}>
      <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
        <Pressable
          accessible={false}
          testID="sheet-backdrop"
          onPress={onClose}
          style={[styles.fill, { backgroundColor: colors.scrim }]}
        />
      </Animated.View>
      <Animated.View
        entering={reduceMotion ? undefined : SlideInDown.duration(240)}
        style={[styles.sheet, { backgroundColor: colors.background, marginTop: insets.top + spacing.lg }]}>
        <ScrollView alwaysBounceVertical={false} style={styles.scroll} contentContainerStyle={styles.content}>
          <AppText variant="sheetTitle" accessibilityRole="header">
            {balanceTitle(title)}
          </AppText>
          <AppText>{body}</AppText>
          {details.map((text) => (
            <AppText key={text} variant="bodySmall" color="textSecondary">
              {text}
            </AppText>
          ))}
        </ScrollView>
        <View style={[styles.buttons, { paddingBottom: Math.max(insets.bottom - 14, spacing.sm) }]}>
          <PillButton tone={destructive ? 'destructive' : 'accent'} {...action} />
          <TextButton {...cancel} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  fill: { flex: 1 },
  sheet: { flexShrink: 1, margin: spacing.sm, borderRadius: radius.sheet, overflow: 'hidden' },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: 20, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: 10 },
  buttons: { paddingHorizontal: 20, gap: spacing.xs },
});
