---
title: "A secret picture that was fetched early gets asked for again, by name, when the player looks at it"
date: 2026-12-31
modules: [src/client/phone.tsx, src/client/tv.tsx, public/_headers, test/photos.mjs]
tags: [leaks, pictures, preload, browser-cache, safari, webkit, hold-to-peek]
---

## Problem

A held card must never show on the network. It did, in two ways, after every picture had been "preloaded":
- On a busy laptop, a peek asked for `/art/card/guard.webp`. On a quiet one it never happened.
- On an iPhone's engine, after a refresh, **every** peek asked for it, even with all the pictures held on the page.

The same cause opened screens of the main board on a bare wall.

## Root Cause

- `new Image().src = ...` fetches a picture that nobody holds. The browser may drop it at any cleanup.
- The laptop sent the pictures with `max-age=0, must-revalidate`. After a refresh, Safari's engine checks each picture again every time a new `<img>` for it is drawn. Chrome doesn't.

## Fix

Every picture sits in a hidden element on the page (`KEPT` in `phone.tsx`, and its twin in `tv.tsx`), and `public/_headers` lets a browser keep `/art/*` for 12 hours. `photos.mjs peeks` forces the cleanup and fails if a peek asks for anything. It runs in Chrome only: the Safari half was checked by hand.

## Key Insight

**Fetched is not kept, and kept is not trusted.** A picture has to be held by the page and also be allowed to stay without asking again. Test it with a forced cleanup and after a refresh, in both engines.

## Also Applies To

Any new card or picture a peek shows: put it in `KEPT`. And because a phone keeps a picture for 12 hours, people see the old one after it is painted again under the same name. That happened on 2026-12-31, with this very sentence telling us to rename it: nobody did, and Briggsy saw the old pens. So the build does it now (`newArtNewAddress` in `vite.config.ts`): all pictures sit in a folder named after what is in them.
