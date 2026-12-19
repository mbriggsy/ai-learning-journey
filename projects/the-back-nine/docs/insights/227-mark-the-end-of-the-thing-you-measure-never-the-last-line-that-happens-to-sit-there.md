---
title: "Mark the end of the thing you measure, never the last line that happens to sit there: taking one disclaimer line off every page meant rewriting the browser spec, because \"the caveat is inside the first frame\" had come to mean \"the page fits\""
date: 2026-12-19
phase: The disclaimer moves to Settings (b9-134, `a8ccfa7e1`)
modules: [e2e/rc-screens.spec.ts, e2e/caddie-walk.spec.ts, src/ui/screens/settings/settingsView.ts]
tags: [e2e, playwright, landmark, marker, selector, proxy, end-of-content, first-frame, fit-gate, vertical-fit, caveat, disclaimer, data-caveat, test-coupling, removal-cost, test-rewrite, handle, panel-bottom]
---

## Problem

The "not legal, tax, or investment advice" line stood at the foot of every page. It was moved to one place in Settings.
That is a small change for a reader. In the browser spec it was a large one: `e2e/rc-screens.spec.ts` named the line on
444 lines, and the commit took 481 lines out of that file and put 86 in.

Some of those lines tested the disclaimer itself, and they were right to go. Others did not care about it. They used its
bottom edge as the place where the page's content ends, to prove that a ring, a chart or a column fits the first screen.

## Root Cause

The line was last on the page, always present and easy to select, so it made a handy ruler. "The caveat is inside the
frame" and "the content is inside the frame" were the same fact for as long as nothing moved. The tests had tied a layout
rule to a line that has nothing to do with layout, and no test said which of the two it meant.

## Fix

The arms that measured the page now read the marks that are left: the ACTION ITEMS handle, the halves, the key metrics.
The arms that tested the in-page disclaimer were deleted with it.

## Key Insight

A fit test should name the thing that has to fit. Measure the bottom of the panel, the column or the control the reader
needs. If no element marks that edge, add a marker to the container rather than borrowing its last child.

The question to ask when writing one: if this element were deleted for a good reason, should this test fail? If not, it
is the wrong landmark.

## Also Applies To

- "Wait until the footer shows" as a sign that a page has loaded: wait for the content the test reads.
- Order checks that anchor on a note ("the facts come before the caveat"): anchor on the two things whose order matters.
- Insight 170 covers the other side: when a line is deleted, list the checks only it carried before they go.
