import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { palette } from '@/constants/colors';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { balanceTitle } from '@/utils/format';

import { AppText } from './AppText';
import { CardStack } from './CardStack';
import type { IconName } from './Icon';
import { IconTile } from './IconTile';
import { PillButton } from './PillButton';
import { TextButton } from './TextButton';

export interface MessageAction {
  label: string;
  onPress: () => void;
}

export interface MessageProps {
  icon: IconName;
  title: string;
  body: string;
  note?: string;
  /** What to do, in order. */
  steps?: { title: string; items: string[] };
  action?: MessageAction;
  secondary?: MessageAction;
  /** Green, for good news. */
  accent?: boolean;
  compact?: boolean;
}

/** Scrolls when large text makes it taller than its card. */
export function MessageContent({ icon, title, body, note, steps, action, secondary, accent, compact }: MessageProps) {
  const { colors } = useTheme();
  const color = accent ? colors.onAccent : colors.text;

  return (
    <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
      <IconTile icon={icon} size={steps || compact ? 'small' : 'large'} />
      <AppText variant="cardTitle" accessibilityRole="header" style={[styles.title, { color }]}>
        {balanceTitle(title)}
      </AppText>
      <AppText style={{ color }}>{body}</AppText>
      {note && (
        <AppText variant="bodySmall" style={[styles.note, { color }]}>
          {note}
        </AppText>
      )}
      {steps && (
        <View style={styles.steps}>
          <AppText variant="strong">{steps.title}</AppText>
          {steps.items.map((item, index) => (
            <View key={item} style={styles.step} accessible accessibilityLabel={`Step ${index + 1}: ${item}`}>
              <View style={[styles.number, { backgroundColor: colors.accent }]}>
                <AppText variant="control" maxFontSizeMultiplier={1.2} style={{ color: palette.white }}>
                  {index + 1}
                </AppText>
              </View>
              <AppText variant="bodySmall" style={styles.stepText}>
                {item}
              </AppText>
            </View>
          ))}
        </View>
      )}
      <View style={styles.space} />
      {action && <PillButton small tone={accent ? 'inverse' : 'accent'} {...action} />}
      {secondary && <TextButton {...secondary} color={color} />}
    </ScrollView>
  );
}

/** A message in place of the photos. `children` go above the card. */
export function MessageCard({ children, ...message }: MessageProps & { children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.screen}>
      {children}
      <CardStack color={message.accent ? colors.accent : colors.card}>
        <MessageContent {...message} />
      </CardStack>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 7, gap: spacing.sm },
  content: { flexGrow: 1, padding: spacing.lg, paddingBottom: 20 },
  title: { marginTop: 18, marginBottom: 10 },
  note: { marginTop: 12 },
  steps: { marginTop: 20, gap: 12 },
  step: { flexDirection: 'row', gap: 12 },
  number: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1 },
  space: { flexGrow: 1, minHeight: spacing.lg },
});
