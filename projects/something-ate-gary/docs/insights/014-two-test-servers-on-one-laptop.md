---
title: "Test servers on one laptop take each other's phones, or die with 'Address already in use'"
date: 2026-12-31
modules: [scripts/start.mjs, test/kit.mjs]
tags: [testing, windows, ports, wrangler, flaky, parallel]
---

## Problem

- A game "lost" a phone now and then. It looked like a rare bug in the game for an hour.
- Later, with four checks started together, one died with "Address already in use" although its port was free.

## Root Cause

- A dead run had left its server behind. On Windows one program can hold `127.0.0.1:PORT` while another takes `0.0.0.0:PORT`, so the second server started happily and the phones landed on either one.
- Wrangler also opens a debug port. It takes 9229 when that looks free, and two servers starting in the same second both see it free.

## Fix

`scripts/start.mjs` tries both addresses before it starts, and `test/kit.mjs` ends the whole process tree. Each test server gets a debug port of its own: its game port plus 1000.

## Key Insight

**"The port is free" has to be asked for every address and every port a server opens, not only the one you typed.** When a test fails in a way that looks random, first look for a second server.

## Also Applies To

Any new tool that starts the game for itself, and several sessions testing at the same time.
