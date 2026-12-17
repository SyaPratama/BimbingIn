# Deployment & configuration notes

Backend-only notes for the BimbingIn portal. No frontend changes are required or
described here.

## Runtime baseline

- PHP 8.3+ with `pdo_pgsql`, `fileinfo`, `gd`, `zip` (QR/PDF/XLSX exports).
- PostgreSQL 16 for production. SQLite remains the local test driver only.
- Redis for cache/queue when the deployment enables it; the application also
  works with the database queue driver.
- Private disk at `storage/app/private` (or an S3-compatible private bucket).

## Environment

```dotenv
APP_TIMEZONE=Asia/Jakarta
DB_CONNECTION=pgsql
DB_HOST=...
DB_PORT=5432
DB_DATABASE=bimbingin
DB_USERNAME=bimbingin_app
DB_PASSWORD=...
FILESYSTEM_DISK=local
QUEUE_CONNECTION=redis        # or database
CACHE_STORE=redis            # or database
SESSION_DRIVER=database
```

The `private` disk is configured in `config/filesystems.php` with
`serve => true` and `url => /private-storage`; it is a local private disk by
default and can be replaced by `private_s3` for object storage. Signed URLs
expire after 10 minutes and never expose public storage paths.

## Database

1. Run migrations as a privileged role: `php artisan migrate --force`.
2. Create a non-superuser application role:

    ```sql
    CREATE ROLE bimbingin_app LOGIN PASSWORD '...';
    GRANT CONNECT ON DATABASE bimbingin TO bimbingin_app;
    GRANT USAGE ON SCHEMA public TO bimbingin_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO bimbingin_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO bimbingin_app;
    ```

    `FORCE ROW LEVEL SECURITY` only protects data when the app connection is
    **not** a superuser and does not have `BYPASSRLS`.

    Migrations must run as the owner of the portal tables (normally the same
    non-superuser role that serves the application, which keeps every table and
    policy owned by one role). Slot occupancy is read from
    `availability_occupancy`, an aggregate counter without personal data that
    is maintained by a trigger on `guidance_sessions`; it therefore never needs
    `BYPASSRLS` or a privileged helper to see other students' sessions.

3. The API middleware `SetPostgresRlsContext` sets
   `app.current_user_uuid` and `app.current_user_role` per transaction on
   `/api/*` requests.

## Workers and scheduler

- `php artisan schedule:run` every minute (cron or systemd timer). It expires
  pending sessions every 15 minutes and prunes team invitations daily.
- `php artisan queue:work` for queued notifications/jobs when
  `QUEUE_CONNECTION` is not `sync`.

## Verification

```bash
bash scripts/check-clean-tree.sh
vendor/bin/pint --test app config database routes tests bootstrap/app.php bootstrap/providers.php
vendor/bin/phpstan analyse --level=8 --memory-limit=1G
php artisan test
```

For the PostgreSQL/RLS gate, run the API/security suite against PostgreSQL 16
with a non-superuser application connection; SQLite tests do not prove native
RLS. `openapi_spec.yaml` is checked against the registered routes by
`tests/Feature/Api/OpenApiContractTest.php`.
