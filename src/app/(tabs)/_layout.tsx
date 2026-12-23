import { Tabs } from 'expo-router/js-tabs';

import { AccessGate } from '@/components/AccessGate';
import { TabBar } from '@/components/TabBar';
import { useTheme } from '@/hooks/useTheme';
import { useReview } from '@/state/ReviewProvider';

export default function TabsLayout() {
  const { colors } = useTheme();
  const { marked } = useReview();

  return (
    <AccessGate>
      <Tabs
        tabBar={(props) => <TabBar {...props} trashCount={marked.length} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="trash" />
        <Tabs.Screen name="settings" />
      </Tabs>
    </AccessGate>
  );
}
