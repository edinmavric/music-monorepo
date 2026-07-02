import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, metrics, palette, radius, space } from '../theme';
import { useToastStore } from '../stores/toastStore';

/** Global toast — a quiet capsule that floats above the mini player. */
export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const dismiss = useToastStore((s) => s.dismiss);
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, { toValue: toast ? 1 : 0, duration: 180, useNativeDriver: true }).start();
  }, [toast, opacity]);

  if (!toast) return null;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: insets.bottom + metrics.tabBarHeight + metrics.miniPlayerHeight + 24, opacity }]}
    >
      <Pressable onPress={dismiss} style={[styles.toast, toast.tone === 'error' && styles.error]}>
        <Text style={styles.text}>{toast.message}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 100 },
  toast: {
    maxWidth: 340,
    backgroundColor: palette.surfaceHigh,
    borderColor: palette.line,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    paddingVertical: 12,
  },
  error: { borderColor: palette.danger },
  text: { color: palette.ink, fontFamily: font.semibold, fontSize: 13, textAlign: 'center' },
});
