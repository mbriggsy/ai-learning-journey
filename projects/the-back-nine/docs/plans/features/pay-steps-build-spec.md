# Pay that changes before the main job ends: the spec (lane pay-steps, 2026-12-29)

On a working person's pay card he can say "From 2028, $60,000 a year": more or less than today, several times. The date, the odds, the tax,
the year tables and every page follow. Left blank, today's answer does not move by a cent. It closes the open half of the register's
*Pay is one steady figure all the way to the stop date…* and amends R31.

## Settled by the owner (not to be reopened)

- Saved per person as dated changes: a calendar year and a whole yearly figure in today's dollars. Never an amount added, never a percent.
- A change to $0 is refused. That is a stop, and B9 finds the stop.
- The smaller job after the first stop stays as it is. Pay changes end when the main job ends.
- No growth curve, no bonus field, no second job, no "% of pay", no lever in the what-if tray.
- One worker or two. A retired plan shows nothing.

## Measured first

Everyone's pay changes three years before the plan's date (or, with no date in ten years, before its tenth year), at the final tier. Each cell is the first
stop on track, in years from today, and the share of futures at today's date.

| Seed (pay) | No change | A raise of a fifth | Halved |
|---|---|---|---|
| `dip` ($75,000, $35,000) | 6, 90.8% | 6, 90.8% | **7**, 90.3% |
| `tablewidest` ($262,000, $188,000) | 9, 92.0% | 9, 92.0% | **10**, 89.3% |
| `datenc` ($120,000), changed after 1 year | 1, 92.2% | 1, 92.2% | 1, 92.2% (93.0% against 93.3% a year later) |
| `date65` ($120,000), changed after 1 year | 0, 90.8% | 0, 90.8% | 0, 90.8% (93.5% against 93.7% two years later) |
| `date` ($150,000), tenth year | none, 86.5% | none, 86.4% | none, 85.5% |
| `datesolo` ($150,000), tenth year | none, 85.3% | none, 85.2% | none, 84.1% |
| `dateborder` ($95,000, $85,000), tenth year | none, 82.2% | none, 81.8% | none, 82.2% |

- **A cut moves the date where the plan is near the line,** by a year here.
- **A raise alone does not help.** B9 counts money left over as spent, unless the plan saves it, and then never more than the first year's amount. A raise can cost a little: Medicare's surcharge
  reads it two years later. So the drawer says what the extra pay does, and that deposits are changed on the account.

## How it works

1. **Saved** (shape 52, label only): `PersonInputsV3.paySteps?: readonly PayStep[]`, `PayStep = { fromYear, payReal }`. The codec takes at least one
   change, whole years rising, each above $0, and only on someone still working. It never judges a year against the plan's first year or the stop.
   A copy at shape 51 would pay today's figure every year and say nothing, so `docs/architecture.md` §7.3 rule (a) owes the bump. The floor
   rises to 52 in its own commit.
2. **One reader of the saved form**, `src/shared/paySteps.ts`: `payStepIn(p, year)`, `payInCalendarYear(p, year)`, `payAsOfYear(p, year)`.
3. **The engine's form** is `PersonInputs.paySteps?: readonly { fromAge, payReal }[]`, in ages like `laterPay`, because the engine's people carry no
   calendar. `buildPeople` (intake) is the one place that makes it: the first year's pay from the one reader, then the changes after the first year. No change,
   no key. `PersonInputsV3` omits the engine's key and declares its own.
4. **One reader in the engine**, `payInYear(pay, t)`. `PayByYear` gains a third member, `{ first, changes }`, made only where changes exist. The other two
   members stay exactly as they are: the smaller job's object is inside what the solver's fingerprint hashes, so a new shape there would tell him a
   saved recommendation is out of date when nothing moved. `payByYearOf(person)` composes it: today's pay, the changes before the smaller job starts, then the smaller job.
5. **The date search** cuts each person's changes at the end of their main job for the stop it tests: the first stop, or their own later stop where the same job goes on.
   A stop before every change so builds the very run a plan with none does. No refusal is ever tied to the stop: one refused stop would take the whole date down.
6. **Medicare's income** is worked out per year in `medicareIncomeByYear`: the entered figure (today's pay plus interest), less today's pay, plus that year's.
   Where the pay is today's, the figure itself, to the bit. This is the one reader the type can't catch, since it holds a plain number.
7. **`validateParams` refuses** changes out of order, at or before today's age, at $0, or without the accumulation construct (whose working-year rules price them).
8. **The money picture** ends at the first stop or where the smaller job starts, read from `laterPay`, never at a change of pay. Two reasons join its list: `payUp`, which can't make a year short,
   and `payDown`, which can. The engine sees both itself. In a year where pay moved too, the test for "money moved out of pre-tax raises the tax" compares the tax at the pay of the year before.
9. **The plan's move to a later year** (`asOfYear`): the last change reached becomes today's pay, also for someone whose birth year is still blank; later ones stay. The page and the balances drawer say
   "A change you entered in Alex's pay has started. From 2028, B9 uses that pay."
10. **Still working → stopped** on the family card drops the changes, as it drops the pay.

Readers that go year by year already and need nothing: cash, income tax, payroll tax (each year's own wage limit, the extra Medicare tax on the return's pay together), the marketplace discount's income, the earnings test, Roth
frames, conversions and gains on top of pay, the surtax, a death before the stop, state tax. Each gets a figure worked by hand in the tests.

## The page

- **The pay drawer** (Profile → Income, and setup's Income step, which is the same drawer): under the pay box, "Pay from a later year", rows of *From year* and *Yearly pay* (or *Monthly pay*, by the drawer's own choice), "Add a change" and Delete.
  Copied from the deposit rows. Turning the month or year choice over rereads the rows with the box.
- **Refused at Save, on its own box:** a blank year, a year outside the plan, two changes in one year, a blank pay, a pay that shows as $0 ("Enter pay above $0. If work stops that year, don't add a change: B9 finds the year you can stop.").
- **Said once, in this drawer, only where it applies:**
  - deposits go in: they don't follow the pay, and where to change them; and the first year in which that person's deposits are more than the pay, or their 401(k) and 403(b) deposits are (the law holds those to pay);
  - pay falls: a health plan at work can end with full-time hours, and B9 keeps it until work stops; the Social Security figure stays as typed, and the real one can be lower;
  - pay rises: the extra counts as spent, unless it covers a short year;
  - his state's tax on pay sits inside Expenses while you work: that figure doesn't move with pay;
  - a smaller job follows: it takes the place of the changes from the first stop;
  - the working years that come up short from the first change on, and the worst of them, off the money picture (the deposits drawer's own reader, shared).
- **The Income card, Blueprint, paper:** a row for each change ("From 2028 · $60,000").
- **Sentences that call pay steady become true in both states**, one wording each, no branch: the pay drawer's line on raises and its line on a one-time bonus; Settings' line on steady pay; the deposits drawer's reason for a short year; "the same job, at the same pay" (the later-stop choice, its card, the line over the pages).

## What it does not do, said or recorded

- A raise adds nothing to the left over a plan saves (`workingYearCredit` holds each year to the first year's figure): cautious.
- B9 does not hold deposits to pay in any year, today's included. It warns and prices them as typed: the year reads short, cautious.
- A premium taken before tax stays one figure. In a year whose pay is lower than it, each tax reads $0 of pay, never less.
- Pay changes on January 1 of the year named. A change in July is entered as that year's whole pay, then the next year's.

## Units

1. The engine's and the saved form's types, the reader, every engine reader, intake, the money picture. `engine identity: predicts none`.
2. Shape 52 (codec, pins, architecture). Then the floor, alone.
3. The move to a new year.
4. The drawer, the cards, the words.
5. Docs: R31, the accumulation record, the RightCapital map, the register closes, the deposits record, `app-words.md`. This file becomes the record.

No pricing-ledger row and no solver version: both rules owe one only where a saved household's answer can move, and no saved plan holds a change.

## Proof

- **No key, same run:** every dev seed's inputs and outputs, `engine:identity`-style, against the base commit.
- **By hand, from the printed law,** never from the engine's formula: payroll tax either side of the wage limit and with the extra Medicare tax; income tax; a pay cut's short year; the surcharge two years after; the earnings test; the marketplace discount beside pay; a death before the stop.
- A change equal to today's pay runs to the bit as none. A stop before the change runs to the bit as none. The smaller job wins from the first stop; the same job keeps the changes to its own stop.
