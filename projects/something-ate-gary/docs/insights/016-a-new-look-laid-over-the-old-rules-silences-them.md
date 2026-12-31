---
title: "The painted look switched off the rules for full tables and short phones, and nothing said so"
date: 2026-12-31
modules: [src/client/phone.css, test/photos.mjs]
tags: [css, restyle, specificity, breakpoints, phones, false-green]
---

## Problem

After the restyle, eight to ten players could not see every name in the night, although a rule marked "everyone in view at once" was still in the file. On the biggest phones, names and the "To win" line were hidden, while smaller phones were fine.

## Root Cause

- The new look was added as a second layer, `.painted ...`, after the old one. It beat the old rules, and with them their exceptions: `.many`, and everything written for short phones. The file still read as if they worked.
- The compact layout ended at 700 pixels high, because the sizes we test are 664 and 844. The big phones with their browser's bars showing are 715 to 790 high. They got the roomy layout without the room.

## Fix

The exceptions moved under the rules they have to beat, and nineteen dead rules went. The night and the note stay compact up to 800. `photos.mjs` now shoots 430x739 and 440x763.

## Key Insight

**When a new layer wins, it also wins over the old layer's exceptions.** After a restyle, take each exception out and see whether anything changes. If nothing does, it is dead. And test the sizes between your sizes: a breakpoint is at its worst just above its edge.

## Also Applies To

Every new screen: put its rule for a full table and for short phones beside the painted rule, not in the old blocks at the top of the file.
