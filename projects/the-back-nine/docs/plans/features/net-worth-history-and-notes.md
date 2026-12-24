# Net worth history, and notes on your plan: the build plan (lane-i, 2026-12-23)

Two items, one saved-shape step (`CURRENT_SCHEMA_VERSION` 29 to 30, or main's newest plus one at the last rebase). The brief is
`origin/tower/lane-i:projects/the-back-nine/docs/tower/lane-i.md`. No engine, ledger or solver change: `engine identity: predicts none`.

## What he gets
1. A third tab, **History**, on Dashboard, Balance Sheet: a line of what his accounts held, one point for each month in which he entered
   balances, and a table under it: day, total, change.
2. A page **Notes** under Profile: one text box, saved with the plan.

## 1. The saved shape (one commit)
Two optional top-level fields, absent when empty.
- `deletedAccounts?: readonly DeletedAccount[]`, `DeletedAccount = { name: string; kind: AccountKind; deletedOn: number; balances: readonly
  PastBalance[] }`, beside `PastBalance` (`src/shared/model.ts:3824`). `name` is the name the screen showed at the delete
  (`accountName`, `src/ui/screens/investment/investmentView.ts:77`), composed before the account leaves the list, since an unnamed account's name depends
  on the live list. No `id`: the tab deletes by position. `balances` holds every dated balance, the last one included.
- `planNotes?: string`, never blank, at most `PLAN_NOTES_MAX` = 20,000 characters (UTF-16 units, as `maxLength` counts), one constant in
  `src/shared/nameBounds.ts` that the box and the codec both read. Its comment says a saved limit may only rise.
- Codec (`src/shared/scenarioCodec.ts`): the two field checks after `mixPath`'s (line 2021); a deleted account needs a non-blank name, a known kind, a day in
  range and at least one balance; `[]` decodes as none, as `loans` does. The `if (version === 29)` block writes the literal 30 and refuses either field
  under an older label, in version 28's form.
- The other places: `SCENARIO_V3_FIELDS` and the version comments in `model.ts`; `memoryModel.ts:228`; `assumptionRegistry.ts:128`
  (`planNotes` profile, `deletedAccounts` internal); `factRegistry.ts:133` (`planNotes` elsewhere, a new home `'notes'`; `deletedAccounts`
  not a fact); `docs/architecture.md` (the older-reader paragraph after line 293, and the ladder diagram).
- Tests: `scenarioCodec.test.ts` (both `laterFields` lists, the steps list, the absolute pin at 30, refusals under 28 and 29, the bounds),
  `session.test.ts`, `scenarioFromDraft.test.ts`, `setupDraft.test.ts` (a setup kept at 29 opens as typed), `factRegistry.test.tsx`.
- The floor (`schemaVersionFloor.test.ts:26`) rises in its own commit after.

## 2. Neither field starts a run
- No params builder reads either. Two run keys hold the whole committed draft, so a note would move them: `draftToken` in
  `src/ui/workbench/whatIfRun.ts:278` and in `src/ui/workbench/stressRun.ts:62`. Both take a new `draftRunKey` (in `memoryModel.ts`, beside
  `draftIdentityKey`) that leaves the two fields out by name. `draftIdentityKey` stays whole: unsaved work needs it.
- The Notes page and the History tab's Delete write with `model.update` and no recompute (as `IntakeApp.tsx:727` does), never `commitEdit`,
  which asks for a run. `deleteAccount` keeps `commitEdit`: the plan did change.
- Proof, a new test file `src/ui/__tests__/historyAndNotesInert.test.ts`: every dev seed and aged plant, with and without both fields, builds the
  same run input, solve request, table requests and staleness exposure, byte for byte; $1 more in the first account moves them (so the check can
  fail). Plus arms in `whatIfRun.test.ts` and `stressRun.test.ts`, `memoryModel.test.ts`'s display-only edit (both fields added), and `resultSave.test.ts`
  (a note is unsaved work; edited back, it is not).

## 3. History
**The reader** (`src/store/balanceDates.ts`, pure): `balanceHistory(accounts, deleted)`.
- An account's dated balances: `pastBalances`, then `{ balanceAsOf, valueToday }` where both are there, sorted by day (the codec does not check order).
- The event days: every day a balance was entered, and every day an account was deleted.
- The total at a day: each account's newest balance on or before it, rounded to the dollar, then summed (as `investedKinds` does, so the last point equals
  the Current tab's total). A deleted account counts until the day before `deletedOn`, and $0 from it.
- One point per calendar month (UTC decode of a local epoch day, as `epochDayToCalendarYear` does): the month's last event day.
- Each point also carries what explains a jump: the accounts first counted at it, and the accounts deleted since the point before, with the balance each
  held. The brief asks for "an account with no balance yet at a point is named under it"; naming it once, at the point where it joins, says the same on one row
  and not on every row before.
- An account with a balance and no day (an account added by an applied what-if; a setup kept from before balances had days) is on no point: it is returned
  by name, and the tab says so. One that holds $0 is not named. An account still owing its balance is named by the page's existing line (`balancesOwedLine`), never shown as $0.

**The writer.** `deleteAccount(d, index, today)` (`accountFields.ts:691`, one caller, `AccountDrawer.tsx:274`) appends the account to `deletedAccounts` where
at least one of its balances is dated in an earlier calendar month than today's. Otherwise it only leaves the list, as now.

**The tab** (`balanceSheetView.ts`, `BalanceSheet.tsx`; `BalanceTab` gains `'history'`). The view gains `history` on both of its kinds:
- `none`: no dated balance. One sentence: it starts with the first balance he enters.
- `one`: no chart. "On December 23, 2026, your accounts held $X. The next point comes when you enter a balance in a later month." Plus the table's notes.
- `line`: the title "What your accounts held", the chart, the table (newest first: day, total, change; the oldest row's change says "First total"), the
  notes, the deleted accounts.
- All totals $0: the table without a chart.
- Notes under the chart, each once: "Each total is in the dollars of its own day. B9 takes no inflation out." / "An account you didn’t update keeps its last balance." / "A change
  includes what you put in and took out." / "This leaves out your loans and your home."
- The change column prints a sign and a figure, "No change" for zero. Colour carries nothing.
- Deleted accounts: name, its tax group and the day, its last balance, and a Delete with an ask in the row (the pattern is `DeleteAsk` in `PlanListDrawer.tsx:332`). The ask says
  earlier totals fall by what it held. No Delete on a read-only tab.
- The page's empty state draws no tabs today, so a plan whose last account is deleted could not reach its history. Where history is not `none`, the empty page draws the tabs Current and
  History.
- The existing test bans "net worth" from this view's words; the tab obeys it.

**The chart**: `src/viz/charts/historyOptions.ts` and `HistoryLine.tsx`, on `KindBars.tsx`'s pattern (Highcharts styled mode, one line with markers, a linear x axis in
days so the spacing is true, y from $0, no legend, the last total labelled, a tooltip on each point, ticks that name the month: first, last, and those between that
have room, fewer on the phone). CSS in `chartTheme.css` under `.b9-history`, by token.

## 4. Notes
- `ROUTE_ROWS` (`src/ui/shell/routes.ts:147`) gains `profile/notes`, last in Profile; `ProfileScreenId`, `PAGE_TITLE`, `PROFILE_SCREENS`. Every menu fills itself. Setup's stepper has its own list and
  does not get it.
- New `src/ui/kit/TextArea.tsx` (label, help, wired as `TextInput` is) and `src/ui/screens/profile/Notes.tsx`.
- **No Save button on the page.** The box writes the draft when he leaves it, as every kit input does; then the plan's own Save holds it, and the help line says so. A page with
  its own Save would lose typed text on any menu click, because `navigate` asks nothing. While the text on screen differs from the draft, `useUnsavedBufferHold` arms the
  browser's leave warning.
- Blank text removes the key. `maxLength` stops typing at the limit, and a line shows the count from 90% on, so a cut paste is never silent.
- A read-only tab prints the text (`whitespace-pre-wrap break-words`, React's escaping, never HTML), or says there are none.

## 5. Tests by hand figures
`balanceDates.test.ts`: three accounts, two updates, one deletion, a move to a new year, a balance corrected the same day; every total worked by hand in the test's comment.
One e2e arm in `rc-screens.spec.ts` under "RC16 · Balance Sheet", at both sizes: with the page's clock moved month by month, enter balances through the drawer three times and delete one account, then audit the History
chart's text and marks and the table's width. No new dev seed: a seed adds its cost to every loop over the seeds, and the drawer is the real path.

## 6. Docs in the same commit
`docs/research/rightcapital-ui-reference.md` (266 and the 2.22 left-out list), `docs/plans/6-rightcapital-ui-plan.md` (Historical; Notes in the left-out list; "no Notes link"), `docs/roadmap.md:160`,
`docs/product.md:77`, `balanceSheetView.ts`' and `profileView.ts`' headers, `model.ts:3787` ("Nothing reads it yet"). This file becomes the feature's short record, with no line citations.

## Forks taken
- Not net worth: the tab says "your accounts". Dollars of each day, never restated. No typing in of totals from before B9.
- A deletion day counts as an event day: otherwise the last point would hold money the Current tab does not.

## Order
Shape, inert proof and run keys; reader and writer; tab and chart; notes; e2e, pictures, docs; floor; one fresh reader; the whole unit suite in parts; the ready.
