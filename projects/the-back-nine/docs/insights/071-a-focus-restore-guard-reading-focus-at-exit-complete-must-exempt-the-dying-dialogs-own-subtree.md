---
title: A modal-close focus-restore guard that reads focus position at exit-complete must exempt the dying dialog's OWN subtree — real browsers fire the callback while the node is still attached
date: 2026-07-09
phase: P3·U12 (the AssumptionPanel — the sheet→sheet routing guard)
modules: [src/intake/controlSheet.tsx]
tags: [focus-management, modal, onExitComplete, animate-presence, jsdom-vs-browser, live-walk, a11y, regression, sheet-family, exit-animation, late-blur-commit, edit-ending, commit-focused, base-ui, finalFocus, onOpenChangeComplete, FloatingFocusManager, callback-order, explicit-ask, default-guard, tray, phone-sheet, TrayRefresh]
---

## Problem

U12's AssumptionPanel added sheet→sheet routing (a via-sheet row closes the panel and opens the
fact's own editor in the same click), so the family scaffold gained a guard: at
`onExitComplete`, if focus already lives inside a sheet, skip the focus-restore — restoring to
our trigger would STEAL focus back out of the newly-opened modal. The guard's jsdom pin was
green, the mutant (guard removed) was proven red, the battery passed. The live walk then found
**every sheet's plain close — panel and pre-U12 sheets alike — stranding focus on `<body>`**:
the guard had regressed the whole family's shipped restore behavior.

## Root Cause

The guard's predicate was "is `document.activeElement` inside ANY `.control-sheet`/`.budget-sheet`?"
In a real browser, framer-motion's `onExitComplete` can fire while the dying dialog is **still
attached to the DOM**, with focus still sitting on the Close/Cancel button the user just clicked
— *inside a sheet*. The guard read its own dying dialog as "another modal owns focus" and
suppressed the restore; React then detached the node and focus fell to `<body>`. In jsdom the
detach happens before the callback, so `activeElement` is already `body` and the pin exercised
only the happy path — the component test was structurally incapable of seeing the failure
(the insight-048/064 family, now at the FOCUS-TIMING layer).

## Fix

The predicate exempts the dying dialog's own subtree before asking whether a sheet owns focus:

    const withinDying = dialogRef.current !== null && dialogRef.current.contains(active)
    if (!withinDying && active instanceof HTMLElement &&
        active.closest('.control-sheet, .budget-sheet') !== null) return

Re-proven live in both directions: a plain close restores focus to the opening door; sheet→sheet
routing leaves focus inside the NEXT sheet's heading with no ~200ms steal-back.

## Key Insight

**A guard that inspects global focus position inside a teardown callback is reasoning about a
DOM whose timing differs by environment.** Any exit-complete / unmount-adjacent callback may run
before OR after the node leaves the tree — so a predicate like "focus is inside an X" must
always partition *which* X: the dying instance's own subtree is the caller's, not evidence of a
rival. Write such guards as "focus is inside an X **that is not me**." And the test discipline:
a focus-restore behavior pinned only in jsdom is pinned against jsdom's teardown ORDER, not the
browser's — any modal-close focus contract needs one real-browser arm (the fit-gate harness
already exists; the cost is one `page.evaluate`).

## Also Applies To

- Every future consumer of the ControlSheet scaffold (the U13 re-entry surfaces, Act-4's
  recommendation sheets) — the guard is now correct at the family level.
- Any "don't act if someone else holds the resource" check inside a teardown callback (scroll
  locks counting open modals, body-class cleanup, `aria-hidden` siblings) — the dying instance
  must never count itself.
- The BandEnlargeModal if it ever gains routing into a sheet.

## Extended (2026-11-23): the dying subtree still WRITES, after the close handler has run

U8's step sheet (`src/ui/workbench/StepSheet.tsx`, on `ControlSheet`) ran its "the edit has ended" logic (compare the
draft, recompute) when the sheet closed. `AnimatePresence` keeps the body mounted through its exit, and the focus
restore at exit-complete moves focus out of a field still inside it, so a typed-but-unblurred figure's commit-on-blur
write landed about 200 ms AFTER the ending: the draft held $7,500, the answer stayed figured on $6,000, nothing
recomputed, and Save would have kept the mismatch (U8's review, lens A, reproduced in jsdom; every sheet test had
called `fireEvent.blur` before closing, so none saw it). The cure commits the focused field first in Done and in
dismiss (`commitFocused`), and makes the body's writes no-ops once its ending ran. The lesson beside this insight's:
a teardown callback sees a subtree that is still attached, and that subtree can still change state. Any "this
session is over" logic must first flush what the dying subtree still holds (a focused field, a pending debounce),
and a test that closes a sheet must close it the way a person does (Escape with focus still in the field).

## Extended (2026-12-10, b9-69, `5f54324e1`): Base UI asks `finalFocus` after it reports the close complete, and a function passed on every close switches off its guard

A Refresh in the phone's Action Items sheet shuts the sheet and sends focus to the page's heading (`TrayRefresh`,
`src/ui/kit/Tray.tsx`; [[206]]'s 2026-12-10 extension). The first build set a flag on that close, passed `finalFocus` a
function that read it, and cleared the flag in `onOpenChangeComplete`. Base UI asks `finalFocus` only when the sheet has
left the page, after `onOpenChangeComplete` has run, so the flag was already clear and focus went back to the handle
under the page's foot. The flag now stands until the tray opens again. The adversary, reading `FloatingFocusManager`'s
source, found the second half: a function passed as `finalFocus` counts as an explicit ask, and an explicit ask switches
off Base UI's guard for focus that has already moved outside the dialog. Passed on every close, it would pull focus back
from wherever the household had sent it. `finalFocus` is now passed only for a Refresh's close.

What it adds: this insight's teardown lesson holds inside one library's own callbacks. A close runs them in the
library's order, and state cleared in an earlier callback is gone when a later one reads it; find that order in the
library's source before putting state between them. And an option passed on every call is not the same as an option
left out: giving it at all can switch off a default the library applies only when nobody asked.
