---
title: An oversized StructuredOutput call truncates after its first property — and the retry loop dies at the cap re-truncating every attempt
date: 2026-07-15
phase: the state-tax engine unit (pre-build council)
modules: [.claude/workflows/council.js, .claude/workflows/caddie.js]
tags: [workflow, structured-output, schema, truncation, retry, council, multi-agent, size-law, teammate, idle-notification, sendmessage, report-file, idle-notice, builder, departures, 4000-characters, cap-varies, report-order]
---

## Problem

The state-tax pre-build council (wf_d04148cb-1e5) lost THREE opening seats — honesty-hawk,
fiduciary-advisor, a11y-auditor — while six sibling seats finished clean. Each dead seat's
transcript shows the same loop: a StructuredOutput call, then `Output does not match required
schema: root: must have required property 'reasoning'…`, then a shorter retry, the same error,
until the retry cap. The agents diagnosed it themselves mid-death: "the parser is dropping
everything after the first parameter." The run then wedged ~90 minutes in the hawk guard's
retry cycle.

## Root Cause

The harness TRUNCATES an oversized tool-call input — everything after the first JSON property
is cut, so the schema validator sees only `recommendation` and fails on every other required
field. The three dead seats had written ten-question ESSAYS into the call (the issue posed ten
build questions); the six survivors wrote tighter. Because the failure is output-size-dependent
it presents as flaky per-seat crashes, not a systematic law. A RETRY cannot fix it — the agent
re-emits a similarly-sized call and re-truncates identically — so the hawk guard (built for the
2026-07-09 crash) cycled correctly and still lost. Non-hawk seats had no guard at all and would
have been silently `filter(Boolean)`-discarded: insight 019's abstain-don't-discard violation.

## Fix

(efd8585e) A SIZE LAW baked into every prompt that emits a schema call — the three dead
charters plus the red-team/rebuttal/chair templates, and since then every new workflow's
finder/refuter prompts: budget each field (~150w recommendation / ~350w reasoning), one-or-two
sentences per question on a multi-question issue, and "depth belongs in your deliberation TEXT
before the call — the call is the verdict summary, not the essay." Recovery: stop the wedged
run, patch ONLY the dead seats' prompts + the not-yet-run phase templates (healthy agents'
prompts stay byte-identical), relaunch with `resumeFromRunId` + identical args — the clerk and
six healthy openers replayed from cache; only the dead seats re-ran. Proof: the resumed council
(21 agents) and the same-day 53-agent ultramode review, both carrying the law, ran zero schema
crashes.

## Key Insight

A schema-forced structured output is a SMALL-PAYLOAD channel, and an agent given a big
multi-part question will naturally overflow it — so every workflow schema with several required
string fields must ship an explicit per-field size budget in the prompt, and route depth to
free-text deliberation BEFORE the call. Treat a repeating `must have required property X` retry
loop as truncation, not disobedience: the model emitted the field; the harness cut it. And when
surgery is needed on a wedged multi-agent run, edit only the failing prompts — cache-resume
makes the healthy majority free.

## Also Applies To

Any Workflow `agent(…, {schema})` call — review finders/refuters, research dossiers, caddie
reader cards; any future council-shaped harness. The same law governs schema design itself:
prefer few, bounded string fields over "write your full analysis into this property."

## Refinement (2026-07-22, the U16 fold)

Prose budgets alone are NOT sufficient enforcement: the U16 review shipped the size law
verbatim in every prompt and still lost 4 of 42 agents to the cap (two finder lenses whose
schema allowed `maxItems: 8` findings × four ~450-char fields, two refuters). The re-run of
the same lenses with a STRUCTURALLY smaller schema — `maxItems: 4`, tighter per-field
maxLengths, required-field-first — ran clean. The stronger form of the law: the SCHEMA is
the enforcement layer and the prompt is only advisory — cap array sizes and field lengths so
that a maximal legal payload still fits under the truncation threshold, and order the one
required field first so a truncated call fails loud on content, not on a missing property.

## Extended (2026-11-23): the teammate channel truncates too — name a report file in every brief

An agent-team teammate's final report over about 2,000 characters arrives cut off in its idle notification
("[result truncated — ask the agent for the rest via SendMessage]"). Walk 3 lost 9 of its 11 seats' reports that way.
b9-5's cure held through walks 4 and 5 (33 seats, none lost): each brief names an output file the seat writes its full
report to and caps the reply at 80 words, and the chair reads the files. U8's build and review (b9-2) skipped the
cure: of eight agents (the builder twice, three review lenses, three adversaries), six reports arrived cut off and each
cost a resend round trip, and two arrived whole only because they were short. Same law as the StructuredOutput case
above: the channel has a size cap the agent cannot see, so the brief must route anything long to a file. Put the file
path and the reply cap in every brief that asks for a report longer than a paragraph.

## Extended (2026-12-07): the idle notice cut a builder's report at about 4,000 characters, where its departures began

In b9-11 (the session that built gap 6's U2), a builder subagent's result came back in its idle notice cut off at about 4,000
characters, twice, and both times exactly where the report's list of departures from the plan began: the part the
orchestrator most needed. The report the builder wrote to a file arrived whole. The cap is not one number (about 2,000
characters on the teammate channel above), and a report that puts what went to plan first puts its departures where
the cut falls.

**What it adds:** name a report file in every builder's brief too, not only a review seat's, and read the file. Ask for
the departures from the plan first, so a cut reply still carries them.
