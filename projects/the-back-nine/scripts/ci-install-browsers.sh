#!/usr/bin/env bash
# Install Playwright's browsers and their system packages, trying up to three times.
#
# Why: `playwright install --with-deps` runs apt, and on GitHub's runners apt sometimes finds none of the
# browser's packages for a few minutes ("E: Unable to locate package fonts-unifont" and the rest, exit 100),
# then works. Seen on three jobs across two runs on 2026-12-09 and on the second fit third of run 48508313720
# on 2026-12-10, each time while a sibling job installed fine in the same minutes; a rerun went green every
# time. A failed try ends in seconds, so three tries cost under two minutes.
#
# It does nothing for a SLOW install (5 to 28 minutes on healthy runs): docs/backlog.md, the Tier 4 entry
# "CI's browser install swings from 5 to 28 minutes on healthy runs".
#
# Usage, from the project directory: bash scripts/ci-install-browsers.sh chromium [webkit]
set -u
for attempt in 1 2 3; do
  if pnpm exec playwright install --with-deps "$@"; then
    exit 0
  fi
  if [ "$attempt" -lt 3 ]; then
    echo "::warning::playwright install failed (try $attempt of 3); trying again in 30 seconds"
    sleep 30
  fi
done
echo "::error::playwright install failed three times"
exit 1
