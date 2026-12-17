# BimbingIn Portal Bimbingan Backend — Execution Plan

## 1. Scope and source-of-truth

Implement the backend described by the read-only source package at:

`/home/tama/Development/BimbingIn/portal-bimbingan-backend-docs/`

The source package includes `PRD.md`, `Design.md`, `ImplementationPlan.md`, `Rules.md`, `database_schema_rls.sql`, `openapi_spec.yaml`, `tests_blueprint.php`, and `scripts/check-clean-tree.sh`. The PRD and Design define product behavior and architecture; `openapi_spec.yaml` defines the wire contract where it is complete; `Rules.md` controls commit, security, and test discipline; the SQL is a reference schema, not a script to paste into the current application.

**The old documentation directory remains read-only source material.** No implementation edit, generated file, migration, or documentation change may target that directory. All implementation edits target the moved active worktree:

`/home/tama/.omp/wt/wt-20261216-231304-b84beb1`

The active worktree is a Laravel 13 React/Inertia application, while the documents describe Laravel 11/12, PostgreSQL 16, Redis, Sanctum, and a new API domain. The plan preserves the existing web/Fortify/team subsystem and adds the portal API as a parallel bounded subsystem; it does not replace existing team roles with the portal's `mahasiswa`/`dosen`/`admin` roles.

## 2. Mandatory preflight gate

The current active worktree contains untracked `docs/agents/*` setup artifacts. The implementation **must not begin** until the owner either commits or stashes those artifacts. Do not stage, delete, or commit those owner artifacts as part of implementation.

From the moved active worktree, the owner must first:

```bash
git status --short
# owner commits or stashes the existing docs/agents/* artifacts
git status --porcelain
bash /home/tama/Development/BimbingIn/portal-bimbingan-backend-docs/scripts/check-clean-tree.sh
```

The gate must report a clean tree. If it fails, stop; do not modify application files. After the first infrastructure commit adds the guard to the active worktree, use `bash scripts/check-clean-tree.sh` before every new atomic change. Every atomic commit must leave the worktree clean and pass the quality gate before the next commit starts.

## 3. Compatibility decisions

1. **Keep Laravel 13.** Do not downgrade the existing framework to Laravel 11/12. Resolve current compatible releases of the packages required by the documents and record the resulting lockfile. A package that cannot resolve on Laravel 13 is not installed by forcing an old dependency; replace it with a framework-native implementation or an explicitly compatible package and record the deviation.
2. **Preserve existing web/team IDs and behavior.** The current `users` table and team/passkey/session tables use auto-increment integers and are already consumed by Fortify, `HasTeams`, passkeys, invitations, and existing tests. Do not perform a destructive primary-key rewrite in the first implementation.
3. **Use UUIDs for every new portal aggregate and every public API identifier.** Add an immutable UUIDv7-compatible `public_uuid` to `users`; new portal tables use UUID primary keys and route binding on UUIDs. Portal foreign keys to the existing user record use the internal bigint only inside the database. No integer user/team/domain ID is emitted or accepted in a public `/api/v1` URL. RLS context uses the user's immutable UUID and joins through the user record. This is the safe compatibility adaptation of the SQL document; the raw SQL is not executed unchanged because its `users.id UUID` declaration conflicts with the live application schema.
4. **Keep portal roles separate from team roles.** Add a portal role enum/column (`mahasiswa`, `dosen`, `admin`) rather than reusing `TeamRole`. Existing team authorization remains unchanged.
5. **Use one response envelope** for API success/error responses, with `success`, `message`, `data`, and `meta`; `meta` carries timestamp and badge/pending-action data where applicable. Define missing response schemas before implementing endpoints that are only listed in PRD/Design.

## 4. Target structure and cross-cutting foundation

Add or update only the active worktree paths:

- `composer.json`, `composer.lock`, `.env.example`, `phpunit.xml`, and quality scripts.
- `bootstrap/app.php`, `routes/api.php`, `routes/console.php`, and API exception rendering.
- `app/Enums/PortalRole.php`, supervision/session/note/document status enums.
- `app/Models/User.php` plus portal models: `Supervision`, `LecturerAvailability`, `GuidanceSession`, `GuidanceNote`, `GuidanceDocument`, `DocumentVersion`, `AuditLog`, and the device/FCM token model.
- `app/Domain/Rules/ScheduleOverlapEvaluator.php` and explicit session, note, and document state machines.
- `app/Scopes/SupervisionScope.php` and policies for each portal aggregate.
- `app/Http/Middleware/EnsureActiveAccount.php`, `EnsurePortalRole.php`, `SetPostgresRlsContext.php`, and `IdempotencyKey.php`.
- `app/Services/` for booking, note verification, document storage, dashboard aggregation, export, and authentication orchestration.
- `app/Http/Controllers/Api/V1/`, `app/Http/Requests/Api/V1/`, and `app/Http/Resources/Api/V1/`.
- `database/migrations/`, `database/factories/`, and `database/seeders/`.
- `tests/Unit/Domain/`, `tests/Feature/Api/`, `tests/Feature/Services/`, and PostgreSQL/RLS integration coverage.
- Active-worktree `scripts/check-clean-tree.sh` and any composer aliases required by `Rules.md`.

Guard database-specific SQL with the PostgreSQL driver check. SQLite remains usable for fast unit/service tests; PostgreSQL 16 with a non-superuser application connection is required for RLS integration tests. Redis is required for idempotency/atomic-lock tests and production queue behavior.

## 5. Implementation sequence and atomic commits

The roadmap below is grouped by phase, but each module follows `Rules.md`'s five-commit order: schema/RLS, domain/unit tests, services/service tests, policy/API/feature tests, then contract/docs. Do not combine those units into a mega-commit.

### Phase 0 — repository, dependencies, and contract gate

**No implementation starts before the clean-tree gate in section 2.**

1. `chore(ci): add active-worktree clean-tree and quality gates`
    - Add the guard script to the active worktree.
    - Add composer aliases for clean-tree, Pint, Larastan level 8, backend tests, and the combined quality check.
    - Keep existing `npm run check` and `npm run types:check` unchanged; include them in the combined gate only when frontend files are touched.
2. `chore(ci): install portal backend dependencies`
    - Add compatible current-Laravel releases of Sanctum, Spatie permissions/data/activity logging, private S3/MinIO Flysystem support, PDF export, OpenAPI tooling, Pest Laravel integration, and any explicitly verified XLSX/QR libraries needed by the PRD.
    - Resolve and lock dependencies; run Composer's conflict checks before application code is changed.
    - Configure PostgreSQL, Redis, private filesystem, timezone `Asia/Jakarta`, queue, Sanctum stateful domains, and upload limits in `.env.example` and config.
3. `docs(api): reconcile the complete portal contract`
    - Extend the active contract from `openapi_spec.yaml` to cover all Design/PRD operations, including SPA/mobile login, logout, availability reads/writes, session detail/cancel/decision, lecturer logbook filtering/export/batch actions, document review/annotation, dashboard responses, and signed-download responses.
    - Resolve the documented omissions before coding: OpenAPI currently describes only a subset of the Design endpoint table; the implementation must not invent an undocumented response shape at controller time.

### Phase 1 — identity, dual auth, RBAC, supervision, and RLS

**Schema commit**

- Add a compatibility migration for `users.public_uuid`, portal role, identity number, department, avatar path, active flag, and password-change timestamp; add a device/FCM-token table if needed to revoke one mobile device cleanly.
- Add `supervisions` with UUID primary key, active-role partial uniqueness, distinct student/lecturer constraint, thesis title, academic period, and status.
- Add PostgreSQL-only RLS policies for supervisions and the user-related portal tables; use `FORCE ROW LEVEL SECURITY`, session settings, and a non-superuser deployment check. Add matching indexes.

**Domain commit**

- Add portal role and supervision enums, UUID generation/casts, relationships, factories/states (`mahasiswa`, `dosen`, `admin`), `SupervisionScope`, and policies.
- Unit-test role checks, active-account rules, the one-active-supervisor-per-role invariant, and scope behavior for student, lecturer, admin, unauthenticated, and CLI contexts.

**Service commit**

- Add `SetPostgresRlsContext` around authenticated request work. Set the UUID and portal role only for authenticated portal requests, reset/rollback safely, and avoid leaking connection context across pooled requests.
- Add active-account and portal-role middleware, authentication service, device-token persistence/revocation, and audit primitives.
- Add service tests for inactive accounts, password-change/token revocation, device logout, invalid roles, and cross-user supervision access.

**API commit**

- Register API routing in `bootstrap/app.php` with `/api/v1`, JSON errors, Sanctum bearer authentication for mobile, stateful Sanctum SPA cookie/CSRF flow for desktop, rate limiting, and role middleware.
- Implement `POST /auth/mobile/login`, `POST /auth/spa/login`, `POST /auth/logout`.
- Implement the first supervision-backed student/lecturer authorization checks and feature tests for `401`, `403`, rate limiting, inactive accounts, wrong role, and token revocation.

**Contract/docs commit**

- Finalize auth/supervision schemas, error codes, security schemes, UUID identifiers, and examples in the active API contract.

### Phase 2 — availability and session scheduling

**Schema commit**

- Add `lecturer_availabilities` and `guidance_sessions` with documented enums/checks/indexes, nullable availability reference, status reason/decision metadata, and RLS.
- Add any idempotency persistence/cache metadata required to replay an identical response safely.

**Domain commit**

- Add `SessionCard` resource data contract, `ScheduleOverlapEvaluator`, session state machine, and policies.
- Enforce all documented transitions, including pending approval/rejection/reschedule/expiry, approved cancellation/completion/no-show, and no direct status mutation.
- Unit-test adjacent intervals as non-overlap, one-minute overlap as overlap, invalid transitions, and duration bounds.

**Service commit**

- Implement booking and decision services with `DB::transaction()` and `lockForUpdate()` on the availability/slot rows and relevant sessions.
- Enforce active supervision, explicit `supervision_id`, quota, overlap, archive mode, two-hour student cancellation cutoff, lecturer/admin override, and idempotency via Redis atomic lock plus cached response.
- Add `ExpirePendingSessionsJob` and schedule it every 15 minutes without disturbing the existing invitation scheduler.
- Service-test quota-one double booking, terminated/completed supervision rejection, cutoff boundary, idempotency replay, and expiry.

**API commit**

- Implement:
    - `GET /student/availabilities`
    - `GET /student/sessions`
    - `POST /student/sessions`
    - `GET /student/sessions/{id}`
    - `PATCH /student/sessions/{id}/cancel`
    - `PUT /lecturer/availabilities`
    - `PATCH /lecturer/sessions/{id}/decide`
- Hide meeting URL/location unless the session is approved, return standardized `409` conflicts, and add feature tests for IDOR, role isolation, validation, idempotency, and all documented status responses.

**Contract/docs commit**

- Publish complete session/availability schemas, transition errors, idempotency behavior, and examples.

### Phase 3 — notes, verification, logbook, audit, and exports

**Schema commit**

- Add `guidance_notes` one-to-one with sessions, verification metadata, feedback, and RLS.
- Add immutable `audit_logs` with actor, before/after JSON, IP, user agent, timestamp, indexes, and write protection in the application path.
- Add notification storage/count support if required for unread badges.

**Domain commit**

- Add note verification enum/state machine and logbook query/filter objects.
- Enforce approved session plus `now >= scheduled_at`, draft/submit/revision/verify transitions, permanent verified lock, feedback requirement for revision, and completion of the session after verification.
- Unit-test every legal/illegal transition and temporal boundary.

**Service commit**

- Implement note save/submit and lecturer verification in transactions with row locks and audit entries.
- Add idempotent quick-action verification, unread/pending badge aggregation, batch verification where required by PRD, and PDF/XLSX export services with QR verification data.
- Service-test early note submission, unapproved/no-show sessions, verified lock, cross-lecturer access, duplicate actions, audit diffs, and export authorization.

**API commit**

- Implement:
    - `POST /student/sessions/{id}/notes`
    - `GET /student/logbook`
    - `PATCH /lecturer/notes/{id}/verify`
    - lecturer logbook filter/batch/export routes defined in the reconciled contract
- Add feature tests for the student and lecturer roles, consistent desktop/mobile quick-action results, error envelopes, and audit side effects.

**Contract/docs commit**

- Document note state transitions, logbook filters, export formats, QR verification, badge metadata, and audit behavior.

### Phase 4 — private documents and append-only versions

**Schema commit**

- Add `guidance_documents` and `document_versions` with UUID keys, per-document sequential uniqueness, review status, reviewer/annotation fields, checks, indexes, and RLS.
- Add database/application safeguards so reviewed versions cannot be deleted or mutated by student paths.

**Domain commit**

- Add document stage/review enums, append-only version rules, document state machine, policies, and version-number/domain tests.
- Enforce final lock after `approved` and reopen-only-through-`revision_needed`.

**Service commit**

- Implement private storage with maximum 15 MiB, binary PDF signature/magic-byte validation in addition to MIME detection, randomized ULID filenames, SHA-256 checksum, and no public disk paths.
- Allocate versions under a transaction with `lockForUpdate()`. Generate 15-minute `URL::temporarySignedRoute()` download links and authorize the owner/supervising lecturer before streaming original or annotated files.
- Add review/annotation service and tests for PHP/HTML masquerading as PDF, oversized files, sequential versions, approved lock, private storage, signed expiry, and cross-student IDOR.

**API commit**

- Implement:
    - `GET /student/documents`
    - `POST /student/documents`
    - `GET /documents/{id}`
    - lecturer document queue/review/annotation routes from the reconciled contract
    - signed original/annotated download route
- Add multipart validation, standardized `422` responses, authorization tests, and no direct storage URL exposure.

**Contract/docs commit**

- Document multipart fields, PDF/error behavior, review transitions, version history, and signed-download semantics.

### Phase 5 — dashboards, directory, and production gate

**Schema/domain/service commits**

- Implement student dashboard `has_active_supervision`, `NO_SUPERVISOR_ASSIGNED`, nearest sessions, verified counts, latest document status, and pending/unread badges.
- Implement lecturer KPI dashboard, today agenda, supervised-student directory, Pembimbing 1/2 role, current thesis stage, verified-session count, last activity, and inactivity warning after 14 days.
- Add indexed aggregate queries and authorization tests; do not claim real-time delivery unless a notification/broadcast implementation is present.

**API commit**

- Implement `GET /student/dashboard`, `GET /lecturer/dashboard`, and `GET /lecturer/students` with the common response envelope and role-specific authorization.
- Add feature tests for no-supervisor empty state, completed/terminated archive read-only behavior, lecturer isolation, badges, and inactive-student calculation.

**Contract/docs commit**

- Finalize the active OpenAPI 3.1 contract and publish deployment/configuration notes in the active worktree only. Do not edit the old source directory.

## 6. Verification gates

Run the narrow tests for the active commit, then the complete required gate before committing. At minimum:

```bash
bash scripts/check-clean-tree.sh
vendor/bin/pint --test
vendor/bin/phpstan analyse --level=8
php artisan test --parallel
```

For commits touching the frontend or shared build configuration also run:

```bash
npm run check
npm run types:check
```

For the PostgreSQL/RLS gate, run the API/security suite against PostgreSQL 16 using a non-superuser application connection and Redis, and verify raw query-builder access is denied across student/lecturer boundaries. SQLite tests must not be treated as proof of native RLS. For contract changes, lint the active OpenAPI document and run endpoint contract tests. For uploads, run the malicious-content, size, signed-expiry, and IDOR cases explicitly. For scheduling, run the quota-one race/locking case and the exact two-hour cutoff boundary.

The final release gate requires: clean working tree; all existing web/team tests green; all portal unit/service/feature/security tests green; Pint pass; Larastan level 8 with zero errors; PostgreSQL RLS verified under a non-superuser; Redis idempotency/queue checks green; private storage verified; and the active API contract matching the implemented routes.

## 7. Stop conditions and non-requirements

- Never edit or copy implementation into `/home/tama/Development/BimbingIn/portal-bimbingan-backend-docs`.
- Never start implementation while `docs/agents/*` owner artifacts make the active worktree dirty.
- Never execute the reference SQL unchanged against the current schema.
- Never downgrade Laravel solely to match the document's Laravel 11/12 wording.
- Never expose integer IDs, public storage paths, unsigned downloads, or unscoped portal queries.
- Never bypass state machines, row locks, idempotency, policies, global supervision scope, or PostgreSQL RLS.
- Do not implement frontend redesign, SSO integration, push-provider delivery, or external academic-system synchronization unless the reconciled contract receives those requirements; the backend must expose the documented hooks without pretending those providers exist.
