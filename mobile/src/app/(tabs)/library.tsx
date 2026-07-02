import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCreatePlaylist, useFavorites, usePlaylists } from '../../api/queries';
import { PlaylistCard } from '../../components/PlaylistCard';
import { Sheet } from '../../components/Sheet';
import { TrackActionsSheet } from '../../components/TrackActionsSheet';
import { TrackRow } from '../../components/TrackRow';
import { Button, Chip, EmptyState, Hairline, IconButton, TextField } from '../../components/ui';
import { clearAllDownloads, deleteDownload } from '../../downloads/manager';
import { formatBytes } from '../../lib/format';
import { parseShareInput } from '../../lib/share';
import { playTrack } from '../../player/controller';
import { useDownloadsStore } from '../../stores/downloadsStore';
import { toast } from '../../stores/toastStore';
import { font, palette, space, type } from '../../theme';
import type { TrackRef } from '../../types';

type Section = 'playlists' | 'favorites' | 'downloads';

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>('playlists');
  const [actionTrack, setActionTrack] = useState<TrackRef | null>(null);

  // Create-playlist modal
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const createPlaylist = useCreatePlaylist();

  // Share-code entry
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeInput, setCodeInput] = useState('');

  const { data: playlists } = usePlaylists();
  const { data: favorites } = useFavorites();
  const downloads = useDownloadsStore((s) => s.index);
  const downloadList = useMemo(
    () => Object.values(downloads).sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt)),
    [downloads],
  );
  const totalBytes = downloadList.reduce((sum, d) => sum + d.sizeBytes, 0);

  useEffect(() => {
    if (params.section === 'favorites' || params.section === 'downloads' || params.section === 'playlists') {
      setSection(params.section);
    }
  }, [params.section]);

  const submitCode = () => {
    const code = parseShareInput(codeInput);
    if (!code) {
      toast('That doesn’t look like a Resono share code.', 'error');
      return;
    }
    setCodeOpen(false);
    setCodeInput('');
    router.push(`/shared/${code}`);
  };

  const header = (
    <View style={{ paddingHorizontal: space.xl, gap: space.md, marginBottom: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={styles.title}>Library</Text>
        <View style={{ flexDirection: 'row' }}>
          <IconButton name="link" size={20} color={palette.inkMuted}
            accessibilityLabel="Enter a share code" onPress={() => setCodeOpen(true)} />
          <IconButton name="plus" size={22} color={palette.ink}
            accessibilityLabel="New playlist" onPress={() => setCreateOpen(true)} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip label="Playlists" active={section === 'playlists'} onPress={() => setSection('playlists')} />
        <Chip label="Favorites" active={section === 'favorites'} onPress={() => setSection('favorites')} />
        <Chip label="Downloads" active={section === 'downloads'} onPress={() => setSection('downloads')} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, paddingTop: insets.top + space.lg }}>
      {section === 'playlists' && (
        <FlatList
          data={playlists ?? []}
          keyExtractor={(p) => p.id}
          numColumns={2}
          columnWrapperStyle={{ gap: space.lg, paddingHorizontal: space.xl }}
          contentContainerStyle={{ gap: space.xl, paddingBottom: 140 }}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <EmptyState
              title="No playlists yet"
              body="Collect tracks into playlists and share them with a code."
              actionLabel="Create a playlist"
              onAction={() => setCreateOpen(true)}
            />
          }
          renderItem={({ item }) => (
            <PlaylistCard playlist={item} width={156} onPress={() => router.push(`/playlist/${item.id}`)} />
          )}
        />
      )}

      {section === 'favorites' && (
        <FlatList
          data={favorites ?? []}
          keyExtractor={(t) => t.videoId}
          contentContainerStyle={{ paddingBottom: 140 }}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <EmptyState
              title="No favorites yet"
              body="Tap the heart on any track and it will live here (and can auto-download, if you choose)."
            />
          }
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: space.sm }}>
              <TrackRow
                track={item}
                onPress={() => void playTrack(item, { tracks: favorites ?? [item], name: 'Favorites' })}
                onMore={() => setActionTrack(item)}
              />
            </View>
          )}
        />
      )}

      {section === 'downloads' && (
        <FlatList
          data={downloadList}
          keyExtractor={(d) => d.track.videoId}
          contentContainerStyle={{ paddingBottom: 140 }}
          ListHeaderComponent={
            <View>
              {header}
              <View style={styles.storageRow}>
                <View>
                  <Text style={type.heading}>{formatBytes(totalBytes)}</Text>
                  <Text style={type.sub}>{downloadList.length} tracks on this device</Text>
                </View>
                {downloadList.length > 0 ? (
                  <Button
                    label="Clear all"
                    variant="danger"
                    onPress={() =>
                      Alert.alert('Clear downloads?', 'Every offline track will be removed from this device.', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Clear all', style: 'destructive', onPress: () => void clearAllDownloads() },
                      ])
                    }
                    style={{ paddingVertical: 10, paddingHorizontal: space.lg }}
                  />
                ) : null}
              </View>
              <Hairline style={{ marginHorizontal: space.xl, marginBottom: space.sm }} />
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              title="Nothing saved offline"
              body="Download tracks from the ⋯ menu, or switch on automatic downloads in Settings."
            />
          }
          renderItem={({ item }) => (
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm }}>
              <View style={{ flex: 1 }}>
                <TrackRow
                  track={item.track}
                  subtitle={`${item.track.author} · ${formatBytes(item.sizeBytes)}`}
                  onPress={() =>
                    void playTrack(item.track, { tracks: downloadList.map((d) => d.track), name: 'Downloads' })
                  }
                />
              </View>
              <IconButton name="trash" size={18} color={palette.inkMuted}
                accessibilityLabel="Delete download"
                onPress={() => void deleteDownload(item.track.videoId)} />
            </View>
          )}
        />
      )}

      {/* Create playlist */}
      <Sheet visible={createOpen} onClose={() => setCreateOpen(false)} title="New playlist">
        <View style={{ gap: space.lg }}>
          <TextField label="Name" value={name} onChangeText={setName} placeholder="Late night echoes" autoFocus />
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={type.bodyMedium}>Public playlist</Text>
              <Text style={type.sub}>Public playlists can be shared with a code.</Text>
            </View>
            <Switch value={isPublic} onValueChange={setIsPublic}
              trackColor={{ true: palette.ember, false: palette.line }} thumbColor={palette.ink} />
          </View>
          <Button
            label="Create playlist"
            loading={createPlaylist.isPending}
            disabled={name.trim().length === 0}
            onPress={() =>
              createPlaylist.mutate(
                { name: name.trim(), isPublic },
                {
                  onSuccess: (p) => {
                    setCreateOpen(false);
                    setName('');
                    setIsPublic(false);
                    router.push(`/playlist/${p.id}`);
                  },
                },
              )
            }
          />
        </View>
      </Sheet>

      {/* Share code entry */}
      <Sheet visible={codeOpen} onClose={() => setCodeOpen(false)} title="Add a shared playlist">
        <View style={{ gap: space.lg }}>
          <TextField
            label="Share code or link"
            value={codeInput}
            onChangeText={setCodeInput}
            placeholder="resono://shared/… or the code"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            onSubmitEditing={submitCode}
          />
          <Button label="Find playlist" onPress={submitCode} disabled={codeInput.trim().length === 0} />
        </View>
      </Sheet>

      <TrackActionsSheet track={actionTrack} visible={!!actionTrack} onClose={() => setActionTrack(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 30, color: palette.ink },
  storageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
});
