---
title: "A restart test that clears its screens afterwards hangs now and then"
date: 2026-12-29
modules: [test/play.mjs, test/kit.mjs]
tags: [testing, race-condition, restart, websocket]
---

## Problem

The restart check killed the server, started it, set every practice phone's `view` to null, then waited for each to get a new one. Most runs passed. Some hung for 90 seconds on a phone that was fine.

## Root Cause

Practice phones reconnect by themselves within half a second. A fast one already had its new view, and the test then wiped it. Nothing more is sent until the phase changes, because the server stays quiet on purpose when someone acts in secret, so the wait never ended.

## Fix

Clear the old views while the server is still down.

The same shape caught another check: the TV had heard about the lobby, the captain's phone had not, and its tap carried the old phase number and was ignored. Wait for the screen that is about to act, not for a different one.

## Key Insight

**Reset what you wait for before the event that produces it.** In a game that sends nothing when nothing public changes, there is no second message to save you.
