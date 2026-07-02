import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, Share, StyleSheet, Switch, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useDeletePlaylist, usePlaylist, useRemoveTrackFromPlaylist, useReorderPlaylist, useUpdatePlaylist,
} from '../../api/queries';
import { CoverMosaic } from '../../components/PlaylistCard';
import { TrackActionsSheet } from '../../components/TrackActionsSheet';
import { TrackRow } from '../../components/TrackRow';
import { Button, EmptyState, Hairline, IconButton } from '../../components/ui';
import { formatTotalDuration } from '../../lib/format';
import { buildShareMessage } from '../../lib/share';
import { playPlaylist, playTrack } from '../../player/controller';
import { useAuthStore } from '../../stores/authStore';
import { toast } from '../../stores/toastStore';
import { font, palette, space, type } from '../../theme';
import type { TrackRef } from '../../types';

export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const { data: playlist, isLoading } = usePlaylist(id ?? null);
  const updatePlaylist = useUpdatePlaylist();
  const deletePlaylist = useDeletePlaylist();
  const removeTrack = useRemoveTrackFromPlaylist();
  const reorder = useReorderPlaylist();

  const [actionTrack, setActionTrack] = useState<TrackRef | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftOrder, setDraftOrder] = useState<TrackRef[]>([]);

  if (isLoading || !playlist) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        {isLoading ? <ActivityIndicator color={palette.ember} /> : (
          <EmptyState title="Playlist not found" body="It may have been deleted or made private." />
        )}
      </View>
    );
  }

  const isOwner = playlist.ownerId === user?.id;
  const tracks = editing ? draftOrder : playlist.tracks;

  const startEditing = () => {
    setDraftOrder(playlist.tracks);
    setEditing(true);
  };

  const saveOrder = () => {
    setEditing(false);
    const videoIds = draftOrder.map((t) => t.videoId);
    const unchanged = playlist.tracks.every((t, i) => t.videoId === videoIds[i]);
    if (!unchanged) reorder.mutate({ id: playlist.id, videoIds });
  };

  const move = (from: number, dir: -1 | 1) => {
    const to = from + dir;
    if (to < 0 || to >= draftOrder.length) return;
    const next = draftOrder.slice();
    [next[from], next[to]] = [next[to], next[from]];
    setDraftOrder(next);
  };

  const sharePlaylist = async () => {
    if (!playlist.isPublic) {
      toast('Make the playlist public first, then share it.');
      return;
    }
    await Share.share({ message: buildShareMessage(playlist.name, playlist.shareCode) }).catch(() => {});
  };

  const confirmDelete = () =>
    Alert.alert('Delete playlist?', `“${playlist.name}” will be gone for good.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deletePlaylist.mutate(playlist.id, { onSuccess: () => router.back() }),
      },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={tracks}
        keyExtractor={(t) => t.videoId}
        contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: 140 }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: space.xl, gap: space.lg, marginBottom: space.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <IconButton name="chevronDown" size={24} color={palette.ink}
                accessibilityLabel="Back" onPress={() => router.back()} />
              <View style={{ flexDirection: 'row' }}>
                {isOwner ? (
                  editing ? (
                    <IconButton name="check" size={22} color={palette.ember}
                      accessibilityLabel="Done editing" onPress={saveOrder} />
                  ) : (
                    <IconButton name="edit" size={20} color={palette.inkMuted}
                      accessibilityLabel="Edit playlist" onPress={startEditing} />
                  )
                ) : null}
                <IconButton name="share" size={20} color={palette.inkMuted}
                  accessibilityLabel="Share playlist" onPress={() => void sharePlaylist()} />
                {isOwner ? (
                  <IconButton name="trash" size={20} color={palette.inkMuted}
                    accessibilityLabel="Delete playlist" onPress={confirmDelete} />
                ) : null}
              </View>
            </View>

            <View style={{ alignItems: 'center', gap: space.md }}>
              <CoverMosaic tracks={playlist.tracks} coverUrl={playlist.coverUrl} size={190} />
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Text style={styles.name}>{playlist.name}</Text>
                {playlist.description ? <Text style={[type.sub, { textAlign: 'center' }]}>{playlist.description}</Text> : null}
                <Text style={type.sub}>
                  {playlist.ownerUsername} · {playlist.trackCount} tracks · {formatTotalDuration(playlist.totalDurationSec)}
                </Text>
              </View>
            </View>

            {playlist.tracks.length > 0 ? (
              <View style={{ flexDirection: 'row', gap: space.md, justifyContent: 'center' }}>
                <Button label="Play" icon="play"
                  onPress={() => void playPlaylist(playlist.tracks, playlist.name)} />
                <Button label="Shuffle" icon="shuffle" variant="ghost"
                  onPress={() => void playPlaylist(playlist.tracks, playlist.name, { shuffle: true })} />
              </View>
            ) : null}

            {isOwner ? (
              <View style={styles.publicRow}>
                <View style={{ flex: 1 }}>
                  <Text style={type.bodyMedium}>{playlist.isPublic ? 'Public' : 'Private'}</Text>
                  <Text style={type.sub}>
                    {playlist.isPublic
                      ? `Anyone with code ${playlist.shareCode} can view and import it.`
                      : 'Only you can see this playlist.'}
                  </Text>
                </View>
                <Switch
                  value={playlist.isPublic}
                  onValueChange={(isPublic) => updatePlaylist.mutate({ id: playlist.id, isPublic })}
                  trackColor={{ true: palette.ember, false: palette.line }}
                  thumbColor={palette.ink}
                />
              </View>
            ) : null}
            <Hairline />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title="An empty room"
            body="Add tracks from search — long-press any result and choose “Add to playlist”."
            actionLabel="Go to search"
            onAction={() => router.push('/(tabs)/search')}
          />
        }
        renderItem={({ item, index }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm }}>
            <View style={{ flex: 1 }}>
              <TrackRow
                track={item}
                onPress={() =>
                  editing ? undefined : void playTrack(item, { tracks: playlist.tracks, name: playlist.name })
                }
                onMore={editing ? undefined : () => setActionTrack(item)}
              />
            </View>
            {editing ? (
              <View style={{ flexDirection: 'row' }}>
                <IconButton name="arrowUp" size={18} color={index === 0 ? palette.inkFaint : palette.ink}
                  disabled={index === 0} accessibilityLabel="Move up" onPress={() => move(index, -1)} />
                <IconButton name="arrowDown" size={18}
                  color={index === draftOrder.length - 1 ? palette.inkFaint : palette.ink}
                  disabled={index === draftOrder.length - 1} accessibilityLabel="Move down"
                  onPress={() => move(index, 1)} />
                <IconButton name="close" size={18} color={palette.danger} accessibilityLabel="Remove from playlist"
                  onPress={() => {
                    setDraftOrder((d) => d.filter((t) => t.videoId !== item.videoId));
                    removeTrack.mutate({ id: playlist.id, videoId: item.videoId });
                  }} />
              </View>
            ) : null}
          </View>
        )}
      />
      <TrackActionsSheet track={actionTrack} visible={!!actionTrack} onClose={() => setActionTrack(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: font.display, fontSize: 26, color: palette.ink, textAlign: 'center' },
  publicRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
});
