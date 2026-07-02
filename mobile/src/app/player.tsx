import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFavorite, useToggleFavorite } from '../api/queries';
import { Icon } from '../components/Icon';
import { QueueSheet } from '../components/QueueSheet';
import { SeekBar } from '../components/SeekBar';
import { IconButton } from '../components/ui';
import { deleteDownload, downloadTrack } from '../downloads/manager';
import {
  cycleRepeatMode, next, previous, seekTo, togglePlay, toggleShuffle,
} from '../player/controller';
import { usePlaybackProgress } from '../player/useProgress';
import { useDownloadsStore } from '../stores/downloadsStore';
import { useCurrentTrack, usePlayerStore } from '../stores/playerStore';
import { font, palette, radius, space, type } from '../theme';

export default function PlayerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const track = useCurrentTrack();
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const shuffled = usePlayerStore((s) => s.shuffled);
  const repeat = usePlayerStore((s) => s.repeat);
  const contextName = usePlayerStore((s) => s.contextName);
  const radioMode = usePlayerStore((s) => s.radioMode);
  const { position, duration } = usePlaybackProgress();
  const isFavorite = useIsFavorite(track?.videoId ?? null);
  const toggleFavorite = useToggleFavorite();
  const downloaded = useDownloadsStore((s) => (track ? track.videoId in s.index : false));
  const dlProgress = useDownloadsStore((s) => (track ? s.active[track.videoId] : undefined));
  const [queueOpen, setQueueOpen] = useState(false);

  if (!track) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + space.md, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={type.sub}>Nothing playing.</Text>
      </View>
    );
  }

  const artSize = Math.min(width - space.xl * 2, 380);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.xl }]}>
      <LinearGradient
        colors={['rgba(209,77,40,0.35)', 'rgba(16,12,10,0)']}
        style={[StyleSheet.absoluteFill, { height: 420 }]}
      />

      {/* Header */}
      <View style={styles.header}>
        <IconButton name="chevronDown" size={24} color={palette.ink}
          accessibilityLabel="Close player" onPress={() => router.back()} />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={type.caption}>{radioMode ? 'Radio' : 'Playing from'}</Text>
          <Text numberOfLines={1} style={styles.contextName}>
            {radioMode ? 'Related tracks' : contextName ?? 'Queue'}
          </Text>
        </View>
        <IconButton name="queue" size={22} color={palette.ink}
          accessibilityLabel="Open queue" onPress={() => setQueueOpen(true)} />
      </View>

      {/* Artwork */}
      <View style={{ alignItems: 'center', marginTop: space.xl }}>
        <Image
          source={{ uri: track.thumbnailUrl }}
          style={{ width: artSize, height: artSize, borderRadius: radius.xl, backgroundColor: palette.surface }}
          contentFit="cover"
          transition={200}
        />
      </View>

      {/* Meta + secondary actions */}
      <View style={{ paddingHorizontal: space.xl, marginTop: 'auto', gap: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text numberOfLines={2} style={styles.title}>{track.title}</Text>
            <Text numberOfLines={1} style={styles.author}>{track.author}</Text>
          </View>
          <IconButton
            name={isFavorite ? 'heartFilled' : 'heart'}
            size={24}
            color={isFavorite ? palette.ember : palette.inkMuted}
            accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            onPress={() => toggleFavorite.mutate({ track, isFavorite })}
          />
          {downloaded ? (
            <IconButton name="downloaded" size={24} color={palette.ember}
              accessibilityLabel="Remove download" onPress={() => void deleteDownload(track.videoId)} />
          ) : dlProgress !== undefined ? (
            <View style={styles.dlProgress}>
              <Text style={styles.dlProgressText}>{Math.round(dlProgress * 100)}%</Text>
            </View>
          ) : (
            <IconButton name="download" size={24} color={palette.inkMuted}
              accessibilityLabel="Download for offline" onPress={() => void downloadTrack(track)} />
          )}
        </View>

        <SeekBar position={position} duration={duration || track.durationSec} onSeek={(s) => void seekTo(s)} />

        {/* Transport */}
        <View style={styles.transport}>
          <View style={{ alignItems: 'center' }}>
            <IconButton name="shuffle" size={22}
              color={shuffled ? palette.ember : palette.inkMuted}
              accessibilityLabel="Toggle shuffle" onPress={toggleShuffle} />
            {shuffled ? <View style={styles.activeDot} /> : null}
          </View>
          <IconButton name="skipPrev" size={34} color={palette.ink}
            accessibilityLabel="Previous track" onPress={() => void previous()} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
            onPress={() => void togglePlay()}
            style={({ pressed }) => [styles.playButton, pressed && { transform: [{ scale: 0.96 }] }]}
          >
            <Icon name={isPlaying ? 'pause' : 'play'} size={30} color={palette.onEmber} />
          </Pressable>
          <IconButton name="skipNext" size={34} color={palette.ink}
            accessibilityLabel="Next track" onPress={() => void next()} />
          <View style={{ alignItems: 'center' }}>
            <View>
              <IconButton name="repeat" size={22}
                color={repeat !== 'off' ? palette.ember : palette.inkMuted}
                accessibilityLabel={`Repeat: ${repeat}`} onPress={cycleRepeatMode} />
              {repeat === 'one' ? <Text style={styles.repeatOne}>1</Text> : null}
            </View>
            {repeat !== 'off' ? <View style={styles.activeDot} /> : null}
          </View>
        </View>
      </View>

      <QueueSheet visible={queueOpen} onClose={() => setQueueOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md },
  contextName: { fontFamily: font.bold, fontSize: 13, color: palette.ink, marginTop: 2, maxWidth: 220 },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 28, color: palette.ink },
  author: { fontFamily: font.medium, fontSize: 15, color: palette.inkMuted },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.sm,
  },
  playButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: palette.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: palette.ember, marginTop: -2 },
  repeatOne: {
    position: 'absolute',
    top: 2,
    right: 0,
    fontFamily: font.extrabold,
    fontSize: 9,
    color: palette.ember,
  },
  dlProgress: { padding: 6, minWidth: 40, alignItems: 'center' },
  dlProgressText: { fontFamily: font.bold, fontSize: 12, color: palette.ember },
});
