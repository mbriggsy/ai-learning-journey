---
title: "A re-verification record that keeps a result without the method that made it cannot be checked past what it names: the ACA watch list's 46 bills were silent while a sweep of everything that moved found 49 enrolled prints the list never named, and a statute's hash kept without its recipe could not be reproduced once the releases it came from were withdrawn"
date: 2026-12-15
phase: The ACA cliff partial of 2026-12-12 (b9-88, `c6402e59a`)
modules: [aca-last-verified.json, scripts/verify-aca-status.ts]
tags: [re-verification, aca, watch-list, enumerate-what-moved, source-listing, billstatus, enrolled-prints, hash, sha256, recipe, normalization, word-joiner, olrc, withdrawn-release, provenance, research-record, state-tax]
---

## Problem

The ACA cliff partial of 2026-12-12 (`c6402e59a`; `aca-last-verified.json`, the `forwardClock` and `howToClear`
2026-12-12 heads) met two gaps left by earlier passes:

- **The watch list.** The cliff partial's watch list named 46 bills, and "nothing on the list moved" had stood as the
  check. A sweep of every bill status file changed since the last pass (1,197 files, each file's passage,
  presentment and signing actions, then the two most advanced texts of each hit: 139 measures, 275 texts, about ten
  minutes) found 49 enrolled prints the list did not name. None carried §36B text, so the regime stood, but the list
  could never have said so.
- **The hash.** The 12-07 pass kept §36B's normalized length and hash (38,544 characters) as the statute's identity at
  OLRC's anchor release. No recipe this pass tried reproduced it: its own gave 38,832 characters (57 of them U+2060
  word joiners, so 38,775 without them), the same at releases 119-134, 119-136, 119-142 and 119-154. OLRC had withdrawn
  the releases the record anchored on, so identity to the anchor had to rest on the releases either side of it
  matching the live one to the character.

## Root Cause

Both records kept the output of a method and not the method. A watch list is a filter chosen in advance, and its
silence covers only what it names. A hash of a normalized text is a function of the normalization (tags stripped,
entities unescaped, dash forms folded, whitespace and invisible characters removed or kept), so without the recipe the
number cannot be recomputed, and once the source release is gone nothing can be compared with it either.

## Fix

The partial enumerated what moved from the source's own listing (every status file changed since the last pass)
instead of from the list. The record now carries the normalization recipe beside the hash: strip tags, unescape
entities, cut from "§36B. Refundable credit" to the end of the page, fold U+2010 to U+2015 and U+2212 into "-", remove
all whitespace. The sweep's own traps (a status file repeats related bills' actions, status files lag a day, a string
compare of the listing's dates, a case-insensitive "36B" that fires on other cites) are in `docs/landmines.md`,
Research and re-verification, the b9-88 entry.

## Key Insight

A re-verification record keeps the generator, not only the result. Each pass enumerates what changed from the
source's own index, never from a list of what was expected to change; and every hash or normalized length is stored
with the exact recipe that produced it, because the source it was taken from may not be there next time.

## Also Applies To

- The state-income-tax records (`state-tax-*-last-verified.json`, `pnpm verify:state-tax`): a "no change" pass reads
  the publisher's own list of what changed, and any hash kept there carries its recipe.
- [[009]] (cross-verifying a transcribed federal table) and [[022]] (provenance is per figure): a citation's identity
  check is only as reusable as the method recorded with it.
- Any digest the project compares across time (the identity tool's keys, a fixture's fingerprint): keep how it was
  made beside it.
