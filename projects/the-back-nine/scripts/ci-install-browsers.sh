#!/usr/bin/env bash
# Install Playwright's browsers and their system packages, trying up to four times, and keep the
# downloaded package files between runs.
#
# Why four tries: `playwright install --with-deps` runs apt, and on GitHub's runners apt sometimes finds
# none of the browser's packages for a few minutes ("E: Unable to locate package fonts-unifont" and the rest,
# exit 100), then works. Seen on three jobs across two runs on 2026-12-09 and on the second fit third of run
# 48508313720 on 2026-12-10, each time while a sibling job installed fine in the same minutes; a rerun went
# green every time. A failed try ends in seconds. Three tries 30 seconds apart were not enough: run
# 48563554060's chart-text job failed all three inside 65 seconds (2026-12-10, 14:05 UTC). So the waits now
# grow, 30 seconds, then 2 minutes, then 5: a flake has about seven and a half minutes to clear, and a job
# that fails all four has spent that long, well inside every job's limit.
#
# Why the kept package files: a SLOW install is apt's package mirror, never the browser download. Run
# 48377155709's step took 28 minutes, 27 min 44 s of it apt fetching 177 MB from azure.archive.ubuntu.com at
# 106 kB/s; the browsers took about 12 seconds (docs/backlog.md, the Tier 4 entry "CI's browser install
# swings from 5 to 28 minutes on healthy runs"). So the workflow restores a folder of `.deb` files
# (actions/cache, B9_APT_DEBS below), this script copies them into apt's own archive folder before the
# install, where apt checks each against the index and downloads only what is missing or newer, and copies
# apt's folder back out after. Every part of it is best effort: a miss, or a copy that fails, leaves the
# plain install.
#
# Usage, from the project directory: bash scripts/ci-install-browsers.sh chromium [webkit]
set -u
B9_APT_DEBS="${B9_APT_DEBS:-$HOME/.cache/b9-apt-debs}"
APT_ARCHIVES=/var/cache/apt/archives

if [ -d "$APT_ARCHIVES" ] && command -v sudo > /dev/null; then
  # apt-get keeps what it downloads unless an image's own setting clears it: say so outright.
  echo 'APT::Keep-Downloaded-Packages "true";' | sudo tee /etc/apt/apt.conf.d/99-b9-keep-debs > /dev/null || true
  if compgen -G "$B9_APT_DEBS/*.deb" > /dev/null; then
    if sudo cp -n "$B9_APT_DEBS"/*.deb "$APT_ARCHIVES"/; then
      echo "apt package files: $(find "$B9_APT_DEBS" -maxdepth 1 -name '*.deb' | wc -l) restored from the last run"
    else
      echo "::warning::could not copy the kept apt package files in; installing without them"
    fi
  else
    echo "apt package files: none kept yet (a first run, or a new cache key)"
  fi
fi

WAITS=(30 120 300)
for attempt in 1 2 3 4; do
  if pnpm exec playwright install --with-deps "$@"; then
    if [ -d "$APT_ARCHIVES" ]; then
      mkdir -p "$B9_APT_DEBS"
      if compgen -G "$APT_ARCHIVES/*.deb" > /dev/null; then
        cp -u "$APT_ARCHIVES"/*.deb "$B9_APT_DEBS"/ 2> /dev/null || echo "::warning::could not keep the apt package files for the next run"
      fi
      echo "apt package files: $(find "$B9_APT_DEBS" -maxdepth 1 -name '*.deb' | wc -l) kept for the next run ($(du -sh "$B9_APT_DEBS" | cut -f1))"
    fi
    exit 0
  fi
  if [ "$attempt" -lt 4 ]; then
    wait="${WAITS[$((attempt - 1))]}"
    echo "::warning::playwright install failed (try $attempt of 4); trying again in $wait seconds"
    sleep "$wait"
  fi
done
echo "::error::playwright install failed four times"
exit 1
