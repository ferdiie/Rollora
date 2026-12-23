import { type SFSymbol, SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppButton } from './AppButton';

interface EmptyStateProps {
  symbol: SFSymbol;
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ symbol, title, description, action }: EmptyStateProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <SymbolView name={symbol} size={48} tintColor={colors.neutral} />
      <Text accessibilityRole="header" style={[typography.section, styles.text, { color: colors.text }]}>
        {title}
      </Text>
      {description && (
        <Text style={[typography.body, styles.text, { color: colors.textSecondary }]}>{description}</Text>
      )}
      {action && <AppButton {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  text: { textAlign: 'center' },
});
