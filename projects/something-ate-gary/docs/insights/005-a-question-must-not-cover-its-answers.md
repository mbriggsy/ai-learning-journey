---
title: "Nobody could find the vats, because the question asking about them was on top of them"
date: 2026-12-29
modules: [src/client/phone.tsx, src/client/phone.css, test/play.mjs, test/photos.mjs]
tags: [ui, night, hold-to-peek, testing]
---

## Problem

Briggsy's first round: "I couldn't find the vats to draw a card from -prolly user error lol". The saved round showed that none of the four phones had answered that night, the Chief's "Which vat will you swap your card with?" included.

## Root Cause

Holding the bar showed the question over the whole middle of the screen, vats and names included. Letting go showed them again and hid the question. Every check passed all the same: the practice phones answer by message, and the browser run read the question first and tapped afterwards. Neither ever looked for a vat while the question was up.

## Fix

The question has its own box, the same size for every card, and the vats and names stay in view under it. `test/play.mjs` checks that a vat is really on top while the bar is held (`document.elementFromPoint`, not "is it on the page"). `test/photos.mjs` measures the vats and the first row of names at five sizes, one of them what Safari's bars leave of a normal iPhone (390x664, not 390x844).

## Key Insight

**When a screen asks for something, the thing asked for is in view at the same time as the asking.** And when a player blames themselves, read the saved room before agreeing.
