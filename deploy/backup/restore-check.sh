#!/bin/sh
set -eu

export PGCONNECT_TIMEOUT="${PGCONNECT_TIMEOUT:-10}"
umask 077
: "${PGHOST:?PGHOST is required}" "${PGUSER:?PGUSER is required}" "${PGDATABASE:?PGDATABASE is required}"
if [ "$#" -ne 1 ] || [ ! -f "$1" ]; then
    echo "Usage: $0 /backups/<archive>.dump" >&2
    exit 2
fi
archive=$1
pg_restore --list -- "$archive" >/dev/null

reservation=$(mktemp /tmp/hutao_restore_XXXXXXXX)
database=${reservation##*/}
created=false
cleanup() {
    status=$?
    trap - EXIT
    if [ "$created" = true ]; then
        dropdb --no-password --maintenance-db=postgres -- "$database" || status=1
    fi
    rm -f -- "$reservation"
    exit "$status"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

[ "$database" != "$PGDATABASE" ] || exit 2
createdb --no-password --maintenance-db=postgres --template=template0 -- "$database"
created=true
pg_restore --no-password --exit-on-error --no-owner --no-acl --dbname="$database" -- "$archive"
psql --no-password --no-psqlrc --set=ON_ERROR_STOP=1 --dbname="$database" --tuples-only \
    --command='SELECT count(*) FROM pg_catalog.pg_tables WHERE schemaname = current_schema();'
printf 'Restored %s to temporary database %s.\n' "$archive" "$database"
