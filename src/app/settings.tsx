import Constants from 'expo-constants';
import type { ReactNode } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { SettingsRow } from '@/components/SettingsRow';
import { radius, spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useReview } from '@/state/ReviewProvider';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { status, startOver } = useReview();

  const confirmStartOver = () =>
    Alert.alert(
      'Start over?',
      "This clears all your choices, including photos marked for deletion. Your photos won't be changed.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start Over', style: 'destructive', onPress: startOver },
      ]
    );
  const note = [typography.secondary, { color: colors.textSecondary }];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <Text accessibilityRole="header" style={[typography.title, { color: colors.text }]}>
        Settings
      </Text>

      <Section title="Preferences">
        <SettingsRow label="Appearance" value="System" disabled />
        <SettingsRow label="Haptic Feedback" disabled>
          <Switch accessibilityLabel="Haptic Feedback" value disabled />
        </SettingsRow>
      </Section>
      <Text style={note}>These settings will work in a later version.</Text>

      <Section title="Progress">
        <Text style={[typography.body, styles.paragraph, { color: colors.text }]}>
          Your choices are saved on this iPhone, so you can continue later.
        </Text>
      </Section>
      <AppButton
        label="Start Over"
        variant="secondary"
        disabled={status === 'error'}
        onPress={confirmStartOver}
      />

      <Section title="Privacy">
        <Text style={[typography.body, styles.paragraph, { color: colors.text }]}>
          SwipeClean never uploads your photos. Everything happens on your iPhone, with no account.
        </Text>
      </Section>

      <Section title="About">
        <Text style={[typography.body, styles.paragraph, { color: colors.text }]}>
          Clean your camera roll, one swipe at a time.
        </Text>
        <SettingsRow label="Version" value={Constants.expoConfig?.version ?? 'Unknown'} />
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[typography.section, { color: colors.text }]}>
        {title}
      </Text>
      <View style={[styles.group, { backgroundColor: colors.surface }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  section: { gap: spacing.sm, marginTop: spacing.sm },
  group: { borderRadius: radius.md, paddingHorizontal: spacing.md },
  paragraph: { paddingVertical: spacing.md },
});
