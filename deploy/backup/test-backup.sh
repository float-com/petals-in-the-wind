#!/bin/sh
set -eu

# Run in a disposable postgres:16-alpine container with an empty /backups.
export TZ=CST-8 BACKUP_RETRY_SECONDS=1 BACKUP_RETENTION_DAYS=2
test "$PGDATABASE" = backup_test
test -z "$(ls -A /backups)"
psql -X -v ON_ERROR_STOP=1 -c 'CREATE TABLE restore_sample (name text);' \
    -c "INSERT INTO restore_sample VALUES ('backup-fixture');"

touch -d '@946684800' /backups/hutao-daily-2000-01-01.dump \
    /backups/hutao-manual-2000-01-01T040000-aBcDeF01.dump \
    /backups/other.dump /backups/hutao-manual-keep.dump
if PGPASSWORD=invalid sh /scripts/backup.sh now; then
    echo "Backup unexpectedly succeeded with invalid credentials" >&2
    exit 1
fi
test -z "$(find /backups -maxdepth 1 -name '.hutao-*')"

sh /scripts/backup.sh now
set -- /backups/hutao-manual-????-??-??T??????-????????.dump
test "$#" -eq 1
archive=$1
test "$(stat -c %a "$archive")" = 600
test "$(stat -c %a /backups)" = 700
test -f /backups/other.dump
test -f /backups/hutao-manual-keep.dump
test ! -e /backups/hutao-daily-2000-01-01.dump
test ! -e /backups/hutao-manual-2000-01-01T040000-aBcDeF01.dump
sh /scripts/restore-check.sh "$archive"
test "$(psql -XAt -c "SELECT count(*) FROM pg_database WHERE datname LIKE 'hutao_restore_%'")" = 0
test "$(psql -XAt -c 'SELECT name FROM restore_sample')" = backup-fixture
pg_restore --data-only --file=/tmp/backup-test-data.sql "$archive"
grep -qx backup-fixture /tmp/backup-test-data.sql
if sh /scripts/restore-check.sh /backups/other.dump; then
    echo "Restore unexpectedly accepted an invalid archive" >&2
    exit 1
fi

# Fail the first scheduled dump after mktemp, then delegate retries to PostgreSQL.
test_bin=$(mktemp -d)
export BACKUP_TEST_DUMP="$(command -v pg_dump)"
export BACKUP_TEST_FAILURE="$test_bin/failed"
export BACKUP_TEST_CLOCK="$test_bin/clock"
# The scheduler alone sees 2030-01-02 03:59:59 in Beijing. Keep the real
# system clock for PostgreSQL and the actual date conversion in scheduled_day.
printf '%s\n' 1893527999 >"$BACKUP_TEST_CLOCK"
cat >"$test_bin/date" <<'EOF'
#!/bin/sh
if [ "$1" = +%s ]; then
    exec cat "$BACKUP_TEST_CLOCK"
fi
exec /bin/date "$@"
EOF
cat >"$test_bin/pg_dump" <<'EOF'
#!/bin/sh
if [ ! -f "$BACKUP_TEST_FAILURE" ]; then
    touch "$BACKUP_TEST_FAILURE"
    exit 1
fi
exec "$BACKUP_TEST_DUMP" "$@"
EOF
chmod 700 "$test_bin/pg_dump" "$test_bin/date"
PATH="$test_bin:$PATH" sh /scripts/backup.sh schedule &
scheduler=$!
cleanup() {
    kill "$scheduler" 2>/dev/null || true
    wait "$scheduler" || true
    rm -f -- "$test_bin/pg_dump" "$test_bin/date" "$BACKUP_TEST_FAILURE" "$BACKUP_TEST_CLOCK"
    rmdir "$test_bin"
}
trap cleanup EXIT
wait_for_archive() {
    attempt=0
    until [ -s "$1" ]; do
        attempt=$((attempt + 1))
        test "$attempt" -lt 15
        sleep 1
    done
    PATH="$test_bin:$PATH" sh /scripts/backup.sh health
    pg_restore --list "$1" >/dev/null
}
wait_for_archive /backups/hutao-daily-2030-01-01.dump
test -f "$BACKUP_TEST_FAILURE"
test ! -e /backups/hutao-daily-2030-01-02.dump
psql -X -v ON_ERROR_STOP=1 -c "INSERT INTO restore_sample VALUES ('new-day');"
printf '%s\n' 1893528000 >"$test_bin/next"
mv "$test_bin/next" "$BACKUP_TEST_CLOCK"
wait_for_archive /backups/hutao-daily-2030-01-02.dump
pg_restore --data-only --file=/tmp/next-day.sql /backups/hutao-daily-2030-01-02.dump
grep -qx new-day /tmp/next-day.sql
echo 'Backup and 04:00 Beijing rollover checks passed.'
