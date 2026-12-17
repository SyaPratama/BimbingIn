#!/usr/bin/env bash
# Runs the Bruno API collection against a throwaway, freshly seeded database.
#
# Usage: api-tests/run-bruno.sh [--env Local|Staging] [-- folder ...]
#   api-tests/run-bruno.sh                       # all folders, Local
#   api-tests/run-bruno.sh -- auth student        # selected folders
#   api-tests/run-bruno.sh --env Staging          # against a deployed baseUrl
#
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

# Isolate the run so it starts from a deterministic state.
unset DB_DATABASE DB_CONNECTION APP_ENV APP_KEY
export DB_CONNECTION=sqlite
export DB_DATABASE="$db"
export APP_ENV=local

rm -f "$db"
touch "$db"
php artisan migrate:fresh --seed --seeder=PortalDemoSeeder --force >/dev/null

php artisan serve --port="$port" >/tmp/bruno-serve.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT

for _ in $(seq 1 30); do
    if curl -s -o /dev/null "http://127.0.0.1:$port/api/v1/auth/mobile/login" -X POST; then
        break
    fi
    sleep 1
done

cd api-tests/bruno
npx --yes @usebruno/cli run "${folders[@]}" --env "$env_name" --env-var "baseUrl=http://127.0.0.1:$port"
