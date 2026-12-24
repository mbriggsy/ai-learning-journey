---
title: Moving only the parts that changed cost three times as much as stepping every paused animation
date: 2026-12-23
phase: The Office, plan and frame
modules: [office/motion.mjs, office/pen.mjs]
tags: [svg, animation, performance, currentTime, getAnimations, layers, repaint, clock, cpu, steps]
---

## Problem

The office has about 130 small moving parts in one SVG, each a held pose that changes a few times a second. Left running
as CSS animations they cost 20 to 29% of a processor core. The obvious saving, having code set `transform` only on the
parts whose pose changed, cost more: 34 to 43%.

## Root Cause

A part with an animation on it, even a paused one, is drawn as its own layer. A part without one belongs to the big
picture, so changing its `transform` paints the whole picture again. The script time was tiny in both cases (0.2 ms a
tick). The cost was the painting.

## Fix

Every CSS animation is paused as it is added, and one clock sets `currentTime` on all of them 8 times a second. Measured
on the same laptop: 12.5 to 13%, against 16 to 17% for one `element.animate()` for each part. Things that travel (people
walking, canisters) are one `animate()` call for each trip; moving them from code on every frame cost more than twice as
much. `node tools/the-tower/office-check.mjs --cost` measures it again.

## Key Insight

Measure page and graphics processes together before choosing how to move things. "Touch less" lowers script time, which
was never the cost. Ask what gets painted again, not how many lines run.

## Also Applies To

Any page left open all day with many small moving parts. The figures move by one to three points when other sessions
use the laptop, so compare ways in the same few minutes.
