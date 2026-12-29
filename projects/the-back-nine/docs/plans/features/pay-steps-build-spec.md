# Pay that changes before the main job ends: the record (lane pay-steps, built 2026-12-29)

On a working person's pay card he can say "From 2028, $60,000 a year": more or less than today, several times. The date, the odds, the tax, the
year tables and every page follow. Left blank, nothing moves. He ordered it on 2026-12-29. It closes the open half of the register's
*Pay is one steady figure all the way to the stop date…* and amends R31.

## Settled by the owner

- Saved per person as dated changes: a calendar year and a whole yearly figure in today's dollars. Never an amount added, never a percent.
- A change to $0 is refused. That is a stop, and B9 finds the stop.
- The smaller job after the first stop stays as it is. Pay changes end when the main job ends.
- No growth curve, no bonus field, no second job, no "% of pay", no lever in the what-if tray.

## What it does to an answer, measured

B9's own date search at its final tier, everyone's pay changed three years before today's date. Each cell is the date in years from today, then the share of futures at today's date and a year before it.

| Couple | No change | A raise of a fifth | Halved | The raise, and $8,000 more a year deposited |
|---|---|---|---|---|
| One worker, $150,000 (`date`, from 2033) | 10; 86.5%, 84.7% | 10; 86.4%, 84.7% | 10; 85.5%, 83.5%, two years short by up to $18,690 | **9**; 86.9%, 85.2% |
| Two, $75,000 and $35,000 (`dip`, from 2028) | 5; 86.5%, 80.7% | 5; 86.4%, 80.7% | 5; 86.6%, 80.7% | 5; 87.4%, 81.5% |

- **A raise alone does nothing for the date.** B9 counts money left over from pay as spent. A plan that saves it saves no more a year than its first year's. A raise can cost a little: Medicare's surcharge
  reads it two years later. So the drawer says where the extra goes, and that a deposit raised from the same year saves it. That is what moved a date.
- **A cut costs where it leaves a year short,** or years later (`dip` halved reads 96.7% against 98.5% at its tenth year). Where the pay left still covers the year, it costs nothing, and a smaller surcharge can help by a hair.

## How it works

- **Saved** (shape 52, label only): `paySteps` on a person. The codec takes at least one change, whole years rising, each above $0, only on someone still working. It never judges a year against the plan's first year or a stop.
- **Two readers, one a side.** `src/shared/paySteps.ts` reads the saved form by calendar year. `payInYear` (`src/engine/benefitYear.ts`) reads the run's, and `payByYearOf` composes it: today's pay, the changes, then
  the smaller job, which takes their place from its first year. Intake turns years into ages in one place, `buildPeople`, since the engine's people carry no calendar.
- **`PayByYear` gained a third member.** The smaller job's own one-change form stays as it was: it sits inside what a saved recommendation's fingerprint hashes, so a new shape there would call that recommendation out of date with nothing moved.
- **The date search cuts the changes at the end of the main job** for the stop it tests. A stop before the first change builds the run a plan with none does. Nothing refuses a change for being past the stop: one refused stop takes the whole date down.
- **Medicare's income** is re-based on each year's pay in `medicareIncomeByYear`. It holds a plain number, so the type can't catch a missed reader there.
- **The money picture runs on through a change** and names it: `payUp`, `payDown`. It ends only at the first stop or the smaller job. A raise is a reason for a short year only where the earnings test held back more for it and
  that and its taxes took more than it brought. Where pay moved too, "money moved out of pre-tax" is judged on the tax at the pay of the year before.
- **The plan's move to a later year** makes the last change reached today's pay, and the page and the balances drawer say so. A person has no id, so the line finds them by their place in the stored plan.
- **Work that stops drops the changes,** and a new job starts with none.

## The drawer

The rows are the deposit changes' own. What a change does shows only once there is one: deposits over the pay, the short years, where a raise's extra goes, then one list of what stays as entered (deposits and the match; health cover from work and the Social
Security benefit, where pay falls; state tax, where the working year's cost holds it).

## Picks

- **Deposits and the match don't follow the pay,** and the match is the rosy one: most follow a share of pay. The drawer says so, and names the first year they pass it. At work the law holds deposits and the match to the pay, a catch-up deposit apart. B9
  still counts them (an IRA's are held to all the pay in the plan, and named the same way), and with another pay in the house no year reads short, so the drawer says the answer can look better than it is.
- **Settings' line on steady pay is kept, reworded.** A change he doesn't enter still moves the check.
- **A change starts on January 1 of its year.** A raise in July is that year's whole pay, then the next year's.

## Not here

- Whether a traditional IRA deposit is deducted stays one answer for every year. A raise can carry a couple past the law's income line (rosy).
- The Roth catch-up line reads today's pay as last year's, as before: after a plan's move over a change, it can speak or go quiet a year early.
- A premium taken before tax stays one figure. In a year whose pay is under it, each tax reads $0 of pay, never less.

No pricing-ledger row and no solver version: both are owed only where a saved household's answer can move, and no saved plan held a change.

## Proof

- **No key, same run:** all 80 dev seeds against the commit it was built on: every input, the money picture, and the run at five stops (150 futures and the year table), equal to the bit. The aged plants were not in that run.
- **By hand, from the printed law:** `src/intake/__tests__/paySteps.test.ts` (payroll tax past the wage base and the extra Medicare tax's line, income tax, the 3.8% surtax, a conversion on top of pay, a short year, the surcharge two years on, a death before the stop), `payByYear.test.ts` and
  `laterStop.test.ts` in the engine (the earnings test, the two kinds of later stop, Medicare's income), the drawer's in `paySteps.test.tsx`, the move in `setupDraft.test.ts` and `planMove.test.ts`, the shape in `scenarioCodec.test.ts`.
- **The yearly loop costs no more:** the same couple, timed three times against the parent, no slower.
