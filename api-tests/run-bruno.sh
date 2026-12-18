#!/usr/bin/env bash
# Runs the Bruno API collection against a throwaway, freshly seeded database.
#
# Usage: api-tests/run-bruno.sh [--env Local|Staging] [-- folder ...]
#   api-tests/run-bruno.sh                       # all folders, Local
#   api-tests/run-bruno.sh -- auth student        # selected folders
#   api-tests/run-bruno.sh --env Staging          # Staging credentials, local server
#
# The runner always serves locally. To test a deployed baseUrl, run the Bruno
# CLI directly (see api-tests/README.md).
# Requires: php, npx (Node). The collection itself lives in api-tests/bruno.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

env_name="Local"
folders=()
while [[ $# -gt 0 ]]; do
    case "$1" in
        --env)
            env_name="$2"
            shift 2
            ;;
        --)
            shift
            folders=("$@")
            break
            ;;
        *)
            echo "unknown argument: $1" >&2
            exit 2
            ;;
    esac
done

if [[ ${#folders[@]} -eq 0 ]]; then
    folders=(auth student lecturer documents cleanup)
fi

db="$root/database/api-tests.sqlite"
port="${BRUNO_PORT:-8123}"

if [[ -f bootstrap/cache/config.php ]]; then
    echo "Cached config found; run 'php artisan config:clear' first." >&2
    exit 1
fi

# Isolate the run so it starts from a deterministic state. DB_URL is exported
# empty because it overrides DB_DATABASE when set in the shell or .env.
unset DB_DATABASE DB_CONNECTION APP_ENV APP_KEY
export DB_CONNECTION=sqlite
export DB_DATABASE="$db"
export DB_URL=''
export APP_ENV=local

rm -f "$db"
touch "$db"
php artisan migrate:fresh --seed --seeder=PortalDemoSeeder --force >/dev/null

log_file="$(mktemp "${TMPDIR:-/tmp}/bruno-serve.XXXXXX.log")"

# --no-reload keeps the exported DB_* overrides in the server child process.
# setsid puts Artisan and its php -S child in one process group so both stop.
if command -v setsid >/dev/null 2>&1; then
    setsid php artisan serve --port="$port" --no-reload >"$log_file" 2>&1 &
    server=$!
    stop_server() {
        kill -- -"$server" 2>/dev/null || true
        wait "$server" 2>/dev/null || true
    }
else
    php artisan serve --port="$port" --no-reload >"$log_file" 2>&1 &
    server=$!
    stop_server() {
        kill "$server" 2>/dev/null || true
        wait "$server" 2>/dev/null || true
    }
fi
trap 'stop_server; rm -f "$log_file"' EXIT

for _ in $(seq 1 30); do
    if curl -s -o /dev/null "http://127.0.0.1:$port/api/v1/auth/mobile/login" -X POST; then
        break
    fi
    sleep 1
done

# Bruno writes captured secrets back into the environment file, so run from a
# temporary copy to keep the tracked environments clean.
tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/bruno-env.XXXXXX")"
env_file="$tmp_dir/${env_name}.bru"
cp "api-tests/bruno/environments/${env_name}.bru" "$env_file"
trap 'stop_server; rm -rf "$tmp_dir"; rm -f "$log_file"' EXIT

cd api-tests/bruno
npx --yes @usebruno/cli run "${folders[@]}" --env-file "$env_file" --env-var "baseUrl=http://127.0.0.1:$port"
