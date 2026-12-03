---
title: A door that names a record by its id but falls back to its old place in the list opens a different record when the id is gone — U5's "Add them" was built from the committed answer's draft and opened on the live one, so after an account was deleted the stale index opened another account at its 1099 form
date: 2026-12-03
phase: Act 5 · U23 the yearly yield build — U5's review, its P1 (b9-4, 2026-12-03, `8abba14b`)
modules: [src/ui/screens/profile/drawerHost.tsx, src/ui/shell/Shell.tsx, src/ui/yieldEstimateFlag.ts, src/ui/screens/profile/profileView.ts]
tags: [stable-id, stale-index, positional-address, id-fallback, named-and-missing, door, drawer-target, liveDoor, accountId, committed-draft, live-draft, answered-draft, re-figure-window, delete, insert, wrong-record, open-nothing, resolve-at-open, yield-estimate, add-them, account-gone, calm-but-wrong]
---

## Problem

U5 of the yearly yield build put an estimate line under the readouts that rest on a brokerage account's guessed
interest and dividends (Health Care's marketplace fact and Medicare step card, Tax → Details' Medicare table), with an
"Add them" link that opens THAT account's drawer at its 1099 form. The lines are built from the committed answer's
draft (`yieldEstimateFlags(committedAnswer.draft, readOnly)` in `src/ui/shell/Shell.tsx`); the drawer opens on the live
draft, which the household may have edited since. Each link's door carries the account's place in the list (`index`)
and its stable id (`accountId`). The first build looked the id up in the live list and, when it missed, fell back to the
index. The xhigh adversary's P1: delete the account (the link opens on the Net Worth side, which has Delete), and until
the re-figure lands the page still draws the committed line and its link, dimmed but clickable. The id is gone, the old
index now holds whichever account moved into that place, and the link opens that one at its 1099 form, under a line
that named the deleted account.

## Root Cause

The door's address was minted in one list and used in another. A place in a list is an address only in the list it
was read from: after a delete or an insert it names whoever sits there now. The fallback treated "the id isn't found"
the same as "no id was given", and those are different cases. A door with no id (Profile's own doors) is minted from
the live list at the moment of the click, so its place is current and safe to read. A door whose id names an account
that no longer exists has no right account to open, and the old place picks a neighbour.

## Fix

`liveDoor(target, accounts)` in `src/ui/screens/profile/drawerHost.tsx` (`8abba14b`): a door that is not an account's,
or names no id, passes unchanged; a door with an id opens that account wherever it now sits, and resolves to `null`
when it is gone (never another account, never a new one). Both the shell's doors (`openLiveDoor` in `Shell.tsx`) and
the drawer host (`DrawerFor`) read it; on `null` the host renders `NoDrawer`, which lets go of its open state at once.
`DrawerFor` resolves the door once, at open, so a Delete inside the drawer closes it through its own exit instead of
swapping the drawer out mid-close. Pinned in `src/ui/__tests__/yieldEstimateFlag.test.tsx`: an account added before
it (the stale index 1 now holds the new one, and the door finds its account at index 2), and the account deleted (the
stale index 1 holds a different account; no drawer opens, the host is let go, the draft is untouched). A door with no
id keeps its place.

## Key Insight

When a reference crosses from one copy of a list to another (a committed answer to the live draft, a saved what-if to
today's plan, a filtered list to the full one), carry a stable id and look it up in the list you act on. "Named and
missing" is its own case: do nothing, or refuse by name. Never fall back to the old place, which quietly picks a
different record. A fallback to the place is right only for a reference that never had an id. The tell is a lookup
shaped like "find by id, else use the stored index". Test both moves: an insert proves the id wins over the place, a
delete proves nothing opens.

## Also Applies To

- `src/intake/whatIf.ts` already held this rule before U5: a kept what-if names its account, budget line or one-time
  item by id and refuses `account-gone`, `line-gone` or `one-time-gone` when the id misses. A new door to a record
  should copy that shape instead of inventing its own lookup.
- `docs/landmines.md`, the held look instrument (`screenById` in `e2e/held/rc-look.spec.ts`): index lookups into the
  `RC_ONLY`-filtered list once shot Social Security under the name "health-care". The same address used in a list it
  was not read from ([[168]] tells that story).
- [[056]]: describers must read the answered draft. This is its other half: an action launched from a description of
  the answered draft acts on the live one, so its address must be looked up again there.
- [[180]]: `liveDoor` is one function the shell and the drawer host both call, so no host that opens the drawer skips it.
- Any later door from a readout to a list item: an income, a one-time item, a budget line, a person.
