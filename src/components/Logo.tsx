import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

/** The two tilted cards and the app's name. */
export function Logo({ color }: { color?: string }) {
  const { colors } = useTheme();
  const fill = color ?? colors.accentText;
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="Rollora">
      <Svg width={26} height={24} viewBox="0 0 26 24">
        <Rect x={2.5} y={2.5} width={14} height={18.5} rx={3.5} fill={fill} opacity={0.35} transform="rotate(-12 9.5 11.75)" />
        <Rect x={9.5} y={2.5} width={14} height={18.5} rx={3.5} fill={fill} transform="rotate(10 16.5 11.75)" />
      </Svg>
      <AppText variant="noticeTitle" style={{ color: fill }} maxFontSizeMultiplier={1.3}>
        Rollora
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 10 } });
