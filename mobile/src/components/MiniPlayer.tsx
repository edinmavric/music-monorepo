import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { next, togglePlay } from '../player/controller';
import { usePlaybackProgress } from '../player/useProgress';
import { useCurrentTrack, usePlayerStore } from '../stores/playerStore';
import { font, metrics, palette, radius, space } from '../theme';
import { IconButton } from './ui';

/**
 * Persistent mini player docked above the tab bar. A hairline of ember along
 * the top edge is the live progress meter.
 */
export function MiniPlayer() {
  const router = useRouter();
  const track = useCurrentTrack();
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const { position, duration } = usePlaybackProgress();

  if (!track) return null;
  const progress = duration > 0 ? Math.min(position / duration, 1) : 0;

  return (
    <Pressable
      accessibilityLabel="Open full player"
      onPress={() => router.push('/player')}
      style={styles.wrap}
    >
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>
      <View style={styles.row}>
        <Image source={{ uri: track.thumbnailUrl }} style={styles.art} contentFit="cover" />
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={styles.title}>{track.title}</Text>
          <Text numberOfLines={1} style={styles.author}>{track.author}</Text>
        </View>
        <IconButton
          name={isPlaying ? 'pause' : 'play'}
          size={24}
          color={palette.ink}
          onPress={() => void togglePlay()}
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        />
        <IconButton name="skipNext" size={22} color={palette.inkMuted} onPress={() => void next()} accessibilityLabel="Next track" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: metrics.miniPlayerHeight,
    backgroundColor: palette.surfaceHigh,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    overflow: 'hidden',
    marginHorizontal: space.sm,
  },
  progressTrack: { height: 2, backgroundColor: palette.line },
  progressFill: { height: 2, backgroundColor: palette.ember },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md },
  art: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: palette.surface },
  title: { fontFamily: font.semibold, fontSize: 13.5, color: palette.ink },
  author: { fontFamily: font.medium, fontSize: 11.5, color: palette.inkMuted },
});
