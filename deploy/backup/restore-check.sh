#!/bin/sh
set -eu

export PGCONNECT_TIMEOUT="${PGCONNECT_TIMEOUT:-10}"
umask 077
: "${PGHOST:?PGHOST is required}" "${PGUSER:?PGUSER is required}" "${PGDATABASE:?PGDATABASE is required}"
if [ "$#" -ne 1 ] || [ ! -f "$1" ]; then
    echo "Usage: $0 /backups/<archive>.tar (or legacy .dump)" >&2
    exit 2
fi
archive=$(realpath "$1")
reservation=$(mktemp -d /tmp/hutao_restore_XXXXXXXX)
database=${reservation##*/}
created=false
cleanup() {
    status=$?
    trap - EXIT
    if [ "$created" = true ]; then
        dropdb --no-password --maintenance-db=postgres -- "$database" || status=1
    fi
    rm -rf -- "$reservation"
    exit "$status"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

[ "$database" != "$PGDATABASE" ] || exit 2
cd "$reservation"
case "$archive" in
    *.tar)
        # Accept only the expected layout and regular files/directories.
        tar -tf "$archive" >members
        tar -tvf "$archive" >details
        if grep -Evq '^(database\.dump|SHA256SUMS|photos/([0-9]+/([0-9]+\.webp)?)?)$' members ||
           grep -Evq '^[-d]' details; then
            echo "Unexpected archive member" >&2
            exit 1
        fi
        tar -xf "$archive"
        test -d photos
        # Recompute the complete inventory so unlisted files also fail validation.
        sha256sum database.dump >actual
        find photos -type f -exec sha256sum {} + >>actual
        LC_ALL=C sort actual >computed
        LC_ALL=C sort SHA256SUMS >expected
        cmp computed expected
        dump=database.dump
        ;;
    *.dump) dump=$archive ;;
    *) exit 2 ;;
esac
pg_restore --list -- "$dump" >/dev/null
createdb --no-password --maintenance-db=postgres --template=template0 -- "$database"
created=true
pg_restore --no-password --exit-on-error --no-owner --no-acl --dbname="$database" -- "$dump"
psql --no-password --no-psqlrc --set=ON_ERROR_STOP=1 --dbname="$database" --tuples-only \
    --command='SELECT count(*) FROM pg_catalog.pg_tables WHERE schemaname = current_schema();'
if [ "$dump" = database.dump ]; then
    psql --no-password -XAt -v ON_ERROR_STOP=1 --dbname="$database" \
        -c "SELECT 'photos/' || user_id || '/' || id || '.webp' FROM photos WHERE NOT deleted" >cards
    find photos -type f >images
    while IFS= read -r image; do
        grep -Fxq "$image" cards || { echo "Photo owner mismatch" >&2; exit 1; }
    done <images
    printf 'Verified %s album images against %s live cards.\n' "$(wc -l <images)" "$(wc -l <cards)"
fi
printf 'Restored %s to temporary database %s.\n' "$archive" "$database"
