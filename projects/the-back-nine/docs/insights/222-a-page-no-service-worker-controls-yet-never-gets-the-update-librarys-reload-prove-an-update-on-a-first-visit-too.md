---
title: A page no service worker controls yet never gets the update library's reload — "Refresh now" did nothing on the app's first-ever visit while every later visit worked, so prove an update on a first visit too
date: 2026-12-19
phase: the finish plan's step 3, the sit-down's note 7 (b9-143)
modules: [src/ui/UpdateToast.tsx]
tags: [service-worker, pwa-update, first-visit, controller, refresh-now, reload, skipWaiting, statechange, update-toast, real-chrome, print-the-state]
---

## Problem

The app shows "Refresh now" when a newer build is ready. On the app's first-ever visit the button did nothing. On every
later visit it worked, so it looked proved. It was found on the built app in real Chrome, with an update arriving while
half a plan was typed in.

## Root Cause

The update library reloads only a page a service worker already runs. On a first visit the worker installs after the page
has loaded, so `navigator.serviceWorker.controller` is null until the next load. Nothing on that page holds the new worker
back either, so it is usually taking over already, not waiting for the button. A fix that only tells the waiting worker to
go on finds none waiting. Printing the worker's state at the press showed this.

## Fix

`87ee0b529`: after asking the library to update, if nothing controls the page, the page finds the new worker and reloads
itself once that worker is active. Proved both ways in real Chrome: the update on a first visit and on a later one, each
coming back at the same setup step with every entry.

## Key Insight

The first visit is its own state for anything a service worker does: no controller, no old worker, nothing waiting. A
tester's browser is almost never in it, and a new user's always is. Test an update with a fresh browser profile as well as
a used one. When a button does nothing, print the state it acts on at the press before writing a fix.

## Also Applies To

- Offline use, cached assets and any message to the worker: each has a first visit with no controller.
- A new address for the app, since a browser keeps workers and entries by address: the first visit there is a first visit
  again.
- [[112]]: whatever starts a reload must still hold for typed work.
