# Lane `true-costs`: what investing costs, and two deposits taxed too kindly

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-33`. Main is at saved shape 49,
> pricing ledger 37, solver 42. Two promotes at most are planned before New Year, the last on the evening of Wednesday 2026-12-30 (Eastern).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by
> side, as far as the machine's 4 cores and 15 GB allow; never skip a check to save time.

**Branch** `wt-true-costs`, cut from `origin/main`. Three open Tier 0 errors, each of which reads too good. All line numbers are at `49c99b1f3`;
open each before you trust it (this register's filed fixes are right about a third of the time).

## Unit 1: fund and adviser costs come off growth (`docs/backlog.md:1720`)

Today nothing comes off growth for costs, so every household that pays them reads too good. By hand, 0.30% a year is about 4% less spending
that lasts.
- **Ask one figure for the household:** what their funds and any adviser cost, as a percent a year. Optional. Blank moves nothing, to the byte.
  Never a made-up default for "not sure"; the help says where to find it (a fund's "expense ratio", an adviser's yearly percentage) and
  gives one worked example with made-up money.
- **Where the math goes:** `marketFor` (`src/intake/ownRates.ts:43`), the one home of the market a plan runs in. The entry's own prescription
  (a cut inside the engine's yearly step) is older than that function: do not follow it. Each of the stock and bond averages after inflation
  becomes `(1 + mean) x (1 - cost) - 1`. The swings and inflation stay. Cash keeps its own return (a money fund's yield is quoted after its cost).
  His own growth rates, where typed, are before costs, and the cost comes off them too; the words say so.
- **Every reader of `marketFor` and of `productionMarket`:** find them all, and say in the report what each does with a cost. Settings shows
  B9's own rates and what they become after costs. A stress on returns starts from the rate after costs.
- **Where he meets the question:** beside his own growth and inflation (Settings, `OwnRatesDrawer.tsx`), plus one quiet line where the accounts
  are listed in Profile that opens it while it is blank. Not a required step of the setup.
- **Limits:** 0 to 3%, two decimals. Above 3% it is refused in words that name the limit.
- **Measure first, and put the table in the commit:** one retired, one still-working and one tight seed at 0.10, 0.30 and 1.00%: odds, or the date.
- ⚑ Never a second or per-account market draw for a cost. Never touch the Trinity and Bengen golden cases, which run with no cost.

## Unit 2: a traditional IRA deposit that is not deducted (`docs/backlog.md:1665`)

`taxablePayOf` (`pretaxPremium.ts`) takes every traditional IRA deposit off the pay that is taxed. A couple with a plan at work and a high income
may deduct none of it, so their working years' tax reads too low.
- **Ask on that deposit alone:** do they deduct it on their tax return? Yes or no. Unanswered keeps today's math; the card then says in one line
  what B9 assumes. "No" keeps the deposit and stops the subtraction, for federal tax, the state's tax and Medicare's income alike.
- Do not build the law's phase-out by income: the household knows its own answer.
- ⚑ Never for a 401(k) or 403(b) deposit. Never call today's reading conservative.
- **Leave alone, and say so in the record:** money put in after tax is taxed again when it comes out (`docs/backlog.md:5762`, gloomy).

## Unit 3: the catch-up that must be Roth (`docs/backlog.md:1683`)

Since 2026 the law makes the age-50 catch-up of a higher-paid worker a Roth deposit. B9 believes the account kind it is given.
- Read the pay line and the limits from the IRS notice for each year B9 prices (2026 and 2027), into the constants table with its citation.
- Where a person is 50 or over by that year's end, their pay is over the line, and their pre-tax plan deposits pass the base limit: one line
  beside the deposit that says which part must be Roth and how to enter it. It says B9 reads the pay they typed as last year's.
- Words only: it never moves a deposit by itself, and no run changes. Prove that a Roth 401(k) with a $0 balance and only a deposit can be entered.

## The shape

- **One saved-shape step, 50, holds both new optional answers** (units 1 and 2). For its whole file list copy the last one: `a030ada42` (the step),
  then `c1c391465` (the version floor, its own commit). `src/store/__tests__/frozenBackup.test.ts` must pass untouched: its files are never made again.
- No pricing-ledger row and no solver version should move, because no plan holds the new answers. Check that against `pricingVersion.ts`'s own header
  and say what you found. Engine or `intakeMap` commits carry the identity line; the prediction is none.
- Fixtures worked by hand or from an outside source, never from B9's own formula.
- Three blind plan readers on your plan before you build; one fresh reader before the ready; the whole unit suite once on the branch, in shards.

**Ready:** all three units as `ready/true-costs-1`, wanted by Wednesday 2026-12-30, noon Eastern, so it can go live that evening. If units 2 or 3 would
miss that, push unit 1 alone (with its half of the shape step) as `ready/true-costs-1` and the rest after. If it cannot be right by then it lands
after January 2: never cut a check to make the time. The report shows each new sentence, the pictures' findings at both sizes, and the measured table.
