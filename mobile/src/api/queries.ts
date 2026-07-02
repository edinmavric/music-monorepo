/**
 * react-query hooks over the typed endpoints.
 */
import { useMutation, useQuery } from '@tanstack/react-query';
import { maybeAutoDownload, registerFavoriteReader } from '../downloads/manager';
import { queryClient } from '../lib/queryClient';
import { useAuthStore } from '../stores/authStore';
import { toast } from '../stores/toastStore';
import type { Playlist, RecapPeriod, TrackRef } from '../types';
import { adsApi, favoritesApi, playlistsApi, searchApi, statsApi, type SearchFilter } from './endpoints';
import { apiErrorMessage } from './client';

export const keys = {
  favorites: ['favorites'] as const,
  playlists: ['playlists'] as const,
  playlist: (id: string) => ['playlist', id] as const,
  shared: (code: string) => ['shared', code] as const,
  search: (q: string, filter: SearchFilter) => ['search', q, filter] as const,
  track: (videoId: string) => ['track', videoId] as const,
  recap: (period: RecapPeriod) => ['recap', period] as const,
  ads: ['ads'] as const,
};

// Let the player controller check favorite status without importing React.
registerFavoriteReader((videoId) => {
  const tracks = queryClient.getQueryData<TrackRef[]>(keys.favorites);
  return tracks?.some((t) => t.videoId === videoId) ?? false;
});

function useLoggedIn(): boolean {
  return useAuthStore((s) => !!s.accessToken);
}

// ---- Search / tracks ---------------------------------------------------------------

export function useSearch(q: string, filter: SearchFilter) {
  return useQuery({
    queryKey: keys.search(q, filter),
    queryFn: () => searchApi.search(q, filter),
    enabled: q.trim().length > 1,
    staleTime: 5 * 60_000,
  });
}

export function useTrackDetails(videoId: string | null) {
  return useQuery({
    queryKey: keys.track(videoId ?? ''),
    queryFn: () => searchApi.track(videoId!),
    enabled: !!videoId,
    staleTime: 10 * 60_000,
  });
}

// ---- Favorites -----------------------------------------------------------------------

export function useFavorites() {
  const enabled = useLoggedIn();
  return useQuery({ queryKey: keys.favorites, queryFn: favoritesApi.list, enabled });
}

export function useIsFavorite(videoId: string | null): boolean {
  const { data } = useFavorites();
  return !!videoId && (data?.some((t) => t.videoId === videoId) ?? false);
}

export function useToggleFavorite() {
  return useMutation({
    mutationFn: async ({ track, isFavorite }: { track: TrackRef; isFavorite: boolean }) => {
      const tracks = isFavorite
        ? await favoritesApi.remove(track.videoId)
        : await favoritesApi.add(track);
      return { tracks, added: !isFavorite, track };
    },
    onSuccess: ({ tracks, added, track }) => {
      queryClient.setQueryData(keys.favorites, tracks);
      if (added) void maybeAutoDownload(track, 'favorited', true);
    },
    onError: (e) => toast(apiErrorMessage(e), 'error'),
  });
}

// ---- Playlists -----------------------------------------------------------------------

export function usePlaylists() {
  const enabled = useLoggedIn();
  return useQuery({ queryKey: keys.playlists, queryFn: playlistsApi.list, enabled });
}

export function usePlaylist(id: string | null) {
  return useQuery({
    queryKey: keys.playlist(id ?? ''),
    queryFn: () => playlistsApi.get(id!),
    enabled: !!id,
  });
}

export function useSharedPlaylist(code: string | null) {
  return useQuery({
    queryKey: keys.shared(code ?? ''),
    queryFn: () => playlistsApi.shared(code!),
    enabled: !!code,
    retry: false,
  });
}

function syncPlaylistCaches(playlist: Playlist) {
  queryClient.setQueryData(keys.playlist(playlist.id), playlist);
  void queryClient.invalidateQueries({ queryKey: keys.playlists });
}

export function useCreatePlaylist() {
  return useMutation({
    mutationFn: (body: { name: string; description?: string; isPublic: boolean }) =>
      playlistsApi.create(body),
    onSuccess: syncPlaylistCaches,
    onError: (e) => toast(apiErrorMessage(e), 'error'),
  });
}

export function useUpdatePlaylist() {
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; name?: string; description?: string; isPublic?: boolean }) =>
      playlistsApi.update(id, body),
    onSuccess: syncPlaylistCaches,
    onError: (e) => toast(apiErrorMessage(e), 'error'),
  });
}

export function useDeletePlaylist() {
  return useMutation({
    mutationFn: (id: string) => playlistsApi.remove(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: keys.playlists }),
    onError: (e) => toast(apiErrorMessage(e), 'error'),
  });
}

export function useAddTrackToPlaylist() {
  return useMutation({
    mutationFn: ({ id, track }: { id: string; track: TrackRef }) => playlistsApi.addTrack(id, track),
    onSuccess: (playlist) => {
      syncPlaylistCaches(playlist);
      toast(`Added to ${playlist.name}`);
    },
    onError: (e) => toast(apiErrorMessage(e, 'Couldn’t add track.'), 'error'),
  });
}

export function useRemoveTrackFromPlaylist() {
  return useMutation({
    mutationFn: ({ id, videoId }: { id: string; videoId: string }) =>
      playlistsApi.removeTrack(id, videoId),
    onSuccess: syncPlaylistCaches,
    onError: (e) => toast(apiErrorMessage(e), 'error'),
  });
}

export function useReorderPlaylist() {
  return useMutation({
    mutationFn: ({ id, videoIds }: { id: string; videoIds: string[] }) =>
      playlistsApi.reorder(id, videoIds),
    onSuccess: syncPlaylistCaches,
    onError: (e) => toast(apiErrorMessage(e), 'error'),
  });
}

export function useImportSharedPlaylist() {
  return useMutation({
    mutationFn: (shareCode: string) => playlistsApi.importShared(shareCode),
    onSuccess: (playlist) => {
      syncPlaylistCaches(playlist);
      toast(`Imported "${playlist.name}"`);
    },
    onError: (e) => toast(apiErrorMessage(e, 'Couldn’t import playlist.'), 'error'),
  });
}

// ---- Recap / ads -----------------------------------------------------------------------

export function useRecap(period: RecapPeriod) {
  const enabled = useLoggedIn();
  return useQuery({ queryKey: keys.recap(period), queryFn: () => statsApi.recap(period), enabled });
}

export function useActiveAds() {
  return useQuery({ queryKey: keys.ads, queryFn: adsApi.active, staleTime: 10 * 60_000, retry: false });
}
