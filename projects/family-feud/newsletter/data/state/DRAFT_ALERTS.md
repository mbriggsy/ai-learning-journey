# Draft state alerts

Written by `scripts/watch_draft_state.py`. Append-only — newest at the bottom.
Every entry carries the moment it fired, so reading this late still tells you
*when* something happened.

---

## LEAGUE ROSTER CHANGED — 2026-08-10 03:35:01

6 -> 7 of 8 seats filled
joined: kblizzy23

_cargo was 6 min old when this ran_

---

## LEAGUE ROSTER CHANGED — 2026-08-12 21:35:02

7 -> 8 of 8 seats filled
joined: Cltchiefs
The room is FULL. A date usually follows.

_cargo was 6 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-08-15 17:26:11

- last mule run was 297 minutes ago.
- sleeper_draft.json on disk was last written 297 minutes ago.
- sleeper_users.json on disk was last written 297 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 297 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-08-21 10:50:40

- last mule run was 922 minutes ago.
- sleeper_draft.json on disk was last written 922 minutes ago.
- sleeper_users.json on disk was last written 922 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 922 min old when this ran_

---

## STARTING GUN — 2026-08-31 10:35:02

The draft date EXISTS: Sun 06 Sep 2026, 06:45 PM.
The board's ORDERING expires -- check meta.rankings.synthesized (NOT meta.updated, which is input freshness and does not move when the consensus does). Rebuild it from the repo root:
  python scripts/rerank.py            # dry run; then --write
  python scripts/build_board.py --rankings-synthesized <scrape date>
build_board.py ALONE CANNOT MOVE A RANK.

_cargo was 6 min old when this ran_

---

## T-7 DAYS TO THE DRAFT — 2026-08-31 10:35:02

The draft is 6 days, 8 hours away -- Sun 06 Sep 2026, 06:45 PM.
The board's ORDERING expires; check meta.rankings.synthesized (NOT meta.updated, which is input freshness and does not move when the consensus does). A week out is the last unhurried moment to rebuild it. From the REPO ROOT:
  python scripts/rerank.py            # dry run; then --write
  python scripts/build_board.py --rankings-synthesized <scrape date>
build_board.py ALONE CANNOT MOVE A RANK.

_cargo was 6 min old when this ran_

---

## YOUR SLOT EXISTS — 2026-09-03 22:35:01

draft_order["1390750540631150592"] = 6.
Read it from that and nothing else -- slot_to_roster_id is an identity map and will hand you a plausible wrong answer.
Run the engine from the REPO ROOT: python scripts/run_engine.py 6
Naming the seat is deliberate -- run_engine re-derives it from draft_order and REFUSES on a disagreement, so this is two independent readings having to agree rather than one being trusted.

_cargo was 6 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-09-04 15:52:51

- last mule run was 324 minutes ago.
- sleeper_draft.json on disk was last written 324 minutes ago.
- sleeper_users.json on disk was last written 324 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 324 min old when this ran_

---

## T-48 HOURS TO THE DRAFT — 2026-09-04 19:35:01

The draft is 1 day, 23 hours away -- Sun 06 Sep 2026, 06:45 PM.
Two days out the room stops changing and the prep has to be real. From the REPO ROOT:
  python scripts/validate_board.py    # the board is not trusted until this passes
  python scripts/run_engine.py        # re-derives your seat and REFUSES rather than guessing while draft_order is null
Read docs/draft-day-runbook.md end to end now, not on the clock -- Step 3 is the loop you will actually run.

_cargo was 6 min old when this ran_

---

## T-6 HOURS TO THE DRAFT — 2026-09-06 13:35:01

The draft is 5 hours, 9 minutes away -- Sun 06 Sep 2026, 06:45 PM.
Open docs/draft-day-runbook.md and stay in it. From the REPO ROOT:
  python scripts/precompute_ladder.py   # prints QUEUE THIS ORDER; pre-arm the queue
  python scripts/run_engine.py          # the advisory loop
From here on RE-PULL rather than trusting anything on disk, and never quote league membership, draft time or slot from memory or from a doc.

_cargo was 6 min old when this ran_

---

## DRAFT DATE MOVED — 2026-09-06 18:35:01

was  Sun 06 Sep 2026, 06:45 PM
now  Sun 06 Sep 2026, 07:00 PM
Re-check every assumption keyed to the old date.

_cargo was 6 min old when this ran_

---

## T-6 HOURS TO THE DRAFT — 2026-09-06 18:35:01

The draft is 24 minutes away -- Sun 06 Sep 2026, 07:00 PM.
Open docs/draft-day-runbook.md and stay in it. From the REPO ROOT:
  python scripts/precompute_ladder.py   # prints QUEUE THIS ORDER; pre-arm the queue
  python scripts/run_engine.py          # the advisory loop
From here on RE-PULL rather than trusting anything on disk, and never quote league membership, draft time or slot from memory or from a doc.

_cargo was 6 min old when this ran_

---

## DRAFT DATE MOVED — 2026-09-06 19:35:01

was  Sun 06 Sep 2026, 07:00 PM
now  Sun 06 Sep 2026, 08:30 PM
Re-check every assumption keyed to the old date.

_cargo was 6 min old when this ran_

---

## T-6 HOURS TO THE DRAFT — 2026-09-06 19:35:01

The draft is 54 minutes away -- Sun 06 Sep 2026, 08:30 PM.
Open docs/draft-day-runbook.md and stay in it. From the REPO ROOT:
  python scripts/precompute_ladder.py   # prints QUEUE THIS ORDER; pre-arm the queue
  python scripts/run_engine.py          # the advisory loop
From here on RE-PULL rather than trusting anything on disk, and never quote league membership, draft time or slot from memory or from a doc.

_cargo was 6 min old when this ran_

---

## DRAFT DATE MOVED — 2026-09-06 21:35:01

was  Sun 06 Sep 2026, 08:30 PM
now  Sun 06 Sep 2026, 08:33 PM
Re-check every assumption keyed to the old date.

_cargo was 6 min old when this ran_

---

## STATUS CHANGED — 2026-09-06 21:35:01

'pre_draft' -> 'drafting'

_cargo was 6 min old when this ran_

---

## STATUS CHANGED — 2026-09-06 22:35:01

'drafting' -> 'complete'

_cargo was 6 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-09-08 23:33:58

- last mule run was 185 minutes ago.
- sleeper_draft.json on disk was last written 185 minutes ago.
- sleeper_users.json on disk was last written 185 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 185 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-09-10 11:31:48

- last mule run was 2158 minutes ago.
- sleeper_draft.json on disk was last written 2158 minutes ago.
- sleeper_users.json on disk was last written 2158 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 2158 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-09-16 20:03:17

- last mule run was 394 minutes ago.
- sleeper_draft.json on disk was last written 394 minutes ago.
- sleeper_users.json on disk was last written 394 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 394 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-09-17 13:35:01

- the mule reported sleeper_draft.json as: FAIL: fetch failed -- The remote name could not be resolved: 'api.sleeper.app' [kept previous cargo, 60 min old].
- the mule reported sleeper_users.json as: FAIL: fetch failed -- The remote name could not be resolved: 'api.sleeper.app' [kept previous cargo, 60 min old].
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 6 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-09-26 09:09:51

- last mule run was 401 minutes ago.
- sleeper_draft.json on disk was last written 401 minutes ago.
- sleeper_users.json on disk was last written 401 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 401 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-09-28 09:35:01

- the mule reported sleeper_draft.json as: FAIL: fetch failed -- The remote name could not be resolved: 'api.sleeper.app' [kept previous cargo, 60 min old].
- the mule reported sleeper_users.json as: FAIL: fetch failed -- The remote name could not be resolved: 'api.sleeper.app' [kept previous cargo, 60 min old].
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 6 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-09-28 10:35:01

- the mule reported sleeper_draft.json as: FAIL: fetch failed -- The remote name could not be resolved: 'api.sleeper.app' [kept previous cargo, 120 min old].
- the mule reported sleeper_users.json as: FAIL: fetch failed -- The remote name could not be resolved: 'api.sleeper.app' [kept previous cargo, 120 min old].
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 6 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-10-12 15:12:07

- last mule run was 1003 minutes ago.
- sleeper_draft.json on disk was last written 1003 minutes ago.
- sleeper_users.json on disk was last written 1003 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 1003 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-10-12 20:42:45

- last mule run was 314 minutes ago.
- sleeper_draft.json on disk was last written 314 minutes ago.
- sleeper_users.json on disk was last written 314 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 314 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-11-10 15:13:07

- last mule run was 164 minutes ago.
- sleeper_draft.json on disk was last written 164 minutes ago.
- sleeper_users.json on disk was last written 164 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 164 min old when this ran_

---

## CARGO IS STALE — THIS WATCHER IS BLIND — 2026-11-16 12:35:01

- last mule run was 726 minutes ago.
- sleeper_draft.json on disk was last written 726 minutes ago.
- sleeper_users.json on disk was last written 726 minutes ago.
The mule runs hourly; anything past 150 minutes means it missed at least two runs.
Until it is fixed, 'no change' below means 'no new data', NOT 'nothing happened'.
Re-run scripts/install-mule.ps1 — it re-derives every path from its own location.

_cargo was 726 min old when this ran_
