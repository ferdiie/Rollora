import { type Href, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

interface PlaceholderLink {
  label: string;
  href: Href;
  /** Return to an earlier screen instead of opening a new copy of it. */
  dismiss?: boolean;
}

interface PlaceholderScreenProps {
  title: string;
  description: string;
  links?: PlaceholderLink[];
}

/** Temporary Phase 1 screen. Phase 2 replaces each use with the real layout. */
export function PlaceholderScreen({ title, description, links = [] }: PlaceholderScreenProps) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <Text accessibilityRole="header" style={[typography.title, { color: colors.text }]}>
        {title}
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary }]}>{description}</Text>
      <View style={styles.links}>
        {links.map(({ label, href, dismiss }, index) => {
          const isPrimary = index === 0;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              onPress={() => (dismiss ? router.dismissTo(href) : router.push(href))}
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: isPrimary ? colors.primary : colors.surface,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              <Text style={[typography.button, { color: isPrimary ? colors.onPrimary : colors.text }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  links: { gap: spacing.sm, marginTop: spacing.md },
  button: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
});
