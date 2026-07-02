/**
 * Types mirroring docs/api-contract.md (Resono API Contract v1) exactly.
 */

export type TrackRef = {
  videoId: string;
  title: string;
  author: string;
  durationSec: number;
  thumbnailUrl: string;
  addedAt?: string; // ISO
};

export type SearchResult = TrackRef & {
  isMusic: boolean;
  viewCount: number | null;
};

export type TrackDetails = TrackRef & {
  description: string;
  related: TrackRef[];
};

export type Playlist = {
  id: string;
  ownerId: string;
  ownerUsername: string;
  name: string;
  description: string;
  coverUrl: string | null;
  isPublic: boolean;
  shareCode: string;
  trackCount: number;
  totalDurationSec: number;
  tracks: TrackRef[];
  createdAt: string;
  updatedAt: string;
};

export type DownloadMode = 'off' | 'manual' | 'auto' | 'favorites';
export type AudioQuality = 'low' | 'medium' | 'high';

export type UserSettings = {
  downloadMode: DownloadMode;
  audioQuality: AudioQuality;
  wifiOnlyDownloads: boolean;
};

export type User = {
  id: string;
  username: string;
  email: string;
  createdAt: string;
  settings: UserSettings;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export type StatsEvent = {
  videoId: string;
  title: string;
  author: string;
  durationSec: number;
  thumbnailUrl: string;
  msListened: number;
  startedAt: string; // ISO
};

export type Recap = {
  period: string;
  minutesListened: number;
  songsPlayed: number;
  uniqueSongs: number;
  topTracks: (TrackRef & { plays: number; minutes: number })[];
  topArtists: { author: string; plays: number; minutes: number }[];
  genres: { genre: string; percent: number }[];
  listeningByHour: number[]; // 24 buckets, minutes
  streakDays: number;
};

export type RecapPeriod = 'week' | 'month' | 'year';

export type AdCorner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

export type Ad = {
  id: string;
  title: string;
  imageUrl: string;
  targetUrl: string;
  corner: AdCorner;
};

/** RFC7807 ProblemDetails with Resono's `code` extension. */
export type ProblemDetails = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?:
    | 'VALIDATION_ERROR'
    | 'UNAUTHORIZED'
    | 'NOT_FOUND'
    | 'CONFLICT'
    | 'VIDEO_UNAVAILABLE'
    | 'EXTRACTION_FAILED'
    | string;
  errors?: Record<string, string[]>;
};

export type RepeatMode = 'off' | 'one' | 'all';
