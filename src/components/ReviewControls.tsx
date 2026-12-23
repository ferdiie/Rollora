import { type SFSymbol, SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

interface ReviewControlsProps {
  /** Left out when the photo is already marked for deletion. */
  onDelete?: () => void;
  onKeep: () => void;
  /** Undo is disabled without a handler. */
  onUndo?: () => void;
  showUndo?: boolean;
}

export function ReviewControls({ onDelete, onKeep, onUndo, showUndo = true }: ReviewControlsProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {onDelete && (
        <Control label="Delete" symbol="trash.fill" color={colors.delete} iconColor={colors.onPrimary} onPress={onDelete} />
      )}
      {showUndo && (
        <Control
          label="Undo"
          symbol="arrow.uturn.backward"
          color={colors.surface}
          iconColor={colors.text}
          size={52}
          onPress={onUndo}
        />
      )}
      <Control label="Keep" symbol="checkmark" color={colors.keep} iconColor={colors.onPrimary} onPress={onKeep} />
    </View>
  );
}

interface ControlProps {
  label: string;
  symbol: SFSymbol;
  color: string;
  iconColor: string;
  size?: number;
  onPress?: () => void;
}

function Control({ label, symbol, color, iconColor, size = 68, onPress }: ControlProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.control, { opacity: !onPress ? 0.4 : pressed ? 0.7 : 1 }]}>
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
        <SymbolView name={symbol} size={size * 0.4} weight="semibold" tintColor={iconColor} />
      </View>
      <Text maxFontSizeMultiplier={1.5} style={[typography.secondary, { color: colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: spacing.xl },
  control: { minWidth: 68, alignItems: 'center', gap: spacing.xs },
  circle: { alignItems: 'center', justifyContent: 'center' },
});
