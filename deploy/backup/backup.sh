#!/bin/sh
set -eu

# Fixed UTC+8 is Beijing time and works without Alpine timezone data.
export TZ=CST-8
export PGCONNECT_TIMEOUT="${PGCONNECT_TIMEOUT:-10}"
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
    temporary=$(mktemp "$backups/.hutao-backup.XXXXXXXX") || exit 1
    trap 'rm -f -- "$temporary"' EXIT
    trap 'exit 1' HUP INT TERM

    pg_dump --no-password --format=custom --file="$temporary" || exit 1
    pg_restore --file=/dev/null "$temporary" || exit 1
    mv -fT -- "$temporary" "$backups/$name" || exit 1
    printf '%s Backup complete: %s\n' "$(date -Iseconds)" "$name"
)

prune() {
    # Limit removal to regular files with names this script generates.
    day='[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
    time='[0-9][0-9][0-9][0-9][0-9][0-9]'
    suffix='[A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9]'
    find "$backups" -maxdepth 1 -type f \
        \( -name "hutao-daily-$day.dump" -o -name "hutao-manual-${day}T$time-$suffix.dump" \) \
        -mtime "+$((retention_days - 1))" -exec rm -f -- {} +
}

case "${1:-schedule}" in
    health)
        day=$(scheduled_day)
        if [ "$(date +%H)" = 04 ]; then
            yesterday=$(date -d "@$(( $(date +%s) - 86400 ))" +%F)
            [ -s "$backups/hutao-daily-$day.dump" ] ||
                [ -s "$backups/hutao-daily-$yesterday.dump" ]
        else
            [ -s "$backups/hutao-daily-$day.dump" ]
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
            write_backup "hutao-manual-$(date +%FT%H%M%S)-${reservation##*.}.dump"
            prune
            exit
        fi

        while :; do
            day=$(scheduled_day)
            if [ ! -s "$backups/hutao-daily-$day.dump" ]; then
                if write_backup "hutao-daily-$day.dump"; then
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
