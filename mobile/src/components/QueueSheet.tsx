import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { playAt, removeFromQueue } from '../player/controller';
import { usePlayerStore } from '../stores/playerStore';
import { palette, space, type } from '../theme';
import { Sheet } from './Sheet';
import { TrackRow } from './TrackRow';
import { IconButton } from './ui';

/** Upcoming queue — tap to jump, ✕ to remove. */
export function QueueSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const queue = usePlayerStore((s) => s.queue);
  const index = usePlayerStore((s) => s.index);
  const contextName = usePlayerStore((s) => s.contextName);
  const radioMode = usePlayerStore((s) => s.radioMode);

  const upcoming = queue
    .map((track, at) => ({ track, at }))
    .filter(({ at }) => at > index);

  return (
    <Sheet visible={visible} onClose={onClose} title="Up next">
      <Text style={[type.caption, { marginBottom: space.md }]}>
        {radioMode ? 'Radio — related tracks' : contextName ?? 'Queue'}
      </Text>
      <FlatList
        data={upcoming}
        keyExtractor={({ track, at }) => `${track.videoId}-${at}`}
        style={{ maxHeight: 440 }}
        ListEmptyComponent={
          <Text style={[type.sub, { paddingVertical: space.xl, textAlign: 'center' }]}>
            Nothing queued. When this track ends, Resono keeps the echo going with related tracks.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <TrackRow track={item.track} onPress={() => { void playAt(item.at); onClose(); }} />
            </View>
            <IconButton
              name="close"
              size={16}
              color={palette.inkMuted}
              accessibilityLabel="Remove from queue"
              onPress={() => removeFromQueue(item.at)}
            />
          </View>
        )}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
