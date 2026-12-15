---
title: A copy string that promises an affordance is a UI contract — pair every promise verb with a rendered-control test in every state that shows the string
date: 2026-07-22
phase: U16 recommendation surface (ultramode fold)
modules: [src/ui/Result.tsx, src/ui/RecommendationSurface.tsx, src/ui/copy.ts]
tags: [copy-contract, affordance, stranded-state, stale, compute-error, blocked, dead-end, calm-but-wrong, hint-rewording, control-routing, door-render-condition, act-name, gate-message, read-only-host, both-or-neither, structural-conjunction, route-gate, working-route, date-route, spine-unready, buildSolveRequest, both-routes, tax-strategies, plan-attack, loading-state, landed-state, settled-state-first, seat-row, still-working-what-if, pointer-words, below, layout-claim, reading-order, ruleDatePointer, per-view-copy]
---

## Problem

Three independent fold lenses (architecture, reliability, adversary-temporal — 7/7
refuter votes RM) converged on one family: after a committed recommendation, any
draft edit demoted the solve channel to `stale`, whose note read "re-open it
whenever you'd like" — but `solveInvitable` fired only for idle/goal-unset and the
re-pick door rendered only on the `recommended` view, so NO control existed anywhere
that could re-open anything. Same family: `compute-error`'s "try again" with no
button, and `blocked{buckets-defaulted}` rendering literally NOTHING (a no-headroom
household that picked a goal watched the invite vanish into a silent blank).

## Root Cause

The copy and the gating were authored as separate concerns. The note-writer wrote
the honest next step ("re-open it"); the gate-writer enumerated the states that
START a flow (idle, goal-unset) — and nobody owned the conjunction "every state that
SHOWS this string also renders the control it promises." The payload-shape law
("a shape without a render is a broken state") was enforced for the committed arms
but the blocked/demoted arms slipped through as null-renders.

## Fix

(30b5ae85) `solveInvitable` broadened to stale + compute-error (the invite door
returns beside the note, wired to the same GoalPicker → dispatch path);
`blocked{buckets-defaulted}` renders a calm named-reason steer
(`recommendBucketsNote`); the rec surface route-gated so the promise never renders
where the feature doesn't exist (the date route). Tests: re-dispatch proven from
stale; blank-render mutant red.

## Key Insight

Copy that names an action the user can take is a CONTRACT, not prose — "re-open,"
"try again," "you can adjust" each assert a control exists. The test obligation is
the conjunction, per state: for every state that renders the string, assert the
promised control renders AND drives the promised transition. The sweep is
mechanical: grep copy.ts for promise verbs, map each key to the states that show
it, demand a control test per state. A silent null-render arm is the same defect
one step earlier — the state promises nothing and delivers nothing, which reads as
breakage to the user who just acted.

## Also Applies To

Every future solve-channel state (U17's re-entry copy explicitly promises
re-validation); the vault unlock/staleness notes; any "adjust it in your
assumptions" disclosure — each names a door that must exist on every surface the
sentence reaches.

## Extended (2026-10-30, the U10 Caddie card) — trace where each control leads before rewording a hint a second time

Three rewordings of one pointer on the W step's stale face failed the same seat ("which button fixes it?") until the
chair read where each control leads: both reach W. A hint that names a fix is a promise about a control, so the
wording question was really a routing question. When one rewording fails, trace the controls before drafting the
next (b9-7).

## Extended (2026-11-23): make the conjunction structural — build the words that name a door from the door's own render condition

Build 2's working-year step turned this insight's per-state test into code structure, because a test per state kept
missing states. Words that name a door must come from the same condition that draws the door, or they promise a door
the face does not draw. Three cures, all in `src/intake/workingYearQuote.ts` and `workingYearLeftOver.ts`:

- **Derive the gate's message from the core that draws the door** (`workingYearCostGateMessage` /
  `workingYearCostKeepLabel`, b9-1's fix round). "Answer it above" over an already-answered face was insight 109's
  wrong-frame defect again; a message read off the door's own core can only name what is drawn.
- **Key the act's name to the door's predicate.** "Confirm or change" cured "checking = looking" but named a Keep door
  three households lack, and pointed at a retype that clears the warning (b9-7). `workingYearCostAct` now reads
  `heldYesBelowQuote`, the predicate the Keep door rides ("update" where the held figure is below today's quote,
  "confirm or change" otherwise). Inverting it redded the households with no "saved" answer too, because every stale
  W's door rides that predicate.
- **Compose the button-naming lead with the door, never inside the line** (`workingYearCostStaleDoor`, b9-6). The line
  also prints on a read-only tab, where no door is drawn. A lead carried inside the line would name buttons that tab
  cannot reach, so the host prints the lead and the door together, or neither.

Walk 5 still found "the gate names buttons it doesn't draw", so the structure does not retire this insight's test
sweep. What it changes is the default: a new host starts right by construction instead of by audit.

## Extended (2026-11-24, the Act 6 plan's attack, b9-3): a screen planned from one route's data offers a button the other route's engine path refuses

This insight's first fix route-gated the recommendation surface off the date route. Act 6's plan nearly undid it from
the other end: Tax → Tax Strategies was specced from RightCapital's screens and the retired route's solve, so it would
have offered the goal picker and the Find button to a working household too. For that household
`buildSolveRequest` (`src/intake/solveDispatch.ts`) returns `spine-unready`, because `buildSpineParams` returns null on
the date route, and the shipped words for that block ("Once that answer is complete again, this can run") are false for
a household whose answer is complete. The attack on the plan (`wf_39bcaf0e-ff2`) caught it before any code. RC8 now has a
working-route spec: the Strategies tab alone, one stopgap line, no picker, no Find button, no dead tabs; Snapshot's
Recommendations card says the same, and Probability's pickers never offer Recommended on that route.

A screen copied from a product or planned from one route's data inherits that route's engine path. Before speccing a
control, trace the engine call it makes on every route the screen appears on, and read each refusal's words as that
route's household would.

## Extended (2026-12-15, gap 9's U10 walk, `caaa8b472`): a view test that reads only the loading state passes while the landed state drops the line

U9's test of the still-working what-if's "Read with spending as entered…" row built its view in the loading state, where
the seat prints the row. `probabilityView` built a landed half's rows only for a headline reading, so the row left the
screen the moment the result arrived. The capture walk's proof step found it on `dateguardrails` at both sizes; no unit
test or fit arm could. The fix keeps the seat's row on a landed reading, and the unit test now reads the landed half.

What it adds: a line is tested in every state that renders its seat, the settled state first, since that is the one
the household reads.

## Extended (2026-12-15, gap 9's U7 date route, `1f17e3cf2`): a word that points somewhere is a claim about layout, checked per view

The date route's first build passed its own tests with pointers that its review found false on some view: "The four
facts below" on the rings view, "under "Stopping then"" on Odds by stop year (which draws no such line), and "the first
line by the rings". The fix pass keyed each pointer to the view through `ruleDatePointer(ctx, chart)`: "under the rings"
on the rings view with the "below" forms kept on Odds by stop year, "under the chart" there, "on this tab" for the top,
each pinned with `toBe` per view (`b9-92-u7-date-build\builder-fix-report.md`, items 4 and 5).

What it adds: "below", "under X", "first" and "on this tab" each promise a layout. Read every pointer against each
view and reading order that prints it (laptop, phone, screen reader), key it to the view, and pin the exact string per
view.
