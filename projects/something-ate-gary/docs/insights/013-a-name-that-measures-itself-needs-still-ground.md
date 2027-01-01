---
title: "Names that shrink to fit came out tiny, or broke in the middle of a word"
date: 2026-12-31
modules: [src/client/parts.tsx, src/client/tv.css]
tags: [ui, names, fonts, animation, safari, webkit, resize-observer]
---

## Problem

`Name` measures itself and shrinks to keep each word whole. Three times it got it wrong and stayed wrong for the whole phase:
- in the vote, names were tiny
- after a refresh in Safari's engine, "Christophe / r"
- when a ninth or tenth person joined, names already on the board broke

## Root Cause

It measured at a bad moment, once:
- inside a vote that was slamming down with a `scale`, so everything measured small
- before the real letters were there. Safari says `document.fonts.ready` while the page is still drawn in the stand-in font.
- and never again when its strip got narrower, because only a window resize was listened for

## Fix

Only the helmet slams, the name stands still. A `ResizeObserver` watches the name and the box it is in, and measures again in the next frame. When late letters break a word the name gets a line taller, so the observer always hears of it. A `setTimeout` did not work: the letters can come at any time.

## Key Insight

**Something that measures itself must be told when its answer goes stale, and must never sit inside something that scales.** "Ready" events are a promise about files, not about what is drawn.

## Also Applies To

Anything that fits text by measuring. Without the wait for the next frame, Safari reports "ResizeObserver loop" errors.

## Extended (2026-12-31): a finger is enough

A button is drawn at 97% while it is pressed. The page with the names came up under the finger, one name measured itself in that moment, and stayed at 60% until the page changed. The box and the words came from `getBoundingClientRect()`, which sees the scale, and the padding from `getComputedStyle()`, which doesn't. So every size was too wide by a hair.

**Never mix measures as drawn with measures as laid out.** `Name` now scales the padding by how much smaller the box is drawn, so it may sit on something that scales. It showed up as a leak check that failed on a busy laptop, with another card each time.
