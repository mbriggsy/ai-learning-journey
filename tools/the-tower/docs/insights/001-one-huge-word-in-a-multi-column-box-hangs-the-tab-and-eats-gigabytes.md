---
title: One huge unbroken word in a multi-column box hangs the tab and eats about 2 GB in seconds
date: 2026-12-23
phase: The Office, review
modules: [office/facts.mjs, office/doors.mjs, office/office.css]
tags: [css, columns, column-span, long text, hang, memory, renderer, feed, truncate]
---

## Problem

A session with a 5,000-letter name made the office page hang. Opening its card never came back (the script gave up after
12 seconds), and the page's process grew past 1.5 GB within seconds. On the laptop size about 1,700 letters were enough
to hang the card for good. Real names never did it, so nothing looked wrong in use.

## Root Cause

The card laid its text out in CSS columns. A word that cannot be broken and is thousands of letters long sent the
browser's column layout into work that did not end. The text came straight from the feed, and nothing on its way had an
upper length: every drawing trusted that names are short.

## Fix

`read()` in `facts.mjs` cuts every text of the feed at 300 letters, once, on whole characters, and hands the cut
snapshot on. No other file reads the raw feed. The card's heading also moved out of the columns.

## Key Insight

Text from outside needs an upper length at the door, not in each place that draws it. Layout cost does not grow evenly
with length: a test with "a long name" of 60 letters shows an ugly line, and one of 5,000 shows a dead tab.

## Also Applies To

The board page prints the same names and summaries. Any page that puts text written by a session, a user or a model
into columns, or measures it letter by letter to shorten it.
