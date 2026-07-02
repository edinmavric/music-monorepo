import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFavorites, usePlaylists, useTrackDetails } from '../../api/queries';
import { Icon } from '../../components/Icon';
import { PlaylistCard } from '../../components/PlaylistCard';
import { TrackActionsSheet } from '../../components/TrackActionsSheet';
import { TrackRow } from '../../components/TrackRow';
import { EmptyState, IconButton, SectionHeader } from '../../components/ui';
import { greetingForHour } from '../../lib/format';
import { playTrack } from '../../player/controller';
import { useAuthStore } from '../../stores/authStore';
import { useHistoryStore } from '../../stores/historyStore';
import { font, palette, space, type } from '../../theme';
import type { TrackRef } from '../../types';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const history = useHistoryStore((s) => s.tracks);
  const { data: playlists } = usePlaylists();
  const { data: favorites } = useFavorites();
  const lastPlayed = history[0] ?? null;
  const { data: lastDetails } = useTrackDetails(lastPlayed?.videoId ?? null);
  const [actionTrack, setActionTrack] = useState<TrackRef | null>(null);

  const madeForYou = lastDetails?.related ?? [];
  const hasAnything = history.length > 0 || (playlists?.length ?? 0) > 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.lg, paddingBottom: 140 }}>
        <View style={styles.header}>
          <View>
            <Text style={type.caption}>{greetingForHour(new Date().getHours())}</Text>
            <Text style={styles.greetingName}>{user?.username ?? 'listener'}</Text>
          </View>
          <IconButton name="sliders" size={22} color={palette.inkMuted}
            accessibilityLabel="Settings" onPress={() => router.push('/settings')} />
        </View>

        {!hasAnything ? (
          <EmptyState
            title="Nothing resounding yet"
            body="Search YouTube for a song and press play — Resono turns it into your music library."
            actionLabel="Search for music"
            onAction={() => router.push('/(tabs)/search')}
          />
        ) : null}

        {history.length > 0 ? (
          <View style={styles.section}>
            <View style={{ paddingHorizontal: space.xl }}>
              <SectionHeader title="Recently played" />
            </View>
            {history.slice(0, 5).map((t) => (
              <View key={t.videoId} style={{ paddingHorizontal: space.sm }}>
                <TrackRow
                  track={t}
                  onPress={() => void playTrack(t, { tracks: history, name: 'Recently played' })}
                  onMore={() => setActionTrack(t)}
                />
              </View>
            ))}
          </View>
        ) : null}

        {(favorites?.length ?? 0) > 0 ? (
          <Pressable
            onPress={() => router.push({ pathname: '/(tabs)/library', params: { section: 'favorites' } })}
            style={({ pressed }) => [styles.favShortcut, pressed && { opacity: 0.75 }]}
          >
            <View style={styles.favIcon}>
              <Icon name="heartFilled" size={20} color={palette.ember} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={type.heading}>Favorites</Text>
              <Text style={type.sub}>{favorites!.length} tracks you keep coming back to</Text>
            </View>
            <Icon name="chevronRight" size={18} color={palette.inkFaint} />
          </Pressable>
        ) : null}

        {(playlists?.length ?? 0) > 0 ? (
          <View style={styles.section}>
            <View style={{ paddingHorizontal: space.xl }}>
              <SectionHeader title="Your playlists" action="See all" onAction={() => router.push('/(tabs)/library')} />
            </View>
            <FlatList
              horizontal
              data={playlists}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.lg }}
              renderItem={({ item }) => (
                <PlaylistCard playlist={item} onPress={() => router.push(`/playlist/${item.id}`)} />
              )}
            />
          </View>
        ) : null}

        {madeForYou.length > 0 ? (
          <View style={styles.section}>
            <View style={{ paddingHorizontal: space.xl }}>
              <SectionHeader title="Made for you" />
              <Text style={[type.sub, { marginTop: -6, marginBottom: space.sm }]}>
                Echoes of “{lastPlayed?.title}”
              </Text>
            </View>
            {madeForYou.slice(0, 8).map((t) => (
              <View key={t.videoId} style={{ paddingHorizontal: space.sm }}>
                <TrackRow
                  track={t}
                  onPress={() => void playTrack(t, { tracks: madeForYou, name: 'Made for you' })}
                  onMore={() => setActionTrack(t)}
                />
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <TrackActionsSheet track={actionTrack} visible={!!actionTrack} onClose={() => setActionTrack(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    marginBottom: space.xl,
  },
  greetingName: { fontFamily: font.display, fontSize: 30, color: palette.ink, marginTop: 2 },
  section: { marginBottom: space.xl },
  favShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginHorizontal: space.xl,
    marginBottom: space.xl,
    padding: space.lg,
    borderRadius: 16,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  favIcon: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: palette.emberSoft,
    alignItems: 'center', justifyContent: 'center',
  },
});
