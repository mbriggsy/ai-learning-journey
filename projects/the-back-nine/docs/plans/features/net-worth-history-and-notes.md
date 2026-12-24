# Net worth history, and notes on the plan: the record

Built 2026-12-23 on branch `wt-lane-i`, from the tower's brief. RightCapital's pages are Balance Sheet → Historical and the More
menu's Notes.

## What he gets

- **Dashboard → Balance Sheet → History:** what his accounts held, one point for each month in which he entered a balance or
  deleted an account, as a line and a table (date, total, change). With one point it is a sentence, until a later month adds one.
- **Profile → Notes:** one box for his own words about the plan, saved with it.

## The rule for the history (`balanceHistory`, `src/store/balanceDates.ts`)

- Nothing new is saved for an account he keeps. The points come from the day on each balance and the balances it replaced.
- One point a month, the month's last day with an entry. A setup entered over three days is one point, not a climb.
- An account not entered again keeps its last balance. Each balance is rounded to the dollar, then summed, as on every page,
  so the newest point is the Current tab's total wherever every balance has a day.
- An account first counted later than the first point is named on the row where it joins, with its balance; a deleted one is
  named on the row where it leaves. Both can move a total with no money made or lost.
- What the totals leave out is named: an account that has never had a balance, and one with money and no day (one a what-if
  added; one in a setup kept from before balances had days). An account whose balance he cleared counts at an earlier one,
  and is named for that.
- A clock set back never makes an old balance the newest: a replaced one is read as of the day of the one that replaced it.
- **A deleted account keeps its past** (`deletedAccounts`): without it every earlier total would fall. `deleteAccount` writes it,
  with the name the screens showed, where one of its balances is from an earlier month. It counts $0 from the day it is deleted.
  History lists each, with a Delete for one kept by mistake.

## Notes (`planNotes`)

- Plain text, at most `PLAN_NOTES_MAX` characters, never blank. The box and the codec read the one limit; it may only rise.
- No Save button on the page. The box writes the plan when he leaves it or the page, since moving between pages asks
  nothing. The plan's
  own Save keeps it.

## Neither field reaches a run

No params builder reads either, and both pages write with `model.update`, which asks for no answer.
`historyAndNotesInert.test.ts` builds the inputs of every dev seed and aged plant with and without them, byte for byte.

## Forks taken

- It is not net worth. B9 holds no home value and keeps no past loan balance, so the tab says "your accounts" and says what it
  leaves out.
- Each total is in the dollars of its own day, and the tab says so. It is never restated.
- No typing in of totals from before B9.
- A wrong balance put right in a later month stays in the history. He can delete a deleted account's past, but not one figure
  of an account he keeps.
- A deletion is a point of its own. Otherwise the newest point would hold money the Current tab does not.

## Where the saved-shape number, 32, is typed

One step for the lane. To renumber, change each of these and nothing else:

- `src/shared/model.ts`: `CURRENT_SCHEMA_VERSION`, the step list and the field list above and below it, and the comments on
  `DeletedAccount`, `deletedAccounts` and `planNotes`.
- `src/shared/scenarioCodec.ts`: the ladder header, the field-generation line under it, `versionThirtyTwoFieldIn`, the comments on the
  two field checks and on `checkDeletedAccount`, and the step itself.
- `src/store/memoryModel.ts`: one comment.
- `docs/architecture.md`: the older-reader paragraph and the ladder diagram.
- Tests: `scenarioCodec.test.ts` (`WITH_V32`, the pin at 32, the two tests after it, the list of steps), `session.test.ts` (two literals),
  `scenarioFromDraft.test.ts` (one), `setupDraft.test.ts` (the last test), and the floor, `schemaVersionFloor.test.ts`.
