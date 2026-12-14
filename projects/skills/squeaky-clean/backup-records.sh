#!/usr/bin/env bash
# Squeaky step 7b: copy every session record folder into OneDrive\claude-records, which
# OneDrive syncs to the cloud. Record folders are the working papers sessions keep under
# ~/.claude/projects/<project>/ (reader notes, refutes, council records, measurements). They
# are in NO repo, and two laptop losses took some with them (2026-11-19, 2026-12-04).
#
# A STOPGAP, Briggsy's call 2026-12-13: "copy them to onedrive now - as long as we remember
# to clean them up when we get to sound solution." His OneDrive is the free 5 GB plan and the
# records grew about 930 MB in their first six days, so this cannot be their permanent home.
# When the standing answer is built, delete this script, its line in SKILL.md and
# OneDrive\claude-records in the same piece of work.
#
# A record folder is every folder directly under a project's folder except `memory` (that
# one is in the claude-config repo) and the session folders Claude Code names with a UUID
# (transcripts: huge, and left out of every backup on purpose).
#
# Never deletes anything from the backup.
# Exit 0: copied, OneDrive running, under the size line.
# Exit 1: a copy failed.  Exit 2: OneDrive isn't running, so nothing reaches the cloud yet.
# Exit 3: copied, but the backup is past the size line: tell Briggsy the standing answer is due.
# Exits 1, 2 and 3 go in the close report; never skip them silently.
set -uo pipefail

SRC="$HOME/.claude/projects"
DEST="$HOME/OneDrive/claude-records"
LIMIT_MB=2000   # of a 5,000 MB plan that also holds the keys folder and his own files
[ -d "$HOME/OneDrive" ] || { echo "RECORDS BACKUP FAILED: no OneDrive folder at $HOME/OneDrive"; exit 1; }
[ -d "$SRC" ] || { echo "Records backup: no $SRC, nothing to copy"; exit 0; }

folders=0; copied=0
for dir in "$SRC"/*/*/; do
  [ -d "$dir" ] || continue
  name="$(basename "$dir")"; project="$(basename "$(dirname "$dir")")"
  [ "$name" = "memory" ] && continue
  [[ "$name" =~ ^[0-9a-f]{8}-[0-9a-f]{4}- ]] && continue
  folders=$((folders + 1))
  mkdir -p "$DEST/$project"
  # robocopy prints one line per file it copies; /XJ skips the links some record folders hold
  # into a live repo's node_modules. MSYS_NO_PATHCONV keeps Git Bash from rewriting the /flags.
  out="$(MSYS_NO_PATHCONV=1 robocopy "$(cygpath -w "${dir%/}")" "$(cygpath -w "$DEST/$project/$name")" \
          /E /XJ /XD node_modules 'frozen-*' parent dist .git /COPY:DT /R:1 /W:1 /NP /NDL /NJH /NJS)"
  rc=$?
  if [ "$rc" -ge 8 ]; then echo "RECORDS BACKUP FAILED copying $project/$name (robocopy exit $rc)"; exit 1; fi
  n=$(printf '%s\n' "$out" | grep -c '[^[:space:]]' || true)
  copied=$((copied + n))
done

size_mb=$(du -sm "$DEST" 2>/dev/null | cut -f1)
echo "Records backup: $folders folders checked, $copied files copied, ${size_mb:-0} MB now in $DEST"
if ! tasklist //FI "IMAGENAME eq OneDrive.exe" //NH 2>/dev/null | grep -qi 'OneDrive.exe'; then
  echo "RECORDS BACKUP: OneDrive isn't running, so the copy won't reach the cloud until it starts"; exit 2
fi
if [ "${size_mb:-0}" -gt "$LIMIT_MB" ]; then
  echo "RECORDS BACKUP: ${size_mb} MB is past the ${LIMIT_MB} MB line on his free 5 GB OneDrive. Tell Briggsy: the standing answer for the record folders is due (memory: reference-record-folders-outside-repo-are-not-backed-up)."
  exit 3
fi
