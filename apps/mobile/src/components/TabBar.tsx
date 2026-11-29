import type { AndroidSymbol } from 'expo-symbols';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

import { Icon } from './Icon';

/** Icon and label for each tab route, in bar order. */
export const TAB_ITEMS: Record<string, { label: string; icon: AndroidSymbol }> = {
  index: { label: 'Map', icon: 'location_on' },
  cruise: { label: 'Cruise', icon: 'sports_score' },
  radio: { label: 'Radio', icon: 'mic' },
  garage: { label: 'Garage', icon: 'garage' },
};

const INDICATOR_W = 32;

/** Life360-style bottom bar: icon over label, the current page in safety orange. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // One orange marker that glides to the tab you picked, rather than one per tab that blinks.
  const [barWidth, setBarWidth] = useState(0);
  const [pos] = useState(() => new Animated.Value(state.index));
  useEffect(() => {
    Animated.timing(pos, {
      toValue: state.index,
      duration: 260,
      easing: Easing.bezier(0.2, 0, 0, 1),
      useNativeDriver: true,
    }).start();
  }, [state.index, pos]);
  const count = state.routes.length;
  const tabWidth = barWidth / Math.max(count, 1);
  const first = (tabWidth - INDICATOR_W) / 2;
  return (
    <View
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      {barWidth > 0 ? (
        <Animated.View
          style={[
            styles.indicator,
            {
              transform: [
                {
                  translateX: pos.interpolate({
                    inputRange: [0, Math.max(count - 1, 1)],
                    outputRange: [first, first + Math.max(count - 1, 1) * tabWidth],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      {state.routes.map((route, index) => {
        const item = TAB_ITEMS[route.name];
        if (!item) return null;
        const focused = state.index === index;
        const color = focused ? colors.primaryText : colors.textMuted;
        const onPress = () => {
          if (!focused) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={item.label}
            onPress={onPress}
            android_ripple={{ color: colors.surfaceMuted, borderless: true }}
            style={styles.tab}>
            <Icon name={item.icon} size={26} color={color} />
            <Text style={[styles.label, { color }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.outlineSubtle,
  },
  tab: {
    flex: 1,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingTop: spacing.xs,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: INDICATOR_W,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  label: { ...type.label },
}));
