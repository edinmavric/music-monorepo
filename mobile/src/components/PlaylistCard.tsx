import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { font, palette, radius, space } from '../theme';
import type { Playlist, TrackRef } from '../types';
import { Icon } from './Icon';

/** Cover mosaic — up to 4 track thumbnails; echo-dot placeholder when empty. */
export function CoverMosaic({ tracks, size, coverUrl }: { tracks: TrackRef[]; size: number; coverUrl?: string | null }) {
  const thumbs = tracks.slice(0, 4).map((t) => t.thumbnailUrl);
  if (coverUrl) {
    return <Image source={{ uri: coverUrl }} style={[styles.mosaic, { width: size, height: size }]} contentFit="cover" />;
  }
  if (thumbs.length === 0) {
    return (
      <View style={[styles.mosaic, styles.mosaicEmpty, { width: size, height: size }]}>
        <Icon name="music" size={size * 0.34} color={palette.inkFaint} />
      </View>
    );
  }
  if (thumbs.length < 4) {
    return <Image source={{ uri: thumbs[0] }} style={[styles.mosaic, { width: size, height: size }]} contentFit="cover" />;
  }
  const half = size / 2;
  return (
    <View style={[styles.mosaic, { width: size, height: size, flexDirection: 'row', flexWrap: 'wrap' }]}>
      {thumbs.map((uri, i) => (
        <Image key={i} source={{ uri }} style={{ width: half, height: half }} contentFit="cover" />
      ))}
    </View>
  );
}

export function PlaylistCard({ playlist, onPress, width = 150 }: {
  playlist: Playlist;
  onPress: () => void;
  width?: number;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ width, gap: 8 }, pressed && { opacity: 0.7 }]}>
      <CoverMosaic tracks={playlist.tracks} coverUrl={playlist.coverUrl} size={width} />
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Text numberOfLines={1} style={styles.name}>{playlist.name}</Text>
          {playlist.isPublic ? <Icon name="globe" size={12} color={palette.inkMuted} /> : null}
        </View>
        <Text style={styles.count}>
          {playlist.trackCount} {playlist.trackCount === 1 ? 'track' : 'tracks'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mosaic: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: palette.surfaceHigh,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  mosaicEmpty: { alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: font.semibold, fontSize: 14, color: palette.ink, flexShrink: 1 },
  count: { fontFamily: font.medium, fontSize: 12, color: palette.inkMuted, paddingRight: space.sm },
});
