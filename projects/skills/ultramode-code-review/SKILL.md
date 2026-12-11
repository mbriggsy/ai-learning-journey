---
name: ultramode-code-review
description: The institutionalized ultramode (ultra/deep/holistic) code-review cadence — a whole-file, project-calibrated review that fans out specialized reviewer lenses, adversarially verifies every finding against source before acting, fixes what's real, and distills the lesson. Use PROACTIVELY at a unit/milestone/feature boundary and whenever the user asks for an "ultramode / ultra / deep / thorough / holistic / real" code review, a review "before we move on" or "before merge", or to "review the engine / this module / what we just built". Prefer this over a quick diff skim whenever correctness matters or the change spans more than a trivial edit. NOT for a one-line/trivial change (just read it) or a quick diff-only check (the built-in /code-review). This is the LOCAL institutionalized cadence (runnable any time, not only in ultramode) — distinct from `/code-review ultra` (the billed cloud pass).
argument-hint: "[blank = the current unit's work, or base:<ref> / a path / a PR#]"
---

# Ultramode Code Review

A code review that earns the name. It reads **whole files** (not just the diff), judges them against **this project's own** load-bearing contracts, fans out specialized reviewer lenses, and — the part that makes it trustworthy — **adversarially verifies every finding against the source before acting on it.** Then it fixes what's real and distills the lesson so the next review starts smarter.

Three beliefs this is built on — keep them in mind, they explain every step below:

- **Holistic beats diff-scoped.** A diff-scoped pass only sees changed lines, so it structurally cannot catch a gap in the *interaction* between new and original code, or an invariant the whole subsystem must hold. The highest-value findings live in the cross-product nobody re-audits. Read the whole unit.
- **Calibrate to the project, not a generic checklist.** Every codebase has its own invariants, its own *deliberate* choices, and its own past mistakes. A reviewer that doesn't know them produces noise (flagging a deliberate choice as debt) and misses signal (missing a violated invariant). Read the project's contracts first; hand them to every reviewer.
- **A confident finding is a hypothesis, not a verdict.** Reviewers — agent or human — are confidently wrong often enough that folding findings on faith is dangerous. Verify each one against the actual code before you touch anything. This single stage is what separates a useful review from a plausible-sounding one.

## When to use

PROACTIVELY at a unit / milestone / feature boundary, before merging or moving on, or whenever the user wants an "ultramode / ultra / deep / thorough / holistic / real" review, or to "review the engine / this module / what we just built." Prefer it over a quick diff skim whenever correctness matters or the change is more than a trivial edit.

Not for: a one-line / trivial change (just read it); a quick diff-only check (the built-in `/code-review`); writing a PR description (a different tool). This is the local multi-agent cadence — `/code-review ultra` is a separate billed cloud review.

## Arguments

`$ARGUMENTS`, all optional:
- *nothing* → review the current unit's work (the un-reviewed code since the last checkpoint — infer from recent commits / the branch).
- `base:<sha-or-ref>` → review everything from that ref through the working tree.
- *a path* (e.g. `src/engine`) → scope the holistic read to that subtree.
- *a PR number / URL* → review that PR's branch.

## The cadence

### 1 · Scope it — holistically
Determine the unit under review (the argument, or the work since the last review checkpoint). List the files, then **read the whole files** — the changed lines tell you *where* to look; the whole file tells you whether it's *right*. In a monorepo, scope to the project subtree so a cross-project diff doesn't dilute the reviewers.

### 2 · Build the contract brief — this is what makes it self-calibrating
Before reviewing, read the project's own context and distill a short **contract brief** (≈10–20 lines) you hand to *every* reviewer verbatim:
- the nearest `CLAUDE.md` (project + any subtree ones): the load-bearing invariants, the layer/purity rules, and especially the **deliberate choices** a reviewer must NOT flag (e.g. some projects deliberately favor dense intent-comments, or "wow over simplicity" in a UI layer).
- `docs/insights/` (or `docs/solutions/`): the project's hard-won past mistakes. A finding that *re-introduces* a documented mistake is high-value; a "fix" that *contradicts* one is noise.
- the unit's intent (its commit messages / plan doc).

The brief = the invariants a change must not break · the values not to flag · the landmines to check for. Without it, reviewers grade against a generic checklist and you get the noise that makes people ignore reviews. (CE's agent-shaped equivalent of this step is its `learnings-researcher.md` persona — the inline brief covers it.)

### 3 · Select the lenses
**Where the reviewer definitions live (CE ≥3.14):** compound-engineering ships NO registry agents anymore — the old spawnable `agents/review/*.md` became **persona prompt documents** inside its ce-code-review skill. NEVER pass a `compound-engineering:*` name as a Workflow `agentType` (those agents don't exist; a missing agentType crashes every lens at launch). Instead: **default workflow subagent + explicit model + the persona file mined as prompt material.** Resolve the persona directory fresh each run — `~/.claude/plugins/installed_plugins.json` → `plugins["compound-engineering@every-marketplace"][0].installPath` → `<installPath>/skills/ce-code-review/references/personas/` (the path embeds the CE version, which changes on update). If the plugin or directory is missing, every lens runs on its inline role — **personas are enrichment, not a dependency; the review never blocks on CE's presence.**

**Always-on (table stakes)** — each lens = an inline role in the review prompt + the CE persona file that enriches it:
| Lens | CE persona |
|---|---|
| correctness | `correctness-reviewer.md` |
| architecture / invariants | — (no CE persona since 3.14; inline role — the contract brief carries the invariants) |
| testing (does it prove the right *value*, or just typecheck?) | `testing-reviewer.md` |
| language idiom | — (CE removed its stack personas — `kieran-*`/`dhh-rails` are gone, and `swift-ios-reviewer.md` went in 3.37.1; inline role) |
| simplicity / YAGNI + structural quality (coupling, module boundaries, type-boundary leaks) | `maintainability-reviewer.md` (CE merged simplicity + structural quality into this one; this lens owns the full merged territory) |
| api-contract / persistence glance | `api-contract-reviewer.md` |
| **adversarial (≥1, always-on)** — *constructs* failure scenarios to make the code return a confidently-wrong result | `adversarial-reviewer.md` (CE gates this persona by diff size — OUR always-on floor is deliberate; keep it) |

**Conditional — add ONLY when the diff's nature warrants it** (never all every time; each pick needs a reason you can name and announce):
- `security-reviewer.md` — auth, crypto/KDF, user input, permissions, a public boundary.
- `reliability-reviewer.md` — error handling, retries, timeouts, background jobs, async.
- `performance-reviewer.md` — hot loops, heavy data transforms, a path about to be called K×. (`performance-oracle` no longer exists.)
- `data-migration-reviewer.md` — persistence, migrations, schema/format changes, backfills (the old `data-integrity-guardian` + `data-migrations-reviewer` pair, merged); add `deployment-verification-agent.md` for risky/destructive migrations (go/no-go + rollback). NOTE: the persona is migration-ARTIFACT-flavored; the guardian half — persisted-shape round-trip/backward-compat, write idempotency, consistency invariants — applies even with NO migration files (a localStorage/vault blob change), and there the lens's inline role must carry it.
- `frontend-races-reviewer.md` — async UI, timers, lifecycle / DOM-timing.
- `previous-comments-reviewer.md` — re-reviewing a PR that already has review threads.
- `project-standards-reviewer.md` — the unit touches conventions governed by `CLAUDE.md`/`AGENTS.md` beyond what the contract brief already carries.
- `agent-native-reviewer.md` — ONLY when the unit ships an agent-facing surface (MCP tools, agent APIs, features that must be agent-operable); deliberately skipped for ordinary product code.

Announce the team + the one-line reason for each conditional pick before fanning out.

**The adversary scales with risk (≥1 always; more only when warranted).** At least one break-the-code adversary runs on *every* review. It is a third, distinct kind of skepticism: the value lenses *check contracts*, the verify stage (step 5) only *refutes findings already raised* — the adversary alone *generates* "what wrong code passes the green suite?" findings (mutation-survival seams), which the others structurally can't. For a high-risk change — a new threshold/cliff/discontinuity, a fixed-point/solver, code touching a core invariant (CRN, reduce-to-spine, purity), a new persisted shape, or correctness-critical money/state math — escalate to a *diverse panel* of adversaries, each assigned a DISTINCT failure-mode angle (boundary/discontinuity · temporal/state-evolution · numerical/finiteness · invariant · direct-caller-contract). Diversity, not replication — N identical "break it" agents ≈ 1; N angles ≈ N. **Cut verifiers, not seats** (the 2026-12-04 audit: verifiers were 59% of whole-file-review tokens, while every layer still caught real bugs): each finding gets one verifier, and only a P0/P1 gets two or three (3 on a P0, 2 on a P1, 1 on a P2 or P3: `refuterCount` in references/workflow-template.md; a lone verifier carries all three refuter angles). A finding that touches a printed dollar figure or a rosy reading keeps at least one verifier whatever its P-level, and that verifier judges the fix. The pilot never takes P2/P3 verification over by hand: that only moves the cost into the main window. So more generators *sharpen* signal-to-noise instead of flooding it. Never run a fixed N for show — **scrutiny scales with risk, never ceremony.**

### 4 · Run the review (a read-only Workflow)
Fan the selected reviewers out in a Workflow (parallel), each given: the **contract brief**, the file list, the holistic scope (instruct them to read whole files, not just added lines), its **CE persona file path** when one exists (the reviewer Reads it first; the review's structured schema + holistic directive explicitly override the persona's own output-format and diff-scope plumbing), and a compact findings schema (`title · severity P0–P3 · file · line · confidence anchored at 0/25/50/75/100 · why · suggested_fix`) that is **structurally capped** — `maxItems` on every array, `maxLength` on every string, the one required field first — with a size-law line in every finder and verifier prompt (the-back-nine `docs/insights/084-an-oversized-structured-output-call-truncates-after-its-first-property-and-dies-the-retry-loop.md`: an oversized structured-output call truncates after its first property and dies in the retry loop; prose budgets alone lost 4 of 42 U16 agents). **A crashed FINDER lens is an abstention, not a clean bill:** when a lens's `agent()` comes back null (a terminal error, a skip, a size-law retry death), its domain was never reviewed — report it in the review's coverage line and resume or re-run it; never flatten it into "no findings". Reviewers are **read-only** (no edits; sweep any scratch files they leave). Run the reviewers AND the verifiers on **opus** — set `model: 'opus'` explicitly on every `agent()` call; **never hardcode a mid-tier (`sonnet`) for the fan-out, and never omit `model` to inherit the session model** (when the main loop runs a pricier tier like Fable 5, silent inheritance pays a higher rate AND ~30% more tokens for the same content). Run them at **`effort: 'xhigh'`**, set explicitly on every `agent()` call too: reviewers and verifiers are judging seats. On 2026-10-31 the schema-v4 review was rerun three times on its frozen pre-fix commit, two runs at `high` and one at `xhigh`. High spent about half the output tokens, but one high run missed a confirmed bug that both xhigh runs caught through 3 to 4 lenses each, and the other high run caught it through a single lens. Quality is the deliverable: on a correctness-critical review, economizing the reviewer's model is the wrong tradeoff (and a mid-tier reviewer is more likely to both miss signal and emit noise the verify stage then has to clean up). See `references/workflow-template.md` for a ready-to-adapt script.

### 5 · Adversarially verify EVERY acted-on finding against source — MANDATORY
Do not skip this; it is what makes the review worth trusting. For each finding worth acting on, go back to the **actual code** and confirm it:
- Is the bug real, or already handled elsewhere (a caller guard, a path that neutralizes it)?
- Is the "P1" actually *live*, or does some other path defang it (an overridden/dead field, unwired code, an upstream gate)?
- Is the suggested fix even correct? A confident reviewer can suggest a *directionally-wrong* fix.

Right-size the severity from what the code actually shows. Then classify what survives: **NEW** (the existing tests/reviews missed it) × **REAL** (verified against source) × **MATERIAL** (it can actually produce a wrong result / real harm). Only NEW × REAL × MATERIAL earns a fix; everything else is advisory.

**Vote-aggregation law (the-back-nine insight 077):** when multiple refuters vote, aggregate `real` and `material` SEPARATELY — never majority-vote the conjunction. A finding whose refuters UNANIMOUSLY affirm existence but split on impact is a **hand-verification trigger for the coordinator**, not a rejection (materiality splits are usually the project-values question — reachability vs the contract's own stated promise — which refuters grade against different standards). And never declare a review clean from the confirmed count alone: read the REJECTED pile's vote texture before reporting. (Sibling of insight 019: a crashed verifier is an abstention — and so is a crashed finder lens (step 4); a severity disagreement is an escalation — none of them is a refutation.)

### 6 · Fix + gate
Apply the verified fixes — the smallest change that holds the contract, matching the surrounding code. Run the project's **full gate** (whatever its `CLAUDE.md` lists — typecheck / tests / lint / project-specific verifies). First trace every hand-verification finding (no votes, a tie, a split — including a split on newness — or a verdict decided on fewer votes than its severity quorum because the rest abstained) to source yourself and settle it into one of the buckets below. Then report the coverage line (lenses that ran · lenses that crashed and were re-run or left uncovered) and three buckets: what was real (fixed), what's advisory (deferred/documented), and **what you threw out** — the false alarms you caught are part of the review's integrity, not an embarrassment to hide.

**Rounds — sized by the build, measured on lines of code outside tests.** A round is review → verify → fix, and a fix is new code that no reviewer has read, so the next round reviews the fixed files. **Above ~2,000 lines, plan for all three rounds from the start.** Round 2 is a full round aimed at round 1's fix code, where the new seams are. Round 3 is a separate whole-build harm round in a 2-seat, ~1M-token shape: both seats told to report only the one kind of harm that matters for this build (for a tool that commits, deletes or kills: "can it commit, delete or kill another session's work?"), and its exit is the harm-class exit below, not NEW × REAL × MATERIAL; each time it was measured it cost about a third of a full round. **Below ~2,000 lines, round 2 is 2-3 seats the pilot checks**, in place of the 6-lens, 21-verifier workflow: one seat reads round 1's fix code and plants a one-token revert of each fix to prove its pin (the one seat allowed to edit; it restores each file byte for byte, and the pilot confirms the tree is clean after), and at least one harm-class seat reads the WHOLE build. Stop when nothing turns up at P0/P1. Before round 3, the normal exit is a round with nothing NEW × REAL × MATERIAL. When the counts stop falling while severity falls and most findings trace to the last round's fixes, the tail belongs to the method: switch the exit to the harm-class gate (land when no P0/P1 of that harm survives), write the smaller leftovers down, and spend the next effort on a design change that removes their cause, not on another patch round (`playbook/docs/insights/002-when-review-rounds-stop-shrinking-but-severity-falls-the-tail-belongs-to-the-method-gate-on-harm-class.md`).

### 7 · Distill — MANDATORY
Capture the session's hard-won insight — the gap you found, the false-alarm pattern, the contract you had to re-derive. A review that finds something and doesn't write it down makes the team rediscover it later; distilling is how each review makes the next one smarter.
- **A job done in this session:** run `/distill` now, once the findings are in.
- **A job that spans sessions:** add each lesson to the TODO's DISTILL CANDIDATES list instead. The job's `/distill` runs once, on that whole list, right after the job's closing whole-file review: if this review is that one, run it now; otherwise START HERE names it until it runs.

Either way it gets written down.

## Calibration — the difference between signal and noise
Hand reviewers the project's *values* (from step 2) so they don't flag deliberate choices: dense explanatory/intent-comments where the project treats them as a value, required fail-loud guards (not over-engineering), "wow over simplicity" in a UI layer. The **simplicity** lens hunts YAGNI · premature abstraction · dead code · unnecessary indirection ("*should this exist?*") plus the structural-quality territory its merged persona carries (coupling, module boundaries, type-boundary leaks — "*does it live in the right place?*") — but NOT comment density or required guards.

## Notes
- This is the single proven track, not a multi-track bake-off — run it once, well.
- It does not need a clean tree or a GitHub remote; `base:<ref>` works on local history.
- **The planted-revert seat runs first and alone.** It is the one seat that edits the tree, and every other seat and verifier reads and probes the same files: start them only after it reports and `git status` is clean (b9-72, 2026-12-10).
- **On plain Agent seats (no Workflow), every seat SENDS its report to the lead with SendMessage, in parts of about 50 lines, findings first**, and ends its turn with one line. A report that only ends the turn is cut off in delivery (b9-72: three of six reports arrived truncated), and a report file under the session scratchpad is refused by the harness for a subagent (b9-75; this line used to ask for one). If a report still arrives cut off, ask by message for the rest, naming the sentence it stopped at: the seat keeps its context (b9-78: three seats' reports all arrived whole this way).
- Scale the fan-out to the change, measured on lines of code outside tests: a small unit → the always-on lenses (incl. ≥1 adversary); a large or risky one → add the conditionals and escalate the adversary to a diverse panel (distinct failure-mode angles). Cap the team at about 7 lenses only under ~2,000 lines, and never cut seats while also dropping the harm round. A UI-heavy milestone keeps two adversaries: one for numbers and honesty, one for state and time. Verifiers stay one per finding however large the change (step 3).
- **Per-unit reviews inside a bigger build:** engine and solver units keep the fuller review. A UI unit may use the two-seat shape (one plan-fidelity seat, one adversary, the pilot checking each finding) only where a Caddie walk or a whole-build harm round reads the unit's screens before the build closes, and that walk is never dropped as well. Any unit, UI or engine, that moves a printed dollar figure has its adversary told to recompute that figure through the app's own calls. In place of a blanket mutation pass, the builder of an engine unit with new money arithmetic lists each new branch and shows a pin that reds when that branch is broken: proving existing pins red cannot find a branch that has no pin.
