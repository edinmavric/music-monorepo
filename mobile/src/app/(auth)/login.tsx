import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiErrorCode, apiErrorMessage } from '../../api/client';
import { authApi } from '../../api/endpoints';
import { EchoMark } from '../../components/Logo';
import { Button, TextField } from '../../components/ui';
import { useAuthStore } from '../../stores/authStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { font, palette, space, type } from '../../theme';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setSession = useAuthStore((s) => s.setSession);
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ id?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next: typeof errors = {};
    if (!usernameOrEmail.trim()) next.id = 'Enter your username or email.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      const auth = await authApi.login({ usernameOrEmail: usernameOrEmail.trim(), password });
      useSettingsStore.getState().setLocal(auth.user.settings);
      setSession(auth); // root layout redirects to (tabs)
    } catch (e) {
      const code = apiErrorCode(e);
      setErrors({
        form: code === 'UNAUTHORIZED' ? 'Wrong username or password.' : apiErrorMessage(e),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + space.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <EchoMark size={44} />
          <Text style={styles.wordmark}>resono</Text>
          <Text style={styles.tagline}>Everything resounds.</Text>
        </View>

        <View style={{ gap: space.lg }}>
          <TextField
            label="Username or email"
            value={usernameOrEmail}
            onChangeText={setUsernameOrEmail}
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.id}
            placeholder="you@example.com"
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            error={errors.password}
            placeholder="••••••••"
            onSubmitEditing={submit}
          />
          {errors.form ? <Text style={[type.sub, { color: palette.danger }]}>{errors.form}</Text> : null}
          <Button label="Listen in" onPress={() => void submit()} loading={busy} />
        </View>

        <Pressable onPress={() => router.push('/(auth)/register')} style={styles.switchLink} hitSlop={8}>
          <Text style={type.sub}>
            New here? <Text style={{ color: palette.ember, fontFamily: font.bold }}>Create an account</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, paddingHorizontal: space.xl, gap: space.xxl },
  brand: { alignItems: 'center', gap: space.sm },
  wordmark: { fontFamily: font.display, fontSize: 42, color: palette.ink, letterSpacing: -1 },
  tagline: { fontFamily: font.displayItalic, fontSize: 16, color: palette.inkMuted },
  switchLink: { alignItems: 'center', marginTop: 'auto' },
});
