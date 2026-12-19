#!/bin/sh
set -eu

# Run in a disposable PostgreSQL client container with empty, private tmpfs
# mounts at /backups and /data/photos. Use a password-authenticated test DB.
export TZ=CST-8 BACKUP_RETRY_SECONDS=1 BACKUP_RETENTION_DAYS=2
test "$PGDATABASE" = backup_test
test "${HUTAO_PHOTO_DIR:-/data/photos}" = /data/photos
test -d /backups && test -d /data/photos || exit 1
test -z "$(ls -A /backups)"
test -z "$(ls -A /data/photos)"
psql -X -v ON_ERROR_STOP=1 -c 'CREATE TABLE restore_sample (name text);' \
    -c 'CREATE TABLE photos (id integer PRIMARY KEY, user_id integer, deleted boolean);' \
    -c 'INSERT INTO photos VALUES (1, 7, false), (2, 8, false), (3, 8, true), (4, 7, false);' \
    -c "INSERT INTO restore_sample VALUES ('backup-fixture');"
mkdir /data/photos/7 /data/photos/8
printf 'player-seven' >/data/photos/7/1.webp
printf 'player-eight' >/data/photos/8/2.webp
printf 'deleted' >/data/photos/8/3.webp
printf 'orphan' >/data/photos/8/1.webp

touch -d '@946684800' /backups/hutao-daily-2000-01-01.dump \
    /backups/hutao-manual-2000-01-01T040000-aBcDeF01.dump \
    /backups/hutao-daily-2000-01-01.tar \
    /backups/hutao-manual-2000-01-01T040000-aBcDeF01.tar \
    /backups/other.dump /backups/hutao-manual-keep.dump
if PGPASSWORD=invalid sh /scripts/backup.sh now; then
    echo "Backup unexpectedly succeeded with invalid credentials" >&2
    exit 1
fi
test -z "$(find /backups -maxdepth 1 -name '.hutao-*')"

ln -s /data/photos/8/2.webp /data/photos/7/4.webp
if sh /scripts/backup.sh now; then
    echo "Backup followed a cross-player symlink" >&2
    exit 1
fi
rm /data/photos/7/4.webp
test -z "$(find /backups -maxdepth 1 -name '.hutao-*')"

sh /scripts/backup.sh now
set -- /backups/hutao-manual-????-??-??T??????-????????.tar
test "$#" -eq 1
archive=$1
test "$(stat -c %a "$archive")" = 600
test "$(stat -c %a /backups)" = 700
test -f /backups/other.dump
test -f /backups/hutao-manual-keep.dump
test ! -e /backups/hutao-daily-2000-01-01.dump
test ! -e /backups/hutao-manual-2000-01-01T040000-aBcDeF01.dump
test ! -e /backups/hutao-daily-2000-01-01.tar
test ! -e /backups/hutao-manual-2000-01-01T040000-aBcDeF01.tar
sh /scripts/restore-check.sh "$archive"
mkdir /tmp/test-bundle
cd /tmp/test-bundle
tar -xf "$archive"
test "$(cat photos/7/1.webp)" = player-seven
test "$(cat photos/8/2.webp)" = player-eight
test ! -e photos/8/3.webp
test ! -e photos/8/1.webp
sh /scripts/restore-check.sh database.dump
pg_restore --data-only --file=/tmp/backup-test-data.sql database.dump
grep -qx backup-fixture /tmp/backup-test-data.sql
printf 'damaged' >photos/7/1.webp
tar -cf /tmp/damaged.tar database.dump photos SHA256SUMS
if sh /scripts/restore-check.sh /tmp/damaged.tar; then
    echo "Restore accepted a corrupted image" >&2
    exit 1
fi
mv photos/7/1.webp photos/8/1.webp
sha256sum database.dump photos/8/*.webp >SHA256SUMS
tar -cf /tmp/misplaced.tar database.dump photos SHA256SUMS
if sh /scripts/restore-check.sh /tmp/misplaced.tar; then
    echo "Restore accepted a photo under the wrong player" >&2
    exit 1
fi
test "$(cat /data/photos/7/1.webp)" = player-seven
test "$(psql -XAt -c "SELECT count(*) FROM pg_database WHERE datname LIKE 'hutao_restore_%'")" = 0
test "$(psql -XAt -c 'SELECT name FROM restore_sample')" = backup-fixture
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
    sh /scripts/restore-check.sh "$1"
}
wait_for_archive /backups/hutao-daily-2030-01-01.tar
test -f "$BACKUP_TEST_FAILURE"
test ! -e /backups/hutao-daily-2030-01-02.tar
psql -X -v ON_ERROR_STOP=1 -c "INSERT INTO restore_sample VALUES ('new-day');"
printf 'new-day-photo' >/data/photos/7/4.webp
printf '%s\n' 1893528000 >"$test_bin/next"
mv "$test_bin/next" "$BACKUP_TEST_CLOCK"
wait_for_archive /backups/hutao-daily-2030-01-02.tar
tar -xf /backups/hutao-daily-2030-01-02.tar
test "$(cat photos/7/4.webp)" = new-day-photo
pg_restore --data-only --file=/tmp/next-day.sql database.dump
grep -qx new-day /tmp/next-day.sql
echo 'Backup and 04:00 Beijing rollover checks passed.'
