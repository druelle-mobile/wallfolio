#!/bin/bash
# Tests the weekly update without publishing anything, as if an old version were in use.
# Changes files of the working copy.
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "::error::$*"; exit 1; }

echo 2024.11.3 > tests/home-assistant-version
out=$(DRY_RUN=1 .github/weekly/update.sh)
echo "$out"
new=$(cat tests/home-assistant-version)
[ "$new" != 2024.11.3 ] || fail "the version was not updated"
grep -qx "Title: test: use Home Assistant $new" <<< "$out" || fail "the title is wrong"

again=$(DRY_RUN=1 .github/weekly/update.sh)
grep -q "is still the latest version" <<< "$again" || fail "a second run finds something to do"
echo "The weekly update works."
