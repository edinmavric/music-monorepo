import { api, API_URL } from './client';
import type {
  Ad, AudioQuality, AuthResponse, Playlist, Recap, RecapPeriod,
  SearchResult, StatsEvent, TrackDetails, TrackRef, UserSettings,
} from '../types';

// ---- Auth (public) -----------------------------------------------------------------

export const authApi = {
  register: (body: { username: string; email: string; password: string }) =>
    api.post<AuthResponse>('/auth/register', body).then((r) => r.data),
  login: (body: { usernameOrEmail: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', body).then((r) => r.data),
  refresh: (body: { refreshToken: string }) =>
    api.post<AuthResponse>('/auth/refresh', body).then((r) => r.data),
};

// ---- Search & tracks ---------------------------------------------------------------

export type SearchFilter = 'songs' | 'videos' | 'all';

export const searchApi = {
  search: (q: string, filter: SearchFilter = 'songs') =>
    api.get<{ results: SearchResult[] }>('/search', { params: { q, filter } }).then((r) => r.data.results),
  track: (videoId: string) =>
    api.get<TrackDetails>(`/tracks/${videoId}`).then((r) => r.data),
};

// ---- Stream ------------------------------------------------------------------------

/** Remote stream URL (public route authorized via `token` query param). */
export function streamUrl(videoId: string, quality: AudioQuality, accessToken: string): string {
  return `${API_URL}/api/stream/${videoId}?quality=${quality}&token=${encodeURIComponent(accessToken)}`;
}

// ---- Playlists ----------------------------------------------------------------------

export const playlistsApi = {
  list: () => api.get<{ playlists: Playlist[] }>('/playlists').then((r) => r.data.playlists),
  create: (body: { name: string; description?: string; isPublic: boolean }) =>
    api.post<Playlist>('/playlists', body).then((r) => r.data),
  get: (id: string) => api.get<Playlist>(`/playlists/${id}`).then((r) => r.data),
  update: (id: string, body: { name?: string; description?: string; isPublic?: boolean }) =>
    api.put<Playlist>(`/playlists/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/playlists/${id}`).then(() => undefined),
  addTrack: (id: string, track: TrackRef) =>
    api.post<Playlist>(`/playlists/${id}/tracks`, track).then((r) => r.data),
  removeTrack: (id: string, videoId: string) =>
    api.delete<Playlist>(`/playlists/${id}/tracks/${videoId}`).then((r) => r.data),
  reorder: (id: string, videoIds: string[]) =>
    api.post<Playlist>(`/playlists/${id}/reorder`, { videoIds }).then((r) => r.data),
  shared: (shareCode: string) =>
    api.get<Playlist>(`/playlists/shared/${shareCode}`).then((r) => r.data),
  importShared: (shareCode: string) =>
    api.post<Playlist>(`/playlists/shared/${shareCode}/import`).then((r) => r.data),
};

// ---- Favorites ----------------------------------------------------------------------

export const favoritesApi = {
  list: () => api.get<{ tracks: TrackRef[] }>('/me/favorites').then((r) => r.data.tracks),
  add: (track: TrackRef) =>
    api.post<{ tracks: TrackRef[] }>('/me/favorites', track).then((r) => r.data.tracks),
  remove: (videoId: string) =>
    api.delete<{ tracks: TrackRef[] }>(`/me/favorites/${videoId}`).then((r) => r.data.tracks),
};

// ---- Settings -----------------------------------------------------------------------

export const settingsApi = {
  get: () => api.get<UserSettings>('/me/settings').then((r) => r.data),
  update: (settings: UserSettings) =>
    api.put<UserSettings>('/me/settings', settings).then((r) => r.data),
};

// ---- Stats --------------------------------------------------------------------------

export const statsApi = {
  postEvents: (events: StatsEvent[]) =>
    api.post('/stats/events', { events }).then(() => undefined),
  recap: (period: RecapPeriod) =>
    api.get<Recap>('/stats/recap', { params: { period } }).then((r) => r.data),
};

// ---- Ads ----------------------------------------------------------------------------

export const adsApi = {
  active: () => api.get<{ ads: Ad[] }>('/ads/active').then((r) => r.data.ads),
};
