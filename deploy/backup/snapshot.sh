#!/bin/sh
set -eu
umask 077

# Invoked by backup.sh while its psql session owns the photos table lock.
cd "${snapshot:?Missing staging directory}"
root=${HUTAO_PHOTO_DIR:?Missing album path}
test -d "$root" && test -r "$root" && test -x "$root" || exit 1
pg_dump --no-password --format=custom --file=database.dump
psql --no-password -XAt -v ON_ERROR_STOP=1 -F / \
    -c 'SELECT user_id, id FROM photos WHERE NOT deleted' >cards
mkdir photos
while IFS=/ read -r player id; do
    path=$player/$id.webp
    test ! -L "$root/$player"
    test ! -L "$root/$path"
    # Older clients may still have a browser-only image. Ignore files
    # without a live matching card, including failed uploads and deletions.
    if [ -e "$root/$path" ]; then
        test -f "$root/$path" && test -s "$root/$path" || exit 1
        mkdir -p "photos/$player"
        cp "$root/$path" "photos/$path"
    fi
done <cards
touch complete
