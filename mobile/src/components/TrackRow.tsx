import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDuration } from '../lib/format';
import { useConnectivityStore } from '../stores/connectivityStore';
import { useDownloadsStore } from '../stores/downloadsStore';
import { useCurrentTrack, usePlayerStore } from '../stores/playerStore';
import { font, palette, radius, space } from '../theme';
import type { TrackRef } from '../types';
import { Icon } from './Icon';
import { IconButton } from './ui';

type Props = {
  track: TrackRef;
  onPress: () => void;
  onMore?: () => void;
  /** Show the ♪ badge (search results flagged isMusic). */
  isMusic?: boolean;
  subtitle?: string;
};

export function TrackRow({ track, onPress, onMore, isMusic, subtitle }: Props) {
  const isOnline = useConnectivityStore((s) => s.isOnline);
  const downloaded = useDownloadsStore((s) => track.videoId in s.index);
  const progress = useDownloadsStore((s) => s.active[track.videoId]);
  const current = useCurrentTrack();
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isCurrent = current?.videoId === track.videoId;

  // Offline mode: non-downloaded tracks are dimmed (still tappable to retry).
  const dimmed = !isOnline && !downloaded;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onMore}
      delayLongPress={350}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: palette.surface }, dimmed && { opacity: 0.35 }]}
    >
      <View>
        <Image source={{ uri: track.thumbnailUrl }} style={styles.art} contentFit="cover" transition={150} />
        {isCurrent ? (
          <View style={styles.playingBadge}>
            <Icon name={isPlaying ? 'pause' : 'play'} size={14} color={palette.ember} />
          </View>
        ) : null}
      </View>
      <View style={styles.meta}>
        <Text numberOfLines={1} style={[styles.title, isCurrent && { color: palette.ember }]}>
          {track.title}
        </Text>
        <View style={styles.subRow}>
          {isMusic ? <Icon name="music" size={11} color={palette.ember} /> : null}
          <Text numberOfLines={1} style={styles.sub}>
            {subtitle ?? track.author} · {formatDuration(track.durationSec)}
          </Text>
          {downloaded ? <Icon name="downloaded" size={12} color={palette.ember} /> : null}
          {progress !== undefined ? (
            <Text style={[styles.sub, { color: palette.ember }]}>{Math.round(progress * 100)}%</Text>
          ) : null}
        </View>
      </View>
      {onMore ? <IconButton name="dots" size={18} color={palette.inkMuted} onPress={onMore} accessibilityLabel="Track actions" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: 8,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
  },
  art: { width: 52, height: 52, borderRadius: radius.sm, backgroundColor: palette.surfaceHigh },
  playingBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: palette.bg,
    borderRadius: radius.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: palette.line,
  },
  meta: { flex: 1, gap: 3 },
  title: { fontFamily: font.semibold, fontSize: 15, color: palette.ink },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sub: { fontFamily: font.medium, fontSize: 12.5, color: palette.inkMuted, flexShrink: 1 },
});
