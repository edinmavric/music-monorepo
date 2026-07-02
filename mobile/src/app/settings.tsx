import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { Button, Hairline, IconButton } from '../components/ui';
import { clearAllDownloads } from '../downloads/manager';
import { formatBytes } from '../lib/format';
import { queryClient } from '../lib/queryClient';
import { stopPlayback } from '../player/controller';
import { useAuthStore } from '../stores/authStore';
import { useDownloadsStore } from '../stores/downloadsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { font, palette, radius, space, type } from '../theme';
import type { AudioQuality, DownloadMode } from '../types';

const DOWNLOAD_MODES: { key: DownloadMode; label: string; hint: string }[] = [
  { key: 'off', label: 'Off', hint: 'Never save tracks to this device.' },
  { key: 'manual', label: 'Manual', hint: 'Only tracks you download yourself.' },
  { key: 'auto', label: 'Auto', hint: 'Save every track after it finishes playing.' },
  { key: 'favorites', label: 'Favorites', hint: 'Save tracks when you favorite them or a favorite finishes playing.' },
];

const QUALITIES: { key: AudioQuality; label: string; hint: string }[] = [
  { key: 'low', label: 'Low', hint: '~50 kbps — lightest on data.' },
  { key: 'medium', label: 'Medium', hint: '~128 kbps — balanced.' },
  { key: 'high', label: 'High', hint: '160+ kbps — fullest sound.' },
];

function OptionRow({ label, hint, selected, onPress }: {
  label: string; hint: string; selected: boolean; onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && { opacity: 0.8 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[type.bodyMedium, selected && { color: palette.ember, fontFamily: font.bold }]}>{label}</Text>
        <Text style={type.sub}>{hint}</Text>
      </View>
      {selected ? <Icon name="check" size={18} color={palette.ember} /> : null}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const settings = useSettingsStore((s) => s.settings);
  const update = useSettingsStore((s) => s.update);
  const downloads = useDownloadsStore((s) => s.index);
  const totalBytes = Object.values(downloads).reduce((sum, d) => sum + d.sizeBytes, 0);
  const count = Object.keys(downloads).length;

  const confirmClear = () =>
    Alert.alert('Clear cache?', `${count} offline tracks (${formatBytes(totalBytes)}) will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => void clearAllDownloads() },
    ]);

  const confirmLogout = () =>
    Alert.alert('Log out?', 'Downloads stay on this device; playback stops.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void stopPlayback();
          queryClient.clear();
          logout(); // root layout redirects to login
        },
      },
    ]);

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.xxl }}>
      <View style={styles.header}>
        <IconButton name="chevronDown" size={24} color={palette.ink} accessibilityLabel="Back"
          onPress={() => router.back()} />
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.section}>
        <Text style={type.caption}>Downloads</Text>
        {DOWNLOAD_MODES.map((m) => (
          <OptionRow key={m.key} label={m.label} hint={m.hint}
            selected={settings.downloadMode === m.key}
            onPress={() => void update({ downloadMode: m.key })} />
        ))}
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={type.bodyMedium}>Wi-Fi only</Text>
            <Text style={type.sub}>Automatic downloads wait for Wi-Fi.</Text>
          </View>
          <Switch
            value={settings.wifiOnlyDownloads}
            onValueChange={(wifiOnlyDownloads) => void update({ wifiOnlyDownloads })}
            trackColor={{ true: palette.ember, false: palette.line }}
            thumbColor={palette.ink}
          />
        </View>
      </View>

      <Hairline style={{ marginHorizontal: space.xl }} />

      <View style={styles.section}>
        <Text style={type.caption}>Audio quality</Text>
        {QUALITIES.map((q) => (
          <OptionRow key={q.key} label={q.label} hint={q.hint}
            selected={settings.audioQuality === q.key}
            onPress={() => void update({ audioQuality: q.key })} />
        ))}
      </View>

      <Hairline style={{ marginHorizontal: space.xl }} />

      <View style={styles.section}>
        <Text style={type.caption}>Storage</Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={type.bodyMedium}>{formatBytes(totalBytes)} used</Text>
            <Text style={type.sub}>{count} offline tracks on this device.</Text>
          </View>
          {count > 0 ? (
            <Button label="Clear cache" variant="danger" onPress={confirmClear}
              style={{ paddingVertical: 10, paddingHorizontal: space.lg }} />
          ) : null}
        </View>
      </View>

      <Hairline style={{ marginHorizontal: space.xl }} />

      <View style={styles.section}>
        <Text style={type.caption}>About</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/disclosure?mode=review')}
          style={({ pressed }) => [styles.aboutRow, pressed && { opacity: 0.8 }]}
        >
          <Icon name="globe" size={20} color={palette.ember} />
          <View style={{ flex: 1 }}>
            <Text style={type.bodyMedium}>How Resono works</Text>
            <Text style={type.sub}>Where the music comes from, and your choices.</Text>
          </View>
          <Icon name="chevronRight" size={18} color={palette.inkFaint} />
        </Pressable>
      </View>

      <Hairline style={{ marginHorizontal: space.xl }} />

      <View style={styles.section}>
        <Text style={type.caption}>Account</Text>
        <View style={{ gap: 2, marginBottom: space.md }}>
          <Text style={type.bodyMedium}>{user?.username}</Text>
          <Text style={type.sub}>{user?.email}</Text>
        </View>
        <Button label="Log out" icon="logout" variant="ghost" onPress={confirmLogout} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    marginBottom: space.lg,
  },
  title: { fontFamily: font.display, fontSize: 24, color: palette.ink },
  section: { paddingHorizontal: space.xl, paddingVertical: space.xl, gap: space.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
  },
  optionSelected: { borderColor: palette.ember, backgroundColor: palette.emberSoft },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.sm },
});
