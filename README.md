# Resono

A mobile music streaming app where **all content comes from YouTube** — search anything on YouTube, play it as pure audio, build and share playlists, and let the app quietly save what you listen to for offline playback. No YouTube ads, ever: streams are extracted server-side, so pre-rolls and mid-rolls never exist in the pipeline. The app shows only its own small, dismissible corner ads.

> **Legal note:** extracting streams from YouTube violates YouTube's Terms of Service. This project exists for personal and educational use. Don't ship it to an app store or monetize it against content you don't own. There is no code change that makes this ToS-compliant — the official Data API deliberately does not expose audio streams, so the only "compliant" alternative is YouTube's own embedded player (ads, no caching, no background play), which would defeat the app's purpose. Resono's stance is transparency instead: a first-run **disclosure screen** explains exactly how it works and hands the user the choice to continue, set downloads to Off, or uninstall. See `mobile/src/app/disclosure.tsx`.

## Features

- 🔍 **YouTube search, music-first** — results are re-ranked server-side so songs (official audio, "- Topic" channels, VEVO) always outrank vlogs and other video types. Filter chips: Songs / Videos / All.
- ▶️ **Full player** — background playback, lock-screen & notification controls, queue ("play next" / "add to queue"), shuffle, repeat off/one/all, and radio-style autoplay of related tracks when the queue runs out.
- 💾 **Automatic offline saving** — songs are cached to the device as you listen, no manual downloading needed. Four modes in Settings so storage stays under your control: **Off · Manual · Auto (every played song) · Favorites-only**, plus Wi-Fi-only and clear-cache options.
- 🎵 **Playlists** — create, reorder, public/private, shareable via an 8-character share code / link; anyone can preview a public playlist and import it into their library.
- ❤️ **Favorites**, recently played, "made for you" rail.
- 📊 **Recap** — Spotify-Wrapped-style stats for week / month / year: minutes listened, songs played, top tracks, top artists, genre breakdown, listening-by-hour, streak days.
- 📢 **No YouTube ads** — only the app's own house ads, rendered as small corner cards that never cover playback controls.

## Architecture

```
mobile/   Expo (React Native, TypeScript) — expo-router, react-native-track-player,
          zustand + react-query, expo-file-system offline cache
backend/  ASP.NET 8, Onion architecture (Domain / Application / Infrastructure / Api)
          MongoDB · YoutubeExplode (search, metadata, audio stream extraction)
docs/     Design spec + API contract
```

The one non-obvious mechanism: googlevideo stream URLs are IP-locked to whoever resolved them, so the API **proxies the audio** (`GET /api/stream/{videoId}`, HTTP Range supported). That gives the phone one stable URL for both playback and offline saving.

- Full API surface: [`docs/api-contract.md`](docs/api-contract.md)
- Design decisions: [`docs/superpowers/specs/2026-07-02-music-app-design.md`](docs/superpowers/specs/2026-07-02-music-app-design.md)
- Per-part details: [`backend/README.md`](backend/README.md) · [`mobile/README.md`](mobile/README.md)

## Quick start (local dev)

Prereqs: .NET 8 SDK, Node 18+, MongoDB (local `mongod` or `docker run -d -p 27017:27017 mongo:7`).

```bash
# 1. API (http://localhost:5179, Swagger at /swagger)
cd backend
ASPNETCORE_URLS=http://localhost:5179 dotnet run --project src/Resono.Api

# 2. Seed sample house ads (optional)
mongosh resono backend/scripts/seed-ads.js

# 3. Mobile app — react-native-track-player needs a dev build (not Expo Go)
cd mobile
npm install
EXPO_PUBLIC_API_URL=http://<your-lan-ip>:5179 npx expo prebuild
npx expo run:android        # or: run:ios
```

Use your machine's LAN IP (not `localhost`) in `EXPO_PUBLIC_API_URL` so the phone/emulator can reach the API. Android emulator alternative: `http://10.0.2.2:5179`.

## Deployment

### Backend — Option A: VPS with Docker Compose (recommended)

```bash
git clone <this repo> && cd music-app
cp .env.example .env            # then set JWT_SECRET (openssl rand -base64 48)
docker compose up -d --build    # API on :8080, Mongo with a persistent volume
curl http://localhost:8080/health
docker compose exec mongo mongosh resono /dev/stdin < backend/scripts/seed-ads.js   # optional ads
```

> Troubleshooting: if you see `client version 1.42 is too old`, your Compose plugin predates the daemon — prefix commands with `DOCKER_API_VERSION=1.44` or update docker-compose-plugin.

Put HTTPS in front with Caddy (automatic Let's Encrypt):

```
# /etc/caddy/Caddyfile
api.yourdomain.com {
    reverse_proxy localhost:8080
}
```

Then set `Cors__Origins__0` in `docker-compose.yml` if you add web clients, and point the app at `https://api.yourdomain.com`.

**Note on YouTube throttling:** datacenter IPs occasionally get challenged by YouTube. The API retries and re-resolves expired URLs automatically and returns typed 502s (`VIDEO_UNAVAILABLE` / `EXTRACTION_FAILED`) so the app skips gracefully. A small VPS (Hetzner/DO) generally behaves better than large-cloud IP ranges.

### Backend — Option B: Render + MongoDB Atlas (one-click Blueprint)

This repo ships a [`render.yaml`](render.yaml) Blueprint, so the monorepo build
settings (root dir `backend`, Docker context, Dockerfile path, health check,
auto-generated `Jwt__Secret`) are all pre-configured.

1. **MongoDB Atlas** — create a free **M0** cluster, add a DB user, and under
   **Network Access** allow `0.0.0.0/0` (Render's free-tier egress IPs aren't
   static). Copy the `mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/...`
   connection string.
2. **Render** → **New → Blueprint** → select this repo. Render reads `render.yaml`
   and provisions the `resono-api` web service automatically.
3. When prompted, paste your Atlas URI into `Mongo__ConnectionString` (the only
   value marked `sync: false`). `Mongo__DatabaseName=resono` and a strong
   `Jwt__Secret` are set for you.
4. Deploy, then verify: `curl https://<your-service>.onrender.com/health` → `{"status":"ok"}`.
   Indexes are created automatically at startup; Swagger is at `/swagger`.

> **Caveats:** the free instance spins down when idle (~30–50s cold start on the
> first request), and datacenter IPs are occasionally throttled by YouTube. If
> audio extraction is flaky, a small VPS (Option A) streams more reliably.

### Mobile — install on a device

Point the app at your deployed API once, via `mobile/.env` (auto-loaded by Expo):

```bash
cd mobile
cp .env.example .env          # then set EXPO_PUBLIC_API_URL to your Render URL
npm install
```

**Local device build** (needs a Mac for iOS; free 7-day Apple ID signing):

```bash
npm run ios:device            # builds & installs onto a USB-connected iPhone
npm run android:device        # or an Android device (no Mac required)
```

**EAS cloud builds** (no Mac; iOS requires a paid Apple account):

```bash
npm install -g eas-cli && eas login
eas build:configure
eas build --profile preview --platform android     # installable APK
eas build --profile production --platform ios       # requires Apple account
```

For sideloading/personal use, the `preview` APK is all you need. Full details in [`mobile/README.md`](mobile/README.md).

## Configuration reference (backend)

| Env var | Default | Notes |
|---|---|---|
| `Mongo__ConnectionString` | `mongodb://localhost:27017` | |
| `Mongo__DatabaseName` | `resono` | |
| `Jwt__Secret` | dev-only value | **Must** be overridden in production |
| `Jwt__AccessTokenMinutes` / `Jwt__RefreshTokenDays` | 30 / 30 | |
| `Cors__Origins__0..n` | empty (allow any) | |

## Testing

```bash
cd backend && dotnet test        # 77 tests: ranking, recap, auth, playlists…
cd mobile  && npm test           # queue/shuffle, download modes, batching…
```
