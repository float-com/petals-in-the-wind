#!/bin/sh
set -eu

# Fixed UTC+8 is Beijing time and works without Alpine timezone data.
export TZ=CST-8
export PGCONNECT_TIMEOUT="${PGCONNECT_TIMEOUT:-10}"
export HUTAO_PHOTO_DIR="${HUTAO_PHOTO_DIR:-/data/photos}"
umask 077

backups=/backups
retention_days=${BACKUP_RETENTION_DAYS:-14}
retry_seconds=${BACKUP_RETRY_SECONDS:-60}

check_number() {
    case "$2" in
        ''|0*|*[!0-9]*) echo "$1 must be a positive integer" >&2; exit 2 ;;
    esac
    if ! [ "$2" -le "$3" ] 2>/dev/null; then
        echo "$1 must be at most $3" >&2
        exit 2
    fi
}

scheduled_day() {
    # Subtract four hours to identify the most recent 04:00 slot.
    date -d "@$(( $(date +%s) - 14400 ))" +%F
}

write_backup() (
    set -eu
    name=$1
    snapshot=$(mktemp -d "$backups/.hutao-backup.XXXXXXXX") || exit 1
    export snapshot
    trap 'rm -rf -- "$snapshot"' EXIT
    trap 'exit 1' HUP INT TERM

    # Photo mutations take a row lock before touching the volume. EXCLUSIVE
    # blocks both those locks and INSERTs, while allowing pg_dump and reads.
    psql --no-password -Xq -v ON_ERROR_STOP=1 <<'SQL' || exit 1
BEGIN;
SET LOCAL lock_timeout = '15s';
LOCK TABLE photos IN EXCLUSIVE MODE;
\! sh /scripts/snapshot.sh
COMMIT;
SQL
    # psql may exit successfully even when the shell command failed.
    cd "$snapshot" || exit 1
    test -f complete || exit 1
    pg_restore --file=/dev/null database.dump || exit 1
    sha256sum database.dump >SHA256SUMS || exit 1
    find photos -type f -exec sha256sum {} + >>SHA256SUMS || exit 1
    tar -cf bundle.tar database.dump photos SHA256SUMS || exit 1
    tar -tf bundle.tar >/dev/null || exit 1
    mv -fT -- bundle.tar "$backups/$name" || exit 1
    printf '%s Backup complete: %s\n' "$(date -Iseconds)" "$name"
)

prune() {
    # Limit removal to regular files with names this script generates.
    day='[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
    time='[0-9][0-9][0-9][0-9][0-9][0-9]'
    suffix='[A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9]'
    find "$backups" -maxdepth 1 -type f \
        \( -name "hutao-daily-$day.tar" -o -name "hutao-manual-${day}T$time-$suffix.tar" \
           -o -name "hutao-daily-$day.dump" -o -name "hutao-manual-${day}T$time-$suffix.dump" \) \
        -mtime "+$((retention_days - 1))" -exec rm -f -- {} +
}

case "${1:-schedule}" in
    health)
        day=$(scheduled_day)
        if [ "$(date +%H)" = 04 ]; then
            yesterday=$(date -d "@$(( $(date +%s) - 86400 ))" +%F)
            [ -s "$backups/hutao-daily-$day.tar" ] ||
                [ -s "$backups/hutao-daily-$yesterday.tar" ]
        else
            [ -s "$backups/hutao-daily-$day.tar" ]
        fi
        ;;
    schedule|now)
        : "${PGHOST:?PGHOST is required}" "${PGUSER:?PGUSER is required}" "${PGDATABASE:?PGDATABASE is required}"
        check_number BACKUP_RETENTION_DAYS "$retention_days" 3650
        check_number BACKUP_RETRY_SECONDS "$retry_seconds" 3600
        chmod 700 "$backups"

        if [ "${1:-schedule}" = now ]; then
            # Reserve a unique name with a separate temporary file.
            reservation=$(mktemp "$backups/.hutao-manual.XXXXXXXX")
            trap 'rm -f -- "$reservation"' EXIT
            trap 'exit 1' HUP INT TERM
            write_backup "hutao-manual-$(date +%FT%H%M%S)-${reservation##*.}.tar"
            prune
            exit
        fi

        while :; do
            day=$(scheduled_day)
            if [ ! -s "$backups/hutao-daily-$day.tar" ]; then
                if write_backup "hutao-daily-$day.tar"; then
                    prune || echo "Could not prune old backups" >&2
                else
                    echo "Backup failed for slot $day. Retrying in $retry_seconds seconds." >&2
                fi
            fi
            sleep "$retry_seconds"
        done
        ;;
    *)
        echo "Usage: $0 {schedule|now|health}" >&2
        exit 2
        ;;
esac
