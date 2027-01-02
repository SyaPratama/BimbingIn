# BimbingIn Portal API tests (Bruno)

Bruno collection for the portal API at `api/v1`. It covers authentication,
student and lecturer flows, private documents, and cleanup. The collection is
kept backend-only: no frontend is required.

## Layout

```text
bruno/
  bruno.json                collection manifest
  collection.bru            shared headers + dynamic availability date
  environments/
    Local.bru               local demo credentials (fixed, non-secret)
    Staging.bru             empty credentials for a real deployment
  fixtures/sample.pdf       minimal PDF used by the upload request
  auth/                     student/lecturer bearer login, SPA login
  student/                  supervisions, availability, sessions, notes, logbook, documents
  lecturer/                 supervisions, availabilities, decisions, dashboards, logbook, exports, documents
  documents/                detail, signed URL, download (shared student/lecturer routes)
  cleanup/                  cancel session, logout (must run last)
```

Requests run in alphabetical folder order and each folder runs its files in
`seq` order. Tokens and resource ids captured by one request feed the next
through environment variables, so always run the folders in one Bruno run.

### Run from the terminal (recommended)

`api-tests/run-bruno.sh` migrates a throwaway SQLite database
(`database/api-tests.sqlite`, git-ignored), seeds the demo data, starts a server,
runs the collection, and stops the server:

```bash
api-tests/run-bruno.sh                    # all folders, Local
api-tests/run-bruno.sh -- auth student    # selected folders
api-tests/run-bruno.sh --env Staging      # Staging credentials, local server
```

The runner always starts a local server against the throwaway database; `--env`
only selects the Bruno environment's credentials. To test a deployed baseUrl,
run the Bruno CLI directly against that environment:

```bash
# in api-tests/bruno
npx --yes @usebruno/cli run auth student lecturer documents cleanup --env Staging
```

It needs `php` and `npx` (Node) only; `npx` fetches `@usebruno/cli` on demand.
The runner aborts when `bootstrap/cache/config.php` exists (run
`php artisan config:clear` first), exports `DB_URL` empty, and starts the server
with `--no-reload` so the throwaway database settings always win. Stop any other
server on the same port first, otherwise the run silently talks to stale/dirty
data (the runner uses port 8123 by default; override with `BRUNO_PORT`).

### Run manually against a running server

```bash
# terminal 1, in the repository root
php artisan migrate:fresh --seed --seeder=PortalDemoSeeder --force
php artisan serve --port=8000

# terminal 2, in api-tests/bruno
npx --yes @usebruno/cli run auth student lecturer documents cleanup \
  --env Local --env-var baseUrl=http://127.0.0.1:8000
```

The collection is linear: a second run against the same database hits `409`
conflicts on already-submitted documents, approved sessions, etc. Always reset
the database (or use the runner) before a full run.

## Demo data

The collection expects the demo dataset from `PortalDemoSeeder`:

| Account        | Identity number | Password   | Role      |
| -------------- | --------------- | ---------- | --------- |
| Mahasiswa Demo | `2299001`       | `password` | mahasiswa |
| Dosen Demo     | `1199001`       | `password` | dosen     |
| Dosen Lain     | `1199002`       | `password` | dosen     |

Reset the database before a full run so documents and sessions start empty:

```bash
php artisan migrate:fresh --seed --seeder=PortalDemoSeeder --force
```

`availabilityDate` is computed by `collection.bru` as the next weekday, and the
seeder creates lecturer availability on every weekday, so the flow works on
any day.

## Environments and credentials

- `Local.bru` targets `http://127.0.0.1:8000` and holds the fixed demo
  password. The captured bearer tokens are marked as secrets and are never
  written to disk.
- `Staging.bru` targets a real deployment. Fill `password` (and optionally
  `studentIdentity`/`lecturerIdentity`) in the Bruno UI; secrets stay local.
- Integration credentials for API tooling live in `.env`:
  `PORTAL_API_KEY`, `PORTAL_WEBHOOK_SECRET`, `PASSKEYS_USER_HANDLE_SECRET`, and
  the `private_s3` storage keys (`AWS_*`). They are read by
  `config/services.php` and are never committed.

## Postman collection (Postman CLI)

The Postman collection is generated directly from `openapi_spec.yaml` with the
Postman CLI and stored in the local Postman workspace (`postman/` and
`.postman/resources.yaml`). It is not hand-patched.

```bash
# verify login
npx --yes postman-cli whoami

# lint the contract
npx --yes postman-cli spec lint openapi_spec.yaml

# regenerate the collection from the contract
npx --yes postman-cli spec generate collection openapi_spec.yaml \
  -n "BimbingIn Portal API" --folder-strategy Tags --force

# lint and push the local workspace to Postman
npx --yes postman-cli collection lint "./postman/collections/BimbingIn Portal API"
npx --yes postman-cli workspace push --yes
```

Method policy: `PUT` is used only for full replacement (`PUT /lecturer/availabilities`).
Partial updates and state transitions use `PATCH` (notifications read/read-all,
application cancel/end, session cancel, application decision, lecturer profile,
minimum-sessions, session decide, note verify). `GET`, `POST`, and `DELETE` keep
their existing semantics.

## Notes

- Write requests that require replay safety send `Idempotency-Key` headers
  generated from `{{$timestamp}}`.
- `cleanup/01-cancel-session` cancels the pending session; `cleanup/02-logout`
  revokes the lecturer device tokens and must stay last.
- `student/11-note-rejected-before-approval` documents the backend validation
  order: a note on a `pending` session is rejected with
  `NOTE_SESSION_NOT_APPROVED` before the scheduled-time check applies.
