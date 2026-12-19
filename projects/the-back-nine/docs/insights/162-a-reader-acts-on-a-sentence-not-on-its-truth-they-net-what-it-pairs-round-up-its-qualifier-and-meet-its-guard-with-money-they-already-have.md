---
title: A reader acts on a sentence, not on its truth value — true sentences on the working-year step were netted, rounded up, satisfied by money the household already had, read as a bug, and used to turn a dial the other way
date: 2026-11-23
phase: Build 2 (the surplus question) — U11's Caddie walks 2 to 5, the go-live's review
modules: [src/intake/workingYearLeftOver.ts, src/intake/WorkingYearLeftOverQuestion.tsx, src/ui/copy.ts]
tags: [copy-contract, reader-action, calm-but-wrong, rosy-misread, netting, gain-beside-loss, qualifier, cliff-payoff, guard-sentence, consent, base-of-a-threshold, reason-in-sentence, stale-figure, caddie, working-years, left-over, subtraction, reader-arithmetic, room, per-dollar-rate, aca-cliff, roth-conversion, own-draws, health-care, conversion-block, calibration, cross-chart, off-chart-line, nearest-cliff, medicare-line, gap-guard, not-an-amount-to-convert, dedupe-by-position, guard-placement, tautological-oracle, step-card, medicare-step-card, guard-every-surface, room-under-a-line, calibrationGapGuard, all-65-household, threshold-direction, lower-reads-good, crossing-years-only, whole-cost, division, two-facts, reader-sum, shared-base, conservative-rounding, lever-after-warning, cure-reading, fill-guard, provable-figure, halfway-year, first-death, firstDeathHalfway, medicareOneLeftYear, living-futures, instruction-to-add, mixed-units, monthly-yearly, add-once, both-units, enter-one-figure, workingCostForkNothingAdded, workingCostEnteredPremiumLater, working-year-premium, calls-for, since-when, run-of-years, year-of-nothing, 1-in-10, in-100, same-unit, overlapping-shares]
---

## Problem

Across U11's walks, seven sentences on the "what happens to the money left over" question were true and pinned by
tests, and cold readers still did the wrong thing with each:

- **A bare effect beside the reader's own choice (b9-7, walk 5).** "You chose to save all of it. This answer adds none
  of it" lost every reader. The reason sat one screen away, so the line read as a bug.
- **A range that invites the dial (walk 5).** "Or more … at most", beside the old figure's larger result, led two
  seats to a retype the tool would honor.
- **A zero that hides a draw (b9-4, walk 3).** "Adds none of the $16,985" was the short run's only stated effect, and
  it read as "we'd just tread water", while each short year draws from savings.
- **A gain and a loss side by side get netted (b9-3, walk 2; walk 3).** "Adds at most $5,985 a year" beside "that
  year comes up $4,015 short" read as a net gain, though the picture held a run of short years (2029–2032). Naming the
  run in walk 3 made the gain's single year starker, and two readers netted one gain against four losses.
- **A qualifier under a cliff payoff (b9-1; three walks found it).** "Choose “All of it” only if about $16,985…" let a
  household saving most of it round up, since "Some of it" counted $0.
- **A guard met by money the household already has (b9-6; b9-1).** "Your savings grow by about this much, on top of
  what you put in" was passed by market growth on any invested household: twelve seats, every refuter kept it, every
  unit and e2e arm green. "If at least $16,985 still goes in" was met by the $20,000 of deposits every household makes.
- **A live figure read on a stale input (b9-5, the go-live's review).** W's stale clause named the year-0 left over
  read on the stale W. After a raise it read $27,537, while R8 caps every credit at the stored $16,985, so it named
  money no checked path credits.

## Root Cause

Each sentence was judged as a proposition (is it true?) when the reader uses it as an instruction (what do I do
now?). Readers fill the gap with the nearest act: they net whatever a sentence pairs, round a qualifier to the
answer they want, satisfy a threshold with money already in view, read an effect with no reason as the tool
misbehaving, and push a dial the way a range points. Tests pin the words, and a true word can still lead to the rosy
act.

## Fix

Each fix put the missing fact in the same sentence, in the form the reader's act needs:

- The reason travels with the effect: "Because that $16,985 depends on your $84,000 figure, this answer adds none of
  it to your savings until you update your figure" (walk 5's (bh)).
- The floor is stated in the same sentence, and the retype path itself is closed in code (the register's Tier 0
  retype entry), since words alone cannot close a path the tool honors.
- Every line that names a short year says where the shortfall comes from, in the money picture's own words
  (`98b5ad17`).
- A gain and a loss share unit and reach, or the gain names the years it skips. Where a per-year figure would need a
  new measurement, reach is given by mechanism: "in each working year that doesn't come up short", true by R8's cap
  with no year's figure assumed (`f028f33f`, `98b5ad17`).
- Under an all-or-nothing payoff the condition says "all of this", and the partial answer's zero is stated before the
  pick.
- A guard names the money's source and base: pay, and "of the $27,537".
- A stale clause names the figure the household consented to (the stored $16,985), because that figure caps every
  later credit.

## Key Insight

**Read every sentence for the act it invites, not only for whether it is true.** Ask of each line: what will this
household do after reading it? Then check for the five shapes that turned true sentences rosy here:

1. An effect beside the reader's choice with its reason elsewhere: the reason goes in the same sentence.
2. Two quantities in one sentence: they will be netted, so give them one unit and one reach.
3. A zero or "none": it hides whatever happens instead (a draw from savings); say it.
4. A qualifier, a range or a threshold: it will be rounded or met the easy way, so name the base, the source and the
   floor, and close in code any path the words point at.
5. A figure read on a stale input: name the figure the household agreed to, never a live one no path credits.

Rosy outranks confusing. When in doubt, a longer true sentence beats a short one that invites the wrong act (and
insight 161 says where the length should go).

## Also Applies To

- Insight 103 (a rule that kills an over-alarm, checked in the silencing direction): a refuter's "harmless misread"
  must be traced to what the reader's literal act does in code.
- Insight 069 lists comprehension holes (the reader cannot parse). This is the next failure along: the reader parses
  the sentence correctly and acts wrongly.
- Every consent or check sentence the workbench will carry (keep this what-if, apply this change): each names a
  source, a base and what happens to the parts it does not cover.

## Extended (2026-12-03): a figure beside a line invites a subtraction, and the answer the reader gets is a claim the page makes

The yearly yield build's Health Care fix unit (b9-6, `3ec204d1`) priced `health`'s 2026 Roth conversion as a block,
because that conversion is what takes the year past the marketplace discount line ("about ~$84,600, where the discount
disappears entirely"). Measured through the app's own calls, the year's income is $90,875 with the $20,000 conversion
and $65,250 without it (10 of 10 futures past the line with it, 0 of 10 without), and the conversion costs $13,292:
$2,991 of tax plus the year's whole $10,301 discount. How the seed came to sit past the line, and why the gate must ask
which side of the cliff a year sits on, is insight 068's 2026-12-03 extension; why one year's block figure under a
many-years heading had to become every year's sum, judged year by year, is insight 139's. This section is only what the
reader does with the figures.

- **The draft's figure.** The first draft of the block's words gave the year's income without the conversion. It was
  true, but a reader subtracts it from the line: about $84,600 − $65,250 = about $19,300, read as "we could convert
  about $19,300 and keep the discount". Taking the conversion out moved the year's income by $25,625, not $20,000: the
  extra tax and the full premium are paid by draws that count as income too, about $1.28 of income for each dollar
  converted. At that rate the room is about $15,100, so the subtraction reads rosy. (The $1.28 averages over a
  conversion that crosses the line, so $15,100 is rough; the exact room would take a run of its own.)
- **The reader's other move reads cautious.** Taking the $20,000 off the income past the line ($90,875 − $20,000)
  leaves about $13,700 of room, under the real one. Readers make these sums. On b9-7's re-walk the fix hunter read the
  shipped "~$6,300 of income past the line" as "convert $6,300 less" (the same ~$13,700, cautious; left to the older
  bound's words, his); walk 1's hunter tried to rebuild the ~$10,300 discount from ~$90,900 and could not, because the
  year without the conversion also loses the conversion's own draws ($90,875 → $65,250); and walk 1's copy-law seat
  (C2) proposed printing the income without the conversion, which died on this case's register NEGATIVE.
- **The same holds for dividing and multiplying.** The block prints no per-dollar rate: $13,292 ÷ $20,000 is about
  66¢, which reads as each dollar's price, while a smaller conversion that keeps the year under the line costs far less
  a dollar. The same register entry met the multiplying case on 2026-10-15: on `healthss` a 28¢ rate beside ~$11,117 of
  room multiplies to about $3,100, while filling the room costs $3,528 (about 12 % under, the rosy side), because a tax
  bracket edge sits inside the room.
- **What shipped.** The fact the reader needs, with no figure to subtract: "Your plan’s ~$20,000 conversion in 2026 is
  what takes that year past the line; without it, the year would stay under." (`shadowRateBlock` in `src/ui/copy.ts`).
  b9-7's multi-year forms keep it: `shadowRateBlockYears` says "each year’s conversion is what takes that year past the
  line; without them, those years would stay under", and `shadowRateBlockYearsSome` says "without it, that year would
  stay under" or "without them, those years would stay under". The comment above `shadowRateBlock` and the ⚑ NEGATIVE
  (2026-12-03, b9-6) on the register's *The health sheet's "26¢ on each dollar converted"…* entry hold both bans: no
  income figure for the year without the conversion, no per-dollar rate on the block.

**What it adds (a sixth shape for the Key Insight's list):** a figure printed beside a line, a room or an amount is a
figure the reader will do sums with. They subtract, multiply or divide, and the answer is a claim the page makes even
though no sentence states it. For each such figure, work every sum the page invites and check each answer against a
run, noting which way it errs. Where the lever moves the very base it is judged against (a conversion's own draws add
income), the figure gives a wrong answer, so state the fact the reader needs without it ("without it, the year would
stay under"). Bar the rosy answer first; a cautious one can wait for words.

## Extended (2026-12-07): a gap printed beside one cliff hides the cliff the chart does not draw

Gap 6's U11 review (round 1, `b88c6ef`; round 2, `7a0cf5e`) found Calibration's readout naming only the lines of the
chart on screen, and true gaps leading to the wrong act:

- **`healthline` 2026** opened on the brackets chart with "About $57,000 under the top of the 12% tax bracket" in a
  year $0.49 under the marketplace limit, where one more dollar loses the year's whole discount.
- **`surplus` converting $130,000 a year, 2026:** "About $26,000 under the top of the 22% tax bracket ($211,400)",
  while its income for Medicare ($223,324) sat $8,676 under the first surcharge line ($232,000). Converting the
  $26,000 lands it at $256,172, and the 2028 bill goes from $5,059 to $7,451 (+$2,392).
- **A gap under a cliff reads as an amount to convert.** `health` with no plan, 2026: "About $19,000 under" the
  limit; converting $19,000 lands at $89,868 and loses the whole $10,301 discount, because the conversion's tax is
  drawn from pre-tax money that counts as income too.

The fix: the readout names every cliff the year sits near, whichever chart is drawn. The brackets and marketplace
charts name the next Medicare line in a year whose bill the run prices, read by the Medicare chart's own producer
(`calibrationView.ts`'s `medicareReading`), and the marketplace line with its gap. A gap under the limit or a Medicare
aim carries, in its own sentence: "That is income, not an amount to convert: the tax on a conversion is paid from
savings that can count as income too, so converting even part of that can put the year over" (`copy.calibrationGapGuard`;
"even part of that" since round 3, `71e59ec`, because the runs cross at 72% to 98% of the printed gap).

**What it adds (a seventh shape):** a gap to one line is read as the whole room. Before printing a gap, list every
cliff the year could reach by that gap, on any chart, and name the nearest. And where the lever adds more than a dollar
of income per dollar, a gap under a cliff is income, not an amount to move: say so in the gap's own sentence.

## Extended (2026-12-07): a guard placed by position leaves the hazard it guards

Round 2 (`7a0cf5e`) said that guard once per readout, "after its last gap under the limit or an aim"
(`guardLastCliffGap`). Wherever the new Medicare line came after the marketplace gap, the guard moved onto the
Medicare gap (an aim well over $100,000 above the marketplace limit: $224,000 against $84,600 for 2026's income), and the gap a
reader can actually reach read bare: 61% of such readouts in round 3's 635-scenario sweep. `health` 2028 with no plan
read "About $17,000 under the income limit…" with no guard, where converting $16,100 loses the whole $9,300 discount.
Two arms stayed green: the arm pinning the guard's words checked `health` 2026, a year with no Medicare line, and the
once-per-readout arm's oracle restated the code's own rule (`cliffGaps.at(-1)`). The fix (`71e59ec`, `guardCliffGap`):
the guard sits on the marketplace gap wherever one is named, else on the last gap under a Medicare aim; a new arm reads
`health` 2028 on both charts and asserts its premise ("a Medicare line follows").

**What it adds:** when a warning is said once, key it to the hazard it guards (here the nearest cliff), never to a
place in a list that another change can reorder. Test it in a readout where the order changes, with that premise
asserted, and never with an oracle that restates the placement rule ("the last one"): it cannot catch the rule being
wrong.

## Extended (2026-12-08, b9-cloud-28's step card pre-walk): a guard shipped for a shape belongs on every surface that prints the shape

The seventh shape's guard ("That is income, not an amount to convert…", `copy.calibrationGapGuard`) shipped on
Calibration and on Health Care's mixed card on 2026-12-07. Health Care's Medicare step card printed the same shape, a
room under a line, bare: "roughly ~$141,900 under it" on every all-65+ household. On `retired`, converting the printed
~$141,900 in 2026 lands the year's income at $248,177, past the $232,000 line, and its 2028 bill carries $2,392 (the
step card's Caddie pre-walk, H2). Under the bigger discount's rules `healthnc`'s card printed ~$146,100 of room over
2028, a year the couple still buys marketplace cover; five of six lenses read it as room to convert, and converting it
loses the year's whole ~$10,500 discount (H1). `119ca58` withheld the room in that year and put the guard on the room arm
everywhere it prints.

**What it adds.** When a review finds a shape and a guard ships for it, the same unit owes a grep for every surface that
prints the shape (here, every room printed under a line: Calibration, the mixed card, the step card), not only the
surface the review read.

## Extended (2026-12-08, b9-34's first-death note): a line, limit or bracket that moves reads as good news unless the sentence says what the move costs

Calibration's first-death note first said "the lines here are one person’s: lower than a couple’s". Both fresh seats read
"lower" as lower taxes ("lower sounds good to me"; "the lines dropped, the income barely moved, so nothing changed"),
while lower bracket tops mean the same income reaches each line sooner. The fix names the lines and their cost: "so it
takes less income to reach them". **What it adds:** a threshold's move has a direction for the household; put that
direction in the same sentence as the move, or the reader supplies the pleasant one.

## Extended (2026-12-08, b9-38's discount line): a cost summed over the years that trip a line reads as the move's whole cost, and a summed cost beside the amount moved invites a division

The Roth row's discount line (`7b24800`) priced the plan's conversions over the years they take past the marketplace
limit. On `healthss` that was 2027 and 2028, and "they could cost about $32,800 in 2027 and 2028" read to four of five
Caddie seats as what the conversions cost, while 2026's conversion, which stays under the line, added $3,792 of tax and
$2,499 of discount (rosy). On `healthnc` every seat divided "$58,000" by the $80,000 converted and read 72¢ lost per
dollar, "drop the conversions", though $15,000 of it was tax the converted money will not owe again. The fix
(`84d4053`) sums every marketplace year the plan converts in, names a conversion off the marketplace as outside the
figures, and gives the discount lost and the tax added as two facts, each with what it is, never one "cost".
**What it adds:** a sum is read as the whole of what its subject costs, so its years are the years the move is made in,
not the years a line is crossed; and a total beside the amount moved is a ratio the reader will compute, so where the
parts differ in kind (a loss, a prepayment) print them apart.

## Extended (2026-12-08, b9-39's Calibration readout `89c5bc4`): figures a reader can add must add

Calibration's readout printed "About $25,000 over the top of the 10% tax bracket ($24,800)" and "About $51,000 under
the top of the 12% tax bracket ($100,800)" on `health` 2026. Each implies an income of $49,800, beside the printed
"~$48,943". Both roundings were conservative and true (overs rounded up, gaps rounded down, KTD11), and together they
made the reader's own check impossible. The fix computes each over and gap from the printed figures, to the dollar
("$24,143 over…", "$51,857 under…"), and keeps the conservative direction by rounding the shared base, the income, up
instead. A test reads the reader's sum off the rendered words across `health`, `healthss` and `healthline` on every chart
and year, and the old rounding planted back reds it ("expected 49800 to be 48943").

**What it adds:** two figures that share a base will be checked against each other. Rounding each one cautiously can
make the set inconsistent, and an inconsistent set reads as a bug. Round the shared base once in the cautious direction
and derive the rest from what is printed, then test the sum the reader will do on the rendered words.

## Extended (2026-12-08, b9-41's shrink words `d88d180`): a lever offered right after a hazard warning reads as the cure for it

The Roth row's new shrink sentence ends with a warning: "So can a fund payout or a sale your plan doesn't count", any of
which can put the year over the limit and end its whole discount. The row then offered its fill lever: "to convert only
up to that limit… choose Fill up to a line… A year at the limit keeps its discount." Both fresh-read seats, a cold reader
and a hunter, read the fill as the answer to the warning. It is the reverse: the fill takes `healthss` 2026 from $561
under the limit to $0, leaving no room at all for a payout. The fill's guard now says "A year at the limit keeps its
discount, but it leaves no room for a fund payout or a sale your plan doesn't count: one dollar over loses the whole
year's discount" (the `rothDiscountEnds` docblock in `src/ui/copy.ts`).

**What it adds:** readers take whatever follows a warning as the remedy. When the next control makes the hazard worse,
its own sentence must say so against that same hazard, in the warning's words.

## Extended (2026-12-08, b9-41's death-year line `8b21e88`): a figure chosen because it is provable can still invite the rosy act

Calibration's steady future names when one of the couple dies. Health Care says "in more than half of the futures, one
of you has died by then" at 2048 on `healthnc`. The first draft of Calibration's new sentence gave the steady future's
first year alone, 2051: "in more than half of the many futures, one of you has died by 2051". That is always true, since
at the earlier person's own median year d, 1 − S1(d)·S2(d) > ½. But beside Health Care's 2048 a cold reader took it as
fewer, later years alone, the rosy side for a couple deciding whether to convert while they still file jointly. The
figure the reader's act needs is the halfway year itself: the first row where S1(t)·S2(t) < ½, 2047 on `healthnc`
(`TableMeta.firstDeathHalfway`, `firstDeathHalfwayOffset` in `src/ui/workbench/tableRun.ts`). The draft's "each of your
own middle lifespans" was also false for the survivor: `middleLifespanScores` (`src/engine/longevity.ts`) gives the
survivor the couple's last-survivor middle year, not their own.

The two pages' years differ for a reason of population, as insight 141 warns. Health Care's one-left year
(`medicareOneLeftYear` in `healthCareView.ts`) is the median count on Medicare among the living futures. It can never
come before the halfway year over all futures (exactly one living plus both gone is at least exactly one living over at
least one living). It lags a year on `health` (2048 against 2047), and where a Medicare start lifts the count it follows
even the steady first year alone (`healthgap`: 2052 against 2051). The shipped sentence names 2047 and the person's age;
the `calibrationOnTheirOwnMiddle` docblock in `src/ui/copy.ts` and the register's Tier 2 *Three "middle" end balances…*
death-year bullets record the reasons and the NEGATIVE.

**What it adds:** "always true" is a reason to trust a figure, not a reason to print it. Ask what the reader will do
with it beside the figures already on the page. If a later true year reads as more time, print the year the reader's
decision turns on, and check that every figure it sits beside is counted over the same futures.

## Extended (2026-12-10, b9-59's working-year premium words): an instruction to add a cost is a sum the reader does in whatever units sit nearest

The W fork's first wording (`be5e80fd`, `slots.workingCostForkNothingAdded` in `src/ui/copy.ts`) told a household whose
premium was missing from its figure to choose "No" and "enter $84,000 a year plus what they cost". Two lines down, the
entered premium was named by the month: "The $1,100 a month under “Health care before Medicare” is not in this figure."
A reader doing that sum adds $1,100 once and types $85,100, where the year's premium is $13,200. The review's adversary
ran it through the app's own date search: `date` at $110,000 of pay stayed on 10 years and `datesavedtyped` at "Yes"
stayed on 9, where the year's $13,200 finds no date on either. No check in the drawer catches a figure typed that way.

The fix (`77243895`) names no figure and no unit in the act: "enter one figure for all of it: what you spend plus what
those cost, both by the month or both by the year". The premium line prints both units, "$1,100 a month ($13,200 a
year)" (`workingCostEnteredPremiumLater`), so it can be added in the unit of the box being typed, which can differ from
any unit a sentence names. The docblock above `workingCostForkNothingAdded` holds the ban.

**What it adds:** the Key Insight's second shape asks for one unit when a sentence pairs two quantities. An instruction
to add is the same hazard one step on: the household does the sum itself, with whichever figures and units sit nearest,
and a monthly addend added to a yearly figure is short by eleven twelfths and looks finished. Name no figure to add to
and no unit in the act, and print each addend in both units.

## Extended (2026-12-19): beside a year of nothing, "has" is read as money and one named year as the only bad one

A cold reader of the rule charts' paragraph (b9-115) met "In 2047 nothing is left for living, either way, where your plan
has $36,000 for one of you." Both halves were true. The reader took the $36,000 as money one of them would get, and 2047
as the one bad year, though the years from 2042 to 2047 all paid nothing. It now says: "From 2042 on nothing is left for
living, either way. In 2047 your plan calls for $36,000 for one of you."

What it adds: where nothing was paid, say what the plan "calls for", never what it "has". Where a run of bad years reaches
the end, give the year it starts. One start year holds the whole run, and a last year cannot.

## Extended (2026-12-19): a cost given in the success count's own unit reads as the failures

The headline plan's price line said "1 in 10 have a year at 61% or less" right after "the money lasts in 9 of 10 futures".
A blind reader of the plan (b9-118) saw the subtraction: nine last, so the tenth must be the one with the bad year. In fact
nearly all of that tenth last, because their spending was cut. The price of the good count read as its failures, the rosy
side. The plan now says "about 10 in 100" (`77fb77f05`).

What it adds: two shares that add up to the whole are read as its two parts. Give a cost that overlaps the success count in
another unit, so nobody can subtract one from the other.
