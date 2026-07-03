# Resono — mobile

YouTube-powered, ad-free music streaming (Expo / React Native / TypeScript).
Dark-first "warm analog signal" design: charred-walnut surfaces, VU-meter
amber, Fraunces display type over Manrope UI.

> **Legal note:** streaming extracted YouTube audio violates YouTube's ToS.
> This project exists for personal/educational use.

## Requirements

- Node 20+
- The Resono API running (see repo root) — defaults to `http://localhost:5179`
- **A dev build for playback.** `react-native-track-player` is a native
  module: **Expo Go cannot play audio.** Build a dev client once, then develop
  normally:

  ```sh
  npx expo prebuild            # generates android/ + ios/ (gitignored)
  npx expo run:android         # or: npx expo run:ios
  # — or with EAS —
  npx eas build --profile development --platform android
  ```

  Without the native module the app still runs (UI, search, playlists,
  downloads UI), and prompts for a dev build when you press play.

## Setup

```sh
npm install
EXPO_PUBLIC_API_URL=http://<your-lan-ip>:5179 npx expo start
```

`EXPO_PUBLIC_API_URL` is read at bundle time (defaults to
`http://localhost:5179`). On a physical device use your machine's LAN IP —
`localhost` points at the phone. You can also put it in `.env`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.20:5179
```

## Scripts

| Command                              | What it does                                                                                               |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `npx expo start`                     | Metro dev server (use with the dev client)                                                                 |
| `npm test`                           | Jest (jest-expo) — pure-logic tests: queue/shuffle/repeat, download decisions, stats batching, share codes |
| `npx tsc --noEmit`                   | Type check                                                                                                 |
| `npx expo export --platform android` | Production JS bundle check                                                                                 |

## EAS builds

```sh
npm i -g eas-cli && eas login
eas build:configure
eas build --profile development --platform android   # dev client
eas build --profile preview --platform android       # installable APK
eas build --profile production --platform android    # store AAB
eas build --profile production --platform ios        # store IPA
```

## Architecture

- `src/app/` — expo-router routes: `(auth)` login/register, `(tabs)` Home /
  Search / Library / Recap, full-screen `player` modal, `playlist/[id]`,
  `shared/[code]` (import via `resono://shared/{code}`), `settings`.
- `src/api/` — axios client (`EXPO_PUBLIC_API_URL`), Bearer injection, 401 →
  single-flight refresh-token rotation with request replay; typed endpoints
  mirroring `docs/api-contract.md`; react-query hooks.
- `src/player/` — RNTP behind runtime guards (`track-player.ts`), pure queue
  logic (`queue-logic.ts`), controller (queue authority, radio-mode autoplay
  from `GET /tracks/{id}` related, auto-skip on stream errors), background
  `playback-service.ts` registered in `index.js` (native only).
- `src/downloads/` — expo-file-system download manager
  (`tracks/{videoId}.m4a`), progress/cancel/delete/clear, and the pure
  `shouldAutoDownload` policy (off | manual | auto | favorites, Wi-Fi gate).
  Wi-Fi vs cellular is read from `@react-native-community/netinfo` via
  `connectivityStore` (guarded like RNTP for web/SSR), so "Wi-Fi only"
  genuinely holds automatic downloads until a Wi-Fi/ethernet connection.
- `src/app/disclosure.tsx` + `src/stores/consentStore.ts` — first-run
  disclosure explaining YouTube sourcing and the download choices; gated in
  the root layout before auth, re-openable from Settings → About. Bump
  `CONSENT_VERSION` to re-surface it if the wording changes.
- `src/stats/` — listening tracker: per-session ms accumulation from RNTP
  progress events, batched `POST /stats/events` every 60 s and on app
  background, AsyncStorage retry queue while offline.
- `src/stores/` — zustand: auth session (persisted), player queue state,
  downloads index (persisted), settings (synced with `PUT /me/settings`),
  local play history, toasts, connectivity.

Offline behavior: downloaded tracks play from `file://` without network;
non-downloaded rows dim when offline; stream URLs are
`{API}/api/stream/{videoId}?quality={setting}&token={accessToken}`.

## Web

`npx expo export --platform web` works (used as a bundling check); playback is
native-only — `metro.config.js` stubs `react-native-track-player` on web.
