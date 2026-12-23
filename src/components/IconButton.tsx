import { type SFSymbol, SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

interface IconButtonProps {
  symbol: SFSymbol;
  /** Read by VoiceOver. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export function IconButton({ symbol, label, onPress, disabled = false }: IconButtonProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.surface, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 },
      ]}>
      <SymbolView name={symbol} size={20} weight="semibold" tintColor={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
