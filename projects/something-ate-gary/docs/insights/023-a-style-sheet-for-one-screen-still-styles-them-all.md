---
title: "A style sheet written for one new screen changed another screen, and another screen changed it"
date: 2026-12-31
phase: the cartoon ending (plan 006)
modules: [src/client/film.css, src/client/tv.css, src/client/film-screen.tsx]
tags: [css, keyframes, animation-name, class-names, global, vite, specificity, collision]
---

## Problem

Three times in one evening, a style did something nobody had written in the file they were looking at.
- The film's rooms stayed dark. Its light was meant to flicker for half a second, and the numbers were right.
- The names under two raised cards vanished.
- The winner's screen got smaller names and bigger tags at six players and up. Nothing on the film was wrong, and nobody was looking at the winner's screen. A reviewer found it.

## Root Cause

All the board's styles end up in one file, and every name in them is shared.
- `@keyframes flicker` already existed in `tv.css`. For keyframes the last one wins, whole, whatever the selector around it. So the film played the other screen's flicker.
- The film's root had the class `swap`, and so does the "first card, then last card" part of the winner's screen, with rules of its own.
- `.many .name` was written inside the shelf's block and read like a shelf rule. The winner's screen is `.many` too.

## Fix

The keyframes are `film-flicker`, the root's classes are `is-swap` and `is-look`, and the shelf's rules start with `.shelf.many`.

## Key Insight

**A new sheet is not a new room.** Before you use a name in it, look for that name in every other sheet on the page: class names, and keyframes above all, because no selector can keep those apart. This one line lists the keyframes that clash:
`for n in $(grep -oE "@keyframes [a-z-]+" src/client/film.css | cut -d' ' -f2); do grep -lE "@keyframes $n\b" src/client/{tv,base}.css; done`
Then look at the screens you did not touch, at the fullest table.

## Also Applies To

`phone.css`, and anything the Copycat and the computer players add to the board. Insight 016 is the other half: there a new layer silenced old rules on purpose, here two screens hit each other by a name.

## Extended (2027-01-01): a part that moves in gets dressed too

The speaker was added to the "station went quiet" screen and came out as a wide yellow button: that screen's own rule, `.lost button`, was written when it had one button. Every check passed, because no text was cut. Somebody looking at the photo saw it in a second. **Before putting a shared part inside a screen, look for that screen's rules on bare tags,** or put the part beside the screen and not in it.
