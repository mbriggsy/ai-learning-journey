#!/usr/bin/env bash
# restore-claude-home.sh: put our ~/.claude layers into a CLOUD session's container (Claude Code on the web).
#
# On the laptop, ~/.claude IS the private repo mbriggsy/claude-config (its RESTORE.md). A cloud container's ~/.claude
# belongs to the cloud, so this links our layers into it from the checkouts the session cloned:
#   - always, from this public repo: the manifesto and the hooks (projects/hooks/, byte-identical copies of
#     claude-config's manifesto/ and hooks/), our skills (projects/skills/), and the settings a cloud session can use;
#   - only when the session also cloned claude-config (private): the global CLAUDE.md, the B9 project's memory and the
#     skills that live only there. Without it this says so, and the session attaches claude-config itself
#     (squeaky-clean's step 10, the cloud branch, tells a chained session how).
# Links, never copies: a memory edit lands in the claude-config checkout, where squeaky's step 7b commits it.
# Left out on purpose (Windows-only or cloud-managed): the Notification hook (powershell.exe), the status line,
# plugins, permissions and autoMode (save ONE allow rule, add_repo, so a chained session can attach claude-config:
# step 3), the secrets (no cloud session holds any) and the MCP servers that read them.
#
# The cloud environment's setup script runs it from the folder holding the checkouts, before Claude starts.
# Idempotent; never fails the session (every problem is a printed line).
# Usage: bash ai-learning-journey/tools/cloud/restore-claude-home.sh [<checkouts dir>=.]
set -u
ROOT=$(cd "${1:-.}" && pwd)
PUB="$ROOT/ai-learning-journey"
CFG="$ROOT/claude-config"
H="$HOME/.claude"
say() { echo "[restore-claude-home] $*"; }
# A link, replacing an older link; never a real file or folder already there (the cloud's own).
link() {
  if [ -e "$2" ] && [ ! -L "$2" ]; then say "SKIPPED $2: a real file is there"; return 0; fi
  ln -sfn "$1" "$2" && say "$2 -> $1"
}
# Claude Code's project folder name for a path: every character but a letter or digit becomes '-'.
slug() { printf '%s' "$1" | sed 's#[^A-Za-z0-9]#-#g'; }

# Never the laptop (Briggsy, 2026-12-06: "the laptop settings can't be impacted"). There ~/.claude IS the
# claude-config checkout and its settings are his own; this script is for a cloud container only.
if git -C "$H" rev-parse --git-dir >/dev/null 2>&1; then say "REFUSED: $H is a git checkout (the laptop's own ~/.claude); nothing touched"; exit 0; fi
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) say "REFUSED: Windows (the laptop); nothing touched"; exit 0 ;; esac
if [ ! -d "$PUB/projects/hooks" ]; then say "no ai-learning-journey checkout under $ROOT: nothing installed"; exit 0; fi
mkdir -p "$H/hooks" "$H/manifesto" "$H/skills"

# 1. The manifesto and the hooks the settings below run.
link "$PUB/projects/hooks/elite-engineer.md" "$H/manifesto/elite-engineer.md"
for f in elite-engineer-session-start.sh block-webfetch.sh check-config-liveness.mjs; do
  link "$PUB/projects/hooks/$f" "$H/hooks/$f"
done

# 2. Our skills (RESTORE.md step 5's junctions, plus doc-audit's full public folder).
link "$PUB/projects/skills/distill-and-brief/brief" "$H/skills/brief"
link "$PUB/projects/skills/distill-and-brief/distill" "$H/skills/distill"
for s in squeaky-clean ultramode-code-review window doc-audit; do link "$PUB/projects/skills/$s" "$H/skills/$s"; done

# 3. Settings, merged into the cloud's own file (it keeps whatever is already there): the sub-agent model, xhigh
#    effort on Opus with the 1M window, idle compaction off, ultracode on (the laptop's default), and the four hooks. The session's launch effort can
#    still override effortLevel, so a chained session is also created at xhigh (squeaky's step 10, the cloud branch).
python3 - "$H/settings.json" <<'PYEOF'
import json, os, sys
path = sys.argv[1]
s = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
s.setdefault("env", {}).update({"CLAUDE_CODE_SUBAGENT_MODEL": "opus", "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"})
opus = s.setdefault("modelSettings", {}).setdefault("claude-opus-5-5", {})
opus["effortLevel"] = "xhigh"
opus.setdefault("autoCompactWindow", 1000000)
s["idleCompaction"] = False
s["ultracode"] = True
# The one permission rule (Briggsy, 2026-12-07, b9-cloud-19: "yes, add the add_repo allow rule"): a chained session is
# created with ai-learning-journey alone, and the auto-mode classifier refused its add_repo for claude-config in
# b9-cloud-17, -18 and -19, so no chained session read or wrote memory. The rule lets it attach the repo itself.
allow = s.setdefault("permissions", {}).setdefault("allow", [])
if "mcp__claude-code-remote__add_repo" not in allow:
    allow.append("mcp__claude-code-remote__add_repo")
hooks = s.setdefault("hooks", {})
def add(event, entry):
    entries = hooks.setdefault(event, [])
    if entry not in entries:
        entries.append(entry)
watch = {"type": "command", "command": "node ~/.claude/skills/window/context-watch.mjs", "timeout": 10}
add("SessionStart", {"matcher": "", "hooks": [{"type": "command", "command": "bash ~/.claude/hooks/elite-engineer-session-start.sh"}]})
add("PreToolUse", {"matcher": "WebFetch", "hooks": [{"type": "command", "command": "bash ~/.claude/hooks/block-webfetch.sh", "onFailure": "block"}]})
add("PostToolBatch", {"hooks": [watch]})
add("UserPromptSubmit", {"hooks": [watch]})
with open(path, "w", encoding="utf-8") as f:
    json.dump(s, f, indent=2)
    f.write("\n")
print("[restore-claude-home] settings merged into " + path)
PYEOF

# 4. The private layers, only from a claude-config checkout.
if [ ! -f "$CFG/CLAUDE.md" ]; then
  say "NO claude-config checkout under $ROOT: the global CLAUDE.md and the memory are NOT installed"
  exit 0
fi
link "$CFG/CLAUDE.md" "$H/CLAUDE.md"
# The B9 project's memory, under every folder name a cloud session's project can take: the checkouts folder (a
# session started bare, like the first cloud session), the repo root, and the B9 project folder.
for p in "$ROOT" "$PUB" "$PUB/projects/the-back-nine"; do
  mkdir -p "$H/projects/$(slug "$p")"
  link "$CFG/projects/C--Users-brigg-ai-learning-journey/memory" "$H/projects/$(slug "$p")/memory"
done
# Skills that live only in claude-config (doc-audit's public folder above is the fuller copy; synced/ is claude.ai's).
for d in "$CFG"/skills/*/; do
  n=$(basename "$d")
  case "$n" in synced|doc-audit) continue ;; esac
  link "${d%/}" "$H/skills/$n"
done
say "done"
