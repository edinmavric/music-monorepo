# Resono API Contract v1

Base URL: `{API_URL}/api`. All bodies JSON (camelCase). Auth: `Authorization: Bearer <accessToken>` unless marked public. Errors: RFC7807 ProblemDetails + `code` extension (`VALIDATION_ERROR`, `UNAUTHORIZED`, `NOT_FOUND`, `CONFLICT`, `VIDEO_UNAVAILABLE`, `EXTRACTION_FAILED`).

## Shared shapes

```ts
type TrackRef = {
  videoId: string; title: string; author: string;
  durationSec: number; thumbnailUrl: string; addedAt?: string; // ISO
}
type Playlist = {
  id: string; ownerId: string; ownerUsername: string; name: string;
  description: string; coverUrl: string | null; isPublic: boolean;
  shareCode: string; trackCount: number; totalDurationSec: number;
  tracks: TrackRef[]; createdAt: string; updatedAt: string;
}
type UserSettings = {
  downloadMode: 'off' | 'manual' | 'auto' | 'favorites';
  audioQuality: 'low' | 'medium' | 'high';   // ~50/128/160+ kbps opus/m4a
  wifiOnlyDownloads: boolean;
}
type AuthResponse = {
  accessToken: string; refreshToken: string;
  user: { id: string; username: string; email: string; createdAt: string;
          settings: UserSettings }
}
```

## Auth (public)
- `POST /auth/register` `{ username, email, password }` → 200 AuthResponse. 409 if taken.
- `POST /auth/login` `{ usernameOrEmail, password }` → 200 AuthResponse. 401 bad creds.
- `POST /auth/refresh` `{ refreshToken }` → 200 AuthResponse (rotates refresh token). 401 invalid/expired.

Access token TTL 30min, refresh 30 days.

## Search & tracks
- `GET /search?q=...&filter=songs|videos|all` (default `songs`) → `{ results: SearchResult[] }`
  ```ts
  type SearchResult = TrackRef & { isMusic: boolean; viewCount: number | null }
  ```
  Music-first ranked (see spec §4).
- `GET /tracks/{videoId}` → `TrackRef & { description: string; related: TrackRef[] }` (related: up to 15, music-ranked; used for autoplay/radio). 404/502 with `VIDEO_UNAVAILABLE`.

## Stream
- `GET /stream/{videoId}?quality=low|medium|high&token=<accessToken>` — public route, but requires valid `token` query param OR Bearer header. Proxies audio-only stream. Supports `Range` (206), sends `Content-Type` (e.g. `audio/mp4`), `Content-Length`, `Accept-Ranges: bytes`. 502 `EXTRACTION_FAILED` on resolver failure.

## Playlists (auth)
- `GET /playlists` → `{ playlists: Playlist[] }` (own, tracks omitted → `tracks: []`, counts populated)
- `POST /playlists` `{ name, description?, isPublic }` → 201 Playlist
- `GET /playlists/{id}` → Playlist (owner or public)
- `PUT /playlists/{id}` `{ name?, description?, isPublic? }` → Playlist
- `DELETE /playlists/{id}` → 204
- `POST /playlists/{id}/tracks` `TrackRef` → Playlist (no duplicate videoIds; 409 on dup)
- `DELETE /playlists/{id}/tracks/{videoId}` → Playlist
- `POST /playlists/{id}/reorder` `{ videoIds: string[] }` → Playlist

## Sharing
- `GET /playlists/shared/{shareCode}` (public) → Playlist, only if isPublic. 404 otherwise.
- `POST /playlists/shared/{shareCode}/import` (auth) → 201 Playlist (copies into caller's library, name suffixed `(shared)`)

## Favorites (auth)
- `GET /me/favorites` → `{ tracks: TrackRef[] }`
- `POST /me/favorites` `TrackRef` → 200 `{ tracks }` (idempotent)
- `DELETE /me/favorites/{videoId}` → 200 `{ tracks }`

## Settings (auth)
- `GET /me/settings` → UserSettings
- `PUT /me/settings` UserSettings (full) → UserSettings

## Stats (auth)
- `POST /stats/events` `{ events: { videoId, title, author, durationSec, thumbnailUrl, msListened, startedAt }[] }` → 202. Client batches; server derives genre heuristically from title/author keywords.
- `GET /stats/recap?period=week|month|year` →
  ```ts
  {
    period: string; minutesListened: number; songsPlayed: number;
    uniqueSongs: number;
    topTracks:  (TrackRef & { plays: number; minutes: number })[]; // top 10
    topArtists: { author: string; plays: number; minutes: number }[]; // top 10
    genres:     { genre: string; percent: number }[];
    listeningByHour: number[]; // 24 buckets, minutes
    streakDays: number;
  }
  ```

## Ads (public)
- `GET /ads/active` → `{ ads: { id, title, imageUrl, targetUrl, corner: 'topLeft'|'topRight'|'bottomLeft'|'bottomRight' }[] }`

## Health
- `GET /health` (no /api prefix) → 200 `{ status: 'ok' }`
