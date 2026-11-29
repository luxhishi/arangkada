import { Easing } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/TabBar';
import { useTheme } from '@/theme/theme';

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        // Switching tabs cross-fades with a small sideways nudge in the direction you moved,
        // on the brief's standard curve, instead of cutting.
        animation: 'shift',
        transitionSpec: {
          animation: 'timing',
          config: { duration: 220, easing: Easing.bezier(0.2, 0, 0, 1) },
        },
      }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="cruise" />
      <Tabs.Screen name="radio" />
      <Tabs.Screen name="garage" />
    </Tabs>
  );
}
