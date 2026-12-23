import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

interface OptionGroupProps<Value extends string> {
  label: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}

/** A list where one option is chosen, marked with a check. */
export function OptionGroup<Value extends string>({ label, options, value, onChange }: OptionGroupProps<Value>) {
  const { colors } = useTheme();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      <Text style={[typography.body, { color: colors.text }]}>{label}</Text>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [styles.option, { opacity: pressed ? 0.6 : 1 }]}>
            <Text style={[typography.body, styles.label, { color: colors.textSecondary }]}>{option.label}</Text>
            {selected && <SymbolView name="checkmark" size={18} weight="semibold" tintColor={colors.text} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { paddingTop: spacing.md },
  option: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingLeft: spacing.md },
  label: { flex: 1 },
});
