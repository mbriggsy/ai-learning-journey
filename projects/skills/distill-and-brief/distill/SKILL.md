---
name: distill
description: "Preserve a hard-won technical insight so future sessions don't rediscover it. Triggers: 'capture this', 'distill', 'write it up', 'document this', 'before we forget', 'worth noting for next time'. Not for: fixing bugs, adding features, or /brief."
argument-hint: "[optional: brief description of what was solved]"
---

# Distill: Write an Insight Doc

## Existing Insights

<!-- Keep this output under Claude Code's 30,000-char inline cap: past it the harness shows only a 2 KB preview (at 139 insights the old path-list-plus-titles output was 49.7 KB, so /distill saw 23 filenames and no titles). Filenames only, numeric order, newest 250 at most, each cut to 100 chars: a hard bound of about 25 KB at any corpus size. The dedup check in the Quality Bar greps the corpus itself. -->
!`n=$(ls docs/insights 2>/dev/null | grep -c -E '^[0-9]+-.*\.md$'); if [ "$n" -gt 0 ]; then echo "$n insights (filenames cut to 100 chars, numeric order, newest 250 at most):"; ls docs/insights | sed -n 's/^\([0-9][0-9]*-.*\)\.md$/\1/p' | sort -n | tail -n 250 | cut -c1-100; else echo "No existing insights."; fi`

## Next Number

<!-- Never put a dollar sign followed by a digit anywhere in a SKILL.md body (a !-command, prose, or a code fence alike): Claude Code substitutes it throughout the file with that /distill argument before the shell or the model sees it, and only when that argument exists, so a bare run looks fine (it once turned awk's first-field reference into the user's words). Where a literal dollar-digit is meant, put a backslash before the dollar sign; Claude Code turns that pair back into a lone dollar sign. The line below reads basenames, counts only digit-prefixed .md files (README.md and friends are skipped), takes the numeric max (no sort, no grep -P), and awk's END prints 001 when nothing matched. -->
!`ls docs/insights 2>/dev/null | sed -n 's/^\([0-9][0-9]*\)-.*\.md$/\1/p' | awk '{ n = $NF + 0; if (n > max) max = n } END { printf "%03d\n", max + 1 }'`

## Instructions

Create `docs/insights/` if it doesn't exist. Write a new insight doc at `docs/insights/<next-number>-<slug>.md` with this format, unless an existing insight already covers the pattern (then extend it: see the Quality Bar):

```yaml
---
title: <descriptive title — the problem, not the fix>
date: <today's date YYYY-MM-DD>
phase: <current phase if applicable>
modules: [<affected src/ modules>]
tags: [<searchable keywords>]
---
```

### Required Sections

1. **## Problem** — What you observed (symptoms, not diagnosis)
2. **## Root Cause** — The actual cause, with enough detail to recognize it next time
3. **## Fix** — What was changed and why
4. **## Key Insight** — The generalizable lesson. What pattern to watch for.
5. **## Also Applies To** — Where else this pattern might appear

### Quality Bar

- If the root cause is obvious from the fix, it doesn't need a solution doc
- The "Key Insight" is the most important section — it's what prevents the next person from hitting the same wall
- Make it as short as it can be while it still carries the problem, the cause and the lesson. There is no line cap.
- Don't duplicate: the list above is filenames only — before writing, grep the insight files' `title:` and `tags:` lines for your problem's key terms and read any hit before deciding the insight is new
- Extend instead of copying: when an existing insight already covers the pattern, add the new case to it rather than writing a near-copy. Append a section headed `## Extended (YYYY-MM-DD): <what this case adds>` with the new case and what it teaches, and add any new search words to its `tags:` line. A new number is only for a lesson that is new.
- One drafter per batch (or one per ~10 lessons), each lesson checked against its source. Never fan out one agent per lesson to draft, consolidate and write: measured 2026-12-04, a 47-agent run cost 5.4M tokens for 27 lessons, and one agent did 29 for 0.38M with similar output.

$ARGUMENTS
