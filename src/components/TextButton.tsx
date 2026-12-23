import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

interface TextButtonProps {
  label: string;
  onPress: () => void;
  /** Underlined links sit inside text. The others are centered under a main button. */
  underlined?: boolean;
  color?: string;
}

export function TextButton({ label, onPress, underlined = false, color }: TextButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [underlined ? styles.link : styles.centered, { opacity: pressed ? 0.6 : 1 }]}>
      <AppText
        variant="strong"
        maxFontSizeMultiplier={1.5}
        style={[{ color: color ?? colors.text }, underlined ? styles.underline : styles.label]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centered: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 44, minWidth: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  label: { textAlign: 'center' },
  underline: { textDecorationLine: 'underline' },
});
