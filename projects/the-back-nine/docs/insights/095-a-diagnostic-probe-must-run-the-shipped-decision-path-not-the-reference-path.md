---
title: A diagnostic probe computed on the REFERENCE path annotates a crown the user never sees — every sensitivity read must run the SHIPPED decision path
date: 2026-07-19
phase: Act 4 · U15 (solver core, ultramode fold)
modules: [engine/validation, engine/solver]
tags: [named-driver, sensitivity-probe, shrinkage, oracle-vs-production, two-authorities, proof-tool, compare-tool, key-set, identity-proof, stream11, test-helper, answer-kind, runAt, typed-stop, route, spendingAsEntered, new-kind]
---

## Problem

The solve payload's `namedDriver` ("this pick hinges on whether enhanced ACA subsidies
return") was computed by `namedDriverProbe`, whose crown authority was
`rankCandidates(...)[0]` — the harness's raw seed-A argmax. But the SHIPPED winner is
`selectRecommendation`'s crown: shrinkage over the conventional prior + the incumbent
tie-break, which exists precisely to DISPLACE the raw argmax on near-ties. Wherever the
two authorities diverge (every shrinkage collapse, every no-change crown), the driver
annotation described a candidate the user never sees. Bonus drift: the probe's crown id
hand-derived the OLD pre-provenance `policy:amount` format — a second home for an
identity the same unit had just widened.

## Root Cause

U14 built the probe when the reference ranking WAS the only decision path. U15 added a
selection stage on top (shrink-then-argmax) and consumed the probe unchanged — the
diagnostic stayed bound to the superseded authority. No test compared the probe's
baseline crown to the shipped winner, so the divergence was silent.

## Fix

`namedDriverProbe` takes an injected `crownFor(params)` + `baselineCrown`; `solve()`
wires the REAL path (`runSearch` → `selectRecommendation`, a withheld selection being a
distinct crown by construction) and reuses the already-computed winner as the baseline
(also killing a redundant full re-evaluation). The internal crown id uses
`solverCandidateId`. A killer test builds a world where raw argmax ≠ shrunk crown and
asserts the probe reads the shipped one.

## Key Insight

When production adds a stage on top of an oracled reference path, every DIAGNOSTIC
channel (sensitivity probes, named drivers, "what this hinges on" annotations) must be
re-pointed through the full shipped path in the same change — or it keeps describing the
reference artifact with unchanged confidence. The gate catches a wrong RANKING; nothing
catches a wrong ANNOTATION unless a test pins the two authorities together.

## Also Applies To

- Any U16 render that re-derives "why this won" from harness functions instead of the
  solve payload.
- Insight 091's mirror: there the engine disagreeing with a hand-derivation indicts the
  fixture; here two ENGINE authorities disagree and the diagnostic must follow the
  shipped one.
- The grade axis: `gradeSolveRecommendation` grades winner-vs-runner-up AS SELECTED —
  any future grade recomputed from the raw ranking would drift the same way.

## Extended (2026-11-23): the same check for an identity proof's compare tool: read its inputs and its key set before naming it

The typed-below rebuild's plan named `stream11-compare.mjs` as U2's credit proof. That tool checks one `stream11`
record against `stream.mts`'s frozen HEAD record (13 keys from 2026-11-01, none with a saved answer or a typed figure
below spending), so pointed at the rebuild it would have passed without ever comparing the typed-below seeds. Two
blind readers caught it, and a new diff of the two `stream11` records' `creditComposed` fingerprints, key by key, was
written for it (b9-9; the rebuild spec's KTD8 records why). This is this insight's law for a proof tool instead of a
probe: a proof only proves something if it compares the two records the proof will actually have, over the keys the
claim names. Before naming a tool as a proof, read which records it loads and which keys it compares.

## Extended (2027-01-02): a test helper that builds the wrong kind of answer tests a road the app never takes

`runAt` in `src/ui/workbench/__tests__/tableRun.test.ts` builds every run as an answer to "what date can they stop?". A plan
with its stop entered gets a different kind of answer in the app, `typed`. So a plan with stops entered came out of the
helper as the wrong kind, and a rule keyed on `typed` could never fire there: a stop this year makes the first year's
spending an estimate (`spendingAsEntered`). The code review of the typed stops (`1c13c71fe`) gives those runs the app's kind
before it checks the rule.

What it adds: a helper is a path of its own. When the app gains a new kind of answer, have each helper build what the app
builds for that plan, or assert the kind it made before asserting anything that depends on it.
