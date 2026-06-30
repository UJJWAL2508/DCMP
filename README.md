# DCMP

A small self-hosted content/blog platform. Authoring is a Notion-style block editor;
the public side renders a clean, read-only site. Content is a three-level hierarchy:

```
Category → Page → Block
```

## Stack

- **Backend** — Java 17, Spring Boot 3.3.5 (Gradle, Kotlin DSL). Data is persisted as a
  single JSON file (no database) via an in-memory `DataStore` flushed to disk on every change.
- **Frontend** — React 19 + TypeScript + Vite + Tailwind CSS 4. Drag-to-reorder via `@dnd-kit`,
  code highlighting via `react-syntax-highlighter`.

## Running locally

```bash
# Backend (port 8080). Load env vars first — Spring does not read .env automatically.
cp .env.example .env   # then fill it in (see Configuration)
set -a && . ./.env && set +a
./gradlew bootRun

# Frontend (port 5173, proxies /api and /uploads to :8080)
cd frontend && npm install && npm run dev
```

The root `package.json` also exposes `npm run backend` / `npm run frontend` shortcuts.
Without a loaded `.env` the app falls back to the dev defaults (`admin`/`admin`).

## Configuration

All settings live in `src/main/resources/application.properties` and are overridable by
environment variable:

| Property | Env var | Default | Notes |
|---|---|---|---|
| `dcmp.data-dir` | `DCMP_DATA_DIR` | `./data` | Where `store.json` and backups are written |
| `dcmp.admin.username` | `DCMP_ADMIN_USERNAME` | `admin` | Admin login |
| `dcmp.admin.password` | `DCMP_ADMIN_PASSWORD` | `admin` | Admin password |
| `dcmp.auth.token-ttl-hours` | — | `12` | Session token lifetime |
| `dcmp.cors.allowed-origins` | `DCMP_CORS_ORIGINS` | `localhost:5173,localhost:3000` | Comma-separated allowed origins |

> **Before exposing this anywhere**, set a strong `DCMP_ADMIN_PASSWORD` and a
> real `DCMP_CORS_ORIGINS`. Never commit real secrets.

## Security model

- The admin API is enforced **server-side**: `AuthInterceptor` requires a valid bearer token
  for all `/api/**` calls except the login endpoint, `/api/public/**`, and the read-only
  `GET /api/categories` used for public navigation.
- Login (`POST /api/auth/login`) returns an opaque token; the frontend stores it in
  `sessionStorage` and sends it as `Authorization: Bearer <token>`. Tokens expire after
  `token-ttl-hours` and on `POST /api/auth/logout`. Tokens are in-memory, so a restart
  invalidates all sessions.
- The password is compared in constant time. This is a single-admin notes app, so the
  credential lives in an env var rather than a user store.

## Data & backups

- Everything is stored in `${data-dir}/store.json`, written atomically.
- **Import** (`POST /api/admin/import`) validates the payload and writes a timestamped
  `store-backup-<ts>.json` of the current data before overwriting, so a bad import is recoverable.
- **Export** (`GET /api/admin/export`) downloads the full snapshot as JSON.

## Tests

```bash
./gradlew test          # backend
cd frontend && npm run build   # frontend type-check + build
```

Backend tests cover slug generation, JSON store round-tripping, import safety, and
cascade deletes.
