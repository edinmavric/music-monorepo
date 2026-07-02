# Implementation Plan — Resono

Spec: `2026-07-02-music-app-design.md`. Contract: `docs/api-contract.md` (source of truth for both sides).

## Phase 1 — Parallel implementation (subagents)
- **Task A (backend/)**: ASP.NET 8 Onion solution `Resono.sln` — Domain, Application, Infrastructure, Api projects + Resono.Application.Tests (xUnit). Mongo persistence, YoutubeExplode search/metadata/stream proxy, JWT auth w/ refresh rotation, all contract endpoints, exception middleware → ProblemDetails, Serilog, Swagger, Dockerfile, seed script for ads. Verify: `dotnet build`, `dotnet test`, manual smoke run against local Mongo.
- **Task B (mobile/)**: Expo TS app — expo-router tabs (Home/Search/Library/Recap) + Player/Playlist/Settings/Auth screens, react-native-track-player service, offline DownloadManager (expo-file-system) with 4 modes, zustand + react-query + axios refresh interceptor, CornerAd component, share flow, Recap cards. Frontend-design skill for visual identity. Verify: `npx tsc --noEmit`, `npx expo export`, jest tests for queue/shuffle/download-mode logic.

## Phase 2 — Integration & polish (main session)
- docker-compose.yml (api+mongo), root README with deployment (VPS/Atlas/Render, Caddy HTTPS, EAS builds), legal note.
- Cross-check both sides against contract; run backend, hit endpoints; fix drift.
- Final commit.
