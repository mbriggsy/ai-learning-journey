# Lane `early-death`: how far off is a plan in which nobody can die before 65?

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-33`. Main is at saved shape 49,
> pricing ledger 37, solver 42. Two promotes at most are planned before New Year, the last on the evening of Wednesday 2026-12-30 (Eastern).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by
> side, as far as the machine's 4 cores and 15 GB allow; never skip a check to save time.

**Branch** `wt-early-death`, cut from `origin/main`. **Measure first.** Build only if part 1 says so. Line numbers are at `49c99b1f3`.

**The gap.** `survivalProbability` returns 1 at every age through 65 (`src/engine/reference/mortality.ts:123`), and the sampler's first possible death
is after 65 (`src/engine/longevity.ts:66`). For a couple in their fifties both working, B9 never plans for losing one of them first. By the same Social
Security tables the repo already holds, about 13% of such couples would. Its twin: when the last worker dies before the planned stop, a retired survivor's
health cover is priced at $0 until that planned stop (`src/engine/healthcareStreams.ts`). Read both entries whole: `docs/backlog.md:1755` and `:1282`.
Nobody knows which way the pair leans: a lost pay cheque reads too good today, years of spending that never happen read too gloomy.

## Part 1: measure (a scratch copy, nothing lands)

1. In a scratch copy, read the committed table below 65 as it is, conditioned on today's age, one uniform per person as now (no change to the draw
   order). Check the new curve against the table by an independent path, not the engine's own function.
2. In a second scratch copy, add the cure for the survivor's cover: from the death, not from the planned stop, priced as the retired years price it.
3. Couples, all made up: 60 and 56, both still working, with even pay; the same with one earning four fifths of it; one stopped and one
   working; both retired at 62; and the dev seeds `date`, `date65`, `datetwostops`, `dateloan`, `retired`, `healthgap`. For each: today, copy 1 and copy 2;
   the odds at each stop year and the date, at full precision; how many futures lose someone before 65; and in those futures alone, how many last.
4. Say what decides the sign. Then the same table with life insurance entered, since that is what a couple would do about it.
5. **On the same bench, one small one:** out-of-pocket medical costs grow faster than prices only once both have stopped (`simulate.ts:1066`, `:1389`; the
   closed entry at `docs/backlog.md:1852` says what was left). Measure charging the growth in the years only one has stopped, and in working years.
   If no date moves and no odds move by 1 in 400, say so: the entry is closed with that measurement and never built.

Push part 1 as `ready/early-death-measure`: the tables in the report, and a docs commit that writes the findings into the two register entries.
**Wanted by Tuesday 2026-12-29, 6:00 PM Eastern.**

## Part 2: build, only if it reads too good

Go on without waiting if, for any working couple above, copy 2 moves a date later or lowers the odds at the stop year by 1 in 200 or more. Both cures land in one
change, never one without the other. It is a PRICED change: the order in `TODO.md`'s landmines (the constant and its source, the ledger row, the solver version, the
recorder alone, then the tests), a timing of the yearly loop against its own parent, three blind plan readers, one fresh reader, the whole suite.
- It cannot land before January 2 (a ledger row dated December 31 or later needs the dev seeds' roll first). So keep the ledger row, the solver version and the
  re-recorded figures as the last commits, by themselves, and let the tower set the day.
- What the couple reads: one plain line on where early deaths are counted, and the longevity row in the methods. No page names who dies when.
- ⚑ One uniform per person, always. Never a blended or period table. Never perturb the golden cases.

If it reads too gloomy or too small to see, stop after part 1: the tower decides.
