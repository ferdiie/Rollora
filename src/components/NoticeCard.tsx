import { StyleSheet, View } from 'react-native';

import { radius } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';
import { TextButton } from './TextButton';

export interface Notice {
  title: string;
  body: string;
  /** What to do next. */
  advice: string;
}

export function NoticeCard({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={[styles.card, { backgroundColor: colors.card }]}>
      <AppText variant="noticeTitle" accessibilityRole="header">
        {notice.title}
      </AppText>
      <AppText variant="bodySmall">{notice.body}</AppText>
      <AppText variant="strong">{notice.advice}</AppText>
      <TextButton underlined label="Got it" onPress={onDismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6, borderRadius: radius.card, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 6, marginBottom: 14 },
});
