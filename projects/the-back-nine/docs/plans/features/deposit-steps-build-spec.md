# Deposits that step up or stop (lane savesteps, 2026-12-24)

**What he gets.** On an account's deposits he can say "from 2030, $X a year": more, less, or $0, several times. His date, his odds and the yearly tables follow.
Blank, every plan builds the run it does today, to the byte. No engine-loop change, no ledger row, no solver number. Saved shape 42 to 43.

## 1. The saved fact
`EnteredAccount.depositSteps?: readonly DepositStep[]`, `DepositStep = { fromYear, annualContribution, employerMatchAnnual?, hsaEmployerAnnual? }` (`src/shared/model.ts`).
Whole figures in today's dollars, never a difference. Calendar years, strictly rising. An absent employer figure is NONE from that year, never "as before".
`checkEnteredAccount` (`src/shared/scenarioCodec.ts`) refuses: an empty list; years that are not whole or do not rise; a dollar out of range; an employer match off an employer plan, an
HSA employer dollar off an HSA; any list on an inherited IRA; any list on a kept what-if's `new-account` lever. Label-only step 42 to 43 refuses first a plan labelled 3 to 42 that carries one.
Files as in `ec16af82c`. The version floor rises in its own commit after it.

## 2. One reader
`src/shared/depositSteps.ts`: `depositsInYear(account, calendarYear)` gives `{ own, match, employerHsa }` (each a number or `undefined`, exactly as stored), from the last step with
`fromYear <= calendarYear`, else today's three figures. `everDeposits(account)`: does any figure, today's or a step's, exceed $0. `depositStepYears(accounts)`.
Every place that needs a year's deposit goes through it. A step equal to today's figures builds the same run to the bit, because each year does the same arithmetic on the same numbers.

## 3. Intake
1. `contributionChannelsFor` (`src/intake/intakeMap.ts`): own, match with its yearly cap, employer HSA, each year from the reader.
2. `familyScaleAt`: the sum the limit is held against is that year's. New argument: the sim-year whose DEPOSITS are used, default the year itself.
   `catchUpStepDowns` compares year t's room with year t-1's on year t's deposits, so a step is never told as "a catch-up limit ends".
3. `workingYearsContribute` and `figuresToCheck` (`src/ui/planMove.ts`) read `everDeposits`; `makesHsaDeposits` (`src/ui/screens/tax/taxEstimateView.ts`) counts an own HSA step above $0.
4. `src/intake/sanity.ts`, both ceiling rules: today's check stays as it is. Then, for each working person and each family, every step year of any of that person's accounts of the family:
   the combined deposits of that year against `contributionCeilingInYear` at that year's age on the plan's own price frame. The violation lands on each account that has a step in that year
   (`enteredAccounts.i.depositSteps.k.annualContribution`), and says the year and the limit. The 415(c) rule does the same per account (`...employerMatchAnnual`).
   Later limits are in today's dollars, so an HSA step at today's full limit with the $1,000 catch-up can be a few dollars over: refused with that year's limit.
   `accountForm.ts`'s own pre-check stays on today's figures; the rule judges the steps on every Save.
5. `src/intake/whatIf.ts`: the deposits lever writes today's figures and leaves the steps (the spread does it). Its limit check's touched fields grow by the step fields of every account of
   the same person and family. A violation on a sibling's step names the lever's own account.

## 4. A move, an edit
- `asOfYear` (`src/store/setupDraft.ts`): the last step with `fromYear <= year` becomes today's figures (an absent employer figure removes the old one), passed steps go, an emptied list is absent.
- `leversAsOfYear`: a deposits lever whose account had a step reached by the move is dropped: it changed the deposit only up to that step. An empty bundle is legal (it is the plan).
  `useWhatIf.ts` calls it after the plan moved, so it keeps the draft it last saw and passes that one's accounts.
- `buildAccount` (`src/intake/accountForm.ts`): the form carries the steps. Kept only for a working owner and a kind that takes deposits, each employer figure only on its kind.
  `depositPeriod` rides beside a step too. The holdings drawer carries them unchanged. `withDepositPeriod` rereads the steps' boxes with the others.

## 5. The money picture (`src/engine/workingYearLedger.ts`, `intakeMap.workingYearDraftEvents`)
Three draft event codes, for a person with a step in that year, on the scaled own deposits (match and employer HSA out), at the cent:
- `depositsUp`: what they entered rises and the line rises. Can lower the bottom line.
- `depositsDown`: what they entered falls and the line falls. Cannot.
- `depositsLessPretax`: the own pre-tax part falls, the rest rises, and the total does not rise. Can: it raises the tax. (The brief names the case; without a code of its own a year it makes short
  would be blamed on prices.)
Words in `src/intake/workingYearLedgerRows.ts` and `copy.ts`.

## 6. Screens
- **Account drawer** (`AccountDrawer.tsx`, a new `DepositStepsFields.tsx`; pure half `depositStepFields.ts`), under the deposit boxes, for a working owner on a kind that takes deposits:
  a row per change (From year, Deposit, the employer's figure on a plan or an HSA, Remove) and "Add a change". Boxes follow the drawer's month or year.
  Refused at Save, on the box: no year; a year not after the plan's first or past its last; the same year twice; no deposit; no employer figure where the one before it is above $0.
  On a deposit at or above the one before, the employer box opens with the figure before; below it, the box is blank and asked. A box he typed in is never changed.
- A lower deposit prints the tray's "B9 counts that money as spent" line. Where the picture (`workingYearLedgerForRun` on the draft this Save would write) shows a short year from the first change on, the
  drawer says the first one, its amount, that savings pay it, and that B9 keeps pay the same. Picture `'unknown'`: nothing.
- **Savings card** (`profileView.ts`) and Blueprint (it reads the same cards): a row per change.
- **Tray** (`trayView.ts`): the deposit row says from which year the plan's own figure takes over. No lever for changes; a new account takes none.

## 7. Proof
Blank: built params, events and picture of every dev seed and aged plant equal main's, with one planted dollar as control. By hand from printed IRS and SSA figures: yearly lists for up, down, stop,
start from $0; a pre-tax and a Roth rise of $6,000; a rise that makes a year short to the dollar; age 50 in the step's year taken, the year before refused; two accounts sharing a limit; the match over
its cap. The marketplace discount moves from the step's year only. A saved left over: a rise lowers that year's credit, a stop never lifts it. A stop never brings the date sooner; a Roth rise paid
wholly from a brokerage account adds nothing to that year's savings. A move to the year before, of and after a step. The tray row and Apply. Work that stops before the step.
Whole suite once, typecheck, lint, e2e typecheck, build, doc-stats, the fit arms of the drawer, Savings, Blueprint, Expenses' picture and the tray; pictures at 1440x731 and 390x844.

## 8. Docs
R31 (`docs/product.md`), the map's Savings row, `docs/decisions/accumulation-fuck-off-date.md` (the no-raise line), `docs/architecture.md` §7.3 and its ladder.

## Not here
A saved-or-spent answer for freed money, pay changes, an escalation rate, "% of pay", "Max", any change to the pay check, a lever for the changes.
