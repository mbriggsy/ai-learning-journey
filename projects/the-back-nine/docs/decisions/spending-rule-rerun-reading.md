# Gap 9: the re-run on the second rails ruling, read line by line (2026-12-11)

> What this is. The second rails' council (`docs/decisions/spending-rule-council-reopen.md`, `wf_0d0cd43e-d31`) wrote
> its own stand lines and said what each failure reopens. The ruling was built (`03967452b`), measured again on all 20
> seeds with the skip on and off (`docs/decisions/spending-rule-measure.md`, from "The re-run on the ruling as built";
> `1f90b6f9e`, `d72db58c8`), and an independent verifier then attacked the method and the labels with its own code.
> This file is the short version for the next council: each line's count, what the verifier found the count to be, the
> pilot's reading, and what the ruling says the result reopens. The figures are the record's; the verifier's are named
> as the verifier's. No household can reach the rule.
>
> Every no-budget seed holds 60% of its spending: the measuring script's own figure, not a household's.
>
> **Ruled the same day** by the third rails' council (`wf_34779c0b-22a`; `docs/decisions/spending-rule-council-third.md`).
> This file is left as the council read it, but for one note under Q4: the council overruled the pilot's reading of the
> like-for-like count.

## In one paragraph

The build has no defect: the ruling's line 1 reads zero on every seed, by the script and by the verifier's own test.
Six of the ruling's lines fail as worded, and the dissent's run-out line is met, so under the ruling's own terms the
rails go back to council a third time. But the failures are of three different kinds, and the council should be asked
about each kind apart: (a) two small ones the ruling pre-registered remedies for (lines 4 and 5; both remedies are
measured below); (b) three that are RightCapital's own rule doing what it says (raises spend savings, and nothing cuts
after 80: line 6, Q3 and R5g); (c) two whose yardstick the verifier showed is not like for like (Q4 and R5g's
"times an ordinary year"; Q4 has since been counted like for like, and 9 of its 47 rows still fail).

## The verifier's check

Own script, sharing no analysis code with the measuring script: from each future's entered rows, rule-track rows and
year terms it replayed the whole settle (the hold, the anchor, the restart, the rails, the raise, the cut due, the
gate's two halves and the both-due choice, the skip, the steady-market savings) on 10 seeds and both settings
(`healthss`, `surplus`, `surpluswidestrelief`, `offtracktypical`, `mortgage`, `borderline`, `budget`, `healthgap` at
2,000 futures; `dip` and `datefixed` at 16,000). Its replay matched 2,757,178 rail rows, 2,621,901 multiplier rows and
every flag in every settled year, and every future's run-out year. Every count it re-ran reproduced. Not checked by
the verifier: the planted arms (2 to 5), Floor and Ceiling, lines 2, 3 and 7, Q2's two lines, and the other ten seeds.

What it corrected in the record's §17 and §18 (the counts stand; the words beside them did not):

1. **Line 4's worked row is a future coming back.** `healthss` future 3, year 9 carries a raise that same year, and
   the next year's multiplier is 1.0008. Five of the six `healthss` worked rows are raise years. On `healthss` years 4
   to 11, every future the line counts is raising in that year.
2. **Three seeds listed under the dissent's flip test are not the landing half.** `surpluswidestrelief` 12, `healthss`
   9 and `surplus` 8 are cuts held back by the build's both-due choice (the skip alone covered the landing year). The
   ruling's landing half proper is 0 on all three. The flip test still fails on `datefixed`.
3. **Q4's "defect to trace" rows are not defects.** See Q4 below.
4. **R5g's 7.75 times compares unlike years.** See R5g below.
5. **Line 4 on `surplus` fails only past the raise's age.** See line 4 below.
6. **Q3's 2-year line sits near its ceiling.** See Q3 below.

## Each line

### Q1 line 1: no cut or skip that buys nothing. HOLDS.

Zero cuts and zero skips taken from a covered watched year, and zero whose landing year is covered both with them and
with that one event taken out, on every seed and setting. The verifier's own strict test gives zero on its 10 seeds.
This is the line the build's one added reading exists for (a cut and a skip due in one year; the ruling's header).

### Q1 lines 2, 3 and 7. HOLD.

Line 2 (a cut at or under the plan with savings at or above the steady path): the worst year is 2 futures in 2,000
(`surplus`, year 10). Line 3: the steady lane fires nothing. Line 7: `surpluswidestrelief` future 12 carries only
held-back flags in years 2 to 5, and its restart's scale is exactly 1.

### Q1 line 4: futures stuck under the plan. FAILS as worded.

- The count: `healthss` 73 futures in year 26 (3.65%; skip off 60 in year 21, 3.00%); `surplus` 58 in year 19 (2.90%;
  skip off 33, 1.65%). The line is 1 in 100.
- What it is (the verifier, row by row): in each worst year every counted future is past 80, where no raise can fire.
  The multiplier got under 1 by skips alone in most of them with the skip on (`healthss` 48 of 73, `surplus` 30 of 58;
  the skip runs on past 80), and by cuts alone with it off. Once the year is covered the rule draws only premiums and
  tax while its centre still carries the plan's draw, so a raise needs savings 10% to 15% ahead and the rate under the
  level line; before 80 that mostly did not happen.
- Before 80, leaving out futures that are raising that same year: `healthss` 24 in its worst year (1.20%; skip off 29,
  1.45%), `surplus` 13 (0.65%; skip off 19, 0.95%).
- The pilot's reading: a real, small harm. A household whose income covers its spending sits under its plan for the
  rest of its life with savings ahead, and after 80 nothing can bring it back. The ruling pre-registered the remedy
  ("m returns to 1, never past it"); its numbers are below.

### Q1 line 5: covered-year raises. FAILS as worded.

- The count: `surpluswidestrelief` 110 futures in year 3 (5.50%, either setting); `datefixed` 201 in year 14 (1.26%;
  skip off 221, or 220 under the strictest reading of "m already at or above 1").
- What it is (the verifier): one-off first raises on good markets (savings 34% to 38% ahead of the steady path) in
  households whose income already exceeds their living spending. On `surpluswidestrelief` 640 futures have one and
  none has two: the next raise lands in a year that draws. The extra 10% comes out of income the engine drops as "not
  kept", never out of savings.
- The pilot's reading: the mirror of the cut that buys nothing, as the chair said, and smaller. It costs the plan's
  count nothing. Its one cost is that the screen would show spending above the plan paid for by income the tool does
  not track (the register's *A retired year's income above spending is dropped…*). The ruling pre-registered the
  remedy ("a raise whose landing year stays covered stops at m = 1"); its numbers are below.

### Q1 line 6: Guardrails lasts at least as often as the plan as entered. FAILS with the skip off, on two seeds.

- The count: `offtracktypical` 22.90% against 28.00% as entered; `mortgage` 43.15% against 47.40%. With the skip on
  both hold (29.40% and 51.65%).
- What it is (the verifier): the futures that last as entered and run out under the rule (188 and 255) all took
  raises first (a median of three, the first about four years in, with savings 34% to 36% ahead). Spending then stood
  a third above the plan for 15 to 20 years, and the drain arrived after 80, when no cut can fire. With the skip on,
  the skip's drift down offsets the raises.
- The pilot's reading: this is the rule's shape, and RightCapital's: raises with no cap and a cut that stops at 80.
  The ruling pre-registered no remedy. The letter does the same thing harder (`retired` falls from 9 of 10 to 6;
  below). It is a question for the council, with R5m's once-per-crossing flip (arm 5) already measured: that arm moves
  `offtracktypical` 3 to 4 of 10 and `mortgage` 5 to 6.

### Q2: the restart's scale. BOTH LINES HOLD.

Cuts of result (i)'s kind after a first-death restart stay under 1 in 100 in every year. Restarts scaling under one
half: at most 3.53% (`date65`), against the line of 4.4%. No bound is needed, as the ruling expected.

### Q3: the letter arm. THE DISSENT'S LINE IS MET.

- The count: over the futures that run out with no cut first under the rebuilt rule, the median run-out age is later
  under RightCapital's rule to the letter by 2.0 years on `borderline` (95.0 to 97.0; skip off 3.0) and 3.0 on
  `budget` (94.0 to 97.0; skip off 3.0). The line was 2 years on either seed.
- What it is (the verifier): the population and its medians reproduce, and "no cut first" selects the same futures
  under three readings. Under the record's reading a future cannot count later than its own last living year, whose
  median is 97 to 98 on these seeds, so the letter's medians (96 to 97) sit at that ceiling: the line is met because
  the letter carries most of these households to the end of their lives.
- Both costs, measured (the record's "The letter arm's costs"; not checked by the verifier):
  - where the letter helps: it lasts in 98.45% of futures on `borderline` and 94.50% on `budget`, against 89.95% and
    89.45% rebuilt and 68.15% and 70.10% as entered, by cutting in 63% to 84% of their futures (rebuilt: 14% to 43%),
    with a deeper 1-in-10 year (64.1% of the plan against 73.3% on `borderline`);
  - where it harms: on `retired` it lasts in 61.10% (6 of 10; skip off 51.95%, 5 of 10) against 88.05% as entered and
    99.10% rebuilt. Every future takes a raise, 98.32% of claim years raise, and the typical future spends 129% to
    133% of the plan in its 70s. On `date65` it lasts in 88.73% (skip off 80.44%, 8 of 10) against 92.29% as entered,
    with the typical future at 146.5% of the plan at 75.
- What the ruling says: a win goes back to council as a named conflict with R5p, never the letter by itself.

### Q4: single kinds of plan-event year. FAILS as worded; the yardstick is not like for like.

- The count: 47 rows (a kind of year, an event, a split) over 2 times the ordinary rate with at least 50 events where
  the multiplier is not 1, on 13 seeds, by the year fired (55 by the year landed).
- The "defect to trace" rows (over 2 times at m = 1 with the two passes identical): the measuring seat checked the
  ruling's premise in all 1,290,987 such years and it holds for the centre. The verifier traced two rows and found no
  defect:
  - `dip`, a person turning 65 (2.92 times): the level line holds raises back in the two years before 65 (855 and
    1,707 futures), premiums fall at 65, and 2,162 of 2,182 waiting futures raise that year. A planned step releasing
    a raise the level cap held back is what the amended R5p already says.
  - `datefixed`, a claim starting, skip off (2.83 times): from the next year on R5n's gate holds back nearly every
    cut (634, 2,705, 2,799 and 2,796 due in years 6 to 9, none taken), so the "ordinary years" pool is full of years
    where a cut is forbidden. Against the one ungated neighbour it is 1.23 times.
- The pilot's reading: the line as the ruling wrote it compares each kind of year with every other year, and that
  pool mixes years where the event cannot fire (the gate, the level line, the two ages) with years where savings have
  had more or less time to drift. The verifier did not re-test the 47 rows where the multiplier is not 1, so nothing
  here clears them. The council should be given a like-for-like yardstick before it weighs this line: the same kind of
  year against neighbours on the same side of each age, with gated years out of the pool. The living-ratio arm (Q4's
  pre-registered remedy, arm 4) is measured and fails lines 4, 5 and 6 and this line too.
- **The like-for-like count (added 2026-12-11, b9-79; the record's "Q4's reopen line, counted like for like"; the
  script's own count, with its proofs there, not checked by an independent verifier and no row traced).** Both sides
  are only the years open to the event: the rule read rails, not the start year, the rails' age under 80, and for a
  cut R5n's gate would let one through. The yardstick is the open years next to a year of that kind in the same
  future. Of the 47 rows, **35 read at or under 2 times** (0.88 to 1.94; as worded 2.01 to 10.51), **9 are still
  over** (2.04 to 3.10, on six seeds), and 3 are survivor-year rows, which have no such neighbour. The 9:
  - six are raises with spending under the plan, back toward it: a claim starting on `health` and `healthline` (2.06
    to 2.31 times, both settings) and a person turning 65 on `dip` (2.38; skip off 2.86);
  - two are cuts with spending already under the plan, skip on only: `surplus` at the first required withdrawal (3.10
    times: 130 cuts in 668 open years against 86 in 1,369; 13.25 as worded) and `date65` at a claim starting (2.04:
    2,363 in 14,087 against 800 in 9,714);
  - one is cuts with spending above the plan: `datefixed` at a claim starting (2.08; skip off 1.74).
  In the m = 1 column where the two passes are identical, 6 rows read over 2 times their neighbours (2.07 to 2.65),
  all raises at a person turning 65 or a claim starting, and no cuts. There the checked premise leaves a plan event
  one path to the rule, the level line on raises, which the amended R5p allows (a deduction, not a trace).
- The pilot's reading of the count: most of Q4's failure was the yardstick, and what is left is small and mostly
  benign in direction. The two rows that are not benign are the cuts under the plan, in years where, by the amended
  R5p, a planned step's neutrality is no longer exact (neither row is traced). The stronger one (3.10 times) is 130
  cuts on one seed; the other sits at the line (2.04). The line still fails as a line.
- **Overruled by the third council (the Honesty Hawk's veto, conceded by every seat).** The count stands; the pilot's
  reading of it does not. A neighbour is one year after a step that persists (a claim, Medicare at 65, required
  withdrawals), so it carries the same shifted test and the ratio cancels the breach it was meant to catch: on
  `datefixed`, first-required-withdrawal cuts read 0.94 times neighbours that themselves cut in 71.17% of open years,
  against 30.51% for open ordinary years. No ratio clears a row. All 47 stay open until the ruling's line H1 (the plan
  event's own dollars taken out of the year, and the rails tested again) reads.

### Q5, R5g: the survivor's age after the first death. FAILS as worded; like for like it is about 1.6 times.

- The count: survivor-year cuts where the multiplier is above 1, by the year fired: `healthgap` 7.75 times an ordinary
  year (763 cuts; skip off 4.15 times, 1,321) and `offtracktypical` 4.35 times (55). With R5g as it was before the
  ruling (arm 2) no survivor-year kind is over the line, and `healthgap` reads 8 of 10 where the flip reads 9.
- What it is (the verifier, on `healthgap`, where the survivor is 21 years younger): 685 of the 763 cuts fall in years
  the dead first person would be 80 or older, so they exist only because of the flip. An ordinary year with the
  multiplier above 1 is one picked for good markets, so it is the wrong yardstick; against fresh-start years (m = 1,
  the passes identical, matched on years since the start or the restart and on the side of 80) the skip-off cuts read
  1.58 times. By cause, each counted only if it alone explains the cut: the markets alone 533 (skip off 761); the
  rule's own spending above the plan after the restart alone 104 (267), cuts that would cross on a steady market
  because the restarted steady path steps on the entered dollars while the rule draws up to 2.8 times them; both
  needed 125 (281).
- What the ruling says: if the survivor years fail, the flip waits on the Q2/Q4 remedy and is re-measured with it; the
  fix goes in the centre, never in a dead person's clock.
- The pilot's reading: the flip does what the ruling wanted (a 40-year-old survivor is not left without a cut rail for
  21 years), and most of what the line caught is the yardstick. What is real is the 104 and 267: after a restart with
  the multiplier above 1, the rule cuts on a steady market. That is a question about the restart's centre for the
  council, not about whose age.

### The dissent's flip test (gate on the watched year only). NOT MET, on one seed.

The landing half alone held back a cut in 5,444 of 16,000 futures in `datefixed`'s year 6 (34%; the verifier's count,
with 24 more held back by the both-due choice), and in 2 of 2,000 on `health` and `healthline` (exactly 1 in 1,000;
not re-run by the verifier). On `datefixed` year 6 is the last year the plan draws for living spending (a need of
+$357) and year 7 the first it does not (−$156), with nothing cuttable from year 4 on: nearly all of those held-back
cuts were at a multiplier of 1 or less, where a cut lowers no spending in any year, and what the landing half changed
is the multiplier's later path, not year 7's draw. So the both-years gate stays as ruled, on thin evidence either way.

## The two pre-registered remedies, measured

Three planted arms on all 20 seeds and both settings (the record's remedies section; each plant seen to land and
restored to the committed file's hash; not checked by the verifier). The readings the words left open are written in
that section; the two that matter: remedy 4 sets the multiplier to exactly 1 as the year's result, so a raise fired
the same year is trimmed or undone; remedy 5 lets a raise from under 1 go no higher than 1 and holds back whole a
raise from 1 or above, and never pulls the multiplier down.

- **Remedy 4** (a covered watched year with m under 1 and savings at or above the steady path: m returns to 1).
  - It fires on `healthss` (468 years in 423 futures; skip off 449 in 426) and `surplus` (164 in 162; skip off 108),
    and a handful of times on `date65`, `date`, `healthgap` and `inherited`.
  - Futures still stuck after it: 0 on every seed and setting.
  - Line 4 as worded still counts the year the remedy fires, and that still reads over the line on `healthss` alone:
    34 futures in year 10 (1.70%; skip off 37, 1.85%). Every one of them has a raise firing in that same year and is
    under 80: futures already coming back.
  - Cost: no lasting count moves on any seed. On `healthss` fewer futures have a year above the plan (1,376 to 1,236).
  - It changes nothing in lines 5 and 6, Q4 or R5g. One new survivor-year row appears over the Q4 line (`healthss`,
    skip off, cuts where m is under 1, 2.80 times on 154 events).
- **Remedy 5** (a raise whose landing year stays covered stops at m = 1).
  - It holds back 2,074 raises in 640 futures on `surpluswidestrelief` and 4,118 in 1,189 on `datefixed` (skip off
    4,416 in 1,262), trims none, and does nothing on any other seed.
  - Line 5 reads 0, by construction.
  - Cost: `surpluswidestrelief` lasts a little more often (98.90% to 99.25%; skip off 96.30% to 96.70%), its futures
    with a year above the plan fall from 744 to 159, and with them its cuts (474 futures to 36). No "of 10" moves.
  - It changes nothing in lines 4 and 6, Q4 or R5g.
- **Both together.** No seed has both firing, so each seed reads as under the one that touches it.
- **The pilot's reading:** both do what they were registered to do at no cost to any plan's count, and neither touches
  the larger questions. Under remedy 4 the line's wording should count the futures still stuck after the restore (0),
  since the year the remedy fires is the year it works.

## What goes to the next council

1. **Lines 4 and 5: build the two pre-registered remedies, or not?** With their measured numbers.
2. **Line 6, Q3 and the restart after a raise (R5g's 104 and 267): the rule's shape.** Raises spend savings and nothing
   cuts after 80. The rebuilt rule protects the plan's count on a steady plan and lets a draining plan run out; the
   letter does the reverse. Both costs are measured. The ruling forbids the letter by itself and a reset on a list of
   plan events. Arm 5 (a rail fires once per crossing) is measured as one way to slow the raises.
3. **Q4 and R5g's yardstick.** Whether to re-state "a single kind of plan-event year over 2 times an ordinary year"
   like for like. Counted that way (Q4 above), 9 of the 47 rows still fail and 35 do not; the council is asked what
   the 9 reopen, the two cuts under the plan above all, and what yardstick the survivor years get, since a survivor
   year has no neighbour of another kind (the verifier's matched reading on `healthgap`, skip off, is about 1.6 times).
4. **The build's one added reading, to ratify or overrule.** Where a cut and a skip are due in one year, each is taken
   only if it still lowers the landing year's draw with the other in place: the smaller alone, else the larger alone,
   else both; and a skip after a raise is tested at the raised multiplier (the ruling's header; the plan's R5n). On
   `surplus` at 1,000 futures the ruling's one test had taken a cut that bought $0 in 7 futures and a skip in 47.
5. **Not for the council:** line 1, lines 2, 3 and 7, and Q2 stand. The both-years gate stays.
