# Resono Backend

ASP.NET 8 backend for **Resono**, a YouTube-powered music streaming app. All content
is sourced from YouTube via [YoutubeExplode](https://github.com/Tyrrrz/YoutubeExplode)
(no API key, no quota); the server proxies audio-only streams with HTTP Range support,
stores users/playlists/stats in MongoDB, and serves the app's own house ads.

> **Legal note:** extracting streams from YouTube violates YouTube's Terms of Service.
> This project exists for personal/educational use only.

## Architecture (Onion)

```
src/
  Resono.Domain          entities (User, Playlist, ListeningEvent, Ad),
                         value objects (TrackRef, UserSettings), enums — no dependencies
  Resono.Application     Abstractions (repository/service interfaces), DTOs (API contract shapes),
                         Features/{Auth,Search,Tracks,Playlists,Favorites,Settings,Stats,Ads},
                         music-ranking + genre heuristics, recap aggregation, share codes
  Resono.Infrastructure  MongoDB persistence (camelCase + enum-as-string, startup index creation),
                         YoutubeExplode service (search / related tracks / stream resolution with
                         30-min memory cache), JWT + refresh-token rotation, BCrypt hashing
  Resono.Api             controllers per feature, exception → ProblemDetails middleware,
                         Serilog, Swagger, JWT bearer auth (incl. ?token= for the stream proxy)
tests/
  Resono.Application.Tests   xUnit + NSubstitute (77 tests)
```

## Run locally

Prereqs: .NET 8 SDK and MongoDB on `localhost:27017`
(`docker run -d --name resono-mongo -p 27017:27017 mongo:7`).

```bash
dotnet run --project src/Resono.Api           # http://localhost:5179 (launch profile)
# or:
ASPNETCORE_URLS=http://localhost:5179 dotnet run --project src/Resono.Api --no-launch-profile
```

- Swagger UI: `http://localhost:5179/swagger`
- Health: `GET /health` → `{"status":"ok"}`
- Seed sample house ads: `mongosh mongodb://localhost:27017/resono scripts/seed-ads.js`

Build & test:

```bash
dotnet build Resono.sln
dotnet test
```

## Configuration / environment variables

Defaults live in `src/Resono.Api/appsettings.json`; every key can be overridden with
environment variables (`Section__Key` syntax):

| Variable                        | Default                                     | Purpose                                                     |
| ------------------------------- | ------------------------------------------- | ----------------------------------------------------------- |
| `MONGO__CONNECTIONSTRING`       | `mongodb://localhost:27017`                 | MongoDB connection string                                   |
| `MONGO__DATABASENAME`           | `resono`                                    | Database name                                               |
| `JWT__SECRET`                   | dev-only value — **override in production** | HMAC-SHA256 signing secret (≥32 chars)                      |
| `JWT__ISSUER` / `JWT__AUDIENCE` | `Resono`                                    | Token issuer/audience                                       |
| `JWT__ACCESSTOKENMINUTES`       | `30`                                        | Access token TTL                                            |
| `JWT__REFRESHTOKENDAYS`         | `30`                                        | Refresh token TTL (single active token, rotated on refresh) |
| `CORS__ORIGINS__0`, `__1`, …    | _(empty = allow any origin)_                | Explicit CORS allow-list                                    |

## Docker

```bash
# from backend/
docker build -f src/Resono.Api/Dockerfile -t resono-api .
docker run -d -p 8080:8080 \
  -e MONGO__CONNECTIONSTRING="mongodb://host.docker.internal:27017" \
  -e JWT__SECRET="change-me-to-a-long-random-secret" \
  resono-api
```

Multi-stage build, runs as the image's non-root user, listens on port 8080.
Note: YouTube may throttle or block requests originating from datacenter IPs.

## API summary

Base URL `/api`, JSON camelCase, `Authorization: Bearer <accessToken>` unless noted.
Errors are RFC 7807 ProblemDetails with a `code` extension
(`VALIDATION_ERROR`, `UNAUTHORIZED`, `NOT_FOUND`, `CONFLICT`, `VIDEO_UNAVAILABLE`, `EXTRACTION_FAILED`).
Full contract: `../docs/api-contract.md`.

| Method & path                                                                                              | Auth         | Description                                                   |
| ---------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------- |
| `POST /auth/register` · `/auth/login` · `/auth/refresh`                                                    | public       | JWT + rotating refresh token                                  |
| `GET /search?q=&filter=songs\|videos\|all`                                                                 | yes          | Music-first ranked YouTube search (`isMusic` per result)      |
| `GET /tracks/{videoId}`                                                                                    | yes          | Metadata + up to 15 music-ranked related tracks               |
| `GET /stream/{videoId}?quality=low\|medium\|high&token=`                                                   | token/Bearer | Ranged audio proxy (200/206, `Accept-Ranges: bytes`)          |
| `GET/POST /playlists`, `GET/PUT/DELETE /playlists/{id}`                                                    | yes          | Playlist CRUD (owner-only mutations)                          |
| `POST /playlists/{id}/tracks` · `DELETE /playlists/{id}/tracks/{videoId}` · `POST /playlists/{id}/reorder` | yes          | Track management (409 on duplicate)                           |
| `GET /playlists/shared/{shareCode}`                                                                        | public       | Public playlists only                                         |
| `POST /playlists/shared/{shareCode}/import`                                                                | yes          | Copy into own library (new share code, " (shared)" suffix)    |
| `GET/POST /me/favorites` · `DELETE /me/favorites/{videoId}`                                                | yes          | Favorites (POST idempotent)                                   |
| `GET/PUT /me/settings`                                                                                     | yes          | Download mode / audio quality / wifi-only                     |
| `POST /stats/events`                                                                                       | yes          | Batched listening events (max 200; genre derived server-side) |
| `GET /stats/recap?period=week\|month\|year`                                                                | yes          | Minutes, top tracks/artists, genres, hourly buckets, streak   |
| `GET /ads/active`                                                                                          | public       | Active house ads, weight-ordered                              |
| `GET /health`                                                                                              | public       | `{"status":"ok"}` (no `/api` prefix)                          |
