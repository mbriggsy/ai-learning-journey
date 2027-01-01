---
title: "What he reports doesn't happen in a test browser, because that browser is set up differently from his"
date: 2027-01-01
phase: the board's sound and faders (sag-17, sag-18)
modules: [src/client/sound.ts, scripts/solo.html, scripts/solo.mjs, test/play.mjs]
tags: [testing, chrome, playwright, storage-partitioning, localStorage, sessionStorage, iframe, every-seat, sound, settings, reproduce]
---

## Problem

Twice Briggsy said something about the sound that no test showed. The Music fader did nothing for him, and it worked in the test. Then the game forgot his sound settings, and in a test the board in the frame and the board in a window of its own shared them without a fault.

## Root Cause

- **He had two boards open,** the small one on the every-seat page and the large one in its own window. The test had one. His fader turned down one board, and the other played on.
- **Chrome walls off what a page in a frame saves:** it is kept under the site of the page around it. `solo.html` is a file, so the small board saved under "file", and the large one under "localhost". Two sets of settings. Playwright starts Chrome with that wall switched off (`ThirdPartyStoragePartitioning` is in its list of disabled features), so there the two were one.
- And `sessionStorage`, where the mute was, ends with the window. A test that only refreshes the page can't see that.

## Fix

The board tells the page that opened it what its settings are, and `solo.html` hands them to the next board in its address. Everything is in one `localStorage` entry. The test for it, `C:/wt/gary-notes/tools-sag-18/keeps.mjs`, starts Chrome itself, with the flags of `scripts/solo.mjs`, and only then connects to it. It also closes the whole browser and opens it again.

## Key Insight

**When he reports something that the test doesn't show, the test's setup is the first suspect.** Count his windows, read what his browser has really saved (from a copy of its profile), and start the browser the way he starts it. Only connect to it: whatever starts the browser also decides its rules.

## Also Applies To

Anything kept in the browser: a phone's seat, the faders, the mute. Also autoplay (insight 015), and every feature that Playwright's own start turns off.
