/**
 * Resono UI primitives — buttons, fields, chips, headers, empty states.
 */
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput,
  TextInputProps, View, ViewStyle,
} from 'react-native';
import { font, palette, radius, space, type } from '../theme';
import { EchoMark } from './Logo';
import { Icon, IconName } from './Icon';

function tap() {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

// ---- Button ---------------------------------------------------------------------------

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, style }: ButtonProps) {
  const isPrimary = variant === 'primary';
  const color = isPrimary ? palette.onEmber : variant === 'danger' ? palette.danger : palette.ink;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [
        styles.button,
        isPrimary && { backgroundColor: palette.ember },
        variant === 'ghost' && { backgroundColor: palette.surfaceHigh, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
        variant === 'danger' && { backgroundColor: 'rgba(229,87,63,0.14)' },
        (pressed || disabled || loading) && { opacity: disabled ? 0.4 : 0.75 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Icon name={icon} size={18} color={color} />}
          <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

// ---- Icon button ------------------------------------------------------------------------

export function IconButton({
  name, onPress, size = 22, color = palette.ink, disabled, accessibilityLabel,
}: {
  name: IconName; onPress: () => void; size?: number; color?: string;
  disabled?: boolean; accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? name}
      disabled={disabled}
      hitSlop={10}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{ padding: 6 }, (pressed || disabled) && { opacity: disabled ? 0.35 : 0.6 }]}
    >
      <Icon name={name} size={size} color={color} />
    </Pressable>
  );
}

// ---- Text field ---------------------------------------------------------------------------

type FieldProps = TextInputProps & { label?: string; error?: string | null };

export function TextField({ label, error, style, ...rest }: FieldProps) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={type.caption}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={palette.inkFaint}
        selectionColor={palette.ember}
        style={[styles.input, error ? { borderColor: palette.danger } : null, style]}
        {...rest}
      />
      {error ? <Text style={[type.sub, { color: palette.danger }]}>{error}</Text> : null}
    </View>
  );
}

// ---- Chip -----------------------------------------------------------------------------------

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [
        styles.chip,
        active && { backgroundColor: palette.emberSoft, borderColor: palette.ember },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.chipLabel, active && { color: palette.ember }]}>{label}</Text>
    </Pressable>
  );
}

// ---- Section header ---------------------------------------------------------------------------

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={type.title}>{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={[type.sub, { color: palette.ember, fontFamily: font.semibold }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---- Empty state ---------------------------------------------------------------------------------

export function EmptyState({ title, body, actionLabel, onAction }: {
  title: string; body: string; actionLabel?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <EchoMark size={36} color={palette.inkFaint} />
      <Text style={[type.title, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[type.sub, { textAlign: 'center', maxWidth: 280 }]}>{body}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} style={{ marginTop: space.md }} /> : null}
    </View>
  );
}

// ---- Hairline row ----------------------------------------------------------------------------------

export function Hairline({ style }: { style?: ViewStyle }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line }, style]} />;
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
  },
  buttonLabel: { fontFamily: font.bold, fontSize: 15 },
  input: {
    backgroundColor: palette.surfaceHigh,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    color: palette.ink,
    fontFamily: font.medium,
    fontSize: 15,
    paddingHorizontal: space.lg,
    paddingVertical: 13,
  },
  chip: {
    paddingHorizontal: space.lg,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
  },
  chipLabel: { fontFamily: font.semibold, fontSize: 13, color: palette.inkMuted },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: space.md,
  },
  empty: {
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.xxl * 1.5,
    paddingHorizontal: space.xl,
  },
});
