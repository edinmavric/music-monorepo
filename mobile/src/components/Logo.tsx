/**
 * The Resono echo mark — a source dot resounding through concentric arcs,
 * fading like a decaying signal. Used in headers, auth, and empty states.
 */
import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { font, palette } from '../theme';

export function EchoMark({ size = 28, color = palette.ember }: { size?: number; color?: string }) {
  const s = (w: number, o: number) => ({
    stroke: color, strokeWidth: w, strokeLinecap: 'round' as const, fill: 'none' as const, opacity: o,
  });
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Circle cx={9} cy={14} r={3.2} fill={color} />
      <Path d="M15 8.6a7.6 7.6 0 0 1 0 10.8" {...s(2.2, 0.85)} />
      <Path d="M19 5.4a12.2 12.2 0 0 1 0 17.2" {...s(2.2, 0.5)} />
      <Path d="M23 2.6a16.4 16.4 0 0 1 0 22.8" {...s(2.2, 0.25)} />
    </Svg>
  );
}

export function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <EchoMark size={size} />
      <Text style={{ fontFamily: font.display, fontSize: size, color: palette.ink, letterSpacing: -0.5 }}>
        resono
      </Text>
    </View>
  );
}
