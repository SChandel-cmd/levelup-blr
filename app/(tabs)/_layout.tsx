import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme';

const TABS: { name: string; label: string }[] = [
  { name: 'home', label: 'HOME' },
  { name: 'leaderboard', label: 'SQUAD' },
  { name: 'coach', label: 'COACH' },
];

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();

  return (
    <Tabs
      lazy={false}
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.bar,
          Platform.OS === 'ios' && { height: 72 + bottom, paddingBottom: bottom },
        ],
        tabBarShowLabel: true,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: styles.label,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarItemStyle: styles.item,
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.label }}
        />
      ))}
      {/* Hidden tabs — reachable from home grid only */}
      <Tabs.Screen name="avatar" options={{ href: null }} />
      <Tabs.Screen name="workouts" options={{ href: null }} />
      <Tabs.Screen name="data" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.bgPure,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
    height: 72,
  },
  item: {
    paddingTop: 16,
    paddingBottom: 0,
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 0,
    marginBottom: 0,
  },
});
