---
title: "A room that was asleep or restarted can't tell who left, and its clocks kept running"
date: 2026-12-29
modules: [src/server/room.ts, src/game/round.ts]
tags: [durable-objects, hibernation, partyserver, alarm, laptop-sleep, presence]
---

## Problem

Three versions of one trap, all found in planning or review:

- With partyserver's `hibernate: true`, the room is unloaded after about ten quiet seconds and starts again with its phones still connected. `onStart` can't tell that from a crash, so "no live sockets, everyone is gone" is wrong.
- The laptop goes to sleep mid-vote. When it wakes, the alarm fires at once and the vote closes with nobody's vote in it.
- The first ping after the nap sees that every phone has been silent for minutes, and drops them all.

## Root Cause

"How long since I heard from X" and "has the deadline passed" both assume the server was running the whole time. When it wasn't, silence and lateness say nothing about the players.

## Fix

- `hibernate: false`, so a loaded room always has its real sockets.
- `room.ts` keeps a `beat`. A gap of more than 25 s, or an alarm more than 10 s late, means **we** were away: every screen's `heardAt` is reset, and a `was-away` event runs before anything else.
- `was-away` gives the phase a fresh clock if under 20 s is left, once per phase (`room.restarted`), so an empty room can't renew itself forever.
- `onStart` runs `was-away` **before** it marks players as dropped. The other way round, the overdue phase ends first.

## Key Insight

**Before judging anyone by the clock, check that you were awake yourself.** Any timeout needs a second question: did time pass for them, or only for me?
