import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useActiveAds } from '../api/queries';
import { font, metrics, palette, radius, space } from '../theme';
import type { Ad } from '../types';
import { IconButton } from './ui';

const ROTATE_MS = 25_000;

/**
 * House ad — a small dismissible card anchored to the corner the server
 * chose. Bottom corners are lifted above the mini player + tab bar so ads
 * never cover playback controls. Rotates when multiple ads are active.
 */
export function CornerAd() {
  const { data: ads } = useActiveAds();
  const insets = useSafeAreaInsets();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [cursor, setCursor] = useState(0);

  const visibleAds = useMemo(
    () => (ads ?? []).filter((a) => !dismissed.has(a.id)),
    [ads, dismissed],
  );

  useEffect(() => {
    if (visibleAds.length <= 1) return;
    const timer = setInterval(() => setCursor((c) => c + 1), ROTATE_MS);
    return () => clearInterval(timer);
  }, [visibleAds.length]);

  if (visibleAds.length === 0) return null;
  const ad: Ad = visibleAds[cursor % visibleAds.length];

  const bottomOffset = insets.bottom + metrics.tabBarHeight + metrics.miniPlayerHeight + space.md;
  const anchor =
    ad.corner === 'topLeft' ? { top: insets.top + space.md, left: space.md }
    : ad.corner === 'topRight' ? { top: insets.top + space.md, right: space.md }
    : ad.corner === 'bottomLeft' ? { bottom: bottomOffset, left: space.md }
    : { bottom: bottomOffset, right: space.md };

  return (
    <View pointerEvents="box-none" style={[styles.anchor, anchor]}>
      <Pressable
        accessibilityRole="link"
        onPress={() => void WebBrowser.openBrowserAsync(ad.targetUrl).catch(() => {})}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
      >
        <Image source={{ uri: ad.imageUrl }} style={styles.image} contentFit="cover" />
        <Text numberOfLines={2} style={styles.title}>{ad.title}</Text>
        <IconButton
          name="close"
          size={13}
          color={palette.inkMuted}
          accessibilityLabel="Dismiss ad"
          onPress={() => setDismissed((d) => new Set(d).add(ad.id))}
        />
      </Pressable>
      <Text style={styles.tag}>Ad</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', zIndex: 40, maxWidth: 230 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.surfaceHigh,
    borderColor: palette.line,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
    padding: space.sm,
  },
  image: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: palette.surface },
  title: { flex: 1, fontFamily: font.semibold, fontSize: 12, color: palette.ink },
  tag: {
    position: 'absolute',
    top: -7,
    left: 12,
    backgroundColor: palette.bg,
    color: palette.inkFaint,
    fontFamily: font.bold,
    fontSize: 9,
    letterSpacing: 1,
    paddingHorizontal: 5,
  },
});
