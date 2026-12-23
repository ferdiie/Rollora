import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { palette } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { formatNumber, formatPhotoCount } from '@/utils/format';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Swipe', icon: 'cards' },
  trash: { label: 'Trash', icon: 'trash' },
  settings: { label: 'Settings', icon: 'sliders' },
};

export function TabBar({ state, navigateToTab, insets, trashCount }: BottomTabBarProps & { trashCount: number }) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const selected = state.index === index;
        const color = selected ? colors.accentText : colors.textSecondary;
        const count = route.name === 'trash' ? trashCount : 0;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={count > 0 ? `${tab.label}, ${formatPhotoCount(count)}` : tab.label}
            onPress={() => navigateToTab(route.key)}
            style={styles.tab}>
            <View>
              <Icon name={tab.icon} size={27} color={color} />
              {count > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.accent, borderColor: colors.background }]}>
                  <AppText variant="tab" maxFontSizeMultiplier={1} style={styles.count}>
                    {count > 999 ? '999+' : formatNumber(count)}
                  </AppText>
                </View>
              )}
            </View>
            <AppText variant="tab" style={{ color }}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', paddingHorizontal: 24, paddingTop: 6 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', gap: 1 },
  badge: {
    position: 'absolute',
    left: 18,
    top: -6,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { color: palette.white, fontSize: 12.5, lineHeight: 16 },
});
