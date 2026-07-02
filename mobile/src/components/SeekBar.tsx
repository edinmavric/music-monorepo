import React, { useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { formatDuration } from '../lib/format';
import { font, palette } from '../theme';

/**
 * Dependency-free seek bar: drag or tap anywhere on the strip. Shows an
 * ember fill with a thumb dot and position/duration labels.
 */
export function SeekBar({ position, duration, onSeek }: {
  position: number;
  duration: number;
  onSeek: (seconds: number) => void;
}) {
  const [width, setWidth] = useState(0);
  const [dragRatio, setDragRatio] = useState<number | null>(null);
  const widthRef = useRef(0);
  const durationRef = useRef(0);
  widthRef.current = width;
  durationRef.current = duration;

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        if (widthRef.current > 0) setDragRatio(clamp(e.nativeEvent.locationX / widthRef.current));
      },
      onPanResponderMove: (e) => {
        if (widthRef.current > 0) setDragRatio(clamp(e.nativeEvent.locationX / widthRef.current));
      },
      onPanResponderRelease: (e) => {
        if (widthRef.current > 0 && durationRef.current > 0) {
          const ratio = clamp(e.nativeEvent.locationX / widthRef.current);
          onSeek(ratio * durationRef.current);
        }
        setDragRatio(null);
      },
      onPanResponderTerminate: () => setDragRatio(null),
    }),
  ).current;

  const ratio = dragRatio ?? (duration > 0 ? clamp(position / duration) : 0);
  const shownPosition = dragRatio != null ? dragRatio * duration : position;

  return (
    <View>
      <View
        style={styles.touchStrip}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        {...responder.panHandlers}
      >
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
        </View>
        <View style={[styles.thumb, { left: Math.max(ratio * width - 6, 0) }]} />
      </View>
      <View style={styles.labels}>
        <Text style={styles.time}>{formatDuration(shownPosition)}</Text>
        <Text style={styles.time}>{formatDuration(duration)}</Text>
      </View>
    </View>
  );
}

function clamp(v: number): number {
  return Math.min(Math.max(v, 0), 1);
}

const styles = StyleSheet.create({
  touchStrip: { height: 28, justifyContent: 'center' },
  track: { height: 3.5, borderRadius: 2, backgroundColor: palette.surfaceHigh, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: palette.ember },
  thumb: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: palette.ink,
  },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  time: { fontFamily: font.medium, fontSize: 11.5, color: palette.inkMuted, fontVariant: ['tabular-nums'] },
});
