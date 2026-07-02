import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRecap } from '../../api/queries';
import { RecapCards, recapShareText } from '../../components/RecapCards';
import { Chip, EmptyState, IconButton } from '../../components/ui';
import { font, palette, space } from '../../theme';
import type { RecapPeriod } from '../../types';

const PERIODS: { key: RecapPeriod; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
];

const PERIOD_LABEL: Record<RecapPeriod, string> = {
  week: 'Your week',
  month: 'Your month',
  year: 'Your year',
};

export default function RecapScreen() {
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<RecapPeriod>('week');
  const { data: recap, isLoading, isError } = useRecap(period);

  const share = async () => {
    if (!recap) return;
    await Share.share({ message: recapShareText(recap, PERIOD_LABEL[period]) }).catch(() => {});
  };

  const hasListening = (recap?.minutesListened ?? 0) > 0;

  return (
    <ScrollView
      contentContainerStyle={{ paddingTop: insets.top + space.lg, paddingBottom: 140, paddingHorizontal: space.xl }}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Recap</Text>
        {hasListening ? (
          <IconButton name="share" size={20} color={palette.inkMuted} accessibilityLabel="Share recap"
            onPress={() => void share()} />
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.xl }}>
        {PERIODS.map((p) => (
          <Chip key={p.key} label={p.label} active={period === p.key} onPress={() => setPeriod(p.key)} />
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator color={palette.ember} style={{ marginTop: space.xxl }} />
      ) : isError ? (
        <EmptyState
          title="Recap unavailable"
          body="Couldn’t load your listening stats. Check your connection and try again."
        />
      ) : !recap || !hasListening ? (
        <EmptyState
          title="Not enough sound yet"
          body="Play some music and come back — Resono tallies your minutes, artists, and habits here."
        />
      ) : (
        <RecapCards recap={recap} periodLabel={PERIOD_LABEL[period]} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  title: { fontFamily: font.display, fontSize: 30, color: palette.ink },
});
