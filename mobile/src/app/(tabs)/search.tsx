import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSearch } from '../../api/queries';
import type { SearchFilter } from '../../api/endpoints';
import { TrackActionsSheet } from '../../components/TrackActionsSheet';
import { TrackRow } from '../../components/TrackRow';
import { Chip, EmptyState, TextField } from '../../components/ui';
import { playTrack } from '../../player/controller';
import { useConnectivityStore } from '../../stores/connectivityStore';
import { font, palette, space, type } from '../../theme';
import type { TrackRef } from '../../types';

const DEBOUNCE_MS = 350;
const FILTERS: { key: SearchFilter; label: string }[] = [
  { key: 'songs', label: 'Songs' },
  { key: 'videos', label: 'Videos' },
  { key: 'all', label: 'All' },
];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('songs');
  const [actionTrack, setActionTrack] = useState<TrackRef | null>(null);
  const isOnline = useConnectivityStore((s) => s.isOnline);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: results, isFetching, isError } = useSearch(debounced, filter);

  return (
    <View style={{ flex: 1, paddingTop: insets.top + space.lg }}>
      <View style={{ paddingHorizontal: space.xl, gap: space.md }}>
        <Text style={styles.title}>Search</Text>
        <TextField
          value={query}
          onChangeText={setQuery}
          placeholder="Songs, artists, anything on YouTube"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search YouTube"
        />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} active={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </View>
      </View>

      <FlatList
        data={results ?? []}
        keyExtractor={(t) => t.videoId}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: space.md, paddingBottom: 140, paddingHorizontal: space.sm }}
        ListEmptyComponent={
          isFetching ? (
            <ActivityIndicator color={palette.ember} style={{ marginTop: space.xxl }} />
          ) : debounced.trim().length > 1 ? (
            <EmptyState
              title={isError ? (isOnline ? 'Search failed' : 'You’re offline') : 'No results'}
              body={
                isError
                  ? 'Couldn’t reach the search service. Check your connection and try again.'
                  : `Nothing matched “${debounced}”. Try a different spelling or the All filter.`
              }
            />
          ) : (
            <EmptyState
              title="Find any sound"
              body="Search all of YouTube and play results as clean, ad-free audio. Long-press a result for queue and playlist options."
            />
          )
        }
        renderItem={({ item }) => (
          <TrackRow
            track={item}
            isMusic={item.isMusic}
            onPress={() => void playTrack(item, { tracks: results ?? [item], name: 'Search results' })}
            onMore={() => setActionTrack(item)}
          />
        )}
      />

      <TrackActionsSheet track={actionTrack} visible={!!actionTrack} onClose={() => setActionTrack(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 30, color: palette.ink },
});
