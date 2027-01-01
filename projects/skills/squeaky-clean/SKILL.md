---
name: squeaky-clean
description: End-of-session cleanup automation. Trigger when the user says "squeaky", "squeaky clean", "let's get squeaky", or any other end-of-session shutdown signal. Runs the full checklist — TODO update, typechecks, git verification, temp cleanup, commit, push, orphan dev-process cleanup, and a handoff message to the successor session when Briggsy named one or handoff mode found one (the next-numbered session).
user-invocable: true
---

End-of-session cleanup. Every step runs in order — don't skip, don't reorder. If a step fails, stop and fix it within that step's rules. A step that can't be fixed (a push refused in step 7, a denied delete) is reported, and the checklist goes on: steps 8b, 9 and 10 always run. A question to Briggsy holds every step after it, step 10 included, until he answers. Never declare "clean" until every step is verified.

Other Claude sessions share this working tree and its git index. One rule runs through every step: **this session touches only what this session made.** That is every file changed by this session's Edit, Write, NotebookEdit and `git add` / `git mv` / `git rm` calls, by the subagents and Workflows it launched, and by shell commands it ran for its work (a formatter, a generator: name those in the report as "written by <command>"). After a compaction, or for a helper agent's edits, don't trust memory: grep the path in this session's transcript, `~/.claude/projects/<project-folder>/<session-id>.jsonl`, and the files under its `<session-id>/subagents/` folder. A path you still can't place isn't yours: list it as "possibly mine" and ask. Everything else dirty in the tree belongs to someone else; list it, leave it.

## The Checklist

### 0. Wait for Your Own Background Work, Then See Who Else Is Here

If this session launched a background Workflow or agent that hasn't sent its completion notice, it may still be writing files. Name it, end the turn, and start again at step 0 when its notice arrives. Never stop one unasked: a stop mid-edit leaves its edits half-applied. (Background shells are step 8b's.)

Then run `ListAgents` (load it with ToolSearch if it is deferred). Note every other session that is local (any kind except `Remote Control` and `cloud`, which run on another machine or in the cloud) and not `offline`: those are live on this machine, busy or idle. Steps 1 to 3 use this list; steps 4, 8a and 10 run `ListAgents` again right before they act, since this one can be minutes or hours old by then.

### 1. Update TODO.md

If TODO.md exists in the project root, update it to reflect reality:
- Current state (build and gate status by exit code, bundle sizes; a test or open count only where the project gives it no single gated home — a TODO that says its counts live elsewhere, e.g. under a doc-stats gate, gets the gate's NAME, never its numbers — run the actual commands, don't copy from memory)
- Next steps in priority order
- Landmines that bite the NEXT step, in the close block. Every other landmine goes to the project's standing landmines home (The Back Nine: `docs/landmines.md`), filed under the area it bites, never under the session that found it. A landmine whose cause is fixed is deleted, not moved. One that teaches a general lesson goes on the distill list too.
- **Check at start:** one line naming what this close could not settle, each with the command that checks it: a CI run still going (by run id), a date coming due, a self-updating tool or outside source the next step leans on (the CE plugin, the CLI, a website). Write "none" when nothing is open. The next session runs these instead of re-checking the whole TODO (`~/.claude/CLAUDE.md`, Session Protocol).
- **The flow, for a sizable job** ([playbook/principles.md](../../../playbook/principles.md), "Sizable work runs the whole flow"): the TODO's START HERE line names the job's next step by name, then the steps still owed after it, in order. Rewrite the line whole at every close: the next step and what is owed after it, nothing else. Never add to the old line or chain what earlier sessions did ("rewritten by b9-7 — …"): that is history, and git log has it. If the TODO has no START HERE line, add one at the top. Name `/brief` and `/distill` by name (they are ours); name the plan, build and review steps by what they are and the bar they must meet, never by a plugin's tool: `/brief <topic>`; the plan, short, its facts checked in the real code and rules, then read cold by somebody who didn't write it (the plan read); a build unit, opened with `/brief <that unit's topic>` and seen working; the code review, over whole files, with an adversary and every finding verified; `/distill`. A step this session skipped or cut short goes first. A lesson this session paid for goes on the TODO's ONE distill list (The Back Nine: its `## Distill candidates` section): add to that list, never open a block of your own, and drop any entry a `/distill` has written. Past 10 entries, name `/distill` among START HERE's owed steps. This line is what keeps the flow running: every step a START HERE line named has run, and steps left to a standing rule faded.

Rules:
- TODO is for actionable items ONLY. No session history, no "What We Did" logs. Git log has the history.
- PRUNE before you write the new close block: cut every earlier session block whose NEXT list the new one supersedes — AFTER moving its still-live items (an OWED, an unfinished fix, a "read run X first", a ⚑ negative) to the ranked list or the project's register, its live landmines to the landmines home by area, and its distill candidates onto the one distill list. A dead landmine is deleted, not moved. Keep only the newest close block.
- Finished work leaves the live item. When a phase, unit or walk finishes, cut its record from the item: git and the docs it touched hold it. Keep a pointer only when a step still owed uses it.
- If the project gates its TODO's shape (The Back Nine: `pnpm verify:doc-stats`, its TODO arm), run that gate before you commit. Read a red by its line. A STALE count while another session's new or changed `*.test.ts` sits uncommitted in the tree, or a SHAPE line from a TODO.md you left for its owner, belongs to that session: name it in the report, never edit around it, and never commit a count that includes another session's uncommitted tests. A red from your own paths you fix before you commit.
- Unfinished fixes must be prescriptions, not diagnoses. Write the exact file, line, and change needed.
- Run real commands to get real numbers. Never copy stats from another doc.
- If another live session has uncommitted edits in TODO.md (`git diff HEAD -- TODO.md` shows lines you didn't write, staged or not), don't edit it: put your close block in the final report and say TODO.md was left for its owner.

If TODO.md doesn't exist, skip this step.

### 2. Run Typechecks

Detect the project's typecheck command:

1. Check `package.json` for a `typecheck` script → run `pnpm typecheck` (or npm/yarn equivalent)
2. If no typecheck script, check for `tsconfig.json` → run `tsc --noEmit`
3. If no TypeScript, check for `pyproject.toml` or `setup.py` → run `mypy .` or `pyright`
4. If none of the above, skip with a note: "No typecheck configured."

Typechecks must pass in this session's code. Fix a failure in a file this session changed. A failure in a file another live session is changing is that session's to fix: name the file and the error in the final report and go on. So is a failure in a file nobody changed while another session is live: its change elsewhere may be the cause, and a fix here would ship code that compiles only against its unfinished work.

### 3. Verify Git Status

Run `git status --short -uall` (`-uall` lists each new file, not just its new folder) and sort every dirty path into two lists:
- **Mine:** the paths the rule at the top makes this session's. Look for surprises: a path you can't place isn't yours.
- **Theirs:** everything else. A peer's, a scheduled task's, anything you can't place. Never commit, stage, unstage, revert, stash or delete these, and don't ask about them; list them in the report.

Then read `git diff HEAD -- <each path in Mine>`. A hunk you didn't write means a peer's unfinished work shares that file: take the file out of **Mine**, name it, and ask Briggsy.

Flag anything in **Mine** that must not be committed (.env, credentials, large binaries, temp or generated files). If something looks wrong, ask before going on.

### 4. Clean Temp Files

- **`temp/`:** delete the files this session created. A file it only read (a screenshot Briggsy dropped for it) goes too, unless `ListAgents`, run right before, shows another live session in this project folder: that session may be reading it. Delete each by exact path (`rm -- <path>` in Bash; `Remove-Item -LiteralPath <path>` in PowerShell, which otherwise reads `[ ]` as a wildcard), never a glob, a folder, a link or a `*.lock`. Leave the rest. Never ask about `temp/`.
- **Never delete a lock or another session's marker:** `.git/index.lock`, or any marker this session didn't create. If `.git/index.lock` exists, report its path and age: a peer's commit may be holding it.
- **`.playwright-mcp/` folders, generated HTML reports and system-temp files:** delete what this session created only when `ListAgents`, run right before, shows no other live local session; otherwise list them and leave them (a `.playwright-mcp/` folder belongs to every session in that folder). This session's own scratchpad folder is always yours to clean.
- **A path built from variables in Bash:** write each variable as `${S:?}`, as in `S="<scratchpad>"; for f in a.log b.mjs; do rm -- "${S:?}/${f:?}"; done`. Never `rm -- "$S/$f"`: Claude Code's built-in check reads it as a possible `rm /` if both are empty. `Bash(*)` doesn't get past that check. It stops the session for Briggsy's click, and if he's away it blocks the command about a minute and a half later, leaving the files behind. From 09-28 to 11-05 it fired 20 times, 16 of them cleaning temp files, and blocked 13.

### 5. Check for Doc Drift

Quick scan (not a full audit):
- Were any markdown docs in **Mine**?
- If yes, do a 30-second sanity check: does the change in one doc create a contradiction or stale reference in another?
- If drift is likely, report: "Doc drift likely in <paths>. /doc-audit is yours to start; Claude can't invoke it."

This is a nudge, not a gate. Don't block the cleanup for a full doc audit.

### 6. Commit

**If Mine is empty, skip this step and say "Nothing of mine to commit."** Never run `git commit` with an empty path list: with nothing after `--`, git commits every session's staged files.

Commit only **Mine**, by name, so a peer's staged files stay out. If another session is live, read `git diff HEAD -- <each path in Mine>` once more first: a hunk that appeared since step 3 and isn't yours means stop and ask.

```bash
git add -- <each new file of mine, by file name, never a folder>
git commit -m "<message>" -- <every path in Mine>
```

Follow the repo's commit conventions (check recent git log for style). Never `git commit -a`, `git add .`, `git add -A`, a plain `git commit`, or a `git stash` / `git reset` / `git checkout .` / `git restore .` without paths: each of those acts on every session's files.

Do NOT commit:
- `.env` files or credentials
- Large binary files
- Temp/generated files that should be gitignored

Then read `git show --stat <the sha your commit printed>` (not `HEAD`: a peer may have committed since). It must list only **Mine**. If it lists anything else, stop: don't push, don't revert anything, and report the sha and the paths under "Waiting on Briggsy".

### 7. Push

Fetch first. Never pull or merge into a tree other sessions share.

```bash
git fetch
git rev-list --left-right --count '@{u}...HEAD'
git log --oneline '@{u}..HEAD'
```

The count is `<behind> <ahead>`. The log lists every commit the push will send: name in the report any this session didn't make (a peer's). They're on the shared branch already, so the push still goes ahead.
- **Behind > 0: don't push.** Report "N behind origin; committed locally as <sha>, not pushed."
- Ahead 0: nothing to push; say so.
- Otherwise `git push` — never `--force`, `--force-with-lease`, `-f` or a `+` refspec. Verify the push succeeded.

#### 7b. Back up our setup (`~/.claude`)

`~/.claude` is its own git repo (an allowlist `.gitignore`: rules, manifesto, memory, settings, hooks, our skills) with a PRIVATE remote, `mbriggsy/claude-config`, added 2026-11-16 because the laptop kept dying and 33 memory changes had piled up uncommitted with no off-machine copy. Every squeaky backs it up:

```bash
git -C ~/.claude add -A
git -C ~/.claude diff --cached --quiet || git -C ~/.claude commit -m "memory/config: <one line on what changed this session>"
git -C ~/.claude fetch && git -C ~/.claude rev-list --left-right --count '@{u}...HEAD'
git -C ~/.claude push
```

Then back up the secrets, which no repo may hold (Briggsy's call 2026-11-24: OneDrive, folder `keys-for-claude`):

```bash
bash ~/.claude/skills/squeaky-clean/backup-secrets.sh
```

Then send the session record folders to their vault (the working papers under `~/.claude/projects/<project>/`: reader notes, refutes, council records, measurements, walk screenshots). No repo holds them: one week of them is bigger than the whole project repo, and they are private.

```bash
python ~/.claude/skills/squeaky-clean/records.py backup
```

It packs each record folder that is new or changed into one file and uploads it to the PRIVATE repo `mbriggsy/claude-records`, as a release file in that month's release, checked against GitHub's own SHA-256 (Briggsy, 2026-12-13: close only, nothing during a session, and a new laptop downloads nothing until a session asks). A normal close sends one or two folders in seconds; after a walk-heavy session it can take a few minutes, so start it with `run_in_background` and read its result before step 9. Its last line goes in the close report. Exit 1 means a folder is not in the vault: every failure is a line starting `RECORDS FAILED`, and each one goes in the close report word for word. A `CONFLICT` line means the vault holds a copy of that folder this laptop never sent and the folder here has changed; it leaves both alone, and `records.py backup --keep-mine <folder>` adds this laptop's copy beside the other once you have checked the one here is the one to keep. A folder that is missing on this laptop comes back with `python ~/.claude/skills/squeaky-clean/records.py fetch <folder>` (`list` shows what the vault holds). Skip it in a cloud session, like the secrets backup.

**In a cloud session** (`CLAUDE_CODE_REMOTE=true`), `~/.claude` is the cloud's own folder, not this repo. `ai-learning-journey/tools/cloud/restore-claude-home.sh` linked our layers into it from the session's claude-config checkout (normally `/home/user/claude-config`), so a memory edit lands in that checkout. Run the four commands above with `git -C <that checkout>` in place of `git -C ~/.claude`. If there is no checkout, or the push is refused (a session that attached it read-only), name every memory file this session changed in the close report and in step 10's handoff: the container is reclaimed, and an unpushed memory edit goes with it. Skip the secrets backup there: no cloud session holds a secret, and OneDrive isn't on it.

It copies every git-ignored `.env*` file, plus everything under `.secrets/` and `utils/`, from both repos, and `~/.claude.json`, into `~/OneDrive/keys-for-claude/` at the same paths; OneDrive syncs it to the cloud. A new project's `.env` is picked up on its own. It never deletes from the backup. Exit 1 (a copy failed or a repo is missing) or exit 2 (OneDrive isn't running, so nothing reaches the cloud) goes in the close report: never skip it silently. Google Drive for desktop is gone (uninstalled 11-23: it fought OneDrive), and the Chrome extension refuses to upload secret files, so neither is a fallback. Same push rules as step 7: behind > 0 means don't push, report it; never force. Before committing, `git -C ~/.claude diff --cached --name-only` must show no `.credentials.json`, `.jsonl`, `.env` or cache path; if one shows, the allowlist broke: unstage it, fix `.gitignore`, report it.

### 8. Cleanup Orphan Dev Processes

Long-running dev servers (vite, wrangler/workerd, webpack, etc.) often
survive past their parent terminal — a single stale process can hold a
port for days, blocking the next session's dev boot. Catch it now while
you're already cleaning up.

#### 8a. Kill OS-level dev server processes

**Run `ListAgents` again now, and run 8a only when it shows no other live
local session.** These kills reach the whole machine: a project's
`dev:cleanup` can kill every `workerd.exe`, and an idle session may keep its
own dev server running. Otherwise skip 8a and say so: "Skipped dev-process
cleanup: <name> is live."

When 8a runs, detection (in order):
1. Check `package.json` for a `dev:cleanup` script. Try the **force
   variant first**: run `pnpm dev:cleanup --force-ports` (or npm/yarn
   equivalent). Projects that don't support the flag fall through to
   their default behavior. Either outcome is fine.
2. If no `dev:cleanup` script and the project uses Cloudflare Workers
   (look for `wrangler.toml` / `wrangler.jsonc`), run the workerd kill
   yourself — Briggsy never runs commands: `taskkill /F /IM workerd.exe`
   from PowerShell, `taskkill //F //IM workerd.exe` from Git Bash (MSYS
   rewrites a bare `/F` into a path). Then offer to add a `dev:cleanup`
   script for next time.
3. Otherwise skip silently. Most projects don't need this.

If a project's `dev:cleanup` script reports active port binders
WITHOUT killing them despite the `--force-ports` flag, surface the
report verbatim — the project author made that call deliberately.

#### 8b. Stop background bash shells you launched

This half **always runs**, even when 8a was skipped: these shells are
this session's own. A Bash call with `run_in_background: true` stays
registered in the harness until its command exits or you `TaskStop` it,
even after 8a killed the server binary underneath it.

1. **List every `run_in_background: true` Bash call this session made.**
   Common offenders: `pnpm dev`, `until <check>; do sleep N; done`
   poll-loops, `tail -f`, long test runs switched to background.
2. **Skip the ones whose `<status>completed</status>` notice arrived.**
3. **TaskStop the rest.** It is safe on a task that already ended.
4. **A server's shell is not the server.** On Windows, TaskStop on a
   background `pnpm dev` ends the shell and can leave the vite under it
   running, its parent gone, holding the port: b9-52's 5199 did on
   2026-12-09, and two older orphans sat beside it, one two days old.
   For each server this session started, check its port
   (`Get-NetTCPConnection -State Listen -LocalPort <port>`) and end the
   listening pid if it is still there. It is this session's own, so this
   half runs even when 8a was skipped.
5. **Never stop port 9009 or port 9010, in 8a or 8b.** 9009 is Briggsy's
   own Back Nine (`http://localhost:9009/`), started by Windows at sign-in,
   where his real plan is typed. Stopping a server he had open cost him
   everything on 2026-12-19. 9010 is The Tower (`tools/the-tower`), his
   live picture of the open sessions, also started at sign-in (2026-12-21):
   no session owns it, so no session's close stops it.

Better: when a test framework can spawn and kill the server itself
(Playwright's `webServer`, Vitest's `globalSetup`), use that instead of
a background dev server.

### 9. Final Verification

```bash
git status --short -uall
git rev-list --left-right --count '@{u}...HEAD'
```

Confirm:
- No path in **Mine** is dirty, except ones you left out on purpose (name each one and why).
- The branch is not behind its upstream, and nothing is left unpushed, unless step 7 stopped, which you report as such.

Only after this step, report: "Squeaky clean." with a brief summary: the commit's sha and files, then what was left for others (the **Theirs** paths and the other live sessions). Never say "working tree is clean" while a **Theirs** path is dirty; say "my paths are clean; N paths left for their owners."

### 10. Hand Off to the Successor

Run this step only when this session has a successor, the session that picks up when this one closes: one Briggsy named this session ("b9-2 is watching", "hand off to our setup 7"), or the one handoff mode found (the window skill's "Handoff mode": the live, idle session named with this session's number plus one, `playbook-7` after `playbook-6`, with no higher-numbered lane of the same name live beside it). It is the last thing squeaky does, after a stop too: a close that stopped is what the successor most needs to hear. A question still waiting on Briggsy holds this step until he answers; then finish the steps that waited, run step 9 again, and come back here. In a cloud session the successor is created at handoff instead (the cloud branch below). With none of these, end with "No handoff: no successor was named this session, and handoff mode found none."

1. Run `ListAgents` again. The successor is the one live local session (step 0's kind) whose name is exactly the name Briggsy gave (or handoff mode's successor name), ignoring case. A nickname finds nothing, by design: a near-miss can wake the wrong session.
   - None: end with "No handoff: no live session on this machine is named <name>." If some names contain his, add "<each name> only contains it."
   - More than one live match: end with "No handoff: <name> matches <each name [ref]>."
2. Load `SendMessage` with ToolSearch first if it is deferred (loading it is not a send). Send one `SendMessage` to the row's name exactly as ListAgents printed it. When any other row's name matches it, ignoring case (offline, Remote Control or cloud rows included), address it as `<name> [ref]`, copying the `[ref]` from its row: a bare name is refused when names clash. The first line carries the outcome: `Handoff: squeaky clean, your turn.`, or `Handoff: not clean, <what step 9's report led with>; your turn.` Then one line each:
   - Committed: the sha and its file count, pushed or not and why.
   - Start here: the path and line where this close wrote the next work (TODO.md's start-here line, a memory file), or "none written". If TODO.md was left for its owner, put the close block in the message itself.
   - Checks: each build, gate and typecheck command with its exit code; or "none run".
   - Left in the tree: the **Theirs** paths by count, the other live sessions by name, and 8a's skip line if it skipped.
   - Waiting on Briggsy: each stop or question only he can clear.
3. The message reports; it never asks the successor to do what this session couldn't or wasn't allowed to. Name files by path: an `@` attaches nothing on the other side.
4. On a successful send, end with "Handed off to <name>." (it reached the inbox, not that it was read). If the send errors, don't retry; end with "No handoff: the send to <name> failed: <error>." After the send, this session edits and commits nothing: the successor is already working in the same files.

If a `[Cross-session delivery notice]` says the successor held or refused the message, tell Briggsy, and don't send it again. A successor in a different permission mode holds the message for its user's approval, which overnight nobody gives. ListAgents doesn't show modes, so this session can't check: if Briggsy set up the successor himself in another mode, that's the risk to name in the report.

#### 10, the cloud branch

Runs in place of 1 to 4 when this is a cloud session (`CLAUDE_CODE_REMOTE=true`) and the cloud chain is on: Briggsy turned it on in this session, or this session's first message is a cloud handoff (it says `Cloud chain: on`). Nothing waits idle in the cloud (`spin` opens laptop tabs, and `ListAgents` counts only local rows), so this step creates the successor with the handoff as its first message. A cloud session whose chain is off ends with the no-successor line above.

1. **The name:** `<prefix>-cloud-N` (Briggsy, 2026-12-06: "include the cloud prefix"), numbered on from the laptop chain so the history reads in one sequence: this session's title with its trailing number plus one (`b9-cloud-17` after `b9-cloud-16`, which followed the laptop's b9-15). A title with no trailing number: ask Briggsy for this session's number, or rename it `<prefix>-cloud-N`, one past the newest number in the TODO's close (`set_session_title`; The Back Nine's prefix is `b9`).
2. **Create it, once,** with `create_session` (claude-code-remote; load it with ToolSearch if it is deferred):
   - `source_url`: `https://github.com/mbriggsy/ai-learning-journey`, and `environment_id`: this session's (`get_session` names it), so its setup script restores our `~/.claude` (`tools/cloud/restore-claude-home.sh`).
   - `effort`: `'xhigh'`, always (Briggsy, 2026-12-06: a chained session runs at xhigh, set explicitly; the cloud's launch default was medium). Model and permission mode inherit this session's, so both sessions run in one mode and nothing waits on a prompt.
   - `title`: the name from 1.
   - `prompt`: the report step 2 describes (the outcome line, Committed, Start here, Checks, Left in the tree, Waiting on Briggsy, plus any unpushed memory file from 7b), then these three lines with the names filled in:
     - `Cloud chain: on. You are <name>; your successor is <name with its number plus one>.`
     - `First, before START HERE: if ~/.claude/CLAUDE.md is missing, attach mbriggsy/claude-config with add_repo (push, so step 7b can back up memory), clone it to /home/user/claude-config, register_repo_root it, run bash /home/user/ai-learning-journey/tools/cloud/restore-claude-home.sh /home/user, and read /home/user/claude-config/projects/C--Users-brigg-ai-learning-journey/memory/MEMORY.md. Check with get_session that your effort is xhigh; if it is not, say so in your first reply.`
     - `Then verify this handoff (git log, TODO.md's START HERE, the Checks line) and start START HERE's item: a squeaky handoff is the go. Run /window as you work; wrap with /squeaky at its 60% line, at the next clean milestone.`
3. On success end with "Handed off to <name> (created, <its session id>)." On an error, don't retry; end with "No handoff: creating <name> failed: <error>." After it, this session edits and commits nothing: the successor is already working from main.

## What "Clean" Means

Clean means VERIFIED, not BELIEVED. Every claim must be backed by a command you actually ran this checklist:
- "Tests pass" → you ran the tests
- "Typecheck clean" → you ran the typecheck and it passed; a failure in another session's file is reported file by file, never as clean
- "No unexpected files" → you read the git status output and sorted every path into **Mine** or **Theirs**
- "Committed" → `git show --stat <your commit's sha>` lists only **Mine**
- "Pushed" → `git fetch` showed the branch not behind, and you saw the push output
- "Dev processes cleaned" → step 8a ran (or was skipped for a live session you named) AND step 8b TaskStop'd every still-alive background shell from this session (or confirmed none were launched). One without the other is a false-clean — see the 2026-05-06 session where `dev:cleanup` killed `workerd` + `vite` correctly but two background bash shells stayed alive in the harness, surfaced only because the user noticed his shell count.
- "Handed off" → `SendMessage` succeeded for the one live session it matched; that proves delivery, never that it was read.

If you can't verify it, don't claim it.
