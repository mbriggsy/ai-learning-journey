---
title: A tool a gate or a start step names must live where the backups reach — the laptop's death took every tool the TODO still pointed at, because session folders are not backed up
date: 2026-11-19
phase: The laptop change (the Dell's death, 2026-11-19)
modules: [TODO.md, scripts/, docs/]
tags: [backups, session-folder, tools, gate-tools, records, laptop-death, durability, repo-is-the-archive, session-journal, council-words, git-archive, walk-record, card-shorthand, measurement-record, durable-folder, record-folder, b9-build2-surplus, u11, u12, register-entry, queue-pointer, laptop-change, records-vault, records-fetch, new-laptop, start-check, onedrive-restore]
---

## Problem

When the Dell died (2026-11-19), every tool and record kept in the session folder went with it: the date-route sweep,
the per-key idcheck and their baselines, the re-anchor classifier a gate's own step names, every walk panel's
`CHAIR-NOTES.md`, the line probe. The TODO went on pointing at them, and the next sessions found the paths empty. One
session later a new gate tool went into the same unbacked folder before this lesson was written down.

## Root Cause

The config backup (the private `claude-config` repo) covers `~/.claude`'s allowlist, never the per-session folders
under it, and the project repo held only what someone committed. A session folder feels durable because it outlives
the session, but it lives on one disk.

## Fix

Rebuild what was lost on demand (the sweep and idcheck before the next engine commit), and move every tool a gate or a
START HERE step names into the repo, or into the backed-up config. A record a later step reads goes into the repo the
day it is made.

## Key Insight

Durability is decided by the backup's scope, not by how long a file has sat somewhere. Before placing a tool or a
record a later session will need, ask "is this inside the repo or the backed-up config?"; if not, it is scratch, and
nothing may point at it.

## Also Applies To

- A walk's raw captures that a later card or review quotes.
- Measurement scripts whose numbers a doc records (keep the script beside the doc that cites it).
- Scratchpad files: they vanish on reboot or cleanup by design; never cite one.

## Extended (2026-11-23): a council's exact words in a session journal, and how a lost walk record comes back

**Words that live only in a session journal live on one disk.** The form council's worked examples (b9-2, 2026-11-16)
sat in the chair's deliberation text, the `agent-*.jsonl` journal outside the repo, on a drive that crashed four times
that day. The structured verdict never carried them, because the size law ([[084]]) keeps essays out of the returned
JSON. Land a council's exact words (worked examples, a flip condition's every conjunct) in a repo spec in the same
session.

**A lost walk record is rebuilt from the walked commit, never from the card's text.** Walk 9's panel notes died with
the Dell, leaving U3's low findings as one-line labels on the card. b9-3 (2026-11-20) ran the Caddie harness on a frozen
`git archive` of the walked commit (`8ba67574`) with `node_modules` junctioned in (fonts fall outside Vite's allow list
there, so text only; delete the junction ALONE before removing the copy) and saw what the seats had read. It
overturned the literal reading: the card's '"this answer" on … step 14' named a noun problem on two hosts, since step 14
had only ever said "Your answer". A card's quote can be shorthand, so before fixing a lost finding, re-capture the tree
that was walked ([[150]] has the same archive move for an old build's tests).

## Extended (2026-12-10, b9-70 and b9-71, build 2's U12): a queue item pointed at a session folder for a month, and only the figures a close had typed into TODO survived

Build 2's plan put U1's and U11's measurement record in "the durable folder `b9-build2-surplus\`" under
`~/.claude/projects/…`, with "Files: none in the repo" (`docs/plans/features/working-year-surplus-build-spec.md`, U1;
U11 says "The record goes in `b9-build2-surplus\`"). b9-4's close (2026-11-08) ranked U12 next and told it to carry
U11's figures "from the README § U11, never re-typed from memory". U12 stayed ranked first for a month. When it ran,
the folder was not on this laptop or in the backup (searched 2026-12-10; the register's CLOSED *Money coming in beyond
what the household spends is thrown away…*): it sat outside the repo and outside the backup's allowlist, and it was gone
after the laptop change. A second folder, the plan readers' copy, had gone the same way on 2026-11-19. What survived was
one sentence of figures a close had typed into TODO with their seeds. Anything else U11 measured is unmeasured until it
is run again.

What it adds: a measurement a later unit must cite goes into the repo, on its register entry, the day it is made. The
register entry is where the later unit reads, and the one copy that lasted here was a TODO sentence that carried its
seeds. A plan that calls a folder "durable" is making a claim about the backup's scope; check the claim against the
allowlist before a queue item points at the folder, and when the queue points at a path outside the repo, move what it
names before ranking the item.

## Extended (2026-12-15, the records vault, `bf3f7164c`): the vault fetches nothing until asked, so a close that points into a record folder reads as "in hand" on a new laptop

Record folders now go to a private vault at every close (`records.py`), in place of a one-night OneDrive copy that
had restored 19 of 28 folders to the new laptop without saying so (`bf3f7164c`). By Briggsy's ruling of 2026-12-13 a
new laptop downloads nothing until a session asks (`records.py fetch <folder>`). So a TODO line or close block that
cites a record folder (a clerk table, a measurement, a builder's report) points at papers that may not be on this
laptop.

What it adds: a citation of a record folder is a pointer, not the papers. The start check for an item that cites one
is: does the folder exist here; if not, fetch it before reading the item as in hand.
