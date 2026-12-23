import Constants from 'expo-constants';
import type { ReactNode } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { OptionGroup } from '@/components/OptionGroup';
import { SettingsRow } from '@/components/SettingsRow';
import { radius, spacing, typography } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { useSettings } from '@/hooks/useSettings';
import { useTheme } from '@/hooks/useTheme';
import { useReview } from '@/state/ReviewProvider';
import type { AppearanceSetting } from '@/types/settings';

const APPEARANCES: { value: AppearanceSetting; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const PRIVACY = [
  'SwipeClean never uploads your photos. There is no account, and the app has no server.',
  'It saves only your choices, your settings, and the photo IDs it needs to remember them. Start Over clears your choices.',
  'Photos stored in iCloud are downloaded by iOS when you view them.',
];

const ICLOUD = [
  'Swiping never deletes anything. Photos are deleted only after you confirm in the deletion queue.',
  'With iCloud Photos on, deleting a photo here also deletes it from iCloud and your other devices. To keep a photo, save a copy somewhere else first.',
  "To check if it's on, open the iPhone's Settings, tap your name, then iCloud, then Photos.",
  'In an iCloud Shared Photo Library, only the person who added a photo can recover it.',
];

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { status, startOver } = useReview();
  const { settings, update } = useSettings();
  const haptics = useHaptics();

  const changeHaptics = (enabled: boolean) => {
    update({ haptics: enabled });
    if (enabled) haptics.sample();
  };

  const confirmStartOver = () =>
    Alert.alert(
      'Start over?',
      "This clears all your choices, including photos marked for deletion. Your photos won't be changed.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start Over', style: 'destructive', onPress: startOver },
      ]
    );

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <Text accessibilityRole="header" style={[typography.title, { color: colors.text }]}>
        Settings
      </Text>

      <Section title="Preferences">
        <OptionGroup
          label="Appearance"
          options={APPEARANCES}
          value={settings.appearance}
          onChange={(appearance) => update({ appearance })}
        />
        <SettingsRow label="Haptic Feedback">
          <Switch
            accessibilityLabel="Haptic Feedback"
            value={settings.haptics}
            onValueChange={changeHaptics}
          />
        </SettingsRow>
      </Section>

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

      <Section title="iCloud and Deleting">
        <Paragraphs texts={ICLOUD} />
      </Section>

      <Section title="Privacy">
        <Paragraphs texts={PRIVACY} />
      </Section>
      <AppButton
        label="Open iPhone Settings"
        variant="secondary"
        onPress={() => void Linking.openSettings()}
      />

      <Section title="About">
        <Text style={[typography.body, styles.paragraph, { color: colors.text }]}>
          Clean your camera roll, one swipe at a time.
        </Text>
        <SettingsRow label="Version" value={Constants.expoConfig?.version ?? 'Unknown'} />
      </Section>
    </ScrollView>
  );
}

function Paragraphs({ texts }: { texts: string[] }) {
  const { colors } = useTheme();
  return texts.map((text) => (
    <Text key={text} style={[typography.body, styles.paragraph, { color: colors.text }]}>
      {text}
    </Text>
  ));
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
  group: { borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  paragraph: { paddingVertical: spacing.sm },
});
