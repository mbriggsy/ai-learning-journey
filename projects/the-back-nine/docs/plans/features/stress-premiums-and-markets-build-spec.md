# Higher premiums in a stress test, then more market stories (lane-stress, 2026-12-23)

The job is the tower's brief, `origin/tower/lane-stress:projects/the-back-nine/docs/tower/lane-stress.md`. Two items, two readies. No saved shape,
no ledger row, no solver number. Every new input is absent on a plan's own run, so every engine commit says `engine identity: predicts none`.
Three blind readers read this plan before any code (2026-12-24); what they found and the code confirmed is folded in.

## Item 1: a Health premiums bar on Stress Test

**He gets** one more bar: every health premium B9 charges costs X% more, in every year. Every stress starts switched on, so Combined holds it
too and can show fewer futures than before.

1. **The id.** `health-premiums` in `STRESS_IDS` (`src/intake/stress.ts`), on the page after the marketplace discount and before lower returns.
   Its size is a percent: 10 to 100, step 10, starting at 20. 20 is where the drops, higher taxes and Social Security start. It is a slider's
   size, never a forecast, and no sentence says what premiums have done.
2. **Marketplace cover.** A params edit multiplies `overlay.enrolledPremium` and `overlay.slcsp`, every year, by 1 + X%. Both, because the law
   sizes the discount from the benchmark (`slcsp`).
3. **Premiums beyond Part B.** The same edit multiplies each person's `overlay.medicareExtrasMonthly`.
4. **Part B and Medicare's income surcharge.** A new `SimulationParams.medicarePremiumFactor`, the only engine change. Absent: no code runs.
   `validateParams` refuses it non-finite, at 1 or less, or without the healthcare overlay. There is no upper bound: Medicare's cost is a
   constant the year's draw is solved for, never part of a fixed point, so no size breaks a solve.
   - `boundPartBPricingSchedule` takes it as a required fourth argument (`number | undefined`) and scales the base premium, the Part B surcharge
     scale and each Part D surcharge scale. The surcharge's income lines never move.
   - Callers: the year loop's `partBPricingByT`; the one-year fallback inside `medicareChargeForYear`, through a new required field on
     `MedicareChargeInputs` (its three callers: the year loop, the run-out tail, `workingYearLedger.ts`; the engine tests that call either change too); `irmaaBillScalesFor`, which prices
     readouts of a plan's own run and passes `undefined`.
5. **Premiums inside a working year's cost.** A draft edit: `premiumsReal` and `amountReal` rise by the same dollars (a twin of `raisedW`), so an
   itemized cost still adds up. A cost confirmed from the quote, or entered with no premium part, does not move; the tray says so.
6. **The answer key.** Two drafts can hold the same `amountReal` with different `premiumsReal`: one answer key, two stressed copies. So the
   stress joins `readsBeyondAnswerKey` (`stressRun.ts`), as higher inflation does.
7. **The offer.** Offered wherever the built run prices health cover (`overlay.healthcareEnabled`; a working cost can't exist without it).
   Otherwise refused by name: B9 charges no health premiums in this plan. A new fact on `StressPlanFacts`; `stressFactsOnPage`
   in `e2e/rc-screens.spec.ts` builds the facts by hand, outside typecheck, and needs it too.
8. **It can read above your plan.** A plan cheaper than the benchmark gains more discount than its premium rises; and smaller savings can mean
   less income and a lower surcharge. One `above` sentence says both. The header's paragraph on which stresses can rise gains it.
9. **The tray.** The line under the row gives his own figures: the marketplace premium a month before the discount, and the premiums inside a
   working year, each before and after; that the benchmark rises too, so the discount grows and pays part of the rise; then Medicare's. The marketplace price
   is read through `marketplaceFigures`, the working part only where the run carries a working cost. Under it, the limits: long-term care
   and the medical costs he pays himself stay as they are; and, where it applies, the working cost held as one figure. Limits move onto their own row (today the one list prints under higher taxes alone).
10. **Colour.** Teal (slot 11), the free slot that clears both neighbours (sky 0.107, deep indigo 0.240, the worst of the four views). Where the
    marketplace discount is refused it stands beside salmon (0.018 under protanopia), a `cue` row: name and count on every bar.
    Most plans refuse the discount bar. Where medical costs is refused too it stands beside sand (0.143). Four rows join `RC_PAIRS`.
11. **Combined** writes it right after medical costs; the two touch different parts of the working cost.

**Proof.** By hand from outside: one Medicare year (2026 Part B $202.90 a month and the first surcharge tier, CMS's fact sheet) at 20% more; one
marketplace year (the section 36B arithmetic) with a plan at the benchmark and one below it, where the net falls; the working cost through the
codec; the key; the offer; absent is byte for byte. Fit arms: Stress Test at both sizes, and all twelve bars
measured once on a planted plan, since no seed draws them all (2026-12-24: the handle at 685 of 731). Every seed against main through `engine:identity`.

## Item 2: three more market stories

**He gets**, on Cash Flows, Comparisons, Savings and Retirement Details, five markets to pick from: steady, rough, strong, flat, first-year crash.
Tax Strategies and the spending rule's charts keep two. The one rough market does not move.

**The three markets** are lists of scores the one engine runs (`NamedFuture`), with the steady future's lifespans. No figure is typed.
- **Strong** (`strongFuture`, beside `roughFuture` in `roughSequence.ts`): the 30-year start with the HIGHEST sustainable rate by the same
  ranking, ties to the earlier year (1949), standardized the same way, then steady. It is strong by the order of its years, not by its average:
  no sentence says its returns are higher.
- **Flat** (`flatFuture`): the score at which each asset earns exactly 0 after inflation, every year: minus the log mean over the log spread
  (`toLogMoments`), off the run's own market. A market with no spread is refused by name.
- **First-year crash** (`crashFuture`): the series' worst calendar year for stocks after inflation (1931) on row 1, then steady. Stocks take that
  year's standardized score; **bonds take 0, their middle return**. 1931's own bond year was a great one (+2.04), so a joint row makes the crash
  read better than the steady market for a plan mostly in bonds. The page says bonds earn their middle return that year.
- Each refuses a stock-bond correlation other than 0, as rough does. No change to `simulate`.

**Order of the build, each its own commit.**
1. **The market's name is one function, with no word changed.** A type `MarketView` (five ids) (`src/ui/workbench/markets.ts`) and `marketName(view)`, the whole phrase ("the
   steady market", "the first-year crash"). The 39 slots the four pages print take a `MarketView` in place of `steady: boolean`. The Tax slots and
   the three slots only a rule chart prints keep the boolean. Every existing sentence prints byte for byte as before.
2. **The three futures in the engine**, with their fixtures. `engine identity: predicts none`.
3. **The runs.** `TableView` and the plan's two up-front runs stay as they are. A picked new market is one more request: the steady view's own
   request with `options.namedFuture` swapped, on its own lane, asked only while picked, keyed by the run's key and the market. One hook serves every
   side a page shows (up to three lanes): the plan, the plan at its headline year beside a what-if that sets a stop year (`pairResults`), and each
   what-if's own built run off its slot, which `useWhatIf` must hand out. It reports loading, updating, refused and failed as `planRows` does. Picking rough still makes no run (`Shell.test.tsx:97`).
4. **The pages and their captions, one commit.** Typecheck does not catch a leftover `=== 'steady' ? … : rough` or `=== 'rough' && …`, so the sites are
   listed: `cashFlowsView.ts` (page caption, file caption, turn note), `mapsView.ts` and `yearTableChrome.ts` (turn note), `analysisRuns.ts`
   (`futureCaption`), `retirementDetailsView.ts` (the rule view's notes and caption). A test prints each page in each market and finds no
   other market's name.
   Cash Flows keeps its own pick; the three Analysis tabs share theirs, as today. `FutureSelect` takes its list as a prop, so Tax lists two.
   A spending rule's chart lists two; reached while a new market is picked, it shows the steady one and its select says so.
   **The captions.** Each new market has its own, in the page, tab and file forms: what stocks and bonds do, that it is one future and never a
   forecast. Strong names its history years and, on a plan still working, where they land, as rough does; strong says where it turns steady.
   The crash names 1931 and what stocks lose in the plan's market, worked out by the engine's own transform
   (never a new field on the table's meta, which the identity check records whole); on a plan still working it says that year is a working one.
   Flat says stocks and bonds earn nothing after inflation, and what cash earns: nothing today; its own fixed return once the cash lane lands.
   "In the steady and rough markets, …" (the lifespans line) becomes true of all five.

**The stop rule** (the brief's): size M. If step 3 or 4 needs more than the sites named here, stop at flat and crash and say so.

**Docs.** `docs/architecture.md`'s table of stress inputs gains item 1's factor. The three rules go in `docs/decisions/workbench-one-future.md`; the line leaves `6-rightcapital-ui-plan.md`; the register's entry closes
but keeps its two rulings: rough never moves, and a rough market that starts at retirement is not built.

**Proof.** Strong by the closed form the rough pick's test uses; flat by hand (a balance with no growth: opening less what is drawn, tax included, year by year);
1931 read off the raw series; every slot of step 1 compared with main's output; the plan's two runs and their keys unchanged; a new market asked only
when picked, and the wrong market's rows never shown under a new name. The four pages' fit arms, and pictures of each market at both sizes.

## Forks taken
- Care costs stay out of the premiums bar (the brief's pick). Its size starts at 20 and tops at 100.
- The crash's bonds earn their middle return.
- Nothing is saved: neither the bar's size nor the picked market.
