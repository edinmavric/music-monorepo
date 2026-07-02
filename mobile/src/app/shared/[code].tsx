import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useImportSharedPlaylist, useSharedPlaylist } from '../../api/queries';
import { CoverMosaic } from '../../components/PlaylistCard';
import { TrackRow } from '../../components/TrackRow';
import { Button, EmptyState, Hairline, IconButton } from '../../components/ui';
import { formatTotalDuration } from '../../lib/format';
import { playTrack } from '../../player/controller';
import { font, palette, space, type } from '../../theme';

/** Preview of a shared playlist (resono://shared/{code}) with one-tap import. */
export default function SharedPlaylistScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: playlist, isLoading, isError } = useSharedPlaylist(code ?? null);
  const importShared = useImportSharedPlaylist();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.ember} />
      </View>
    );
  }

  if (isError || !playlist) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + space.md }}>
        <View style={{ paddingHorizontal: space.md }}>
          <IconButton name="chevronDown" size={24} color={palette.ink} accessibilityLabel="Back"
            onPress={() => router.back()} />
        </View>
        <EmptyState
          title="Playlist not found"
          body={`No public playlist matches the code “${code}”. It may have been made private or deleted.`}
        />
      </View>
    );
  }

  return (
    <FlatList
      data={playlist.tracks}
      keyExtractor={(t) => t.videoId}
      contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: 140 }}
      ListHeaderComponent={
        <View style={{ paddingHorizontal: space.xl, gap: space.lg, marginBottom: space.md }}>
          <View style={{ alignSelf: 'flex-start', marginLeft: -space.sm }}>
            <IconButton name="chevronDown" size={24} color={palette.ink} accessibilityLabel="Back"
              onPress={() => router.back()} />
          </View>
          <View style={{ alignItems: 'center', gap: space.md }}>
            <CoverMosaic tracks={playlist.tracks} coverUrl={playlist.coverUrl} size={170} />
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Text style={type.caption}>Shared playlist</Text>
              <Text style={styles.name}>{playlist.name}</Text>
              <Text style={type.sub}>
                by {playlist.ownerUsername} · {playlist.trackCount} tracks · {formatTotalDuration(playlist.totalDurationSec)}
              </Text>
            </View>
          </View>
          <Button
            label="Add to my library"
            icon="plus"
            loading={importShared.isPending}
            onPress={() =>
              importShared.mutate(playlist.shareCode, {
                onSuccess: (imported) => router.replace(`/playlist/${imported.id}`),
              })
            }
          />
          <Hairline />
        </View>
      }
      renderItem={({ item }) => (
        <View style={{ paddingHorizontal: space.sm }}>
          <TrackRow
            track={item}
            onPress={() => void playTrack(item, { tracks: playlist.tracks, name: playlist.name })}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg },
  name: { fontFamily: font.display, fontSize: 26, color: palette.ink, textAlign: 'center' },
});
