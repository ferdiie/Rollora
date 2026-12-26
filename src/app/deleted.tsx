import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { PillButton } from '@/components/PillButton';
import { ReturnHome } from '@/components/ReturnHome';
import { palette } from '@/constants/colors';
import { deviceText } from '@/constants/deviceText';
import { spacing } from '@/constants/theme';
import { useBackButton } from '@/hooks/useBackButton';
import { useReview } from '@/state/ReviewProvider';
import { formatPhotoCount } from '@/utils/format';

export default function DeletedScreen() {
  const router = useRouter();
  const { roundKept, roundDeleted, finishRound } = useReview();
  // Leaving starts a new round, which must not reset the numbers while the screen closes.
  const [result] = useState({ kept: roundKept, deleted: roundDeleted });

  const leave = () => {
    finishRound();
    router.dismissTo('/');
  };
  useBackButton(result.deleted > 0 ? leave : null);

  if (result.deleted === 0) return <ReturnHome />;

  return (
    <SafeAreaView edges={{ top: 'additive', bottom: 'maximum' }} style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.content}>
        <IconTile icon="check" size="medium" />
        <AppText variant="display" accessibilityRole="header" style={styles.title}>
          {`${formatPhotoCount(result.deleted)}\ndeleted`}
        </AppText>
        <AppText style={styles.white}>{deviceText.recover}</AppText>
        {result.kept > 0 && (
          <AppText variant="buttonSmall" style={styles.kept}>
            {`You kept ${formatPhotoCount(result.kept)} this time.`}
          </AppText>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <PillButton tone="inverse" label="Keep swiping" onPress={leave} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // iPhones with a Home button have no space of their own below the buttons.
  screen: { flex: 1, paddingBottom: spacing.md, backgroundColor: palette.sage },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: 40, paddingBottom: spacing.md },
  white: { color: palette.white },
  title: { color: palette.white, marginTop: spacing.lg, marginBottom: 12 },
  kept: { color: palette.white, marginTop: 20 },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
});
