# Resono — YouTube-Powered Music Streaming App — Design Spec

Date: 2026-07-02
Status: Approved (user pre-approved via detailed requirements + "start now"; decisions delegated)

## 1. Purpose

A mobile music streaming app (Expo / React Native) where all content is sourced
from YouTube. Users search YouTube, play any video as audio, build and share
playlists, and the app transparently caches played songs for offline listening
(configurable). Playback is completely free of YouTube ads; the app shows its
own small, unobtrusive corner ads instead. Spotify-style extras: queue,
shuffle, repeat, favorites, and yearly/monthly "Recap" statistics (minutes
listened, top songs, top artists, genres).

**Legal note:** extracting streams from YouTube violates YouTube's ToS. This
project is built for personal/educational use; the README documents this.

## 2. Architecture Overview

```
┌─────────────────────────┐        ┌──────────────────────────────┐
│  Mobile app (Expo RN)   │  HTTPS │  API (ASP.NET 8, Onion)      │
│  expo-router, RNTP,     │◄──────►│  Resono.Api                  │
│  zustand, react-query,  │        │  Resono.Application          │
│  expo-file-system cache │        │  Resono.Domain               │
└─────────────────────────┘        │  Resono.Infrastructure       │
                                   │   ├─ MongoDB (users, lists,  │
                                   │   │   events, ads, settings) │
                                   │   └─ YoutubeExplode          │
                                   └───────────┬──────────────────┘
                                               │ InnerTube / googlevideo
                                               ▼
                                           YouTube
```

### Why this stack
- **ASP.NET 8 + Onion** — user preference, structure mirrors `~/nbp-back`
  (HabitQuest): `Domain` (entities, enums, exceptions), `Application`
  (Features/*, DTOs, Abstractions, Common), `Infrastructure` (Persistence,
  Services, Security, DependencyInjection), `Api` (Controllers, Middleware).
- **YoutubeExplode** — mature .NET InnerTube client: search, video metadata,
  audio-only stream manifests. No API key, no quota.
- **MongoDB** — flexible documents, low relational complexity. Official C#
  driver, repositories in Infrastructure.

### Ad-free playback — how
YouTube ads are injected by official YouTube players. Stream extraction
returns the raw audio stream only, so there is nothing to "block": no
pre-roll, mid-roll, or banner ever reaches the client. The app's own
monetization is a `CornerAd` component (small, dismissible, corner-anchored)
fed by a `GET /api/ads/active` endpoint (house ads stored in Mongo). No
third-party ad SDK by default (AdMob would reject this app category); the
component is pluggable.

### Stream proxy (core mechanism)
`GET /api/stream/{videoId}` — resolves the best audio-only stream via
YoutubeExplode, then proxies bytes with **HTTP Range support** (seek) and
correct `Content-Type`/`Content-Length`. Reasons:
1. googlevideo URLs are IP-locked to the resolver (the server), so the phone
   cannot fetch them directly.
2. One URL format for the player and the downloader.
3. Server caches resolved manifests (memory cache, ~30 min TTL — under the
   ~6h URL expiry).

## 3. Domain Model (MongoDB collections)

- **users**: id, username, email, passwordHash, createdAt, settings
  (downloadMode: Off|Manual|Auto|FavoritesOnly, audioQuality, wifiOnlyDownloads),
  favorites: [TrackRef].
- **playlists**: id, ownerId, name, description, coverUrl, isPublic,
  shareCode (short unique), tracks: [TrackRef {videoId, title, author,
  durationSec, thumbnailUrl, addedAt}], createdAt, updatedAt.
- **listeningEvents**: id, userId, videoId, title, author, genre (heuristic),
  msListened, startedAt. Powers recaps. Indexed on (userId, startedAt).
- **ads**: id, title, imageUrl, targetUrl, corner (one of 4), active,
  weight, startsAt, endsAt.

No track collection: tracks are YouTube videos, denormalized as `TrackRef`
wherever referenced (playlists, favorites, events), so nothing breaks if
YouTube metadata changes.

## 4. API Surface (all JSON, JWT bearer except auth/share/stream-with-token)

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`
- `GET  /api/search?q=&filter=songs|videos|all` — music-first ranked results
- `GET  /api/tracks/{videoId}` — metadata + related tracks (for radio/autoplay)
- `GET  /api/stream/{videoId}?quality=` — ranged audio proxy (JWT via
  `?token=` query param supported, since native players can't always set headers)
- Playlists: CRUD `api/playlists`, `POST {id}/tracks`, `DELETE {id}/tracks/{videoId}`,
  `POST {id}/reorder`, share: `GET /api/playlists/shared/{shareCode}` (no auth,
  public only), `POST /api/playlists/shared/{shareCode}/import`
- Favorites: `GET/POST/DELETE /api/me/favorites`
- Settings: `GET/PUT /api/me/settings`
- Stats: `POST /api/stats/events` (batch), `GET /api/stats/recap?period=week|month|year`
  → { minutesListened, songsPlayed, uniqueSongs, topTracks[], topArtists[],
  genres[], listeningByHour[], streakDays }
- Ads: `GET /api/ads/active`
- `GET /health`

### Music-first ranking
Search uses YoutubeExplode video search, then re-ranks: boost music category,
`- Topic` / VEVO / "Official" channels, titles with (Official Audio|Lyrics|
Official Video), duration 60s–12min; demote >20min, "mix", "compilation",
podcasts. `filter=songs` keeps only confident music results.

## 5. Mobile App (Expo, TypeScript)

- **Navigation**: expo-router — tabs: Home, Search, Library, Recap; stack
  screens: Player (full screen), Playlist detail, Settings, Auth.
- **Playback**: react-native-track-player (expo prebuild / dev client):
  background audio, lock-screen + notification controls, queue, repeat
  (off/one/all), shuffle. Autoplay next: related tracks when queue empties.
- **Offline cache**: DownloadManager on expo-file-system. Modes: Off / Manual /
  Auto (save every completed play) / Favorites-only. Local index in
  AsyncStorage: videoId → file, size, date. Player checks cache first
  (offline-first). Library shows storage used + clear cache.
- **State**: zustand (player, downloads, auth session), @tanstack/react-query
  (server data), axios client with token refresh interceptor.
- **Ads**: `CornerAd` — small rounded card pinned to a corner, dismissible,
  never overlaps player controls.
- **Recap screen**: Spotify-Wrapped-style cards (minutes, top artist, top 5
  songs, genre donut, hour-of-day heatmap) for week/month/year.
- **Share**: share sheet with `https://<api>/s/{shareCode}` universal link +
  in-app import.
- **Design**: dark-first, distinctive visual identity via frontend-design
  skill; no template look.

## 6. Error Handling

- Backend: exception middleware → ProblemDetails; YoutubeExplode failures →
  502 with typed error code (`VIDEO_UNAVAILABLE`, `EXTRACTION_FAILED`) so the
  client can skip to next track; retry-once on transient extraction failures.
- Client: offline mode (cached tracks playable with no network), toasts for
  recoverable errors, auto-skip unplayable tracks, event batching with retry.

## 7. Testing

- Backend: xUnit — unit tests for ranking heuristics, recap aggregation
  pipeline, share-code generation, auth; integration smoke via WebApplicationFactory
  with Mongo2Go/testcontainer optional (documented, not CI-required).
- Mobile: `tsc --noEmit` + targeted unit tests for queue/shuffle logic and
  download-mode decision function.

## 8. Deployment (documented in README)

- Backend: multi-stage Dockerfile; `docker-compose.yml` (api + mongo) for
  VPS; MongoDB Atlas + Render/Fly.io alternative; env vars for JWT secret,
  Mongo connection, CORS origins. HTTPS via reverse proxy (Caddy example).
- Mobile: EAS build profiles (dev client, preview APK, production AAB/IPA),
  `EXPO_PUBLIC_API_URL` config.

## 9. Out of Scope (YAGNI)

Social graph/following, collaborative playlists, lyrics, podcasts support,
web client, admin UI for ads (seeded via script/Mongo shell), push
notifications.
