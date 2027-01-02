---
title: "A whole saved plan with one damaged password record was sent to \"restore from a backup\", though the other password still opened it"
date: 2027-01-02
phase: the saved plan's repairs (b9-168, 2026-12-23)
modules: [src/store/session.ts, src/store/db.ts, src/ui/SetRecoveryWord.tsx, src/ui/App.tsx]
tags: [vault, saved-plan, records, passphraseWrap, recoveryWrap, damaged, partial-loss, lost-credential, other-credential, needsRecoveryWord, setRecoveryWrap, view-only, second-tab, exportBackup, asOpenedHere, backup-file, stale-copy, null-record]
---

## Problem

A saved plan is three records in the browser: the plan itself, the key the passphrase opens, and the same key as the
recovery word opens it. The app knew two states, whole and damaged. With the plan whole and one key record damaged, it
told the person to restore from a backup. The other password still opened the plan that was there, and a backup can be
older, or not exist.

The same look found a second fault. A view-only tab offers to save a backup file, and it read the plan once, when it was
unlocked. The other tab may have saved since, so the file could hold an older plan and not say so.

## Root Cause

"Damaged" was one word for several losses. The check asked whether all three records were good. It never asked what the
good ones could still do. The view-only tab is the same mistake in time: it treated what it had read as what is stored.

## Fix

- `aa7701b33`: the password that is left opens the plan, and the lost one is set again before the plan is shown. Nothing is
  written until the plan has been decrypted and read under that key. No write ever puts an empty record. A tab that slept
  with the old recovery record is refused, so it can't put the old word back.
- `73ad5a3ef`: a view-only tab's file holds the plan stored now, wherever the tab's own key opens it. Where it can't, the
  file holds the tab's own copy and the page says it may be older (`asOpenedHere`).

## Key Insight

When one thing is saved as several records, "whole or damaged" is not enough. Make the table: one row for each record, lost
alone, and ask who can still open the thing and what puts the lost record back. "Restore from a backup" is the answer only
for the rows where nobody can. Then ask the same of every other copy, such as an open tab or a backup file: it may be the
last good one, so nothing may delete or write over the plan before it has been asked.

Whatever a tab hands out comes from the stored record, or it says how old it may be.

## Also Applies To

- [[049]]: both ways into the vault must be checked whenever a rule about its keys changes.
- [[223]]: a write that clears its store deletes another tab's record just as quietly.
- [[150]]: a record a newer build wrote can look damaged to an older one. Raise the database version when a record's shape
  changes, or the repair writes over a good key.
- Anything kept in parts: an index beside its data, a plan beside its dated balances.
