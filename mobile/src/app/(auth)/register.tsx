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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setSession = useAuthStore((s) => s.setSession);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ username?: string; email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next: typeof errors = {};
    if (username.trim().length < 3) next.username = 'Pick a username of 3+ characters.';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      const auth = await authApi.register({ username: username.trim(), email: email.trim(), password });
      useSettingsStore.getState().setLocal(auth.user.settings);
      setSession(auth);
    } catch (e) {
      const code = apiErrorCode(e);
      setErrors({
        form: code === 'CONFLICT' ? 'That username or email is already taken.' : apiErrorMessage(e),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + space.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <EchoMark size={36} />
          <Text style={styles.title}>Start resounding</Text>
          <Text style={type.sub}>All of YouTube, played like a music library.</Text>
        </View>

        <View style={{ gap: space.lg }}>
          <TextField label="Username" value={username} onChangeText={setUsername}
            autoCapitalize="none" autoCorrect={false} error={errors.username} placeholder="echochamber" />
          <TextField label="Email" value={email} onChangeText={setEmail}
            autoCapitalize="none" keyboardType="email-address" autoCorrect={false}
            error={errors.email} placeholder="you@example.com" />
          <TextField label="Password" value={password} onChangeText={setPassword}
            secureTextEntry error={errors.password} placeholder="8+ characters" onSubmitEditing={submit} />
          {errors.form ? <Text style={[type.sub, { color: palette.danger }]}>{errors.form}</Text> : null}
          <Button label="Create account" onPress={() => void submit()} loading={busy} />
        </View>

        <Pressable onPress={() => router.back()} style={styles.switchLink} hitSlop={8}>
          <Text style={type.sub}>
            Already listening? <Text style={{ color: palette.ember, fontFamily: font.bold }}>Log in</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, paddingHorizontal: space.xl, gap: space.xxl },
  brand: { alignItems: 'center', gap: space.sm },
  title: { fontFamily: font.display, fontSize: 30, color: palette.ink },
  switchLink: { alignItems: 'center', marginTop: 'auto' },
});
