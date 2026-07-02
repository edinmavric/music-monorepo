import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EchoMark } from '../components/Logo';
import { Button, IconButton } from '../components/ui';
import { Icon } from '../components/Icon';
import { useConsentStore } from '../stores/consentStore';
import { font, palette, radius, space, type } from '../theme';
import type { IconName } from '../components/Icon';

/**
 * How Resono works — shown once before first use (gating), and re-openable
 * from Settings in `review` mode. Explains the YouTube sourcing plainly and
 * hands the user the choice: continue, turn saving off, or walk away.
 */

const POINTS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'search',
    title: 'Everything comes from YouTube',
    body: 'When you search or play, Resono finds the audio on YouTube and streams just the sound. There is no separate music library — YouTube is the source.',
  },
  {
    icon: 'music',
    title: 'No YouTube ads reach you',
    body: 'Because only the audio track is streamed, the pre-roll and mid-roll ads that live inside YouTube’s own player never exist in this pipeline. Nothing is being skipped or blocked — there is simply nothing to skip.',
  },
  {
    icon: 'download',
    title: 'Saving for offline is your choice',
    body: 'Songs you listen to can be saved to this device so they play without a connection. This is fully under your control in Settings → Downloads: Off, Manual, Auto, or Favorites only. Pick Off and nothing is ever stored.',
  },
  {
    icon: 'lock',
    title: 'This is for personal & educational use',
    body: 'Streaming audio out of YouTube this way is against YouTube’s Terms of Service. Resono is a personal listening tool, not a product to publish or sell. You are choosing to use it on that basis.',
  },
];

export default function DisclosureScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();
  const review = params.mode === 'review';
  const accept = useConsentStore((s) => s.accept);

  const onContinue = () => {
    accept();
    // Gate in the root layout takes over and routes onward (auth or tabs).
    if (review) router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + (review ? space.md : space.xxl),
          paddingBottom: space.xl,
          paddingHorizontal: space.xl,
        }}
      >
        {review ? (
          <View style={styles.reviewHeader}>
            <IconButton name="chevronDown" size={24} color={palette.ink}
              accessibilityLabel="Back" onPress={() => router.back()} />
            <View style={{ width: 36 }} />
          </View>
        ) : null}

        <View style={styles.brand}>
          <EchoMark size={40} />
          <Text style={styles.hero}>How Resono works</Text>
          <Text style={[type.body, { color: palette.inkMuted }]}>
            One minute of honesty before you start listening.
          </Text>
        </View>

        <View style={{ gap: space.md, marginTop: space.xl }}>
          {POINTS.map((p) => (
            <View key={p.title} style={styles.card}>
              <View style={styles.iconWrap}>
                <Icon name={p.icon} size={20} color={palette.ember} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={type.heading}>{p.title}</Text>
                <Text style={[type.body, { color: palette.inkMuted }]}>{p.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.choice}>
          <Text style={[type.sub, { textAlign: 'center' }]}>
            Prefer not to? You can set Downloads to Off at any time, or simply
            uninstall Resono — no account data stays on your phone.
          </Text>
        </View>

        <Button
          label={review ? 'Got it' : 'I understand — start listening'}
          icon="check"
          onPress={onContinue}
          style={{ marginTop: space.lg }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  reviewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  brand: { alignItems: 'center', gap: space.sm, marginTop: space.md },
  hero: { fontFamily: font.display, fontSize: 30, lineHeight: 36, color: palette.ink, textAlign: 'center' },
  card: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  iconWrap: {
    width: 40, height: 40, borderRadius: radius.md,
    backgroundColor: palette.emberSoft, alignItems: 'center', justifyContent: 'center',
  },
  choice: {
    marginTop: space.xl,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceHigh,
  },
});
