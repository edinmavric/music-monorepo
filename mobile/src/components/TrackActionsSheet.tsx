import { Image } from 'expo-image';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import {
  useAddTrackToPlaylist, useCreatePlaylist, useIsFavorite, usePlaylists, useToggleFavorite,
} from '../api/queries';
import { deleteDownload, downloadTrack } from '../downloads/manager';
import { addToQueue, playNextInQueue } from '../player/controller';
import { useDownloadsStore } from '../stores/downloadsStore';
import { useHistoryStore } from '../stores/historyStore';
import { font, palette, radius, space, type } from '../theme';
import type { TrackRef } from '../types';
import { Icon, IconName } from './Icon';
import { Sheet } from './Sheet';
import { Button, Hairline, TextField } from './ui';

function ActionRow({ icon, label, onPress, tint }: { icon: IconName; label: string; onPress: () => void; tint?: string }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={20} color={tint ?? palette.ink} />
      <Text style={[styles.actionLabel, tint ? { color: tint } : null]}>{label}</Text>
    </Pressable>
  );
}

/** Long-press / ⋯ bottom sheet: queue, playlist, favorite, download actions. */
export function TrackActionsSheet({ track, visible, onClose }: {
  track: TrackRef | null;
  visible: boolean;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'actions' | 'pickPlaylist' | 'newPlaylist'>('actions');
  const isFavorite = useIsFavorite(track?.videoId ?? null);
  const toggleFavorite = useToggleFavorite();
  const { data: playlists } = usePlaylists();
  const addTrack = useAddTrackToPlaylist();
  const createPlaylist = useCreatePlaylist();
  const downloaded = useDownloadsStore((s) => (track ? track.videoId in s.index : false));
  const inHistory = useHistoryStore((s) => (track ? s.tracks.some((t) => t.videoId === track.videoId) : false));
  const removeFromHistory = useHistoryStore((s) => s.remove);
  const [newName, setNewName] = useState('');
  const [newPublic, setNewPublic] = useState(false);

  const close = () => {
    setMode('actions');
    setNewName('');
    onClose();
  };

  if (!track) return null;

  return (
    <Sheet visible={visible} onClose={close}>
      <View style={styles.header}>
        <Image source={{ uri: track.thumbnailUrl }} style={styles.art} contentFit="cover" />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={type.heading}>{track.title}</Text>
          <Text numberOfLines={1} style={type.sub}>{track.author}</Text>
        </View>
      </View>
      <Hairline style={{ marginVertical: space.md }} />

      {mode === 'actions' && (
        <View>
          <ActionRow icon="skipNext" label="Play next" onPress={() => { playNextInQueue(track); close(); }} />
          <ActionRow icon="queue" label="Add to queue" onPress={() => { addToQueue(track); close(); }} />
          <ActionRow icon="plus" label="Add to playlist" onPress={() => setMode('pickPlaylist')} />
          <ActionRow
            icon={isFavorite ? 'heartFilled' : 'heart'}
            label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            tint={isFavorite ? palette.ember : undefined}
            onPress={() => { toggleFavorite.mutate({ track, isFavorite }); close(); }}
          />
          {downloaded ? (
            <ActionRow icon="trash" label="Remove download" tint={palette.danger}
              onPress={() => { void deleteDownload(track.videoId); close(); }} />
          ) : (
            <ActionRow icon="download" label="Download"
              onPress={() => { void downloadTrack(track); close(); }} />
          )}
          {inHistory && (
            <ActionRow icon="close" label="Remove from recently played" tint={palette.danger}
              onPress={() => { removeFromHistory(track.videoId); close(); }} />
          )}
        </View>
      )}

      {mode === 'pickPlaylist' && (
        <View style={{ gap: space.sm }}>
          <ActionRow icon="plus" label="New playlist" tint={palette.ember} onPress={() => setMode('newPlaylist')} />
          <ScrollView style={{ maxHeight: 320 }}>
            {(playlists ?? []).map((p) => (
              <ActionRow
                key={p.id}
                icon="library"
                label={`${p.name} · ${p.trackCount}`}
                onPress={() => { addTrack.mutate({ id: p.id, track }); close(); }}
              />
            ))}
            {(playlists ?? []).length === 0 ? (
              <Text style={[type.sub, { paddingVertical: space.md }]}>No playlists yet — create one above.</Text>
            ) : null}
          </ScrollView>
        </View>
      )}

      {mode === 'newPlaylist' && (
        <View style={{ gap: space.lg }}>
          <TextField label="Name" value={newName} onChangeText={setNewName} placeholder="Late night echoes" autoFocus />
          <View style={styles.switchRow}>
            <Text style={type.bodyMedium}>Public playlist</Text>
            <Switch
              value={newPublic}
              onValueChange={setNewPublic}
              trackColor={{ true: palette.ember, false: palette.line }}
              thumbColor={palette.ink}
            />
          </View>
          <Button
            label="Create and add track"
            loading={createPlaylist.isPending}
            disabled={newName.trim().length === 0}
            onPress={() => {
              createPlaylist.mutate(
                { name: newName.trim(), isPublic: newPublic },
                { onSuccess: (p) => { addTrack.mutate({ id: p.id, track }); close(); } },
              );
            }}
          />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  art: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: palette.surfaceHigh },
  action: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: 13 },
  actionLabel: { fontFamily: font.semibold, fontSize: 15, color: palette.ink },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
