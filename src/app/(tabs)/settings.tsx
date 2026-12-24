import Constants from 'expo-constants';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Overlay } from '@/components/Overlay';
import { Sheet } from '@/components/Sheet';
import { palette } from '@/constants/colors';
import { radius, spacing } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { useSettings } from '@/hooks/useSettings';
import { useTheme } from '@/hooks/useTheme';
import { openSettings } from '@/services/systemService';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import type { AppearanceSetting } from '@/types/settings';
import { formatNumber, formatPhotoCount } from '@/utils/format';

const APPEARANCES: { value: AppearanceSetting; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const PRIVACY = [
  'Rollora never uploads your photos. No account, no server. It saves only your choices, your settings, and the photo IDs it needs to remember them. Photos in iCloud are downloaded by your iPhone when you view them.',
];

const ICLOUD = [
  'Swiping never deletes anything. Photos are deleted only after you empty the trash and confirm.',
  'With iCloud Photos on, deleting a photo here also deletes it from iCloud and your other devices. To keep a photo, save a copy somewhere else first.',
  "To check if it's on, open the iPhone's Settings, tap your name, then iCloud, then Photos.",
  'In an iCloud Shared Photo Library, only the person who added a photo can recover it.',
];

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { state } = usePhotoLibrary();
  const { reviewed, startOver } = useReview();
  const { settings, update } = useSettings();
  const haptics = useHaptics();
  const [confirming, setConfirming] = useState(false);

  if (state.status !== 'ready') return null;
  const total = state.photos.length;
  // With limited access, choices for photos the app can't see right now are cleared too.
  const choices =
    reviewed === 0 || state.access === 'limited'
      ? 'all your choices'
      : reviewed === 1
        ? 'your 1 choice'
        : `all ${formatNumber(reviewed)} choices`;

  const changeHaptics = (enabled: boolean) => {
    update({ haptics: enabled });
    if (enabled) haptics.sample();
  };
  const close = () => setConfirming(false);

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header" style={styles.title}>
          Settings
        </AppText>

        <View accessible style={[styles.card, styles.progress, { backgroundColor: colors.accent }]}>
          <AppText variant="noticeTitle" style={{ color: colors.onAccent }}>
            {`${formatNumber(reviewed)} of ${formatPhotoCount(total)} sorted`}
          </AppText>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${(reviewed / total) * 100}%` }]} />
          </View>
        </View>

        <View style={[styles.card, styles.options, { backgroundColor: colors.card }]}>
          <View accessibilityRole="radiogroup" accessibilityLabel="Appearance" style={styles.appearance}>
            <AppText variant="strong">Appearance</AppText>
            <View style={styles.choices}>
              {APPEARANCES.map(({ value, label }) => {
                const selected = value === settings.appearance;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected, checked: selected }}
                    onPress={() => update({ appearance: value })}
                    style={[styles.choice, { backgroundColor: selected ? colors.accent : colors.control }]}>
                    <AppText variant="pill" style={{ color: selected ? colors.onAccent : colors.text }}>
                      {label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.row}>
            <AppText variant="strong" style={styles.fill}>
              Vibrate when I swipe
            </AppText>
            <Switch
              accessibilityLabel="Vibrate when I swipe"
              value={settings.haptics}
              onValueChange={changeHaptics}
              trackColor={{ true: colors.accent }}
            />
          </View>
          <Row label="Photo access" onPress={openSettings}>
            <AppText variant="strong" color="accentText">
              iPhone Settings
            </AppText>
          </Row>
          <Row label="Start over" onPress={() => setConfirming(true)} />
        </View>

        <Information title="Your photos stay private" texts={PRIVACY} />
        <Information title="iCloud and deleting" texts={ICLOUD} />

        <AppText variant="version" color="textSecondary" style={styles.version}>
          {`Version ${Constants.expoConfig?.version ?? 'unknown'}`}
        </AppText>
      </ScrollView>

      {confirming && (
        <Overlay>
          <Sheet
            destructive
            title="Start over?"
            body={`This clears ${choices} and takes everything out of the trash.`}
            details={['No photos are deleted.', "You can't undo this."]}
            action={{
              label: 'Clear my choices',
              onPress: () => {
                close();
                startOver();
              },
            }}
            cancel={{ label: 'Cancel', onPress: close }}
            onClose={close}
          />
        </Overlay>
      )}
    </SafeAreaView>
  );
}

function Row({ label, onPress, children }: { label: string; onPress: () => void; children?: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
      <AppText variant="strong" style={styles.fill}>
        {label}
      </AppText>
      {children}
    </Pressable>
  );
}

function Information({ title, texts }: { title: string; texts: string[] }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, styles.information, { backgroundColor: colors.card }]}>
      <AppText variant="strong" accessibilityRole="header">
        {title}
      </AppText>
      {texts.map((text) => (
        <AppText key={text} variant="caption" color="textSecondary">
          {text}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg, gap: 12 },
  title: { marginTop: 11, marginBottom: 2 },
  card: { borderRadius: radius.card, paddingHorizontal: 18 },
  progress: { paddingTop: 16, paddingBottom: 18, gap: 14 },
  track: { height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.24)' },
  bar: { height: 12, borderRadius: 6, backgroundColor: palette.white },
  options: { paddingTop: 16, paddingBottom: 4 },
  appearance: { gap: 11, marginBottom: 12 },
  choices: { flexDirection: 'row', gap: 6 },
  choice: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fill: { flex: 1 },
  information: { paddingVertical: 16, gap: 6 },
  version: { marginLeft: 18, marginTop: 2 },
});
