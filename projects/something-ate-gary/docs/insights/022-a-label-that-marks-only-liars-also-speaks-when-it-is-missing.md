---
title: "A label that appears only beside somebody who lied gives a hidden card away, also when it isn't there"
date: 2026-12-31
modules: [src/client/film-words.ts, src/client/film-screen.tsx]
tags: [leak, film, claims, absence, face-down, airlock]
---

## Problem

The film shows a strip beside everybody whose last claim about their card was false. The plan had it in the closing for every player. But somebody the votes threw out may have a card no scene used, and it stays face down until the airlock turns it over. With the strip, the room knows: not the Chief. Without it, after a claim everybody heard, the room knows the card itself.

## Root Cause

The strip says "claimed and dealt differ", so it is a fact about the dealt card. Leaving it out is the same fact the other way round. Only the screen that draws it was asked whether the card was public, and it draws both cases as if it were.

## Fix

`falseClaim()` gives nothing while that player's own card is face down in the scene. So a missing strip has two reasons, and tells nothing. A test turns the card over and back.

## Key Insight

**When a label depends on a secret, ask what the room learns when it is missing.** It may only be drawn, or left out, where the secret is already on the table. And the place without it must happen for an innocent reason too.

## Also Applies To

The phone's list of what everyone said, which showed a claim before the board did: taking it back was seen by all. "Swapped" and "Came back" tags, the plug, stamps, and a pause that is only there for some cards (insight 002, 012).
