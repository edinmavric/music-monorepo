import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CornerAd } from '../../components/CornerAd';
import { Icon, IconName } from '../../components/Icon';
import { MiniPlayer } from '../../components/MiniPlayer';
import { font, metrics, palette } from '../../theme';

const TAB_META: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Home', icon: 'home' },
  search: { label: 'Search', icon: 'search' },
  library: { label: 'Library', icon: 'library' },
  recap: { label: 'Recap', icon: 'recap' },
};

/** Minimal structural type for the bottom-tabs tabBar props we use. */
type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    emit: (e: any) => { defaultPrevented?: boolean } & Record<string, unknown>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    navigate: (...args: any[]) => void;
  };
};

/** Custom tab bar with the persistent MiniPlayer docked above it. */
function ResonoTabBar({ state, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.dock}>
      <MiniPlayer />
      <View style={[styles.bar, { height: metrics.tabBarHeight + insets.bottom, paddingBottom: insets.bottom }]}>
        {state.routes.map((route, i) => {
          const meta = TAB_META[route.name];
          if (!meta) return null;
          const focused = state.index === i;
          const color = focused ? palette.ember : palette.inkFaint;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={meta.label}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={styles.tab}
            >
              <Icon name={meta.icon} size={22} color={color} strokeWidth={focused ? 2.2 : 1.8} />
              <Text style={[styles.label, { color }]}>{meta.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <ResonoTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: palette.bg },
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="search" />
        <Tabs.Screen name="library" />
        <Tabs.Screen name="recap" />
      </Tabs>
      <CornerAd />
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { backgroundColor: palette.bg },
  bar: {
    flexDirection: 'row',
    backgroundColor: palette.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.line,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontFamily: font.semibold, fontSize: 10.5, letterSpacing: 0.3 },
});
