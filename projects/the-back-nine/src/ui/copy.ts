/**
 * The typed copy catalog (phase-2 cross-cutting #4) — every user-facing string
 * in src/ui + src/intake lives HERE, created at D1 (the first copy-authoring
 * unit) and extended by U7 (which adds the copyGuard test that ENUMERATES this
 * catalog and asserts every entry passes the ban-list + certainty-hygiene +
 * catastrophe-lexicon gates — R12 honesty true BY CONSTRUCTION).
 *
 * ONE EXCEPTION, STILL ONE CATALOG: the words the first-load (entry) chunk renders
 * live in `entryCopy.ts` and are composed into `copy` below, so `copy`, `CopyKey`
 * and every sweep see them whole. A module the entry graph imports reads
 * `entryCopy`, never this file — this file rides the lazy chunks, and the build
 * refuses it in the first-load JS (`scripts/entryChunkGuard.ts`).
 *
 * The companion ESLint `no-restricted-syntax` rule (eslint.config.js) bans
 * inline JSXText AND user-facing attribute literals (aria-label / placeholder /
 * alt / title) in src/ui + src/intake, so a string cannot route around this
 * file. burned/063 single-source-the-gate, applied to copy.
 *
 * SLOT DISCIPLINE (decidable certainty-hygiene): quantitative content enters
 * copy ONLY through typed template slots (`~$X`, `~N years`, the "X of 10"
 * natural-frequency frame) — the slot helpers land with their first consumer
 * (the answer surface). Free numerals in catalog strings are what the copyGuard
 * scans against.
 */

import { entryCopy } from './entryCopy'

/** Re-exported so every importer of the R13 honest-limits strings keeps one import path; the strings live in
 *  `entryCopy.ts` because the entry chunk's trailing caveat (App.tsx, the kit's Caveat) renders them. */
export { staticDisclosures } from './entryCopy'

/**
 * The ONE optimistic lean the conversion channel discloses — spoken by BOTH surfaces that
 * disclose it, from this ONE constant: the assumptions row's `assumptionConversionTaxValue`
 * and the Roth sheet's `rothMedicareResidualNote` (`conversionTaxDisclosure.test.ts` pins the
 * pair to it and to the engine rule it describes). The referent is `buildPartBPricingSchedule`
 * (healthOverlay): past the 2035 edge of the Trustees' printed tables the Part D surcharge scales
 * HOLD their edge-year real level (an unsourced tail is never extrapolated as sourced), so a
 * conversion that trips the surcharge far out is priced a shade under what it will likely cost.
 * Filed 2026-09-13 by the sibling-sheets Caddie walk (Card 7): the row said "never oversold"
 * while the sheet one door over disclosed this lean — and the sheet renders ONLY when the run priced
 * Medicare with no Healthcare door (`showMedicarePricedNote`; in practice all-65+), so for a pre-65 couple the row is the ONLY disclosure
 * they ever see; it must be self-contained. When the hold is ever lifted (a sourced tail), retire
 * the lean HERE and both surfaces follow. "a shade easier" + "could" keep the sheet's ratified
 * hedge vocabulary (rule 36).
 */
export const MEDICARE_PART_D_HOLD_CONSEQUENCE =
  'so a conversion that trips it far in the future could look a shade easier here than in real life.'

/** The steady caption's head, the one future it draws: `copy.analysisSteadyWhat` closes it with "Never a forecast.", and
 *  where Comparisons' middle line joins it, "Neither is a forecast." closes both (`slots.analysisSteadyBesideMiddle`). */
const STEADY_ONE = 'One future: a steady market, with stocks and bonds each at their own middle return every year, and middle lifespans.'

/** WHAT TO LEAVE OUT OF A SPENDING ANSWER, ONE HOME (2026-12-10, the register's *The budget view never says what to leave
 *  out…*). The household gives its spending as one figure or as a budget, and the run adds the same costs on top of
 *  either, so the two faces state the same facts: the one figure's help (`copy.spendHelp` and its priced-state twin) and
 *  the budget's leave-out list (`copy.budgetLeaveOut*`, chosen by `budgetLeaveOutFor` in `src/intake/budgetForm.ts`) are
 *  built from these clauses and differ only in the words for where a kept cost goes ("inside this figure" against "a line
 *  here"). A fact changed here changes on both faces (insight 086); `copyGuard.test.ts` pins each. */
const LEAVE_OUT_MEDICARE_SET = 'Medicare premiums the tool prices itself: Part B, its income surcharge, and any Part D, Medigap, or Medicare Advantage premium'
/** Part A is carved OUT of the leave-out set on both faces: the run prices no Part A premium for anyone (Card 10(b)). */
const leaveOutPartAKept = (keepIt: string): string =>
  `Part A is the exception: almost nobody pays a premium for it, but if you do, ${keepIt} — the tool doesn’t price it.`
const LEAVE_OUT_PRE_65_FACT = 'it has its own question, and the tool adds it on top, less any income-based discount it works out, for the years after work stops.'
const LEAVE_OUT_FEDERAL_FACT = 'the tool works that out from your withdrawals itself.'
/** An unpriced state's tax is a KEEP-IN on both faces (the run charges none), never a leave-out. */
const stateTaxUnpricedKept = (keepIt: string): string =>
  `State income tax isn’t priced yet — if your state taxes retirement income, ${keepIt} so it still counts.`
/** The one figure's help up to its state sentence: the twins share it whole. */
const SPEND_HELP_SHARED =
  `Everything — housing, food, fun, and the medical costs you pay out of pocket. Leave out the ${LEAVE_OUT_MEDICARE_SET} — the tool handles those separately and adds them on top itself. ${leaveOutPartAKept('keep that premium inside this figure')} Leave out the health-plan premium for anyone under 65 too: ${LEAVE_OUT_PRE_65_FACT} Leave out federal income tax: ${LEAVE_OUT_FEDERAL_FACT}`
const SPEND_HELP_CLOSE = 'The whole household, not just the bills that feel like retirement.'

/** THE OUT-OF-POCKET HELP'S PARTS (`copy.oopHelp` and its three twins, chosen by `oopHelpKeyFor`): the route sets what
 *  is said of premiums, and how the spending was given sets where these costs already sit. Given as one figure, they
 *  "should already be inside your spending figure" (verbatim: the question must never invite leaving them out twice).
 *  Given as a budget, the compile adds this figure on top of the lines (`compileBudget`), so the same sentence sent a
 *  budget household to type a medical line that then counted twice (2026-12-10, the review of the budget's leave-out
 *  list): its twins say the figure goes on top of the lines. */
const OOP_HELP_LEAD = 'A rough yearly figure is plenty.'
const OOP_HELP_WORKING_PREMIUMS =
  'The tool adds health premiums on top from the year the last of you stops working, and Medicare premiums for anyone on Medicare who has already stopped. Premiums paid while either of you still works belong in what a working year costs, which has its own question.'
const OOP_HELP_ON_BUDGET = 'top of your budget’s lines, so give these costs no line there.'
const OOP_HELP_TWO_JOBS =
  'If you have an HSA, the tool uses this to size its tax-free draw. And if one of you is on your own later, the tool keeps this amount whole rather than scaling it down — a deliberately cautious choice.'
/** The empty out-of-pocket field's reference figure, shared by `slots.oopHint` and its budget twin. */
const oopHintLead = (amountFormatted: string, averageFormatted: string): string =>
  `Around $${amountFormatted} a year is a reasonable figure for a couple — a bit under the federal average of about $${averageFormatted} (Bureau of Labor Statistics, 2023).`

/** The product voice catalog — copyGuard's enumeration surface (U7). */
export const copy = {
  // THE ENTRY SLICE — `appTitle`, the update toast, the cold start and its three quote links, the passphrase reveal
  // toggle and the whole unlock screen — lives in `entryCopy.ts` and is composed in at the foot of this object.
  // --- external resource links (R36: we never fetch these — the user reads the number off the
  //     site and types it in; each opens in a NEW TAB so the unsaved in-progress intake survives) ---
  linkFindSsStatement: 'Find your statement at ssa.gov',
  // --- flow chrome ---
  flowBack: 'Back',
  flowNext: 'Continue',
  // --- the preamble questions (D1 — paired two-person screens) ---
  personYou: 'You',
  personSpouse: 'Your spouse',
  // The same two, mid-sentence ("if you pass", "if your spouse passes").
  personYouMid: 'you',
  personSpouseMid: 'your spouse',
  nameLabel: 'First name',
  birthYearLabel: 'Birth year',
  sexLegend: 'Sex',
  sexMale: 'Male',
  sexFemale: 'Female',
  sexHelp: 'The Social Security survival tables are split this way.',
  workStatusLegend: 'Work status',
  workStatusWorking: 'Still working',
  workStatusRetired: 'Already retired',
  stopAgeLabel: 'The age work stopped',
  stopAgeHelp: 'The age this person actually stopped working — even if Social Security came later.',
  salaryLabel: 'Yearly pay, before tax',
  salaryHelp: 'A steady figure in today’s dollars is enough.',
  ssAmountLabel: 'Monthly benefit at full retirement age',
  ssAmountHelp:
    'The figure your statement shows at full retirement age — not the one for age 62 or 70. If you start earlier or later, the tool adjusts from there.',
  ssClaimLabel: 'The year you’ll start Social Security',
  ssSpousalNote:
    'Spousal and survivor benefits are worked out from both of these — there’s nothing extra to enter.',
  // --- the retirement-state question (the state-tax unit, S3). A HOUSEHOLD-level single step
  //     placed BEFORE spend (so S5's spendHelp can branch on the answered state). Framed as a
  //     changeable best guess — non-blocking, never a hard wall, never a silent default. The lead
  //     names WHY it matters (state income tax on withdrawals) in plain words; the help line is
  //     honest that only a few states are priced so far and that nothing is assumed for an unpriced
  //     one. This is the ONLY state-tax disclosure copy S3 owns (S5 owns verdict/omission/spendHelp). ---
  stateResidenceLead:
    'Where you settle sets the state income tax on the money you take from savings each year — some states tax it, some don’t. A best guess is fine; you can change it whenever your plans firm up.',
  // Tense-neutral (council F3, 2026-07-17): the old "Where you’ll retire" stayed future-tense for
  // an ALREADY-retired household while the heading above route-swaps — and the legend IS the
  // fieldset's accessible name. Preserved dissent (⚑ digest): route-swap it like the heading if
  // Briggsy's eye reads neutral as flat.
  stateResidenceLegend: 'Your retirement state',
  stateOptionNC: 'North Carolina',
  stateOptionPA: 'Pennsylvania',
  stateOptionFL: 'Florida',
  stateOptionElsewhere: 'Somewhere else — not priced yet',
  stateResidenceHelp:
    'So far the tool prices a few states in full. If yours isn’t here yet, pick “Somewhere else” — its state tax stays out of these numbers for now, and nothing is assumed in its place.',
  spendLabel: 'Household spending, all in',
  // The ask-for-Medicare-extras BOUNDARY FLIP (F4, fund-first — this wording ships in the same
  // commit as the engine funding, never ahead of it): Part D / Medigap / MA premiums moved OUT
  // of the spending figure — the tool now asks for them (or funds a typical) and adds them on
  // top, alongside Part B. Mechanism-named, never a memory referent (corpus rule 37).
  spendHelp:
    // The tax boundary (the extras pre-walk's two-lens survivor, 2026-07-12): the old "leave
    // out income taxes too … state income tax isn't counted" instructed the reader to strip
    // BOTH taxes while pricing only the federal one — a taxed-state household's state bill
    // landed NOWHERE (the optimistic direction). Federal leaves (the tool prices it); state
    // STAYS INSIDE the figure until the filed state-tax engine unit prices it for real.
    // The pre-Medicare premium's sentence (2026-12-09, the register's *The spending help names only Medicare premiums to
    // leave out…*, decided with the Tier 0 premium entry: one home for a pre-65 premium). The run adds the entered
    // premium on top once the last worker stops (`windowGate`), and that premium is a required fact for every household
    // with someone under 65 (`missingRequiredFacts`), so one kept inside this figure counted twice (gloomy). Both twins
    // carry it, inside the shared prefix. A premium paid while someone still works is the working-year figure's.
    // "Under 65", the run's own gate, never "not yet on Medicare": a worker past 65 is not on Medicare in the run and is
    // asked no premium (the review, round 1). "Less any income-based discount it works out": the run charges the
    // premium net of the discount it figures (`healthOverlay.ts`), which a household on a retiree plan or COBRA cannot
    // get (the register's *Before Medicare the tool assumes marketplace coverage…*, still open).
    `${SPEND_HELP_SHARED} ${stateTaxUnpricedKept('keep that bill inside this figure')} ${SPEND_HELP_CLOSE}`,
  // S5.1 — the state-aware spendHelp twin (the state-tax unit). The state step precedes spend,
  // so a household that named a PRICED state is told the OPPOSITE of the verbatim line above:
  // leave the state bill OUT (the tool now prices it), exactly like the federal one — keeping it
  // inside would DOUBLE-COUNT the moment pricing ships (the federal double-count class). Shares
  // its prefix + suffix with `spendHelp` verbatim; ONLY the state sentence flips (the S5.1
  // drift-pin in copyGuard.test.ts holds the shared endpoints — the 2026-07-17 council found the
  // prior version of this comment claimed a pin that did NOT exist, and mandated the real one
  // land before any twin reword). Selected in the spend step on the DRAFT answer (intake domain —
  // never the built-params predicate the verdict/lever/sheet read). The state sentence is
  // deliberately presupposition-free (council F5, same ruling): "State income tax" the category,
  // never "your state's income tax"/"that bill" — Florida households have NO such tax or bill,
  // and the old wording told them to leave out a bill that doesn't exist.
  spendHelpStatePriced:
    `${SPEND_HELP_SHARED} State income tax is priced by the tool too — leave it out of this figure, the same as the federal one. ${SPEND_HELP_CLOSE}`,
  periodMonth: 'Each month',
  periodYear: 'Each year',
  periodLegend: 'That figure is…',
  // (U12: the spatial "below" was dropped — the same prompt now also renders in the
  //  AssumptionPanel, where the period control sits ABOVE the spend field.)
  periodConfirmPrompt:
    'That number could be dollars each month or dollars each year — tap “Each month” or “Each year” so it’s read the way you meant it.',
  // --- U9b: the budget builder (the deepening of the single-total answer — R8: reached from the
  //     answer, never an intake gate). Calm plain language; quantities ride slots.
  //     Council 2026-07-03 (wf_67fa22e5-fbb): the invite/title/intro carry the AXIS (what must
  //     hold vs what could give) and are DIRECTION-NEUTRAL by veto — never promise the split
  //     lands sooner/safer/sharper (the R27 100%-FPL/PTC inversion can make the essentials-only
  //     date land LATER; dateFloorInversionNote ships the opposite claim post-split). Reward
  //     copy lives ONLY in these static strings, never the role=status readout slots. ---
  budgetSheetIntro:
    'Essentials are the part that has to hold; extras are what could give if it ever came to that. Mark which is which, and the answer takes each on its own terms.',
  // THE BUDGET'S LEAVE-OUT LIST (2026-12-10, the Tier 0 *The budget view never says what to leave out…*): the worksheet
  // asked for lines and said nothing of the costs the run adds on top of them, so a line for a Medicare premium, a
  // pre-Medicare health plan or federal income tax counted that cost twice in every year after work stops (gloomy). The
  // same facts as the one figure's help, from the same clauses (their docblock above `copy`), as a real list (insight
  // 161). Each item is a cost the run adds (the entry's ⚑ NEGATIVE: never a "leave out" for a cost the run does not add):
  // Part A stays a line, and an unpriced state's tax stays a line, said under the list. The under-65 item shows only
  // where someone is under 65 or of unknown age (`budgetLeaveOutFor`): no one else is asked that question. Out-of-pocket
  // medical is an item too (the review): the compile adds the Out-of-pocket medical card's figure on top of the lines,
  // and the readout's "carried automatically" line shows only once that figure is entered, which in setup comes AFTER
  // the lines. The item sends those costs to the card (an ask, D7), never a bare "leave out": with the card unanswered
  // the run would add nothing, so since 2026-12-10 the answer waits for the card (`budgetOopOwed`). PILOT-DRAFTED.
  budgetLeaveOutLead: 'Leave these out of your lines. The tool adds each one on top itself, so a line for one counts it twice:',
  budgetLeaveOutMedicare: `The ${LEAVE_OUT_MEDICARE_SET}. ${leaveOutPartAKept('give that premium a line here')}`,
  budgetLeaveOutPre65: `The health-plan premium for anyone under 65: ${LEAVE_OUT_PRE_65_FACT}`,
  budgetLeaveOutMedical:
    'The medical costs you pay out of pocket: give them on the “Out-of-pocket medical” card instead. The tool adds the figure you give there on top of your lines.',
  budgetLeaveOutFederal: `Federal income tax: ${LEAVE_OUT_FEDERAL_FACT}`,
  budgetLeaveOutStatePriced: 'State income tax: the tool prices it too, the same as the federal one.',
  budgetKeepInStateUnpriced: stateTaxUnpricedKept('give that bill a line here'),
  budgetAddLine: 'Add a line',
  budgetBackToSingleHint:
    'Puts the plan back on one overall spending figure — these lines are let go.',
  budgetCatLabel: 'Category',
  budgetCatHousing: 'Housing',
  budgetCatUtilities: 'Utilities',
  budgetCatFood: 'Food',
  budgetCatTransportation: 'Getting around',
  budgetCatTravel: 'Travel',
  budgetCatGifts: 'Gifts & giving',
  budgetCatOther: 'Other',
  budgetLineLabelLabel: 'Name, if you like',
  budgetAmountLabel: 'Dollars a year',
  // Gap 4's U8: a repeating line's amount is one occurrence's cost (the tray's "dollars each time", U9).
  budgetAmountLabelEach: 'Dollars each time',
  budgetTierLegend: 'Which kind is it?',
  budgetTierEssentials: 'Essential',
  budgetTierDiscretionary: 'Extra',
  budgetWindowFromLabel: 'From year',
  budgetWindowThroughLabel: 'Through year',
  budgetWindowHelp:
    'Counted from the first retirement year — year 0. Leave “through” blank for always.',
  // The ramped-budget anchor disclosure (shared: the sheet readout + the governed spend step).
  budgetAnchorRampNote:
    'With lines that start later, end, repeat or don’t go up with prices, the first-year figure is an anchor for the math — not every year’s spending.',
  // R19 line errors — calm advisor voice, blocking (validate-before-mutate), one per defect kind.
  errBudgetAmountNonFinite: 'That amount didn’t read as a number — mind checking it?',
  errBudgetAmountNegative: 'An amount below zero can’t work here.',
  errBudgetWindowNonInteger: 'Years here are whole numbers — 0, 1, 2…',
  errBudgetWindowNegativeStart: 'The start year can’t sit before year 0.',
  errBudgetWindowReversed: 'The end year sits before the start — mind swapping them?',
  errBudgetRepeatRange: 'A repeat is a whole number of years, from 2 to 50. Leave it blank for every year.',
  // Gap 4's U8, the Living drawer's repeat and rate (the pilot's drafts, shipped flagged). A repeat's box: blank is every
  // year. How a line's dollars change: with prices (no rate stored), the same dollar amount every year (0), or up by a
  // percent the household types (more than 0 up to 15 %, `spendingBounds.ts`).
  budgetRepeatLabel: 'Repeats every',
  budgetRepeatUnit: 'years',
  budgetRepeatBlankHelp: 'Leave it blank for every year.',
  budgetChangeLegend: 'How its cost changes',
  budgetChangePrices: 'Goes up with prices',
  budgetChangeSame: 'Stays the same dollar amount',
  budgetChangeRate: 'Goes up by a percent you choose',
  budgetRateLabel: 'Percent it goes up each year',
  errBudgetRateRange: 'Type how much it goes up each year, more than 0% and up to 15%, or pick another choice above.',
  // On the date route a line's years count from the stop the answer tests, so a fixed payment's last year moves with it
  // (a stopgap while the calendar-frame end is open, gap 4's U11 files it). Under "Stays the same dollar amount" only: a
  // loan's payment never rises, so the loan advice is wrong under "Goes up by", which takes the first sentence alone
  // (`budgetDateRouteEndNoteRate`; b9-56, the loan half's review).
  budgetDateRouteEndNote:
    'The tool tries different years for you to stop working, and this line’s last year moves with each one, so a payment that ends in a set calendar year can end too soon here. Add it as a loan on Net Worth instead, so it ends in its own year whatever year you stop.',
  budgetDateRouteEndNoteRate:
    'The tool tries different years for you to stop working, and this line’s last year moves with each one, so a cost that ends in a set calendar year can end too soon here.',
  // `slots.workingCostStaleAfterWork`'s budget arm where a line that changes at its own rate is on in year 0 (the line
  // half's review, round 2): the typed year-0 total is not what the first year after work stops costs there, and the
  // stale line has no stop year to price it at, so it names the budget and no figure (the fan note prices that year).
  workingCostStaleAfterWorkRated: 'Once you’ve both stopped working, it already uses your budget.',
  workingCostStaleAfterWorkRatedLoans: 'Once you’ve both stopped working, it already uses your budget, plus any loan payments still running.',
  // R19 whole-budget cautions — calm, never blocking.
  budgetWarnZeroEssentials: 'Nothing here is marked essential yet, so the safety floor reads as empty.',
  budgetWarnNoYearZero:
    'No line covers the first retirement year yet, so the starting figure reads as zero.',
  budgetApplyBlocked: 'A line needs attention before this budget can be used.',
  // The EMPTY-sheet block (Card 9, cold-read panel 2026-08-01 — 7/7 lenses): with no line typed
  // and no budget governing there is nothing to commit, so the primary SPEAKS instead of falling
  // through to a silent close. Deliberately NOT budgetApplyBlocked — "a line needs attention"
  // names a line that does not exist, which is the calm-but-wrong sin one level down.
  budgetApplyEmpty:
    'There are no lines yet, so there is nothing to use — add a line, or Cancel to keep the single figure.',
  enrolledPremiumLabel: 'Your household’s combined monthly premium',
  slcspLabel: 'Benchmark Silver plan, monthly (whole household)',
  healthQuoteHelp:
    'A quote for everyone under 65 in the household — combined monthly, not one person’s. The tool splits it by age for each of you.',
  // The benchmark field's own help (Sonnet-5 audit 2026-07-03, P1: two premium-shaped fields in
  // a row with nothing distinguishing them invites a silent duplicate entry — the calm-but-wrong
  // class — and 'the discount' can't be forward-referenced here; it isn't taught until U11).
  slcspHelp:
    'A different figure from the same quote — a standard reference plan, not necessarily the one you’d pick.',
  // --- the employer-coverage premise (the mixed-household pre-65 gap) ---
  // Asked ONLY when someone is still working and someone else has already stopped before 65
  // (`anyRetiredPre65WhileAnotherWorks`). Until this question existed the tool ASSUMED the
  // "covers you both" answer for every such household — pricing $0 premiums and $0 out-of-pocket
  // for the retired one across the whole working window, which pulls the date EARLIER.
  // No names: `copy.ts` holds static strings, and "the one who has stopped working" is already
  // the household's own frame. NOT "marketplace"/"ACA"/"exchange" on the question face — the
  // reader is a spouse with no finance background, and the plain contrast (a plan at work vs
  // buying your own) is the whole distinction the engine turns on.
  employerCoverageLegend: 'Coverage for the one who has stopped working',
  employerCoverageCovered: 'Covered by the other one’s plan at work',
  employerCoverageOwn: 'Buying their own coverage',
  // Re-worded with the pay check (insight 086, Phase B): the old "counts no health costs for the one
  // who has already stopped" became false once W can carry that spouse's share of the plan at work.
  // The tool prices no premium of its own for her BEFORE her Medicare starts; from then the run bills
  // her Medicare from savings while the other still works (the money picture names that year — the
  // b9-3 review's catch: "adds no health cost of its own" had no end). What the plan costs from pay is
  // the household's to put in W, asked a few steps on (date route only, like this step).
  employerCoverageHelp:
    'While one of you is still working, the tool adds no health cost of its own for the one who has already stopped, until their Medicare starts. That only holds if a plan at work covers you both. Once their Medicare starts, the tool adds it, paid from savings. What the plan at work costs from pay belongs in your figure for a working year, which has its own question under Expenses.',
  oopLabel: 'A typical year, out of pocket',
  // The containment contrast stays VERBATIM ("should already be inside your spending figure" — the
  // dedicated question must never invite double-exclusion). Since the 2026-10-08 survivor-medical
  // council (wf_7eb3303c-7f3) the figure does TWO jobs, so the old "this only sizes your HSA's
  // tax-free draw" became false: for every couple it is also held whole in the survivor years — the
  // budget arm's injected sticky floor, and now the budgetless lean (`simulate.ts`
  // `budgetlessSurvivorSpending`). The second sentence claims nothing about how the REST of the
  // spending moves (a budget's sticky lines do not scale either).
  // PILOT-DRAFTED, KEPT as shipped by Briggsy 2026-10-12 (the council’s yours-to-close, closed).
  // Never "correction", never a claim that medical costs do not fall.
  oopHelp:
    `${OOP_HELP_LEAD} Premiums are added on top by the tool, and out-of-pocket costs should already be inside your spending figure. ${OOP_HELP_TWO_JOBS}`,
  // The budget twin (2026-12-10): a governing budget carries this figure on top of its lines, never inside them.
  oopHelpBudget: `${OOP_HELP_LEAD} Premiums are added on top by the tool, and so is this figure: it goes on ${OOP_HELP_ON_BUDGET} ${OOP_HELP_TWO_JOBS}`,
  // The DATE route's twin (`oopHelpKeyFor` — a draft read, like `spendHelpKeyFor`), b9-7's U10 Caddie
  // card: "Premiums are added on top by the tool" is false in every working year there. The run zeroes
  // the entered premium, the benchmark and out-of-pocket until the LAST worker stops
  // (`healthcareStreams.ts` `windowGate`), and bills only Medicare for someone who has stopped; the
  // plan at work's premium is the household's to put in W. Four seats read the old line beside W's
  // "count the health premiums you pay today" as "the tool handles premiums" — a W confirmed without
  // them, the rosy side (the refuter confirmed it in source). The containment contrast stays verbatim.
  // PILOT-DRAFTED, shipped flagged.
  oopHelpWorking:
    `${OOP_HELP_LEAD} ${OOP_HELP_WORKING_PREMIUMS} Out-of-pocket costs should already be inside your spending figure. ${OOP_HELP_TWO_JOBS}`,
  oopHelpWorkingBudget: `${OOP_HELP_LEAD} ${OOP_HELP_WORKING_PREMIUMS} The tool adds this figure on ${OOP_HELP_ON_BUDGET} ${OOP_HELP_TWO_JOBS}`,
  // C3 → Option B, simplified (2026-06-30, Briggsy's call): the working-year IRMAA-MAGI is the
  // already-entered salary (`earnedIncomeReal`, derived at `intakeMap.buildDateInput`) PLUS the
  // ONE genuinely-new fact — working-year investment income. We do NOT re-ask pay (redundant +
  // confusing, and the engine can't model a time-varying salary anyway). The investment add is a
  // first-class REQUIRED input — its explicit 0 can't be a silent skip (the cardinal sin the C3
  // fix exists to prevent). KTD-9 engine-sense "wages-only" = exclude separately-MODELED streams
  // (pension/rental/annuity/alimony — they ride `ongoingTaxableIrmaaOnly`), NEVER exclude
  // investment income. FORWARD-phrased: answered BEFORE the other-income loop, so a modeled stream
  // is "counted separately later," never "below"/"entered." The disclosure satisfies conservative-
  // or-disclose for the steady-pay simplification (a bonus/RSU spike right before Medicare).
  // The yearly yield build's U5 (R16): the tool now counts what the entered accounts pay (a brokerage account's yield, in
  // every year), so the question narrows to money outside them, or a household that typed its brokerage dividends here
  // would be charged twice (`tablewidest` was, KTD14). The intro's second sentence, the label and the card's title
  // (`slots.profileWorkInvestOf`) narrow with it. On the first-run stepper this card comes BEFORE Savings and Net Worth,
  // so the words never lean on accounts "already entered": they say to leave a brokerage account's payouts out and enter
  // the account instead (U5's review). PILOT-DRAFTED, shipped flagged.
  // The yearly yield build's U6 fix round (the Caddie panel's M16, M20, M22 to M25, M27, M28, the M2 stopgap, M14): one
  // rewrite that holds on the stepper AND on Profile (the same drawer, `drawerHost.tsx`). On the stepper the salary card
  // sits on this same Income step and can still be blank, so nothing leans on pay "entered earlier"; the other-income
  // loop is the Add income menu on this same step or page, so nothing is "counted separately later" (the forward phrasing
  // above is retired with the walk). "Pay" is only ever the noun (M22). The intro names both real uses: the working-year
  // tax floor and Medicare's two-year look-back (M24, M25). The help is structure, not one block (insight 161): what to
  // include, what to leave out, then the 0 (`WorkInvestDrawer` draws each label at a line start in semibold). The
  // disclosure carries the M2 stopgap (the figure counts only while this person works: `buildDateInput`'s per-person
  // slot) and the steady-pay note sized in words, never a figure (M14: no household's step, nothing typed from a table).
  workIncomeIntro:
    'Each year while working, the tool taxes this income on top of pay. Medicare also sets its premiums from your income two years earlier, so any working year from two years before Medicare on counts there too. Pay comes from the salary card, and a brokerage account’s interest and dividends are counted with the account, under Net Worth.',
  workInvestmentLabel: 'Other investment income each year',
  workInvestmentIncludeLabel: 'Include:',
  workInvestmentInclude:
    'interest and dividends, a year’s total in today’s dollars, from money you won’t enter as an account in this tool, such as a bank account or CDs. A joint account’s interest goes in once, in full, for whichever of you stops working last, since the tool drops it the year that person stops.',
  workInvestmentLeaveOutLabel: 'Leave out:',
  workInvestmentLeaveOut:
    'a brokerage account’s interest and dividends (enter the account under Net Worth instead), and a pension, rental, annuity or alimony (each goes on its own card with Add income).',
  workInvestmentNone: 'Enter 0 if you have none.',
  workIncomeDisclosure:
    'Once work stops, the tool leaves this income out, so the marketplace discount, Medicare costs and tax can look better than they will be. Pay is held as one steady figure too, and Medicare’s surcharge rises in steps: one high-income year from two years before Medicare on, such as a bonus year, can raise a year of premiums by hundreds or thousands of dollars per person.',
  qIrmaaSeedHeading: 'Your last two tax returns',
  irmaaSeedTwoBackLabel: 'Income, two years back',
  irmaaSeedOneBackLabel: 'Income, last year',
  irmaaSeedHelp:
    'Medicare premiums look back two years — these anchor the early years.',
  // --- The ask-for-Medicare-extras step (wf_efc6ece2-675 F1 — the payment fork). Asked of any
  // household with a member near 65 or older; a younger household is never asked and simply
  // funds the conservative typical at each 65-crossing (never a silent $0 — forbidden shape
  // (b)). The MA arm's wording is LOAD-BEARING copy: it is how the Medicare-Advantage
  // plurality lands honestly on an AFFIRMED $0. The fork starts with NOTHING selected —
  // never pre-filled with the high anchor. ---
  medicareExtrasIntro:
    'The tool adds the Part B premium and its income surcharge by itself. Most people also pay something for extra coverage — a Part D drug plan, a Medigap supplement plan, or a Medicare Advantage plan. Tell it what each of you pays a month for those and it adds that on top too — so keep it out of your spending figure.',
  medicareExtrasForkLegend: 'Beyond Part B, this is…',
  medicareExtrasForkNone: 'About nothing beyond Part B (common on Medicare Advantage)',
  medicareExtrasForkEntered: 'A monthly premium — entered below',
  medicareExtrasAmountLabel: 'Monthly premium, all in',
  medicareExtrasAmountHelp:
    'Everything this person pays each month for coverage beyond Part B — drug plan, supplement plan, or Medicare Advantage premium, added together.',
  medicareExtrasTypicalPicked:
    'A typical figure, not a bill — it assumes the pricier supplement-plus-drug-plan path. Real costs sit higher or lower, including next to nothing on many Medicare Advantage plans. Swap in your own number any time.',
  // --- the account loop (D1 — variable-length, single entry pass) ---
  addAccount: 'Add an account',
  kind401k: '401(k)',
  kind403b: '403(b)',
  kindTraditionalIra: 'Traditional IRA',
  kindRoth401k: 'Roth 401(k)',
  kindRothIra: 'Roth IRA',
  kindBrokerage: 'Brokerage / taxable',
  kindHsa: 'HSA',
  kindInheritedIra: 'Inherited IRA',
  accountValueLabel: 'Balance today',
  accountBasisLabel: 'Cost basis',
  accountBasisHelp:
    'From the statement’s cost-basis line — what was paid in, before growth. When this account is drawn down later, only the growth above what you paid is taxed — the rest was already taxed going in, so the tool needs the paid-in figure to avoid taxing the same dollars twice. Only a brokerage account needs this.',
  accountContributionLabel: 'Going in each year',
  accountMatchLabel: 'Employer match each year',
  accountHsaEmployerLabel: 'Employer contribution each year',
  // --- A brokerage account's 1099 figures (the yearly yield build's U5, R14; KTD5): the account drawer's optional form,
  // all or nothing. The heading, the balance's label and the dollar sentence carry slots (`slots.yieldForm*`,
  // `slots.accountYield*`). PILOT-DRAFTED, shipped flagged for Briggsy's read. ---
  // The U6 fix round (M43): each form's name holds together at its hyphen (a word joiner, U+2060, either side: Figtree's
  // own hyphen glyph, no break) and each "box 1a" at its space (a no-break space: Chrome still breaks after a plain space
  // with word joiners around it, measured in the U6 fix round's walk), so a wrapped label never breaks inside a code a
  // household matches against the paper form. A test matching these labels normalizes the no-break space, as the DOM
  // testing library's own matcher does to the page's text.
  yieldFormTaxYearLabel: 'Tax year of these forms',
  yieldFormOrdinaryLabel: 'Total ordinary dividends (1099\u2060-\u2060DIV, box\u00a01a)',
  yieldFormQualifiedLabel: 'Qualified dividends (1099\u2060-\u2060DIV, box\u00a01b)',
  yieldFormCapitalGainsLabel: 'Total capital gain distributions (1099\u2060-\u2060DIV, box\u00a02a)',
  yieldFormInterestLabel: 'Interest income (1099\u2060-\u2060INT, box\u00a01)',
  yieldFormTreasuryLabel: 'Interest on U.S. Savings Bonds and Treasury obligations (1099\u2060-\u2060INT, box\u00a03)',
  yieldFormTaxFreeLabel: 'Tax-exempt interest (1099\u2060-\u2060INT box\u00a08, plus 1099\u2060-\u2060DIV box\u00a012)',
  yieldFormHelp: 'Fill in every box, typing 0 where your form shows none, or leave them all blank to use the estimate.',
  // A standing hint under box 1b (M44): the refusal's fact said before anyone trips it.
  yieldFormQualifiedHelp: 'Already part of box\u00a01a, not added to it. Copy both boxes just as your form prints them.',
  // Save's refusals on the form: 1b above 1a (the plan's words) and a box left blank beside typed ones (insight 059: a
  // blank is never read as $0); a December balance under the floor is `slots.errYieldFormBalanceUnder`.
  errYieldFormQualifiedOverTotal: 'Qualified dividends are part of total ordinary dividends, so box 1b can’t be more than box 1a.',
  errYieldFormBoxBlank: 'Still need this box: type 0 if your form shows none, or leave every box blank to use the estimate.',
  // The estimate line's link on the marketplace and Medicare readouts (KTD11): it opens that account's drawer at the form.
  yieldEstimateAdd: 'Add them',
  // The source line's link once an account's forms are saved (the U6 fix round, M10): the same door, at the form.
  yieldTypedChange: 'Change them',
  // --- the allocation entry (exact stock/bond/cash %; never a silent default blend) ---
  classifierLegend: 'How is it invested?',
  classifierStockPct: 'Stocks %',
  classifierBondPct: 'Bonds %',
  classifierCashPct: 'Cash %',
  errClassifierSum: 'Those percentages need to add up to 100.',
  // A leg that is not a plain 0–100 number (a typed "1e2", a minus, 150) — named as ITS
  // OWN fault, never as the sum's (the sibling range lines above it are the voice).
  errClassifierNumber: 'Each of these is a number from 0 to 100.',
  // The specific "still needed to add" lines — the account editor's twin of the
  // errIncome*Required family below: a blocked Add always names what's missing in plain
  // text (WCAG 3.3.1, never a silent dead button). Until 2026-09-03 this editor's Add was
  // a silent no-op on a missing kind or balance.
  errAccountKindRequired: 'Still need the kind of account.',
  errAccountValueRequired: 'Still need the balance today.',
  // A kind that takes no deposits (sanity.ts's `takesDeposits`; none until gap 3's inherited IRA): ONE sentence for the
  // deposit drawer's limit line, its refused deposit and the contribution rule's refusal (the Act 5 plan's KTD20).
  accountTakesNoDeposits: 'This kind of account can’t take new deposits.',
  // --- other income in retirement (R40 — pension/rental/alimony/annuity/other;
  //     opt-in off the 5-minute path; session-only until the vault is saved) ---
  incomeOwnerLegend: 'Whose income is this?',
  incomeTypePension: 'Pension',
  incomeTypeRental: 'Rental',
  incomeTypeAlimony: 'Alimony',
  incomeTypeAnnuity: 'Annuity',
  incomeTypeOther: 'Other',
  incomeAmountLabel: 'Amount each year, in today’s dollars',
  incomeAmountHelp:
    'Before tax, in today’s money — a steady yearly figure is enough.',
  incomeTimingLegend: 'When does it pay?',
  incomeTimingNow: 'Receiving it now',
  incomeTimingLater: 'Starts later',
  incomeStartAgeLabel: 'The age it starts',
  incomeStartAgeHelp:
    'The age this person starts receiving it — the tool grows today’s figure forward to then.',
  incomeColaLegend: 'Does it keep up with inflation?',
  incomeColaReal: 'Holds its value',
  incomeColaNominal: 'Stays flat (loses ground to inflation)',
  incomeColaFixed: 'Rises a set percent each year',
  incomeColaPctLabel: 'How much it rises each year',
  incomeColaPctHelp:
    'The yearly raise written into the plan — a teacher’s pension often lands near 2 to 3 percent, below inflation.',
  incomeSurvivorLabel: 'How much continues to the survivor',
  incomeSurvivorHelp:
    'If the person receiving it passes first, how much of it keeps paying their spouse. A pension’s survivor share is set by the election made at retirement — there’s no safe guess, so the tool asks.',
  incomeAlimonyDateLegend: 'When was the agreement signed?',
  incomeAlimonyPre2019: 'On or before Dec 31, 2018',
  incomeAlimonyPost2018: 'In 2019 or later',
  incomeAlimonyDateHelp:
    'The date matters for tax: an agreement from 2019 on isn’t taxed to the person receiving it, and an older one is. There’s no safe guess, so the tool asks.',
  incomeAlimonyModifiedLegend: 'Was it changed to follow the newer tax rules?',
  incomeAlimonyModifiedYes: 'Yes, expressly',
  incomeAlimonyModifiedNo: 'No',
  incomeAlimonyModifiedHelp:
    'A pre-2019 agreement changed after 2018 follows the newer rules only if the change expressly says so.',
  incomeAnnuityKindLegend: 'What kind of annuity?',
  incomeAnnuityQualified: 'Qualified (from a retirement account)',
  incomeAnnuityNonQualified: 'Non-qualified (bought with after-tax money)',
  incomeAnnuityKindHelp:
    'A qualified annuity is fully taxed; a non-qualified one returns part of what was paid in tax-free.',
  incomeExclusionLabel: 'The tax-free part each year',
  incomeExclusionHelp:
    'For a non-qualified annuity, the share that’s a tax-free return of what was paid in. From the issuer’s exclusion-ratio figure.',
  incomeEndAgeLabel: 'The age it stops (leave blank if for life)',
  incomeEndAgeHelp:
    'Blank means it pays for life. Set an age only if it ends earlier — a term-certain annuity, say.',
  incomeTaxableLabel: 'The taxable part each year',
  incomeTaxableHelp:
    'Leave blank to treat it as fully taxable (the safe default). Lower it only if part of it is a tax-free return of what was paid in — the tool holds that share steady for life, which reads a little better than reality once the paid-in amount would have been recovered.',
  // The session-only "nothing saved yet" affordance — reserved slot, neutral
  // text + icon, never a red badge (color is never the only signal — insight 035).
  notSavedYet: 'Nothing’s saved to this device yet — that happens when you save your plan.',
  errIncomeSurvivorRange: 'The survivor share is a number from 0 to 100 percent.',
  errIncomeTaxableRange: 'The taxable part is a number from 0 to 100 percent.',
  errIncomeExclusionRange: 'The tax-free part is a number from 0 to 100 percent.',
  errIncomeColaPct: 'A yearly raise needs a number when “rises a set percent” is chosen.',
  errIncomeColaRange:
    'Most cost-of-living raises run 2–3% a year, and even the most generous pensions and annuities top out around 5%. A yearly increase this high is almost always a typo — please re-check that number.',
  // The specific "still needed to save" lines — one per no-safe-default fact, so a
  // blocked Save always names what's missing in plain text (WCAG 3.3.1, never a
  // silent dead button). Declarative, calm — the form asks, it never scolds.
  errIncomeTypeRequired: 'Still need the kind of income.',
  errIncomeAmountRequired: 'Still need the yearly amount.',
  errIncomeTimingRequired: 'Still need whether it’s paying now or starts later.',
  errIncomeStartAgeRequired: 'Still need the age it starts.',
  errIncomeColaModeRequired: 'Still need how it keeps up with inflation.',
  errIncomeSurvivorRequired: 'Still need the survivor share.',
  errIncomeAlimonyDateRequired: 'Still need when the agreement was signed.',
  errIncomeAnnuityKindRequired: 'Still need the kind of annuity.',
  errIncomeExclusionRequired: 'Still need the tax-free part of the annuity.',
  // The end age under the age it starts (milestone 3's review, X8): a stream paying now starts at the owner's age today.
  errIncomeEndBeforeStart: 'The age it stops can’t be before the age it starts paying, or before the owner’s age today if it’s paying now.',
  // An inheritance or gift's form (gap 5's U3; `buildOneTimeInflow` in `src/intake/oneTimeInflow.ts`, the one decision
  // tree), in the drawer's field order. The year's range rides a slot (`slots.errOneTimeYearRange`). Shipped flagged for
  // Briggsy's later read (his 2026-11-22 rulings: the words ship).
  errOneTimeNameRequired: 'Still need a name for it.',
  errOneTimeYearRequired: 'Still need the year it comes in.',
  // R17: asked only of an item dated in the year the balances were last saved (the plan's first year if never saved).
  errOneTimeArrivedRequired: 'Still need whether the money had already come in when you entered your account balances.',
  // The same, while the balances on screen are being entered now (the drawer's present-tense question; review round 1).
  errOneTimeArrivedRequiredNow: 'Still need whether this money has already come in.',
  errOneTimeArrivedGift: 'Money that’s already come in belongs in your account balances, not here, or it would count twice.',
  errOneTimeAmountRequired: 'Still need the amount.',
  errOneTimeAmountZero: 'An inheritance or gift is more than $0. To leave one out, delete it instead.',
  // KTD12: whose it is is never inferred or defaulted to both (both reads rosy on the paths where its heir has died).
  errOneTimeWhoseRequired: 'Still need whose it is: one of you, or both.',
  errOneTimeLeftToRequired: 'Still need whether it would still come to the other of you if the one it’s for has died first.',
  // A home sale's form (gap 5's U10; `buildHomeSale` in `src/intake/oneTimeInflow.ts`, the sale's one decision tree), in
  // the drawer's field order. The name refusal is the gift's own (above); the year's are the sale's ("the year it
  // closes"), its range in slots (`slots.errOneTimeSaleYearRange`, `…From`), and what is kept above what it sells for
  // rides a slot too (`slots.errOneTimeKeptAboveSoldFor`). Shipped flagged for Briggsy's later read.
  // R17 for a sale: asked only of a sale dated in the year the balances were last saved.
  errOneTimeClosedRequired: 'Still need whether the sale had already closed when you entered your account balances.',
  errOneTimeClosedRequiredNow: 'Still need whether this sale has already closed.',
  errOneTimeSaleYearRequired: 'Still need the year it closes.',
  errOneTimeSoldForRequired: 'Still need what the home would sell for.',
  errOneTimeSoldForZero: 'What the home would sell for is more than $0. To leave the sale out, delete it instead.',
  // …and a sale that had closed by the save (R17): never "delete", which would drop the tax its gain still owes (R15's
  // rule; the home-sale half's whole-file review).
  errOneTimeSoldForZeroClosed: 'What the home sold for is more than $0. Keep this sale on your plan even though it has closed: the tax on its gain still counts.',
  // The short form of R4's price paid (the basis the law reads: Pub 523's increases and decreases).
  errOneTimePaidRequired: 'Still need what you paid for the home, plus buying costs and improvements, less any tax credits or rolled-over gain on it.',
  errOneTimeKeptRequired: 'Still need how much of the money you’d keep to invest.',
  // An unanswered main-home question is a fact still owed, never a "yes" (a yes leaves part of the gain untaxed).
  errOneTimeMainHomeRequired: 'Still need whether it will have been the main home of everyone in your household for at least 2 of the 5 years before the sale.',
  errOneTimeRentedRequired: 'Still need whether any part of the home was ever rented out or used for work.',
  // R4's last question answered yes: such a sale's gain is partly taxed in ways the form can't capture (R4, the non-goals).
  errOneTimeRentedYes:
    'This tool can’t work out the tax on this sale yet. Part of the gain on a home that was ever rented out, had wear and tear written off on a tax return (a home office counts), or was a rental or second home after 2008 before it became the main home is taxed in ways these questions can’t capture.',
  // --- THE PAY CHECK'S W STEP, ITS MONEY PICTURE AND THE PANEL'S W ROW (U8;
  //     `docs/plans/features/working-year-pay-check-build-spec.md` KTD3, KTD5, KTD12, KTD17, KTD18,
  //     KTD21). Date route only, asked after the other-income loop: W is what a year costs while
  //     either of you still works, and the tool checks each working year's pay against it. Every
  //     figure rides a slot (`slots.workingCost*` / `slots.workingLedger*`), never a typed number
  //     here. The Hawk's narrowed ban binds every string ("conservative", "worst case", "only
  //     later" never appear — `copyGuard.test.ts`); no key is a verdict or control key.
  //     PILOT-DRAFTED, shipped flagged under the batched-oracle law (KTD19). ---
  // The fork's legend names its figure since U11 walk 5 (copy-law F8: "Is that about…" sat two help lists below its
  // referent, so a reader keeping $84,000 pressed "Yes" without seeing what it sets): `slots.workingCostLegendFigure`.
  // KTD17's static legend was mechanical — `SegmentedControl` took only a catalog key — and it now takes a string.
  workingCostYes: 'Yes, that’s about right',
  workingCostDifferent: 'No — I’ll enter a different figure',
  workingCostAmountLabel: 'What a year costs while you’re working',
  /** Under the budget quote while the out-of-pocket card is blank (`medicalOwedQuoteNote`): the quote is the lines alone,
   *  and the answer waits for that card. Names the card by its own title (`profileMedicalName`). */
  workingCostQuoteMedicalOwed:
    'This figure leaves out the medical costs you pay yourself: that card is still blank. Fill it in first, and this figure will count them.',
  // THE HELP (R1, KTD18): what W holds — two short lists for every household (what to count, what
  // the tool works out itself; `WorkingCostQuestion`'s HELP_COUNT / HELP_LEAVE_OUT order them), then
  // ONE state sentence chosen by the draft's state-tax reading (`workingYearStateTaxReading`,
  // draft-keyed, so it always agrees with the spend step's help). Lists, not one paragraph: the b9-5
  // Caddie re-walk's five reading seats stalled on the 111-word paragraph (b9-3's card predicted it).
  // The premiums are the ones paid TODAY for anyone not on Medicare yet: a retired spouse's share of
  // the plan at work stays in W after her Medicare starts (Phase B ruling 1 — the register's entry,
  // measured gloomy), and a working spouse's own premium counts even when the other is already on
  // Medicare (the b9-3 Caddie walk: "before anyone's Medicare starts" read as nothing to count on
  // `dateshort`, rosy). A plan bought on one's own can only be the one still working's — the stopped
  // spouse buying their own is refused (`employerCoverageUnpriced`). The count list's Medicare item is
  // the stopgap for the register's *Someone still working after 65 is assumed to stay off Medicare…*:
  // the run charges a worker no Medicare until the stop (`medicareOnsetForPerson`), so "leave out
  // Medicare premiums" alone told a worker on Medicare to drop a cost nothing else counts. Its reason
  // names WHOSE work (b9-5: "only once work stops" read as the household's, which is false for a
  // retired spouse the run charges while the other works). It goes when that build lands.
  workingCostHelpCountLead: 'Count everything a year costs while either of you still works:',
  workingCostHelpCountSpend: 'what you spend',
  workingCostHelpCountPremiums:
    'the health premiums you pay today for anyone not on Medicare yet, whether taken from pay or for a plan someone still working buys on their own',
  workingCostHelpCountMedicare:
    'the Medicare premiums of anyone on Medicare who is still working (the tool starts charging someone’s Medicare only once they stop working)',
  workingCostHelpCountLocalTax: 'any local tax on pay, like a city wage tax or earned-income tax',
  workingCostHelpCountStateDeduction: 'any state disability or family-leave deduction from pay',
  // The count list's state item, on the W row's help and the Result door's list alike (`workingCostHelpCountItems`;
  // council `wf_22858e04-f7a` (4): "the cost <ul> from the HelpList copy keys"), drawn after the local tax where the W
  // help asks the household to ADD its state's tax on pay (`stateTaxBelongsInW`: unpriced or class-based).
  workingCostDoorItemStateTax: 'any state income tax on pay',
  workingCostHelpLeaveOutLead: 'Leave out what the tool works out itself:',
  workingCostHelpLeaveOutPayrollTax: 'federal Social Security and Medicare tax',
  workingCostHelpLeaveOutIncomeTax: 'federal income tax',
  workingCostHelpLeaveOutSavings: 'what you put into savings',
  workingCostHelpLeaveOutMedicare: 'Medicare premiums for anyone who has stopped working',
  // The four state sentences, one per reading (`WORKING_YEAR_STATE_TAX_READINGS`). The two that ask
  // for the tax say ADD, never "keep … inside": tax on pay is taken from pay, so no spending figure
  // holds it, and "keep" read as already counted (b9-5's walk — a rosy Yes in any state that taxes
  // pay). The spend step told a priced-state household to leave state tax out of spending, and an
  // unpriced one to keep only the tax on retirement income in it.
  // THE UNPRICED SENTENCE ALSO SPEAKS TO THAT KEPT BILL (the register's *A state tax bill kept in the spending answer
  // rides into the working-year quote…*). The quote is the spending answer, so the bill is in it, and a household can
  // read it as "state tax is covered" and press "Yes". Measured 2026-12-10 through the engine (`statebill.mts`): on
  // `datesaved` in an unpriced state, $3,000 of bill in the spending and $7,500 of tax on pay, "Yes" at the $87,000 quote
  // read 8 years; with the tax on pay added ($94,500, the bill still in) 9 years at 0.866; with the bill also taken out
  // ($91,500) 9 years at 0.873. So the sentence says the bill does not cover the tax on pay, and LEAVES THE BILL IN,
  // naming the lean. It never says to take the bill out (the review of the first wording): a budget's later-starting
  // line was never in the quote, a household can owe its state on a pension or dividends while it works, a figure typed
  // below the quote draws a "can look better" warning, and "leave it out" was read as "out of the spending answer".
  // Each of those makes the answer rosy; leaving the bill in costs under one point of odds on the cautious side.
  workingCostHelpStateUnpriced:
    'State income tax isn’t priced for your state. If your state taxes pay, add that tax to this figure: it’s taken from pay, so it isn’t part of what you spend. If you counted a state tax bill in your spending, that bill is for the years after work stops: it doesn’t cover the tax on pay, which this figure still needs. With that bill left in this figure too, a working year can count some state tax twice, which leans the answer cautious.',
  workingCostHelpStateAgiDerived: 'Leave out state income tax as well — the tool works out your state’s tax on pay too.',
  workingCostHelpStateClassBased:
    'Add your state’s income tax on pay to this figure: the tool doesn’t work that tax out for working years, and your spending figure leaves state income tax out.',
  workingCostHelpStateNone: 'Your state has no income tax, so there’s no state tax to count.',
  // The W gate (KTD3; one message for absent and stale — the stale note, role="note", already says
  // what moved). Shown only after a blocked Continue, through the shared FieldError.
  errWorkingCostUnanswered: 'This answer is how the tool checks each working year — answer it above to go on.',
  // `errSpendZero`'s mirror (KTD17).
  errWorkingCostZero: 'A working year can’t cost $0 — enter what a year costs while you’re still working.',
  // THE MONEY PICTURE (R16, KTD12): the year-0 check in the household's own numbers, then every later
  // working year that changes or runs short. Grouped `<dl>`s, each under a legend that says "a year";
  // outflows carry a minus sign as well as their group, and the bottom line carries a word AND a
  // sign — never color alone.
  workingLedgerComingIn: 'Coming in, a year',
  workingLedgerGoingOut: 'Going out, a year',
  workingLedgerBottomLine: 'The bottom line, a year',
  workingLedgerAlsoFromSavings: 'Also paid from savings, a year',
  workingLedgerPay: 'Pay',
  workingLedgerSocialSecurity: 'Social Security',
  workingLedgerOtherIncome: 'Pensions and other income',
  workingLedgerPayrollTax: 'Social Security and Medicare tax on pay',
  // The tax line names what it holds: "federal and state" only where the run charged a state slice
  // (`taxOnOutsideIncomeState`); "federal" elsewhere — "Income tax" alone read as every income tax, so
  // an unpriced household's Left over looked like it was after a state tax the run never charged (the
  // b9-5 re-walk, three seats, survived refutation).
  workingLedgerIncomeTaxFederal: 'Federal income tax on that income',
  workingLedgerIncomeTaxFederalState: 'Federal and state income tax on that income',
  // …and where the W step asked the household to fold its state's tax on pay into W, where it went: an
  // unpriced state (the tool can't say whether it taxes pay), then a class-based one (PA taxes pay; the
  // line may still hold its tax on the other income, which the run prices).
  workingLedgerIncomeTaxStateInW:
    'If your state taxes pay, that tax isn’t in this line: it belongs in your figure for a working year, below.',
  workingLedgerIncomeTaxStatePayInW:
    'Your state’s tax on pay isn’t in this line: it belongs in your figure for a working year, below.',
  // …and the same two where there IS no tax line to sit under (no federal tax on the outside income that
  // year): said on the W line itself, so the reminder never vanishes with the tax row (the whole-file
  // review, 2026-10-30 — ruling 37's "whatever the slice").
  workingLedgerCostStateInW: 'If your state taxes pay, that tax belongs in this figure: the tool doesn’t work it out.',
  workingLedgerCostStatePayInW: 'Your state’s tax on pay belongs in this figure: the tool doesn’t work it out.',
  workingLedgerDeposits: 'What you put into savings',
  workingLedgerCost: 'Your figure for a working year',
  // Under that figure in every picture (build 2's filed finding (l), decided 2026-12-09 with the Tier 0 premium entry):
  // the picture has no line for a premium paid through work or by a worker (its only premium rows are a retired
  // spouse's Medicare, which the run does charge), so a premium the figure leaves out
  // sits inside "left over". Measured through the app's own date search (b9-59, `premium2.mts`): on `datesaved`, "All of
  // it" at $84,000 read 7 years, and 8 to 9 years once $600 to $1,200 a month of premium was in the figure. The state
  // line's form (`workingLedgerCostStatePayInW`): where the cost belongs, and that the tool does not add it.
  workingLedgerCostPremiumsInW: 'Health premiums for anyone still working, or covered by a plan at their work, belong in this figure: the tool doesn’t add them.',
  // Gap 4's U12 (KTD8): the year's loan payments, their own line beside the figure for a working year, never inside it.
  // Its detail names the loans (`slots.workingLedgerLoanOn`).
  workingLedgerLoanPayments: 'Loan payments',
  workingLedgerLeftOver: 'Left over',
  workingLedgerShort: 'Short',
  // The bottom line's own explanation for a short year (D7: show how the answer is reached). A year left over
  // carries no note here: build 2's left-over question, right after the picture, says what happens to it.
  workingLedgerShortNote: 'A short year is taken from savings, in your withdrawal order, like any other withdrawal.',
  // Build 2's left-over question (`docs/plans/features/working-year-surplus-build-spec.md` R5, R6; the
  // council's draft labels, shipped flagged for the Caddie walk). The legend and labels read the same under
  // every answer (R6); the figure and the check sentence are the group's described-by lines; one line in
  // dollars, chosen by the shown state, sits below the group (the `…Line` slots). Every key and slot is
  // named under `workingLedger…` so the copy guard's working-year checks read it (R14).
  workingLedgerLeftOverLegend: 'What happens to the money left over in a working year?',
  workingLedgerLeftOverSaved: 'All of it goes into savings or investments',
  workingLedgerLeftOverSpent: 'Spent, or kept as cash',
  workingLedgerLeftOverNotSure: 'Some of it, or not sure',
  // The check sentence is a slot (`slots.workingLedgerLeftOverCheck`, below): it states its own dollars.
  // The panel seat's face while W is stale (R5): no radios, so no "saved" is stored against a stale W. In the act's
  // verb with the reader acting (U11 walk 5's (bn): "is checked" made a retype's silence read as "my figure passed";
  // `WORKING_COST_ACT_COPY` picks one). "Waiting on W" needs a stale W, so no third form for an unanswered one.
  workingLedgerLeftOverWaitingUpdate:
    'This question waits until you update your figure for a working year, above. Until then, no money left over is added to your savings.',
  workingLedgerLeftOverWaitingConfirm:
    'This question waits until you confirm or change your figure for a working year, above. Until then, no money left over is added to your savings.',
  // U11 walk 6's R3 (the sheet's half), B only: where a working year at today's quote leaves year 0 nothing over (short
  // or at $0, under ANY answer: `workingYearLeftOverWaitingWords`), "waits until you update" and "Until then" promised
  // what updating takes away — at the quote or above the question isn't asked and nothing is carried (the round
  // review's L1-3, L2-2, L3-2) — so the seat names the update, says what is true now, and why an update at today's
  // spending won't change it (the line's own B reason, R3: "…comes up short at that cost"). `LEFT_OVER_WAITING_COPY`
  // picks it. Since U11 walk 7's R5 this is the exactly-$0 form only: where year 0 at the quote comes up SHORT, "has
  // nothing left over" read as breaking even, so that form is composed with its run in dollars
  // (`slots.workingLedgerLeftOverWaitingShort`). Its update clause is the method line's twin's (walk 9's R9 (1): "Updating
  // it" read after "your savings", so the figure is named).
  workingLedgerLeftOverWaitingUpdateNone:
    'Your figure for a working year needs an update, above. No money left over is added to your savings. Updating your figure to what your spending figures come to, or more, won’t change that, because at that cost your first working year has nothing left over.',
  // The typed-below line's lead over two or more runs (the walk-8 form council's words, `wf_98d8bc0e-e0a`): "each answer",
  // since every run states both. The seat (in the working-cost drawer, the `sheet` host) draws it wherever it has two or
  // more runs; the Result and the gate only under the survivor scope, below (where they drew no lead before, none now).
  workingLedgerLeftOverSpansLead: 'What each answer adds to your savings in each working year:',
  // …and its survivor-scoped twin, on every host (the survivor-path build's KTD7; council `wf_dfb7949b-4a7`): where the
  // engine can draw a working year with one of you dead and the other still working, the runs are the all-alive
  // picture's, so the lead scopes the sentences that carry no year noun of their own.
  workingLedgerLeftOverSpansLeadSurvivor: 'What each answer adds to your savings in each working year you’re both alive:',
  // W's STALE LINE FOR A "SAVED" ANSWER WAITING ON W (R12), its shape from council `wf_7fa86902-35c` (7/10, U11 walk
  // 4: every one-fact sentence easy, the whole only longer, the threads lost at connectives doing a label's job —
  // "So checking…", "Until…, none of it is added", C's "…so this answer can look better"). ONE string on each host,
  // in this order (`workingYearLeftOver.workingYearCostStaleLine` composes it; the order is pinned per arm): the
  // note; a DIRECTION LEAD per arm; "This answer now:" and what this answer does today; "If a working year costs
  // $X:" and what updating to it does; then, only beside the door, the act defined in the W row's own button
  // words (`workingYearCostStaleDoor`). The labels are plain run-in words the composer puts in, never a regex split,
  // `::before` or color. Struck by the council: "So", "instead of none", "takes none of those shortfalls", the
  // fallen arm's at-quote pair and "doesn't move this answer" (a sweep in `copyGuard.test.ts` reds on each).
  //
  // THE LEAD where a check at the quote adds some of the left over and no working year at the quote runs short
  // (`capped` / `whole`, and the fallen spending): which way the WHOLE answer moves turns on the figure — at the
  // quote it only adds, and a figure high enough to leave a working year short adds cost there — so no
  // whole-answer lean is true across the extension (the "saved" lean's own docblock; U11 walk 2, Frame B: no
  // threshold, no "worse"). The Hawk's veto at `wf_7fa86902-35c` holds it there: no direction on these arms until
  // the Tier 0 gate entry's prescription (1) measures one per household. "What a working year really costs you",
  // never "what you settle on" (U11 walk 3, (av): a number to bargain over). Its act is the draft's
  // (`WORKING_COST_ACT_COPY`): "Updating" where the W row offers no Keep door, "Confirming or changing" where it does.
  workingCostStaleEitherWayUpdate: 'Updating your figure can move this answer either way, depending on what a working year really costs you.',
  workingCostStaleEitherWayConfirm:
    'Confirming or changing your figure can move this answer either way, depending on what a working year really costs you.',
  // THE TWO LABELS (the council's words; "If", a condition, never "At today's": the red team's reading of a
  // present-tense "today" as a promise). The second is a slot: it carries the quote. Each is a `<dt>` on its own line
  // since council `wf_22858e04-f7a` (U11 walk 6: semibold run-in labels read "clinical", 5/5), so the colon went with
  // the run-in form (punctuation follows form).
  workingCostStaleLabelNow: 'This answer now',
  // Why the answer counts no smaller amount either, where the spending fell or only the state moved (U11 walk 6's F6,
  // S's form: no direction, constraint 3) — after "…until you confirm or change your figure." The risen arms say it
  // with the quote (`slots.workingCostStaleNoSmallerAmount`).
  workingCostStaleNoGuess:
    'It doesn’t guess at an amount either, because what’s left over depends on what a working year costs you now, and only you can say that.',
  // What a figure BELOW today's quote does, where the at-most sentence has no single cap to name (U11 walk 6's R4, the B
  // and C form): the paragraph priced only the honest figure. It prices dollars, never the answer, so the either-way
  // lead stands. A's form names its cap (`slots.workingCostStaleLowerAddsMore`). B's arms only since U11 walk 7's R6 (b):
  // there "brings none of the $S back" right before it gives "it" its referent; C's arm names the figure
  // (`slots.workingCostStaleLowerCountsMore`). The cost first since U11 walk 8's W8-R11 (the refuter's reorder, its own
  // words): read whole, the payoff led and the cost trailed, where A's twin leads with the cost.
  workingCostStaleLowerCounts: 'A lower figure would price a working year below what you spend. Only then could it count some of it again.',
  // THE RESULT'S DOOR (council `wf_22858e04-f7a` (4)): the last dt/dd of W's block — the condition, the cost list (the
  // W help's own items, `workingCostExtras`), the "Yes" sentence, then the button. The update arm's tail opens with
  // this; the confirm arm's lead is the hold sentence, which ends on the list.
  workingCostStaleDoorCounted: 'The tool counts them in a working year only if you add them.',
  workingCostStaleDoorHold:
    'Your figure for a working year should also hold any of these you pay, since the tool counts them in a working year only if you add them:',
  // What this answer does with the stored figure today is a slot in the act's verb since U11 walk 5's (bh)
  // (`slots.workingCostStaleLeftOverNoneUpdate` / `…Confirm`): with no reason, "adds none of it" read as a bug.
  workingLedgerHeldBackNote:
    'Each month Social Security holds back raises the benefit later, starting after full retirement age.',
  // Where not every held-back month earns that raise in the run (the earnings-test schedule's own
  // crediting rule, KTD11): each reason says what the run does, then "the rest" for any that do (the
  // b9-3 review: the one sentence above read on every held-back row, false for both reasons below).
  workingLedgerHeldBackNoteUntilBirthMonth:
    'Until the tool asks your birth month, it counts no later raise for months held back in the year someone reaches full retirement age.',
  workingLedgerHeldBackNotePastFra:
    'What’s held back from someone already past full retirement age never raises their benefit later.',
  workingLedgerHeldBackNoteRest: 'The rest raises the benefit later, starting after full retirement age.',
  workingLedgerMedicare: 'Medicare Part B',
  workingLedgerMedicareExtras: 'Part D, Medigap or Medicare Advantage',
  // "or earns" (the yearly yield build's U5): a brokerage account's reinvested yield is taxed every year, earned, never
  // paid out.
  workingLedgerSavingsTax: 'Plus any income tax on what savings pays out or earns, which the answer counts too.',
  workingLedgerLaterHeading: 'In later working years',
  // A later year in the full-retirement-age year (KTD11's stopgap, K10): its bottom line reads the
  // most that year can hold back.
  workingLedgerLaterAtMost: 'That year holds back the most Social Security it can, until the tool asks your birth month.',
  // A short year that no single event explains (KTD12's `erosion`).
  workingLedgerErosion: 'No single change causes it — small shifts from year to year add up.',
  // The household-wide later-year reasons (KTD12's household event codes); the per-member ones are
  // slots that take `who` — the entered name, or one of these two when no name was given.
  // One code covers three moves (KTD12's `earningsTestStep`): the held-back amount moves, the hold-back
  // stops, or the raise for months already held back begins — so the words name both halves.
  workingLedgerEventEarningsTest:
    'Social Security changes because of pay: what it holds back moves, or the raise for months it held back begins.',
  workingLedgerEventStateRate: 'Your state’s income-tax rate changes.',
  // The 2025 law's temporary senior deduction (`seniorBonusFor`) ending — never the standing extra
  // deduction for 65 and over, which the plain "extra deduction … ends" read as (the whole-file review).
  workingLedgerEventSeniorBonusEnds:
    'The temporary tax deduction for people 65 and over ends. The usual extra deduction at 65 stays.',
  workingLedgerWhoYou: 'you',
  workingLedgerWhoSpouse: 'your spouse',
  // The `'unknown'` face: no `<dl>`, no zeros — one calm line, then the strip's own names.
  workingLedgerUnknownLead: 'There’s no money picture to show yet.',
  // …where nothing left to enter would draw one (every blocker is one this version cannot price, or
  // the engine refused the run): "yet" there promised an unlock the strip beside it rules out.
  workingLedgerUnknownLeadFinal: 'There’s no money picture to show.',
  workingLedgerUnknownRefused: 'The tool can’t work out a working year from these answers.',
  // The panel's W row (U8): its name, the value line for the two faces with no figure, and the one
  // announcement when an edit in the open panel makes the answer stale (KTD21).
  assumptionWorkingCostName: 'What a year costs while you’re working',
  // Build 2's seat below the W row. Its name only: nothing above its radios reads the answer (R6).
  assumptionWorkingCostLeftOverName: 'Money left over in a working year',
  // W unanswered: on the date route it is a missing fact, so no answer shows until it is given (council wf_4e81f0de-84e,
  // 2026-12-09). Says what the figure is, beside a label that may name it otherwise ("A working year"), and that the
  // answer waits. PILOT-DRAFTED, shipped flagged for Briggsy's read.
  assumptionWorkingCostUnanswered: 'Not given yet: what a year costs while either of you still works. Your answer waits for it.',
  // --- the provisional answer strip (D1 — surfaces and sharpens during entry;
  //     D2 builds the full state-adaptive surface over U6/U7) ---
  answerIncomplete: 'Your answer takes shape as you go.',
  answerStillNeeded: 'Still needed:',
  answerNoSynthesis: 'The tool never guesses these — it prices only what you enter.',
  // The UNREPRESENTABLE arm. Written from the PREDICATE, not from either poster-child household
  // (insight 101): its whole extension is "you answered, and this version of the tool has no way
  // to carry that answer" — true of the two-HSA household and of the household buying its own
  // pre-65 coverage alongside a working spouse alike. It must NOT borrow `answerStillNeeded`'s
  // frame: telling a reader who already answered that the answer is "still needed", under a line
  // promising the tool prices what you enter, invites a retry that cannot succeed. The closing
  // sentence exists to STOP that retry — it says the ceiling is ours, not their entry's.
  // THE LEAD, when everything blocking the answer is unrepresentable. `answerIncomplete`
  // ("Your answer takes shape as you go") is a KEEP-GOING promise, and over a permanent refusal
  // it is the calm-but-wrong sin in one line: a reader who skims the bold lead keeps entering
  // data waiting for an answer that will never arrive. Caught on the rendered frame at
  // 1536×791 with the whole suite green — no assertion could have caught it, because every
  // string was individually true.
  // Route-NEUTRAL by necessity (insight 101): this lead's extension covers the two-HSA SPINE
  // household as well as the date-route one, so it can never say "your date".
  answerWithheldLead: 'We can’t answer this one honestly, so we won’t guess at it.',
  answerCannotPrice: 'Outside what this version can price:',
  answerCannotPriceTail:
    'This is a limit of the tool, not something missing from your answers — there is nothing here for you to add.',
  // The two unrepresentable fact names. Each has to read as the object of `answerCannotPrice`.
  employerCoverageUnpriced: 'Coverage bought on your own while the other one still works',
  kindHsaBothSpouses: 'Two HSAs, one for each of you',
  // An inherited IRA's facts, as the missing-fact lists name them (the Act 5 plan's U13; `inheritedFactsProblems` in
  // `src/intake/inheritedIra.ts`). The first eight follow "Still needed:" (the household can give them); the last four
  // follow "Outside what this version can price:" (answered, and version 1 can't run the case). Shipped flagged for
  // Briggsy's later read (his 2026-11-22 rulings).
  inheritedBirthdaysLabel: 'Inherited IRA: both birthdays, since the two birth years are ten apart',
  inheritedBirthHalfLabel: 'Inherited IRA: which half of the year its owner was born in',
  inheritedBeforeApril1Label: 'Inherited IRA: whether its owner died before April 1',
  inheritedFigureLabel: 'Inherited IRA: this year’s required withdrawal',
  inheritedDeathYearUntakenLabel: 'Inherited IRA: how much of its owner’s last required withdrawal was left untaken',
  inheritedEarlierLabel: 'Inherited IRA: what came out in each earlier year of the plan',
  inheritedLeftToLabel: 'Inherited IRA: who gets it if the one who inherited it dies first',
  inheritedPaceYearLabel: 'Inherited IRA: a last year between this year and the law’s last year',
  inheritedRefusedPre2020: 'An inherited IRA whose owner died before 2020',
  inheritedRefusedEligible: 'An inherited IRA left to someone not more than ten years younger than its owner',
  inheritedRefusedPastEnd: 'An inherited IRA still holding money after the year the law says it must be empty',
  // Gap 3's review (the intake-persistence seat, P3): the drawer refuses this in words (`inheritedDiedAfterAsked`); this
  // names it for a stored record that reaches the codec past the drawer.
  inheritedRefusedDeathAfterAsked: 'An inherited IRA whose year of death is later than the year its figures are for',
  inheritedRefusedFigureMismatch:
    'An inherited IRA whose required withdrawal doesn’t match its heir’s age: the custodian may be using another person’s life, which this version can’t price, or the birth year in Family is a year off',
  // An inheritance or gift whose year fell outside the plan's years after it was saved (gap 5's U3; KTD11: a birth year
  // moved in Family moves the plan's last year), as the missing-fact lists name it after "Still needed:".
  oneTimeYearLabel: 'Inheritance or gift: the year it comes in, within this plan’s years',
  // The same for a home sale (gap 5's U10).
  oneTimeSaleYearLabel: 'Home sale: the year it closes, within this plan’s years',
  // --- THE INHERITED IRA'S DRAWER (the Act 5 plan's U13; KTD17, KTD25; `src/intake/inheritedIraQuestions.ts`, the one
  //     decision tree). "The person who left it" is the dead owner throughout, never "the owner", which the drawer's own
  //     select would read as the heir. Each refusal is written from its predicate (insight 101): true for every answer that
  //     reaches it. Shipped flagged for Briggsy's later read (his 2026-11-22 rulings: the words ship). ---
  inheritedSectionHeading: 'About the inheritance',
  inheritedHeirLabel: 'Who inherited it',
  // KTD17: no after-tax basis from the person who left it, which reads the tax high, never low.
  inheritedNoBasisNote:
    'The tool counts every dollar that comes out of it as taxable income. If the person who left it had put in money that was already taxed, part of each withdrawal is tax-free in real life, so the tax shown here can read high, never low.',
  inheritedTreatmentLegend: 'Was it a traditional IRA or a Roth IRA?',
  inheritedHeldLegend: 'When the person who left it died, was the money in their own IRA, or still in their job’s retirement plan?',
  // KTD17: what decides is where the money sat at the death, never where it came from.
  inheritedHeldHelp: 'Money they had moved from a job’s plan into their own IRA before they died counts as their own IRA.',
  inheritedHeldOwnIra: 'In their own IRA',
  inheritedHeldJobPlan: 'Still in their job’s plan',
  inheritedOwnerInheritedLegend: 'Had the person who left it inherited it themselves?',
  // A husband or wife who made an inherited IRA their own (a rollover, or the election) held it as their own IRA at the
  // death, so it is not a successor's: the job-plan question's rollover line, for this question.
  inheritedOwnerInheritedHelp: 'If their husband or wife had left it to them and they made it their own IRA, answer No.',
  // KTD17: an heir who came to it through a will, an estate or a trust has no designated beneficiary's schedule.
  inheritedNamedHelp:
    'Named means listed on the account’s own beneficiary form, or picked by the account’s own rules when no form was filled in. Money that went to the estate first came through an estate.',
  inheritedNamedYes: 'Named on the account',
  inheritedNamedWithEntity: 'Named on the account beside an estate, a trust or a charity',
  inheritedNamedEstate: 'Through a will, an estate or a trust',
  // An account opened after the death: the December 31 balance was still in the dead owner's IRA, and the law reads it.
  inheritedDecemberHelp: 'If it was still in the name of the person who left it then, use that balance, or only this account’s share of it if it was split.',
  // F1 (gap 3's review, round 3): money moved in since last December 31.
  inheritedMovedInHelp: 'From an IRA of the person who left it, or from another IRA you inherited from them. An account opened after the death counts as Yes.',
  inheritedDecemberAllHelp:
    'Add up what all of the money now in this account held on that date, in every account it was in then, even one still in the name of the person who left it.',
  // KTD25: a late make-up still leaves the year's own minimum missed (refused), and "taken so far" must not hold it.
  inheritedMinimumsHelp: 'A withdrawal made up after that date counts as No.',
  // The two years under one heading, so the boxes sit level (a two-line label beside a one-line one did not).
  inheritedOwnerYearsLegend: 'The person who left it',
  inheritedOwnerBornLabel: 'Year born',
  inheritedOwnerDiedLabel: 'Year died',
  inheritedFirstHalf: 'January to June',
  inheritedSecondHalf: 'July to December',
  inheritedCustodianHelp: 'The custodian is the firm that holds the account. Its statements usually show this figure.',
  inheritedSomeoneElse: 'Someone else',
  inheritedEarlierLegend: 'What came out in each earlier year of the plan',
  errInheritedAnswerRequired: 'Still need this answer.',
  inheritedDiedBeforeBorn: 'The year they died can’t be before the year they were born.',
  inheritedRefuseRoth: 'An inherited Roth IRA follows rules this version can’t plan yet, so it can’t be added here.',
  inheritedRefuseSpouse: 'An IRA inherited from a husband or wife follows other rules, which this version can’t plan yet, so it can’t be added here.',
  inheritedRefuseJobPlan:
    'Money still in a job’s plan when its owner died keeps that plan’s rules, which this version can’t plan yet, so it can’t be added here.',
  inheritedRefuseSuccessor:
    'An IRA inherited a second time keeps the first owner’s schedule, which this version can’t plan yet, so it can’t be added here.',
  inheritedRefuseEstate:
    'An IRA that came through a will, an estate or a trust follows other rules (some must be emptied within five years), which this version can’t plan yet, so it can’t be added here.',
  inheritedRefuseWithEntity:
    'An IRA whose beneficiary form also named an estate, a trust or a charity can follow other rules (some must be emptied within five years), which this version can’t plan yet, so it can’t be added here.',
  inheritedRefusePre2020: 'An IRA left by someone who died before 2020 follows the older rules, which this version can’t plan, so it can’t be added here.',
  inheritedRefuseEligibleAge:
    'Someone not more than ten years younger than the person who left it can spread withdrawals over a lifetime, which this version can’t plan yet, so it can’t be added here.',
  inheritedRefuseDisabled:
    'Someone disabled or chronically ill when the owner died can spread withdrawals over a lifetime, which this version can’t plan yet, so it can’t be added here.',
  inheritedRefuseChild:
    'The owner’s child under 21 at the death follows other rules until 21, which this version can’t plan yet, so it can’t be added here.',
  inheritedRefuseMissedMinimum:
    'A required withdrawal that wasn’t taken can owe a make-up and a penalty, which this version doesn’t charge, so the plan would read too well. It can’t be added here.',
  inheritedRefuseDeathYearLate:
    'A required withdrawal not taken out by its deadline can owe a penalty, which this version doesn’t charge, so the plan would read too well. It can’t be added here.',
  answerPending: 'Working it out…',
  answerProvisionalTag: 'Provisional — with what you’ve entered so far',
  // --- W9-R7 (`docs/plans/features/answered-draft-build-spec.md`, KTD6): THE RE-FIGURING TELL. An
  //     edit on the answer page changes the draft at once, but the answer only when its run lands;
  //     in between, the hero still shows the answer figured at the OLD inputs. These say so, beside
  //     it, while a run on different inputs is in flight (`snapshot.refiguring`), and are gone the
  //     moment the first answer at the new inputs commits. The hero line takes the eyebrow slot
  //     (the date words over a dated answer; the verdict words over a spine verdict AND over the
  //     date route's no-date answer, which has no date to name); the caption clause rides the date
  //     band's tracknote. "answer"-prefixed, so verdict-scoped: no digit, no "$", no superlative.
  //     The pilot's drafts, shipped flagged for walk 10 (nothing parks). ---
  answerRefiguringDate: 'Figuring your date again with your latest change. The one shown is from before it.',
  answerRefiguringVerdict: 'Figuring this again with your latest change. The answer shown is from before it.',
  answerRefiguringCaption: 'Your latest change isn’t in these figures yet.',
  dateFreeToday: 'Your fuck-off date is today, by this math',
  // --- D2 elevated fuck-off-date surface (the landed magic moment — the date-first lead for a
  //     not-yet-retired household). VERDICT-SCOPED ("date" prefix → free-numeral + superlative): no
  //     bare numeral (the year count rides slots.dateInYears / noDateInWindow), no superlative, no
  //     false-certainty. FIRST-DRAFT disclosure wording — the cold-read's call. ---
  dateRegionLabel: 'Your fuck-off date',
  // The window-edge note, elevated to a full sentence (the inline dateWindowEdge fragment is for the
  // provisional strip). The crowned date IS the window top — no later evidence — so it's reported
  // honestly as the edge of the window, never silently presented as confirmed.
  dateWindowEdgeNote:
    'This is as far out as the window reaches — it sits at the edge of what the math can confirm.',
  // The non-monotone-region disclosure (the ACA-cliff signature: an earlier window clears, then dips
  // below the line before the date holds). D2 owns the string; the C3 result carries the flags.
  dateNonMonotoneNote:
    'An earlier year or two can look like it clears, then fall behind again before this date finally holds — health costs before Medicare are the usual reason.',
  // --- U9b date-route floor/lifestyle split (the budget's two-date reading — council 2026-07-02).
  //     "date"-prefixed → verdict-scoped (free-numeral + superlative): year counts + odds ride
  //     slots.dateFloorCovered / dateOddsText, never a bare numeral. The essentials line NEVER says
  //     "work-optional" — that claim belongs to the full-lifestyle track alone (presenting the easier
  //     essentials date as the fuck-off date is the calm-but-wrong sin U9b closes). FIRST-DRAFT
  //     wording — the N=1 cold-read's call. ---
  // (The floor's two no-date arms moved to SLOTS — dateFloorNotWithin / dateFloorNotWithinEither —
  //  so "this window" names its own years, the noDateInWindow precedent; Sonnet-5 audit 2026-07-03.)
  // The R27 floor>lifestyle inversion disclosure (100%-FPL/PTC — correct, surprising engine output
  // that MUST be explained, never hidden to look tidy). Plain-language subsidy cause, no jargon.
  dateFloorInversionNote:
    'Here the essentials-only version lands later than the full plan. Spending less can mean a lower income on paper. That lower income on paper can shrink the health-insurance help you’d get before Medicare — which is what raises your cost here.',
  answerError: 'The math hit a snag.',
  answerRetry: 'Try again',
  // --- D2 result screen chrome (the landed magic moment's frame). (`resultReview` retired at
  //     U12: the Assumptions door took the Review door's quiet-row seat — F4, council
  //     2026-07-08 — and the guided re-walk lives inside the panel as `assumptionRewalkCta`.) ---
  outcomeOnTrack: 'On track',
  outcomeBorderline: 'On the line',
  outcomeOffTrack: 'Off track',
  outcomeOverFunded: 'More than covered',
  outcomeAlreadyFailing: 'Already short',
  // --- U7 confidence statement surface (the verdict-first face — spine-lead; D2 adds the
  //     date-first lead). VERDICT-SCOPED keys (start "confidence") run the strict copyGuard
  //     gates (free-numeral + superlative). The "X of 10" count enters via slots.xOfTen, so the
  //     caption itself carries no numeral. ---
  confidenceRegionLabel: 'Where you stand',
  // The natural-frequency frame's tail — composed with slots.xOfTen ("7 of 10" + this), e.g.
  // "7 of 10 futures your plan covers". Kitces survival/coverage framing, never "failure".
  confidenceCoverageCaption: 'futures your plan covers',
  // --- U7 survivor readout (the parallel "as the survivor" statement — e2). The survivor phase is
  //     the fragile one, where a calm joint number can hide elevated risk (the exact calm-but-wrong
  //     sin this readout exists to prevent). These keys are BOTH survivor-scoped (isSurvivorKey →
  //     the catastrophe-lexicon gate: no "widow"/"death"/"penalty") AND verdict-scoped ("Readout" →
  //     free-numeral + superlative: no bare numeral — the count rides slots.xOfTen — and no
  //     superlative). Calm framing only: "on your own", never alarm. FIRST-DRAFT WORDING — the
  //     eyebrow + the income-cliff clause are the N=1 cold-read's call. ---
  survivorReadoutEyebrow: 'And if you’re on your own',
  // The "X of 10" tail (composed with slots.xOfTen, e.g. "4 of 10" + this). Parallels the joint
  // confidenceCoverageCaption ("futures your plan covers"); "still covers you" scopes it to the one
  // who's left without restating the condition (the eyebrow + the income-cliff clause carry that).
  survivorReadoutCoverage: 'futures your plan still covers you',
  // --- U9b floor readout (the two-tier essentials-relief statement — council 2026-07-02). The
  //     full-lifestyle verdict stays the HERO; this is the SUBORDINATE relief line, word + count
  //     ONLY (floorReading carries no dollar — borrowing the full-track magnitude would be the
  //     insight-056 mixed-pairing sin). "Readout" → verdict-scoped (free-numeral + superlative:
  //     the count rides slots.xOfTen). FIRST-DRAFT wording — the N=1 cold-read's call (a formal
  //     Act-3 exit condition: relief-with-honesty, never two competing verdicts). ---
  floorReadoutEyebrow: 'Just the essentials',
  // The "X of 10" tail (composed with slots.xOfTen) — parallels confidenceCoverageCaption.
  floorReadoutCoverage: 'futures your essentials are covered',
  // The count's OWN assumption (Briggsy 2026-10-16): essentials only from year 0, never from a shortfall — no
  // magnitude, true on every earned relief line; withheld on an aged plan, whose year 0 is the build year (twoTier.ts).
  floorReadoutTrimNote: 'That’s if you live on just the essentials starting now, rather than once money runs short.',
  // --- U7 confidence band chrome (the inline "show me the range" drawer card — BandLabels +
  //     BandPanelChrome for ConfidenceBandPanel). BAND-SCOPED keys: chart chrome describing the
  //     fan's geometry, not a verdict claim, so the universal gates apply (as for factual intake
  //     copy). Percentile counts are spelled out, never digits. ---
  bandCaption:
    'How your savings could grow or thin across the years ahead — the spread of futures, not a single line.',
  bandYAxis: 'Savings, in today’s dollars',
  bandXAxis: 'Years from now',
  bandLegendMedian: 'The middle of your futures',
  bandLegendInner: 'The middle half of futures',
  bandLegendOuter: 'Eight in ten futures fall inside the band',
  bandPull: 'The range',
  bandStudyRange: 'Study the range',
  bandModalTitle: 'The range of futures',
  bandClose: 'Close',
  // The indeterminate-band placeholder note — shown on the wide low-emphasis envelope when there
  // is no resolved range yet (the answer is incomplete, not bad).
  bandPlaceholderNote: 'The range fills in as you answer.',
  // U9b: in a SPLIT date reading the single band is FLOOR-crowned (council 2026-07-02) while the
  // hero claim reads the lifestyle track — this one-line note names the band's own track so the
  // range and the headline can never silently disagree about what they follow.
  //
  // ⚑ U17 §S6 / council 2026-07-30 — Q3 OVERTURNED, AND THIS STRING IS WHY. Q3 justified the single
  // FLOOR-crowned band on the grounds that this note would ensure "the range and the hero claim can
  // never silently disagree." It could not: it named a DATE and never a SPENDING LEVEL, so a reader
  // on `?seed=datesplit` bound a rising median and an $8M plume to their FULL life while the picture
  // priced the ESSENTIALS one (S6 Cards 1+2, chair-verified BLOCKERS — the note's own promise,
  // undischarged; insight 100). The date half was never the load-bearing fact anyway: the x-axis
  // already carries a labelled "Essentials date" marker (`bandClockWorkStopsSplitLabel`), so the
  // spending level is the ONE thing no other channel states.
  //
  // THIS IS LAYER 1 OF 3 AND DELIBERATELY THE WORDS-ONLY HALF. The council's full ruling moves this
  // to a TITLE above the figure carrying the first-year DOLLARS, re-keys the fan to the LIFESTYLE
  // crown, and overlays the essentials median at that one offset. The dollars are NOT shipped here
  // on purpose: the naive line-sum is a known trap (OOP medical is netted — the 2026-07-02 council's
  // build-gate 1: `target = max(0, S−M)`, and compileBudget re-injects M), so a figure typed here in
  // haste is the calm-but-wrong sin in the surface built to cure it. Words fix the falsehood today;
  // the sizable gap rides the full unit with its planted-fail.
  bandPricesEssentialsNote: 'This range prices your essentials only, not your full budget.',
  /** THE LIFESTYLE-KEYED TWIN (council 2026-07-30 — the FLIP). When the band rides the full-lifestyle
   *  crown the picture and the headline finally price the SAME world, so this sentence AFFIRMS the
   *  agreement instead of warning about a gap. It exists because silence would be worse than either:
   *  a reader who met the essentials warning on one household and NOTHING on the next cannot tell
   *  whether the second picture is the full budget or just an unlabelled one. Every band says whose
   *  world it draws — that universality IS the council's naming layer.
   *  Deliberately does NOT re-state the date; the x-axis marker already names it, and one fact per
   *  sentence is the copy law on a load-bearing figure. */
  bandPricesFullBudgetNote: 'This range prices your full budget — the same life your date is measured against.',
  // --- D2c odds-ladder drawer (the date route's secondary "how your odds shift by WHEN you stop").
  //     LADDER-scoped: chart chrome, not a verdict claim, so the universal gates apply (no certainty,
  //     no imperative). Odds counts ride slots.xOfTen (never a bare numeral / "10 of 10"). The
  //     disclosure keeps the ladder one pull DOWN (never the first frame). FIRST-DRAFT wording — the
  //     N=1 cold-read's call. ---
  ladderDisclosure: 'How your odds shift by when you stop',
  ladderCaption:
    'How your chances of staying work-optional shift by the year you stop — each year read against the on-track line.',
  ladderBarLabel: 'on track',
  ladderCrownLabel: 'Your date',
  ladderXAxis: 'Years from now you stop',
  ladderPlanCaveat:
    'These odds assume today’s draw-down plan; a different withdrawal order or conversion approach can move them.',
  // Hover/scrub readout labels (the on-demand "what's the spread at this year" tooltip). The
  // renderer composes these WORDS around the pre-formatted figures (ages + dollars) it is handed —
  // it never types a numeral (string-free viz). "readout"-keyed ⇒ VERDICT-scoped (copyGuard runs
  // free-numeral + superlative here): percentile counts are SPELLED OUT (never digits), the median
  // is "the middle" (Briggsy 2026-12-09, replacing 2026-06-28's "most likely": these futures spread far upward, so the
  // likeliest balance sits below the median), never "expected"/"projected" (no-prediction law), and the range leads so the
  // spread — not the point — is the message. The thin-cohort note WITHDRAWS the crisp dollars where
  // the surviving-couple cohort has thinned past the fade onset (readout honesty tracks the visual
  // fade); kept gentle + factual. WORDING resolved 2026-06-28 (council + N=1 cold-read): names the honest WHY (sample too thin to quote a range, NOT "you're broke"), catastrophe-gated via isMortalityKey. LENGTH-FREE since 2026-09-05 (the chart text layer): the readout is HTML — `.ct-readout` hugs its content (`width: max-content`) under a `max-width` ceiling and `.ct-readout__note` wraps (`white-space: normal`), all in src/viz/chartText.css, so a longer clause RE-FLOWS instead of clipping. The svg-era READOUT_W fit gate retired with it; the real-browser chart-text gate (e2e/chart-text.spec.ts) now measures every readout LINE inside whichever seat it took — the in-plot box, or the flow row inside the card — at every lattice column instead.
  bandReadoutRangeLabel: 'Eight in ten land between',
  bandReadoutRangeJoiner: ' – ',
  bandReadoutMedianLabel: 'The middle',
  bandReadoutThinNote: 'Too few couples to show a range.',
  // Card 5 (the four-faces Caddie walk, 2026-09-11) — the GONE variant's two fixed shapes. The
  // screen-reader ruin sentence used to speak the AT ANCHOR column's distance ("about 17 years out")
  // on a plan whose drawn median hits $0 inside its first years — the AT channel rosier than the
  // ink. The gone family now speaks the median's FIRST $0 year (bandPanelChrome.composeBandAtRange):
  // inside a year ⇒ this fixed sentence (no numeral that could read as runway); N ≥ 2 ⇒ the slot
  // `bandAtRangeGone(N)`; a depletion the plan's elapsed years have already passed (an AGED vault,
  // wall-time re-based) ⇒ `…Already`. Scoped to half the futures (a median at $0 means at least half have run out) —
  // the median is a statistic, not a record (Briggsy 2026-12-09: "the middle", never "most likely").
  bandAtRangeGoneWithinYear: 'In at least half your futures, the savings run out within about a year.',
  bandAtRangeGoneAlready: 'In at least half your futures, the savings have already run out.',
  // Household-clock x-axis MARKER labels (the moment's name; the ages + a11y sentence ride through
  // slots — numerals never inline). Band-scoped chrome, not a verdict claim. The plan-horizon marker
  // sits at the fan's ACTUAL last year, never a nominal max. "Work stops" rides the DATE route only —
  // the household isn't retired yet, so it points into the FUTURE (the crowned fuck-off date); on the
  // already-retired SPINE route it would point into the past, so the spine band omits it (honest-axis law).
  bandClockTodayLabel: 'Today',
  bandClockHorizonLabel: 'Plan horizon',
  // Act 6 · RC7: where the fan is CUT at the thinning cohort (`truncateFanAtThinCohort`) its last year is not the plan's
  // horizon (on `retired` the cut sits at year 27 of a 47-year plan), so that edge is named for what it is.
  bandClockCutLabel: 'Range ends',
  bandClockWorkStopsLabel: 'Work stops',
  // U17 §S2.5 — on a SPLIT reading the band follows the essentials-covered track while the hero
  // speaks the lifestyle date; the marker itself names WHICH date it marks, so the fan can never
  // silently borrow the headline's date (the corroborated "fan carries only the essentials date
  // while the hero speaks 2032" facet — five readers).
  bandClockWorkStopsSplitLabel: 'Essentials date',
  // U17 §S2 — the aged band's re-confirm control (the RENDERED half of the premise's promise —
  // insight 100: a copy string that promises an affordance is a UI contract). Routes to the
  // guided re-walk (values pre-filled).
  bandPremiseReconfirmCta: 'Re-confirm your numbers',
  // A read-only tab's premise: no door here, so the words say where re-confirming happens.
  bandPremiseReadOnly: 'This tab can’t change your plan, so re-confirming happens in a tab that can.',
  // The AGED-vault year-0 endpoint (U13 follow-up — caught live on the first `?vault=datestale`
  // walk, 2026-07-10): a re-opened old plan's fan starts where the PLAN does, not today, and
  // calling that column "Today" put two time bases on one screen (the exact class the U13
  // ultramode fixed for the hero + floor lines). On an aged plan the year-0 endpoint renames
  // to this label (the BUILD-era ages beneath it) and the REAL "Today" marker moves to
  // x = years-since-built, wearing the household's CURRENT ages.
  //
  // IT NAMES THE BUILD, NOT THE SAVE (U17 §S0.2, council wf_f4ced3c8-2f6). The old wording —
  // 'Your save' / "When you saved this" — attributed that column to `savedAt`, but the column is
  // the plan's own `startCalendarYear`: the BUILD year, written once and untouched by every
  // re-save. On a RE-SAVER (built last year, saved five minutes ago) the old label was flatly
  // false, and it contradicted the fresh "Saved to this device" badge on the same screen. The
  // year itself rides `slots.bandClockBuiltDesc` (the a11y sentence) — the short axis word stays
  // short so it can never crowd the wall-Today marker beside it.
  bandClockBuiltLabel: 'Plan built',
  // --- R19 calm error grammar (icon + adjacent text; color never alone) ---
  // The two CEILING errors are NOT here (F10): they quote the actual statutory limit dollar,
  // so they are slot templates — slots.errContributionCeiling / slots.errAdditionsCeiling,
  // addressed through the SlottedErrorKey channel below.
  errStopAgeInFuture:
    'This stop age is later than their current age — for someone already retired, it’s the age work actually stopped. Did you mean still working?',
  errSsClaimWindow:
    'Social Security can start between ages 62 and 70 — that’s outside the window.',
  errPiaCeiling:
    'That’s higher than any Social Security benefit can be — this asks for the monthly figure from your statement, not the yearly total.',
  errSurvivorRatio: 'Survivor spending can’t be more than 100% of household spending.',
  // U12 ultramode: the floor mirror of the ceiling above. A 0% survivor share zeroes the
  // widowed years' spending and inflates survival — the optimistic (cardinal-sin) direction
  // the fan is structurally blind to. `≤ 0` only (an impossibility, never a guessed band —
  // burned/062); the plausible-but-low band stays the user's call, disclosed by the help text.
  errSurvivorRatioFloor:
    'Survivor spending needs to be above zero — the surviving spouse still spends something every year.',
  errBirthYearFuture: 'That birth year hasn’t happened yet.',
  errAgeBeyondModel: 'Ages past 119 are beyond what the projection can model.',
  // U12 (the hawk's widened F9 gate): an EXPLICIT $0 spend is an entry to question, never a
  // household to simulate — a $0-spend run would read confidently over-funded on a plan that
  // spends nothing (the rosiest possible calm-but-wrong). Companion structural gate:
  // missingRequiredFacts treats a non-positive spend as not-validly-present.
  errSpendZero:
    'Spending of $0 can’t anchor a plan — enter what the two of you actually spend in a year.',
  // The extras half-answer (insight 059's family): "a monthly premium" with no dollar is a
  // self-contradictory state — named at the field, blocking advance. The engine-side
  // resolution would fund the TYPICAL for it (conservative, never a silent $0), but the
  // honest surface makes the user finish the answer or unsay it.
  errMedicareExtrasBlank: 'Enter the monthly amount — or pick one of the other choices.',

  // ==========================================================================
  // U8 — the first-Save ceremony + decrypt-on-return (the trust handoff).
  // First-draft strings; the TONE of the blocks + the copy is Briggsy's N=1
  // render cold-read (council 2026-06-30, yours-to-close). copyGuard-clean:
  // clauses lead with field-op verbs, no certainty constructions, no advice mood.
  // ==========================================================================

  // --- the Save beat (Result.tsx .result-actions — the dominant calm completion) ---
  saveCta: 'Keep this answer',
  // WITH A FACT STILL OWED THE PLAN SHOWS NO ANSWER (2026-12-10, the register's *While a fact is still owed, the save
  // and unlock buttons still promise "your answer"…*): a plan can be saved while `missingRequiredFacts` is not empty
  // (since the W withhold, any household that switches a retired person to working and saves before giving the cost),
  // and the pages behind these buttons then read "Still needed". Each "answer" label has a "plan" twin, chosen by the
  // one predicate `answerOwed` (`src/intake/missingFacts.ts`): this one, `savedDonePlan`, and the gate's two
  // (`reentryAffirmCtaPlan`, `reentryContinueCtaPlan`). PILOT-DRAFTED.
  saveCtaPlan: 'Save this plan',
  saveCtaHint: 'Save it to this device, encrypted — openable only by you.',
  savedBadge: 'Saved to this device',

  // --- the re-offer backup DOOR (U8-tail): a returning, writable session with no backup-note on
  //     record gets a QUIET, subordinate line + CTA on the result (never a badge, never alarm; the
  //     plan itself is already saved — this is only the off-device second copy). "backup"-prefixed →
  //     outside every verdict/control scope, so only the universal ban-gates apply. ---
  backupDoorLead: 'No backup file has been saved from this device.',
  backupDoorCta: 'Save a backup file',
  backupNotNow: 'Not now',

  // --- the edit-and-re-save beat (a saved plan whose answer has since been edited; the update
  //     write path — no ceremony, the keys are resident) ---
  resaveCta: 'Save your changes',
  resaveHint: 'Your saved plan doesn’t include these changes yet.',
  resavePending: 'Saving your changes…',
  // The re-save refusal in a READ-ONLY tab. Steers to RELOAD, never "close the other tab" —
  // this tab's writer probe ran once at unlock, so closing the other tab cannot grant an edit
  // here (the same law as unlockReadOnly; saveErrorBusy's close-tab steer would be a retry
  // that can never succeed).
  saveErrorReadOnly: 'This tab can’t save changes — your plan is open in another tab. Reload this page to save here.',

  // Act 6 · RC19: the save drawer's band (the steps below name themselves under it).
  saveDrawerTitle: 'Save your plan on this device',

  // --- step 1: set the daily passphrase (the LOCK — typed every time you open this here) ---
  saveHeading: 'Set a passphrase',
  saveIntro:
    'This passphrase encrypts your plan on this device — you’ll type it each time you open it here. Next you’ll set a recovery word as your way back in.',
  passphraseLabel: 'Passphrase',
  passphraseConfirmLabel: 'Type it again',
  // `passphraseShow` / `passphraseHide` live in `entryCopy.ts`: the unlock screen, in the entry chunk, reads them too.
  // The meter-less floor feedback — names WHICH floor is unmet, as plain text (no red gauge).
  passphraseTooShort: 'A short word is quick to crack — a full phrase of a few words holds up far better.',
  passphraseTooWeak: 'This follows a common pattern — a few less-expected words make it much harder to guess.',
  passphraseMismatch: 'The two don’t match yet.',
  passphraseBlocked: 'This can’t be saved until the passphrase is a little stronger.',

  // --- step 2: set the recovery credential (the KEY — the way back in, and the survivor's door) ---
  // The 2026-06-30 council replaced the BIP-39 phrase with a second user-chosen passphrase.
  // The survivor guarantee is the FINDABLE export file + this word kept where it can be found,
  // NOT verified memory — so the framing is durability + estate handoff, never "you're covered".
  recoveryHeading: 'Set a recovery word',
  recoveryIntro:
    'If your passphrase is ever lost — or someone needs to open this after you’re gone — your recovery word is the way back in, and it’s what unlocks your backup file. Pick something you and your spouse will both remember.',
  recoveryIntroSolo:
    'If your passphrase is ever lost — or someone needs to open this after you’re gone — your recovery word is the way back in, and it’s what unlocks your backup file. Pick something memorable, and keep a record of it where the person who settles your affairs could find it.',
  recoverySteer:
    'Make it different from your passphrase, and steer clear of anything someone could look up — a birthday, an anniversary, a hometown. A few unexpected words you share hold up best, because anyone with your backup file and a good guess at your word could open your plan.',
  recoveryLabel: 'Recovery word',
  recoveryConfirmLabel: 'Type it again',
  // The recovery step's own too-short line: the shared floor (12 characters, `PASSPHRASE_MIN_LENGTH` in kdf.ts) refuses a
  // single word, so the step labelled "Recovery word" says what the word must be instead of calling it short.
  recoveryTooShort: 'Your recovery word needs at least 12 characters: a few unexpected words together hold up best.',
  recoveryEqualsError:
    'Your recovery word needs to be different from your passphrase — if they match, one guess opens both.',

  // --- step 3: securing (firstSave: KDF + atomic commit, ~0.5–1.5 s) ---
  securingStatus: 'Encrypting and saving…',

  // --- step 4: the backup export (mandatory; any one channel satisfies it) ---
  // The two disclosures below are council-MANDATED substance (2026-06-30), not polish:
  // the entropy downgrade (the file is now recovery-word strength, not 128-bit) and the
  // estate handoff (the survivor recovers from the FOUND file + word, not from memory).
  exportHeading: 'Save a backup',
  exportIntro:
    'A backup is your second copy for a second place — another device, a USB drive, cloud storage. It opens with your recovery word.',
  exportEntropyNote:
    'This file is only as protected as your recovery word — it isn’t unbreakable. Keep it somewhere private, and don’t store it alongside a note that says what the word is.',
  exportEstateNote:
    'For someone to open this after you’re gone, they’ll need this file and your recovery word — kept where they can find them, with your important papers or somewhere you’ve told them. Without both, no one can open it, not even us.',
  exportDownload: 'Download backup',
  exportCopy: 'Copy to clipboard',
  exportShowText: 'Show the text',
  exportDownloaded: 'Backup downloaded.',
  exportCopied: 'Copied to the clipboard.',
  exportTextHint: 'Select all of it and save it wherever you keep important files.',
  exportTextSaved: 'I’ve saved the text',
  exportBlocked: 'Save a backup to finish — by download, copy, or the text above.',
  exportFinish: 'Finish',
  // The rare case where reading the just-committed vault back into a file fails (a storage
  // read hiccup). The plan itself is already on disk — only the backup copy didn't build — so
  // the message reassures and offers a retry, never a silent dead-end on this mandatory gate.
  exportUnavailable:
    'Couldn’t prepare your backup just now. Your plan is already saved on this device — try again to make your backup copy.',
  exportRetry: 'Try again',

  // --- step 5: complete ---
  savedHeading: 'Your plan is saved',
  savedBody:
    'It’s encrypted on this device. Open it any time with your passphrase, or restore it on another device with your backup file and recovery word.',
  savedDone: 'Back to my answer',
  savedDonePlan: 'Back to my plan',

  // --- ceremony operational errors (firstSave / setNewPassphrase) ---
  saveErrorQuota: 'This device is out of storage. Free up some space, then try again.',
  saveErrorBusy: 'Your plan is open in another tab. Close it there, then try again.',
  saveErrorFailed: 'Saving didn’t finish. Try again.',

  // --- decrypt-on-return: the unlock screen — the entry chunk renders it, so its words live in `entryCopy.ts` ---

  // --- the recovery path (forgot passphrase → recovery word → new passphrase) ---
  recoverHeading: 'Use your recovery word',
  recoverIntro: 'Enter your recovery word to open your plan. You’ll set a new passphrase next.',
  recoverPassphraseLabel: 'Recovery word',
  recoverButton: 'Open with my recovery word',
  recoverNewPassHeading: 'Set a new passphrase',
  recoverNewPassIntro:
    'Your recovery word opened your plan. Set a new passphrase to use on this device from now on.',
  recoverNewPassButton: 'Save my new passphrase',
  // The UI-layer negative-pairing bounce (the inverse of recoveryEqualsError): on the recovery
  // path the SESSION cannot check this (it holds only the recovery KEY, not the plaintext —
  // insight 049's documented residual), so this flow's own check is the sole gate.
  recoverEqualsError:
    'Your new passphrase needs to be different from your recovery word — if they match, one guess opens both.',
  // Fork C(i) — the standing both-credentials-lost line on the recovery surface (council
  // 2026-06-30: no-backdoor truth + steer to the export file, never "it's gone"; there is no
  // attempt counter, so the no-lockout reassurance is honest). Wording ⚑ Briggsy's cold-read.
  recoverBothLostNote:
    'Take your time — there’s no limit on tries. This same word also opens your backup file on any device. If the word itself is lost, no one can open your plan — not even us.',

  // --- restore from backup (Fork A — the damaged-vault door; the survivor's re-entry) ---
  // R17 grade holds: consume-side of "the file + the word you kept", never "you're covered".
  // The failure copy is GCM-ambiguous where the crypto is (backup.ts:47-51): a wrong word and a
  // rotted recoveryWrap opened with the RIGHT word are indistinguishable, so the hedge steers to
  // ANOTHER copy of the export — never "it's gone", never a bare "corrupt".
  restoreHeading: 'Restore from your backup',
  restoreIntro:
    'The saved plan on this device couldn’t be read — it looks damaged. Your backup file and recovery word can bring it back: pick the file, enter your word, and set a new passphrase.',
  // The cold-entry intro variant: opened from ColdStart, the restore door serves a wiped/evicted
  // NO-vault device — there is no damaged plan on disk, so the damaged-framed restoreIntro above
  // would misread ("the saved plan on this device… looks damaged" when there is none). Same steps,
  // an honest opener for a device that starts empty. (RestoreFlow picks by whether onBack is set.)
  restoreColdIntro:
    'If you saved a plan before and kept the backup file and your recovery word, you can bring it back. Pick the file, enter your word, and set a new passphrase for this device.',
  restoreFileLabel: 'Backup file',
  restoreFileReadError: 'That file couldn’t be opened. Pick the backup file you saved.',
  restoreFileDamaged:
    'This doesn’t look like a backup made by this app — or the file is damaged. If you kept another copy of your backup, that one may open.',
  restoreWrongCredential:
    'That word didn’t open this backup. Check for typos and look-alike letters — a one and an l, a zero and an O. If you’re sure it’s right, this copy of the file may be damaged — another copy of your backup may open.',
  restoreVaultExists: 'This device already has a saved plan. Reload the page to open it with your passphrase.',
  restoreWordIntro: 'Enter your recovery word — the one that opens your backup file. You’ll set a new passphrase next.',
  restoreNewPassIntro: 'Your recovery word opened your backup. Set a new passphrase to use on this device from now on.',
  // The restore surface's standing C(i) line (⚑ wording = Briggsy's cold-read, like recoverBothLostNote).
  restoreBothLostNote:
    'Take your time — there’s no limit on tries. If the word is lost, no one can open this backup — not even us.',

  // --- P3·U10 — the manual controls (sequencing + the Roth lever). PREFIX LAW: keys prefixed
  // roth*/sequencing*/twoFutures*/control* are SWEPT by the require-hedge gate (isControlKey) —
  // reserve those prefixes for genuine plan-moving READOUTS, which must wear a hedge token.
  // Chrome (titles, CTAs, field labels, closed-state notes) rides the lever*/tfChart* prefixes,
  // exactly as ladder chrome rides ladder* — an axis label must never be reworded into mush to
  // satisfy a modal-verb gate. All FIRST-DRAFT craftsman's-lead wording (the cold-read's call). ---

  // The sequencing door + sheet chrome.
  leverSequencingCta: 'Change your withdrawal order',
  leverSequencingEditCta: 'Revisit your withdrawal order',
  leverPolicyProportional: 'A little from each',
  leverPolicyProportionalHelp: 'Draws from every account in proportion to its balance — the neutral default.',
  leverPolicyTaxableFirst: 'Brokerage first',
  leverPolicyTaxableFirstHelp: 'Spends the brokerage account down before touching pre-tax or Roth.',
  leverPolicyPreTaxFirst: 'Pre-tax first',
  leverPolicyPreTaxFirstHelp: 'Spends the pre-tax account down first, saving Roth for last.',
  // U11 — bracket-fill joined the picker WITH the engine-derived cliff-aware ceiling (the U10
  // withheld-policy law is retired; the label names what binds, never the jargon — council 2026-07-03).
  leverPolicyBracketFill: 'Low-tax room first',
  leverPolicyBracketFillHelp:
    'Pulls from pre-tax only while that money is cheap to take — up to the next tax bracket, stopping before a jump in your health-insurance costs or in Medicare’s premiums — then draws tax-free for the rest of the year.',
  leverPolicyCustom: 'My own order',
  leverPolicyCustomHelp: 'Put the three accounts in exactly the order you want them spent.',
  leverOrderMoveUp: 'Move up',
  leverOrderMoveDown: 'Move down',
  leverOrderUpGlyph: '↑',
  leverOrderDownGlyph: '↓',
  leverOrderBucketTaxable: 'Brokerage',
  leverOrderBucketPretax: 'Pre-tax',
  leverOrderBucketRoth: 'Roth',
  // The Roth teaser + lever chrome. The DOOR is categorical (gated on filing status + a resolved
  // answer only — never a personalized computation; test-pinned) and quiet (R11 — invited, never
  // a nagging badge); the general-fact teaser line opens the sheet itself.
  leverRothDoorCta: 'Try a Roth conversion',
  leverRothDoorEditCta: 'Revisit your Roth conversion',
  leverRothAmountLabel: 'Amount, dollars a year',
  // U17 §S1: the start field asks for the CALENDAR YEAR — the old "how many years from now"
  // wore wall-time words over a plan-time value, so a returning user's "start in 2 years" could
  // write a plan year already gone. The commit converts year → offset against the plan's build
  // year (rothConversion stays sim-year-0-indexed on disk — no persisted re-base, hawk veto).
  leverRothStartLabel: 'Starting in which year',
  leverRothYearsLabel: 'For how many years',
  /* U17 §S6 — THE REFUSAL USED TO DENY A DATE THE SAME SCREEN PLOTS, IN A TERM THE PRODUCT NEVER
   * USES. It read: "This comparison anchors to your work-optional date, so it needs one on the
   * board first." Cold-read live on `?seed=datemixed` (S6 Card 5, re-driven 2026-07-30 before this
   * reword — a source read had cleared this string once already and was wrong):
   *   - the landing headline states, in the product's OWN words, "No fuck-off date within the next
   *     10 years — with what you've entered so far"; the refusal then re-asks the answered question
   *     under a NEW NAME. `grep -c "work-optional date"` over the rendered landing copy = 0 — the
   *     reader has never met the term. The product says FUCK-OFF DATE (`dateRegionLabel`).
   *   - "it needs one on the board first" is FALSE ON ITS FACE here: the board carries a plotted,
   *     labelled "Essentials date" (aria: "…ages 65 and 66") and the prose dates it — "The
   *     essentials alone are covered about 7 years out — around 2033". A date IS on the board; the
   *     one this comparison wants is a different date, and the old sentence never said which.
   * The replacement names the product's own date, and states the true absence rather than an empty
   * board. It is also SHORTER than what it replaces (131 vs 137 chars) — deliberate: the same
   * batch's panel-raw list flagged this string clipping mid-sentence at the phone sheet edge.
   * THE KEY NAME MUST NOT CHANGE. `leverPreviewNoDate` leads with `lever`, so it rides the three
   * universal gates only. The instinctive rename once the fix is "say fuck-off date" — anything
   * carrying `fuckoff`/`workoptional` — trips isVerdictKey's SUBSTRING net (copyGuard.ts:73) and
   * silently promotes this line into free-numeral/superlative scope. */
  leverPreviewNoDate:
    'This comparison anchors to your fuck-off date, and this plan doesn’t have one yet. Applying a change still updates the answer above.',
  // Plan-moving READOUTS (require-hedge-swept; the numbers arrive via slots below).
  // The funding note: back since Act 6 · RC4b under the Action Items tray's Roth row (it left with the Roth sheet and
  // was ported with its surface, plan 5.2).
  rothFundingNote:
    'We assume the conversion’s tax comes out of your withdrawals in the same order as everything else. Paying it from taxable savings instead could make converting look a little better than shown.',
  // The surtax build's U5 (KTD11): the net-investment-income tax left every arm of this family once U3 charged it; a list
  // left with one item takes its own verb ("they" for a plural noun, "it" for a singular one), never "each".
  rothOmissionsNote:
    'Not counted here: state income tax and pre-65 health-plan side effects — each could move this picture.',
  // S5.2 — the state-priced twin (the state-tax unit): the state-tax item DROPS from the list for
  // a household whose run prices its state (the composeRothOmissionsNote seam gates it on the
  // producer's-output predicate). 'roth' prefix ⇒ require-hedge-swept: keeps "could move this picture".
  rothOmissionsNoteStatePriced:
    'Not counted here: pre-65 health-plan side effects — they could move this picture.',
  // O9 CLOSED (2026-07-17, rode the O14 sweep — the sweep touched these exact strings): the
  // "pre-65 health-plan side effects" clause is age-gated OFF for an all-65+ household — no
  // pre-65 years exist, so the clause was inapplicable noise for exactly the population that
  // reads this note most (the Medicare-priced hero's own households). The composer's pre-65
  // axis is now THREE-state (O16 council 2026-07-17, wf_fd7f75cb-916 — hawk veto honored):
  // all-65+ (`medicareOnlyPriced`, draft ages; an unknown age conservatively KEEPS the clause)
  // drops it; an ACA-priced run (`acaPricedForRun` — the producer's-output read, insight 081)
  // swaps it for the NARROWED residual below, because the engine prices the conversion→MAGI→
  // discount coupling in both preview arms, making the blanket "not counted" claim FALSE for
  // exactly the convert-in-the-gap-years household; only a pre-65 run that prices NO ACA keeps
  // the original clause, where it is true. A single-item variant takes its noun's own number ("it" or
  // "they"), never "each" — grammar honesty; "could" carries require-hedge on every arm. The state-priced all-65+ arm has no item left since the
  // surtax build's U5 (its only item was the surtax), so it composes no note (`composeRothOmissionsNote` returns null).
  rothOmissionsNoteAll65:
    'Not counted here: state income tax — it could move this picture.',
  // O16 (2026-07-17) — the ACA-priced pre-65 variants: the discount coupling is IN the numbers,
  // so the residual narrows to what genuinely is not: plan cost-sharing (the health sheet's own
  // words, rule 36 — converting past an income line can also cost cost-sharing help the tool
  // never models, the one-way-optimistic omission the hawk's veto protected). The trailing
  // affirmation names the mechanism (E13: mechanism-naming lands) so the reader who was told
  // "not counted" for a year is actively corrected — affirm-with-residual, the house pattern.
  rothOmissionsNoteAcaPriced:
    'Not counted here: state income tax, which could move this picture either way. Also not counted: help with copays and deductibles, which a conversion’s extra income can cost you, so converting could turn out worse than shown. The income-based discount itself is already in these numbers, including how a conversion’s extra income can shrink or end it.',
  rothOmissionsNoteStatePricedAcaPriced:
    'Not counted here: help with copays and deductibles, which a conversion’s extra income can cost you, so converting could turn out worse than shown. The income-based discount itself is already in these numbers, including how a conversion’s extra income can shrink or end it.',
  // The register's *The rules line's pre-walk found five things…* (e): under the bigger marketplace discount, applied as
  // the plan's what-if, "the income-based discount" named no discount, and the reader took it for current law's (the
  // fresh hunter and spouse). The trailing affirmation names the one in the numbers: the bigger one where the plan assumes
  // it and the what-if keeps its rules; each side's own where the what-if tries the other rules (the rules line's door
  // lands there, current law on the what-if beside the plan's bigger one). Current law on both sides keeps the words above.
  rothOmissionsNoteAcaPricedBigger:
    'Not counted here: state income tax, which could move this picture either way. Also not counted: help with copays and deductibles, which a conversion’s extra income can cost you, so converting could turn out worse than shown. The bigger marketplace discount your plan assumes is already in these numbers, including how a conversion’s extra income can shrink or end it.',
  rothOmissionsNoteStatePricedAcaPricedBigger:
    'Not counted here: help with copays and deductibles, which a conversion’s extra income can cost you, so converting could turn out worse than shown. The bigger marketplace discount your plan assumes is already in these numbers, including how a conversion’s extra income can shrink or end it.',
  rothOmissionsNoteAcaPricedEachPlanBigger:
    'Not counted here: state income tax, which could move this picture either way. Also not counted: help with copays and deductibles, which a conversion’s extra income can cost you, so converting could turn out worse than shown. The marketplace discount is already in these numbers, including how a conversion’s extra income can shrink or end it: current law’s in this what-if, and the bigger one in your plan.',
  rothOmissionsNoteStatePricedAcaPricedEachPlanBigger:
    'Not counted here: help with copays and deductibles, which a conversion’s extra income can cost you, so converting could turn out worse than shown. The marketplace discount is already in these numbers, including how a conversion’s extra income can shrink or end it: current law’s in this what-if, and the bigger one in your plan.',
  rothOmissionsNoteAcaPricedEachWhatIfBigger:
    'Not counted here: state income tax, which could move this picture either way. Also not counted: help with copays and deductibles, which a conversion’s extra income can cost you, so converting could turn out worse than shown. The marketplace discount is already in these numbers, including how a conversion’s extra income can shrink or end it: the bigger one in this what-if, and current law’s in your plan.',
  rothOmissionsNoteStatePricedAcaPricedEachWhatIfBigger:
    'Not counted here: help with copays and deductibles, which a conversion’s extra income can cost you, so converting could turn out worse than shown. The marketplace discount is already in these numbers, including how a conversion’s extra income can shrink or end it: the bigger one in this what-if, and current law’s in your plan.',
  // The copay clause's D7 gate (the register's *The 2026-10-06 pre-land read's other pre-existing findings…*, its D7
  // bullet; flagged for his read): where the runs without a conversion put every marketplace year above where help with
  // copays and deductibles ends (2.5 × the poverty line, `costSharingReductionCeiling`) in the steady market and the
  // rough one, this sentence follows the clause (`composeRothOmissionsNote`'s `copayHelp: 'above'`). It adds to the
  // clause and never replaces it: in a few of the many futures a marketplace year dips under the line (27 of 2,000 on
  // `healthnc`, b9-36's Caddie card; every one a bad start, 25 of the 27 in the worst 5% of first six years), so the clause
  // still holds there. Direction in words ("too high for"): b9-35's "sit above where that help starts" read as "we
  // qualify" to every seat of that card. The help is named in full, never "that help" alone, which the fix read's hunter
  // took for the premium discount too.
  rothCopayHelpTooHigh:
    'In the steady market and the rough market, your income as the marketplace counts it would be too high for help with copays and deductibles in every year you’re on the marketplace, even with no conversion. After a worse start in the markets, your income could dip low enough for that help, and a conversion could then take it away.',

  // --- P3·U11 — the health picture (the Healthcare sheet's words; since Act 6 · RC10 Retirement → Health Care's). Chrome
  // rides lever* (hedge-exempt, the prefix law above); plan-moving READOUTS ride the U11 control prefixes (shadowRate* /
  // irmaaStep* / acaCost*) or control* — each swept by require-hedge. ---
  // The fact-readout eyebrows (cold-read 2026-07-03: "why isn't the content a first class
  // citizen?" — each empirical fact renders as eyebrow + tabular-nums dollar anchor + the
  // honed sentence, the stepped readout the U11 ratification named). Sentence-case calm labels
  // (the survivor-eyebrow precedent — uppercase reads as alarm).
  healthFactCoverage: 'Coverage before Medicare',
  healthFactDiscount: 'The income-based discount',
  healthFactConversion: 'Roth conversions in those years',
  /** Gap 6's KTD13: the conversion tile on a plan that fills to the marketplace limit, while the plan's own rows (the years
   *  it fills to the limit) are not in hand: the price of one more dollar, with no year and no figure. */
  healthConversionLineDiscountAny: 'In each year it fills up to that limit, one more dollar of income would cost that year’s whole marketplace discount.',
  // RE-SCOPED 2026-09-14 on Briggsy's ruling ("eyebrow") after the Medicare-cards Caddie read: four cold
  // readers bound "Medicare premiums" to their whole Medicare bill while the hero is Part B + any income
  // surcharge and the drug/supplement plans (~$5,900 a year for two) live in line 5. The label now names
  // exactly what the figure holds — the same noun as line 2 ("Part B premiums and any income
  // surcharge"; the surcharge is the COMBINED Part B + Part D IRMAA, so "Part B premiums" alone would
  // mis-scope a surcharged path — the review's 2026-09-13 negative). The fold (extras into the hero)
  // was declined: on both seeds the extras are the door-6 placeholder the sheet calls "not an actual
  // bill". "Part B" is glossed ONCE, in `irmaaStepStory`, which every arm renders first. Since 2026-10-15
  // (b9-toronto3) its only consumer is the ONE-PERSON one-figure card, whose line 2 still says "premiums"
  // (`irmaaStepNowBase`) — a household the intake never mints; every two-or-more card wears a per-arm frame.
  healthFactMedicare: 'Part B premiums and any surcharge',
  // The era-loud card's per-arm eyebrows (council wf_9921d7e3-55b, 2026-09-13 late, 8/10 — "frame the
  // hero"): the eyebrow is BOTH the visible caption above the aria-hidden figure AND the fact's
  // accessible name (`<section aria-label={f.eyebrow}>`), so it is the one element that frames the loud
  // figure in both channels at zero added height. The ERA arm's figure prices the years BOTH are
  // enrolled; the NO-ERA arm's prices the years ONE is. The frame word must AGREE with the sentences
  // beneath ("while … both on it" / "while only one of you is") — never a third frame. The degenerate
  // arm wears `healthFactMedicareBoth` too for two or more (2026-10-15, b9-toronto3 — its sentence now
  // says "while you're both on Medicare"); only the one-person form keeps `healthFactMedicare`.
  healthFactMedicareBoth: 'Part B premiums and any surcharge while you’re both on it',
  healthFactMedicareOne: 'Part B premiums and any surcharge while only one of you is on it',
  healthFactStep: 'The next premium step',
  /** The mixed years' card (council wf_cab79ec0-d53, 2026-12-07, 8/10): the years one of you is on Medicare while the
   *  other's marketplace discount still binds, so the discount's limit, not a Medicare step, is the line those years'
   *  income meets first. The scope rides the eyebrow's own head noun (insight 140). Shipped flagged for Briggsy's read. */
  healthFactMixed: 'When only one of you is on Medicare',
  leverHealthRegimeReverted: 'Current law',
  leverHealthRegimeRevertedHelp:
    'The enhanced discount expired — help fades as income rises and disappears entirely above a set income level.',
  leverHealthRegimeEnhanced: 'If the bigger discount returns',
  leverHealthRegimeEnhancedHelp:
    'The 2021–2025 rules Congress may restore — more help at every income, with no point where it disappears entirely.',
  // Plan-moving READOUTS (require-hedge-swept by prefix).
  // Vocabulary law (Sonnet-5 audit 2026-07-03): 'line'/'cliff' belong to the ACA discount;
  // 'step' belongs to Medicare — one word per mechanism, everywhere on the sheet.
  // The gloss leads (2026-09-14, his eyebrow ruling): the naive-spouse seat met "Part B" in the hero
  // sentence with no home for it — this is the one line every Medicare arm renders first.
  irmaaStepStory:
    'Part B is Medicare’s monthly premium for doctor and outpatient care. Medicare premiums look back two years at your income — money converted at 63 can show up in the premium bill at 65. Each step is sharp: one dollar over it and the higher charge applies for that whole year.',
  // --- The two-figure premium card (council 2026-09-13, 8/10 — the era-loud frame): the surcharge
  //     clause binds PER QUOTED YEAR, never one predicate spanning two years. These are the
  //     digit-free arms; the figure-carrying arms are `slots.irmaaStep*` below. ---
  /** The ONE basis clause on the two-figure card (Briggsy 2026-09-24, reading the 61/40 card's 3× beside the
   *  extras pair's 2×: "spouses with later entries into Medicare are higher due to annual increases in
   *  premiums"): the era figure grows with the era year's distance because Part B is priced TRENDED
   *  (`buildPartBPricingSchedule` — V.E2 deflated, then the ultimate real escalator) while the extras are a
   *  flat per-person placeholder. Renders on the era-loud arm only, right after the on-ramp line, so both
   *  figures are in view; never a third figure, never a percentage, never an arrow (the register's negatives).
   *  RE-WORDED the same sitting after three refuters (wf_43515c52-18c): PER PERSON (the whole more-than-double is each
   *  premium rising — the era years come later), TIME-based never enrollment-based ("the later one of you joins …
   *  the more it costs" is how people describe the Part B late-enrollment PENALTY, which the app does not model),
   *  "even in today’s dollars … keep rising" = faster than prices in plain words, no "each year" (the deflated V.E2
   *  path is flat 2026→2027), "likely" the catalog hedge ("expected" is not one). */
  irmaaStepEraTrendNote: 'Even in today’s dollars, each person’s Part B premium is likely to keep rising, so the later years when you’re both on Medicare cost more per person than the earlier years when only one of you is.',
  /** The ONE-figure cards' trend clause (Briggsy 2026-10-16, b9-toronto3 — "I like the reco wording", then
   *  "yep that was it" once told the drug and supplement plans sit IN ADDITION to the figure): the FIRST clause of
   *  his 2026-09-24 basis clause above, verbatim (a test pins the prefix). A one-figure card's "start at" read as
   *  WHEN, not as a rise (the 2026-10-16 Caddie walk: three of four refuters SURVIVED it) and its dated year
   *  invited a check against that year's own-dollar bill (~$5,724 in 2029 for `healthss` against ~$5,200) — this
   *  clause names the basis AND the direction. It renders on the degenerate arm (two or more) and the no-era arm,
   *  after the base-rate line, and NEVER on a surcharged first year: a look-back surcharge can make that year the
   *  dearest, where "keep rising" would point the wrong way (review wf_0f6a7da2-fb1). No figure, no percentage, no
   *  arrow (the basis clause's own negatives); the second clause stays the PAIR's — it is false on one figure. */
  irmaaStepTrendNoteOne: 'Even in today’s dollars, each person’s Part B premium is likely to keep rising.',
  /** NEITHER quoted year carries a surcharge on the middle path — the one-line form. */
  irmaaStepBothBase:
    'Both figures are the base rate — on the middle-of-the-road path, no income surcharge would apply in either year.',
  /** A ONE-figure card's figure is the base rate — the no-era arm's on-ramp figure, and since 2026-10-15
   *  (b9-toronto3) the degenerate arm's dated first-year figure for two or more. No frame words, so it is
   *  true under either. */
  irmaaStepOnRampBase:
    'That would be the base rate, with no income surcharge on the middle-of-the-road path.',
  /** The no-era arm: the plan never reaches a quotable year with everyone enrolled ON THE MIDDLE
   *  PATH — say so, invent nothing (never a projected or doubled figure for the years nobody
   *  observed). Council wf_9921d7e3-55b (2026-09-13 late): the predicate's shared truth, PATH-scoped
   *  (unscoped is false — both-enrolled paths exist), "no SECOND figure" (this arm renders one),
   *  never "steady" (the true cause is a spouse gone or never enrolled on the median path, and the
   *  sentence must neither claim steadiness nor forecast a death). The key joins `isMortalityKey`
   *  BY NAME (hygiene: the catastrophe-lexicon sweep reads it as the worst-moment class it is). */
  irmaaStepNoEraYear:
    'On the middle-of-the-road path, this plan doesn’t reach a year with both of you on Medicare, so there’s no second figure here for what those years could cost.',
  /** The extras carve-out when EVERY person's priced extras are $0 (both answered "about nothing", or typed $0 —
   *  `healthSheetChrome`'s gate): the $0 is the couple's OWN answer, so Briggsy's words (2026-10-16) credit it to
   *  them, never the plan ("this plan prices at about nothing" read as a checked price). "Plans" (what you'd pay
   *  for them), never "coverage beyond Part B": the figures DO carry the Part D income surcharge (the wire's
   *  `irmaaSurchargeP50` is the combined Part B + Part D IRMAA), so the carve-out names the plan premiums the figure
   *  leaves out, not a coverage the figure partly bills (review 2026-09-13 late). */
  irmaaStepExtrasNone:
    'Neither figure counts what you’d pay for drug and supplement plans — you answered about nothing for them, so the lines below add none.',
  /** The singular twin for every ONE-figure card — the no-era arm, and the degenerate arm since 2026-10-15
   *  (review 2026-09-13 late — "neither" presupposed a second figure the reader could not find). */
  irmaaStepExtrasNoneOne:
    'That figure doesn’t count what you’d pay for drug and supplement plans — you answered about nothing for them, so the lines below add none.',
  // ⚠️ "the benchmark premium itself" WAS IN BOTH LISTS AND WAS FALSE — struck 2026-08-03.
  // The benchmark (SLCSP) is not merely counted, it is the ANCHOR of the whole credit:
  // `intakeMap.ts:896` builds `slcsp` into the overlay params, `taxOverlay.ts:349` calls it "the
  // §36B PTC basis", and `slidingScalePtc` (healthOverlay.ts:277-287) computes
  // `max(0, slcsp − applicable% × MAGI)` FROM it. Telling the reader the tool ignores the one
  // figure the discount is calculated from is the same false-negation shape O16 fixed on the Roth
  // strings (`rothOmissionsNoteAcaPriced` above) — a "not counted" claim about something that is.
  //
  // STRUCK, NOT REPLACED WITH AN AFFIRMATION, and that is deliberate. The O16 house pattern is
  // affirm-with-residual, but these two strings are gated on `statePriced` ALONE
  // (`stateTaxDisclosure.ts:203`) — they carry no ACA-priced axis, so the identical sentence also
  // ships to a Medicare-only household (`intakeMap.ts:901-904`) that has no benchmark at all.
  // "The benchmark is already in these numbers" would be a NEW false claim for that population.
  // Affirming here needs the three-state gate the Roth strings have; until then, silence is true.
  //
  // What is genuinely unmodelled about the benchmark is the COST TREND (`escalateQuote` climbs with
  // the age-rating curve and nothing else) — a separate, cliff-scoped disclosure that belongs on the
  // Roth strings, NOT smuggled in here as a vaguer version of a claim that was already wrong.
  // The surtax build's U5 (KTD11): the net-investment-income tax left both arms once U3 charged it.
  controlHealthOmissionsNote:
    'Not counted here: state income tax, differences in plan cost-sharing, state-level subsidy top-ups, and a surviving spouse’s chance to have the Medicare surcharge rechecked sooner — each could move this picture.',
  // S5.2 — the state-priced twin (the state-tax unit), gated INDEPENDENTLY of the other homes
  // (insight 078 — different population, own chrome): the state-tax item DROPS for a priced
  // household. Everything else (cost-sharing, top-ups, the survivor recheck) stays.
  // 'control' prefix ⇒ require-hedge-swept: keeps "could move this picture".
  controlHealthOmissionsNoteStatePriced:
    'Not counted here: differences in plan cost-sharing, state-level subsidy top-ups, and a surviving spouse’s chance to have the Medicare surcharge rechecked sooner — each could move this picture.',
  // The extras block's lead (the ask-for-Medicare-extras unit, F5's door home). Deliberately
  // NOT a control* key (the require-hedge sweep is for plan-moving readouts; this is a
  // mechanism disclosure — the universal gates still apply). Mechanism-named (rule 37):
  // WHO adds WHAT, the reader's entries as supporting context in the per-person lines.
  medicareExtrasSheetLead:
    'Coverage beyond Part B — the tool adds each person’s premium on top of your spending:',
  // The Medicare card's $0-arm POINTER twins (Briggsy, 2026-10-16): the quoted years round to $0 while someone is
  // priced above it (a later enrollee on a wide-gap no-era card, a tiny entry), so the ruled none form's "add
  // none" would be false. A MECHANISM pointer at this block — no amount, no forecast — so this family (the lead's
  // reasoning above: not control-scoped, the universal gates still apply); copyGuard pins it figure-free.
  medicareExtrasPointerOne:
    'That figure doesn’t count what you’d pay for drug and supplement plans — the lines below give the amount for each of you.',
  medicareExtrasPointer:
    'Neither figure counts what you’d pay for drug and supplement plans — the lines below give the amount for each of you.',
  // The extras block's held-flat line — Briggsy's ruled sentence, VERBATIM from `verdictResidualTail`
  // minus its period graft (never reworded; healthSheetChrome.test drift-pins Tail ≡ ". " + this
  // key, so the two homes cannot diverge). The engine charges the extras REAL-FLAT (no sourced trend
  // exists) and the all-65+ verdict says so; a door household's verdict residual is WITHHELD
  // (`showMedicarePricedNote`), so this sheet is its one home, and the line sits in the extras block
  // DIRECTLY UNDER the per-person dollars "than shown" refers to (`composeMedicareExtrasHeldFlat` —
  // present whenever the block is, $0 included, as the Tail is). Deliberately NOT in the "Not counted
  // here" omissions list: the extras ARE priced, only possibly understated — a different category
  // (the register's NEGATIVE). NOT a control* key (a mechanism disclosure — the lead's reasoning
  // above). Closes the register's Tier 0 "A pre-65 household is never told its Medicare
  // extra-coverage premiums are held flat".
  medicareExtrasSheetHeldFlat:
    'The extra-coverage premiums are held flat in today’s dollars, so their true cost could run higher than shown.',
  controlHealthSurvivorNote:
    'If one of you is on your own later, the same income can trip these lines sooner — the discount disappears right away, and the Medicare step follows about two years behind.',
  controlHealthHsaNote:
    'Your HSA can pay medical bills tax-free at any age, and Medicare premiums once its owner is 65 — but usually not your coverage costs before then. Once Medicare starts, new contributions stop counting.',
  // The post-65 PRICED-Medicare disclosure (the Medicare-pricing unit, 2026-07-10 — supersedes the
  // retired age-keyed "unpriced" note). An all-65+ household reaches no ACA door, so these two lines
  // are its ONLY Medicare honesty surface: the AFFIRMATION that base Part B + the income surcharge
  // are COUNTED in the answer, on top of the spending (a steeper figure has its cause named) SHIPS WITH the narrowed residual
  // (what still isn't) — the affirmative alone would imply ALL of Medicare is priced, a fresh
  // optimistic lie. A household that reaches the Healthcare door is NOT shown these: its sheet holds
  // the held-flat line (medicareExtrasSheetHeldFlat) + its omissions list — one honest home per fact.
  // The extras unit widened the affirmation (extra coverage now priced — entered, affirmed-$0,
  // or the typical) and moved the residual pair AS A SET (F4): the Part D/Medigap "inside your
  // spending" clause DIED (now added on top), the state-tax clause STAYS (its own filed engine
  // unit). The trend sourcing unit (2026-07-19, council wf_c673339e-257; the Part D pass same
  // day) NARROWED the still-flat clause TWICE: Part B + its surcharge piece trend off V.E2,
  // then the drug-plan surcharge piece trends off V.E4 per tier — so the residual's referent
  // shrank to the genuinely-still-flat set (the extra-coverage premiums alone; the >2035
  // Part D real-hold is disclosed on the Roth sheet + the assumptions row, both from MEDICARE_PART_D_HOLD_CONSEQUENCE), a SWAP never an ADD.
  // The on-typical household additionally gets a per-person
  // bi-directional sentence (slots.medicareExtrasTypical*) appended INSIDE the residual
  // paragraph — same block, no new frame row (the one-frame fit law's tallest composite). The list rides INSIDE the subject as a dash apposition (Briggsy 2026-10-16, b9-1): placed after "your spending" it read as part of the spending. Its subject says "premiums" (his 2026-10-19 ruling, b9-2): "costs … like a drug, supplement, or Medicare Advantage plan" let a $0-premium Medicare Advantage couple read its copays and prescriptions as counted on top (raised by the 2026-10-19 walk's readers on the budget, pa and datenc landings; two refuters held it at medium).
  verdictMedicarePriced:
    'Medicare’s premiums for the two of you — Part B, its income surcharge, and extra coverage like a drug plan, a supplement plan, or Medicare Advantage — are already counted in this answer, on top of your spending.',
  // Reworded 2026-07-17 (council wf_d3666133-c34, O14 sweep): (1) the old "isn’t counted" was the
  // family's lone outlier — one lexeme, two referents against intake's "keep that bill inside this
  // figure so it still counts" (a compliant taxed-state household read its kept-inside bill as
  // VANISHED — the calm-but-wrong direction); the clause now speaks the family's own "priced"
  // frame. (2) The double-em-dash three-fact chain reshaped into one-fact sentences (the O12
  // density ruling — zero facts dropped, the hawk's veto). (3) The hedge "could sit tighter than
  // shown" was twice refuter-confirmed ambiguous in the ROSIER direction (more precise vs less
  // margin) — replaced with an explicit not-rosier direction. S1 magnitude law holds: the state
  // bill stays "a real yearly bill", never a rounding hedge. Final sentence swapped 2026-07-19
  // (the trend unit — see the Tail's note; the drift-pin keeps monolith ≡ Lead…Tail). First sentence scoped 2026-10-16 (b9-1, his ruling): "Those are the Medicare pieces" — the Medicare line's list no longer ends right above it.
  verdictMedicareResidual:
    'Those are the Medicare pieces this tool adds by itself. The rare Part A premium belongs in the spending you gave us. State income tax isn’t priced yet. In a taxing state, that’s a real yearly bill. The extra-coverage premiums are held flat in today’s dollars, so their true cost could run higher than shown.',
  // S5.2/S5.3 — the verdict residual SPLIT into clause-parts (the monolith above stays as the
  // UNPRICED render, verbatim). For a state-PRICED household the embedded "state income tax isn’t
  // counted" clause DIES and is REPLACED by the outcome-scoped affirmation naming the state,
  // composed in `stateTaxDisclosure.composeVerdictMedicareResidual` as `lead + affirm + tail`.
  // The affirmation ALWAYS ships WITH the narrowed residual (the `…Tail` "premiums held flat"
  // clause) — never affirm-alone (that would imply ALL of state tax is optimized; the rails stay
  // FEDERAL in v1, provably state-neutral for a flat roster — §V/S2.8, so this is outcome
  // language, never an optimization claim). A stateTaxDisclosure.test drift-pin asserts `verdictMedicareResidual`
  // starts with `…Lead` and ends with `…Tail`, so the split can't silently diverge from the
  // shipped monolith. `verdict` prefix ⇒ free-numeral-gated: NAME the state, never a rate. The Lead names "the Medicare pieces" (2026-10-16, b9-1): an NC or PA affirm after it is a tool-added piece too (Florida's adds none), but never a Medicare one.
  verdictResidualLead:
    'Those are the Medicare pieces this tool adds by itself. The rare Part A premium belongs in the spending you gave us.',
  // The Tail now opens with a period graft (was an em-dash): every priced affirmation ends
  // mid-clause ("…on top of your spending" / "…no state bill on your withdrawals"), so the
  // Tail closes that sentence and starts its own — one fact per sentence on both compositions.
  // Swapped 2026-07-19, TWICE (the trend unit, then its Part D sourcing pass): the old
  // "Premiums are held flat" covered EVERY tool-added premium — false once Part B + its
  // surcharge piece trended; the interim "…and the drug-plan piece of the income surcharge"
  // died the same day when Table V.E4 sourced the Part D path (both surcharge pieces now
  // priced through 2035; the >2035 Part D real-hold is disclosed on the Roth sheet + the
  // assumptions row, both from MEDICARE_PART_D_HOLD_CONSEQUENCE). The referent is now ONLY the extra-coverage premiums — the genuinely
  // still-flat set; the not-rosier direction clause is unchanged. The interim sentence also
  // wrapped an extra Linux-metrics line on the budget composite and pushed the R13 disclaimer
  // 1px past the fold on CI ALONE (the burned/055 class) — this shorter truth restores the
  // one-line class the fold law measured.
  verdictResidualTail:
    '. The extra-coverage premiums are held flat in today’s dollars, so their true cost could run higher than shown.',
  verdictResidualStateNC: 'Your North Carolina state income tax is already counted in this answer, on top of your spending',
  // The aside was "usually a small piece, since Pennsylvania leaves most retirement income untaxed" until 2026-12-10: on
  // Comparisons' 502 px notes column the clause ran four lines, its last holding two words, and put the ACTION ITEMS
  // handle on his window's edge on seven Pennsylvania seeds (731.2 of 731). The same claim in fewer words runs three,
  // with 73 px to spare on the last (measured live before the edit; "usually small, since Pennsylvania …" still ran
  // four, and three other wordings left 9 px). The ruled part, "is already counted in this answer, on top of your
  // spending" (2026-10-16), is untouched.
  verdictResidualStatePA:
    'Your Pennsylvania state income tax — usually small, as most retirement income is untaxed there — is already counted in this answer, on top of your spending',
  verdictResidualStateFL: 'Florida has no state income tax, so there’s no state bill on your withdrawals',
  // Card 4 (the four-faces Caddie walk, 2026-09-11) — the STANDALONE state clause for the household
  // whose residual is WITHHELD (a pre-65 member ⇒ the Healthcare door carries the Medicare residual;
  // `showMedicarePricedNote`). Until this key the verdict's ONLY state clause was the pair embedded in
  // the monolith above, so a pre-65 household's verdict said nothing about state tax, priced or
  // unpriced — on BOTH routes (the walk's seed-date landing + vault-datestale verdict: zero clauses).
  // The UNPRICED words are the monolith's own two sentences VERBATIM (stateTaxDisclosure.test pins the
  // substring); `composeVerdictStateNote` returns null whenever the residual renders, so no household
  // reads the clause twice. `verdict` prefix ⇒ free-numeral-gated: NAME the state, never a rate — and
  // never a bare "65" (the cohort is spoken by structure, not by a numeral).
  verdictStateUnpricedNote: 'State income tax isn’t priced yet. In a taxing state, that’s a real yearly bill.',
  // The PRICED pre-65 arm's narrowing tail — the composer's law: an affirmation NEVER renders alone
  // (affirm-alone would read as "everything is priced"). The all-65+ residual narrows with the
  // Medicare-extras Tail; this household reads it on Retirement -> Health Care (the residual's held-flat sentence
  // + its unpriced list `controlHealthOmissionsNoteStatePriced` — one honest home per fact; the Healthcare sheet
  // until RC10), so this tail POINTS there, by the page's name (`shellPageHealthCare`). Period-grafted like
  // `verdictResidualTail` (every affirmation ends mid-clause). RULED 2026-09-12 (Card 4's one
  // sentence): the pilot's 2026-09-11 draft — ". What still isn’t counted is listed in your
  // health-cost picture." — was read cold by Briggsy as "I still need to enter healthcare costs",
  // the reader owning an omission that is the TOOL's. The shipped words put it on the tool ("this
  // tool leaves out") and say where the list is; his ruling on the pilot's re-word. Swap the string,
  // keep the composition (the healthnc fit arm and stateTaxDisclosure.test pin the CONSTANT, never
  // the lexeme). Since RC10 the list lives on the Health Care page, named so.
  verdictStatePricedDoorTail: '. The few costs this tool leaves out are listed on the Health Care page.',
  rothMedicareResidualNote:
    // Swapped 2026-07-19, twice (the trend unit, then its Part D sourcing pass): the original
    // blamed "premiums held flat" for a crossing looking "a shade easier" — true pre-flip,
    // false after (the Part B surcharge trends); the interim narrowed the flat claim to the
    // drug-plan piece — false the same day once Table V.E4 sourced the Part D path per tier
    // (the 2030 §11201 jump now PRICED). What remains a modeling choice in the conversion
    // channel: the projections end at 2035, and the drug-plan piece HOLDS its last level
    // beyond that edge — a far-out crossing is the one direction still flattered. "a shade
    // easier" + the hedge ("could") keep their vocabulary (rule 36); "A modeling choice:"
    // keeps the count-free article (O16 D-1). CHAIR FIX (the 2026-07-19 pre-walk, wf_afe262c4-ca2):
    // the pair used TWO metaphors for one event — "trip" then "a crossing" — and nine lenses
    // independently stumbled on the second (the refuters killed the "no referent" claim on the
    // opening clause, but the two-metaphor texture survived as the one standing nit); "its/the
    // surcharge's drug-plan piece" now binds the decomposition possessively, killing the
    // cross-surface polysemy with the landing's "a drug plan" (an extra-coverage PREMIUM —
    // the O14 one-lexeme-two-referents class). ONE verb, one owner, same hedges.
    `The income surcharge a conversion can trip two years later is now part of these numbers, priced to climb the way Medicare’s own projections read — its drug-plan piece included. A modeling choice: past those projections’ 2035 edge the surcharge’s drug-plan piece holds at its last level, ${MEDICARE_PART_D_HOLD_CONSEQUENCE}`,

  // --- P3·U12 — the AssumptionPanel (the R7 escape hatch; council wf_dff75c2f-9e3). PREFIX
  // LAW: `assumption*` is the panel's CHROME prefix — labels, values, provenance lines,
  // section headings, the door CTA. Deliberately hedge-EXEMPT (never a 'roth'/'sequencing'/
  // 'control' prefix, which require-hedge sweeps) and verdict-EXEMPT (never an 'answer'/
  // 'date' prefix or a 'readout'/'headline' substring, which free-numeral sweeps) —
  // provenance lines carry factual numerals (a table year, a section number) exactly like
  // intake copy. The scope-seam pins in copyGuard.test.ts document the exemption (the U11
  // precedent); the three universal gates (false-certainty / advice-verb / survival-claim) still cover every string.
  // Keys containing 'survivor' stay survivor-scoped (catastrophe-gated) by the substring net,
  // and `assumptionTruerPicture` joins isMortalityKey BY NAME (it renders at the worst
  // moment). FIRST-DRAFT craftsman's-lead wording throughout — the market-floor line and the
  // truer-picture line are N=1 cold-read subjects (the Act-3 exit condition). ---
  // The guided re-walk: Settings' button under the Methodology tab since RC18 (the assumption panel's footer before it).
  assumptionRewalkCta: 'Walk through everything again',
  // The Medicare-extras refine seat (the ask-for-Medicare-extras unit) — the standing
  // DETAILS HOME for the funded figure (corpus rule 38: general terms need a place to see
  // the dollars) and the refine path for the conservative typical.
  assumptionMedicareExtrasName: 'Medicare extra coverage — Part D, Medigap, or Advantage',
  assumptionNoneApplied: 'None applied.',
  assumptionDrawdownName: 'Withdrawal order',
  assumptionRothName: 'Roth conversions',
  assumptionInheritedPaceName: 'Inherited IRA pace',
  assumptionOneTimeName: 'Inheritances and gifts',
  // …named by the kinds the plan holds (gap 5's U11): a sale is never called a gift.
  assumptionOneTimeNameSale: 'Home sales',
  assumptionOneTimeNameBoth: 'Inheritances, gifts and home sales',
  assumptionRegimeName: 'Health-subsidy rules',
  // The retirement-state row (the state-tax unit, S3): the editable "where you’ll retire" pick —
  // a changeable best guess, edit → re-run (the SC-vs-GA what-if lever). The picker's own legend
  // (stateResidenceLegend) labels the row; this note names the disclosed-out posture HONESTLY when
  // the household has not answered — never a fabricated default state.
  /** The unanswered face is a TOOL fact with the direction rider (the state-tax Caddie chair
   *  fix, 2026-07-15 — four lenses converged, refuters held: the old "no state income tax is
   *  in these numbers" skimmed as a HOUSEHOLD fact ("we owe none") and was the one state
   *  disclosure that dropped the real-bill rider its verdict/spendHelp siblings carry —
   *  corpus rule 37, the 2026-07-11 residual family's exact crack).
   *  Reworded O16 Fork A (council 2026-07-17, wf_fd7f75cb-916): the old tail "…these numbers
   *  leave out" was engine-proven FALSE for a COMPLIANT household — spendHelp (rendered on this
   *  SAME sheet) says "keep that bill inside this figure so it still counts", and a kept-inside
   *  bill flows through annualSpendingReal into every simulated year's outflow. Three unobservable
   *  populations read this note (kept-inside / legacy-stripped / no-bill), so the honest clause
   *  conditions inclusion on the reader's OWN action and asserts neither "in" nor "out" flatly;
   *  "prices" joins the family's frame (the O14 counts/counted polysemy stays dead). The rule-37
   *  real-bill rider survives. */
  assumptionStateUnsetNote:
    'Not set yet — the plan prices no state income tax until you pick one. If your state taxes retirement income, that’s a real yearly bill: it’s in these numbers only if you kept it inside your spending figure.',
  /** The BUDGET-GOVERNED twin (the O16 pre-walk's one surviving finding, chair fix 2026-07-17):
   *  on the governed face the spend row reads "all in — set by your budget" (a completeness
   *  claim) and the OOP row's same construction is legitimately auto-satisfied — together they
   *  primed a budget reader to self-grade the base note's conditional as "covered" (the rosier
   *  direction) when the budget flow offers NO tax category and never guided the bill inside.
   *  This twin names the BUDGET mechanism (rule 37 — who-adds-what, never the reader's memory),
   *  and its condition contradicts the "all in" assumption in the conservative direction. Shares the
   *  base note's prefix verbatim (the spendHelp-twins pin idiom — copyGuard holds it). Its old tail,
   *  "— most budgets don’t", went 2026-12-10: the budget's face now tells a household with no priced
   *  state to give that bill a line (`copy.budgetKeepInStateUnpriced`), so the tail had no basis. */
  assumptionStateUnsetNoteBudget:
    'Not set yet — the plan prices no state income tax until you pick one. If your state taxes retirement income, that’s a real yearly bill: it’s in these numbers only if you gave it a budget line yourself.',
  // The ONE real R7-editable methodology knob (the F1/F3 ruling). Its UNSAFE direction is
  // disclosed in the help — too LOW understates the survivor's need (methodology.ts).
  assumptionSurvivorRatioLabel: 'Spending if one of you is on your own, as a share of today’s',
  // The middle sentence (council 2026-10-08, B3's second surface — saved vaults reach this panel):
  // an entered out-of-pocket figure is held whole in the survivor years on BOTH arms (the budget's
  // injected sticky floor; the budgetless lean). It deliberately says nothing about "the rest" — a
  // budget's sticky lines (housing, utilities, other) do not take the share either, so "the share
  // applies to the rest" would be untrue for a budgeted reader.
  // PILOT-DRAFTED, KEPT as shipped by Briggsy 2026-10-12 (the council’s yours-to-close, closed).
  assumptionSurvivorRatioHelp:
    'Research on surviving spouses lands around three-quarters of a couple’s spending. The tool deliberately keeps any out-of-pocket health costs you entered whole rather than scaling them by this share — the cautious choice. Set it lower and the later years can read easier than they may prove.',
  errSurvivorRatioBlank:
    'Survivor spending needs a share to run on — three-quarters is the researched default.',
  // The assumed heir bracket — leave-more ONLY (it ranks nothing under pay-less-tax). The help
  // discloses the UNSAFE DIRECTION the way survivor-ratio's does, because this knob can INVERT the
  // recommendation rather than merely shade it: the bequest is scored
  // `pretax * (1 - heirBracket)` while a Roth passes whole, so the value of converting scales
  // DIRECTLY with this number — set it too low and the tool under-rates the very move it exists to
  // rank. No jargon on the face: not "IRD", not "§1014", not "marginal rate".
  assumptionHeirBracketLabel: 'The tax bracket your heirs are likely in when they inherit',
  assumptionHeirBracketHelp:
    'Money left in a pre-tax account is taxed at your heirs’ rate when they inherit it; a Roth is not. Set this lower and converting reads as less worthwhile than it may prove.',
  assumptionMarketName: 'Market returns',
  assumptionMarketProvenance:
    'A deliberately conservative default — the high-valuation planning assumptions (Pfau/Kitces), figured in today’s dollars.',
  // The STANDING market-floor line (F8's ratified fallback): a pure statement that the range
  // includes market randomness that cannot be removed — NEVER a "sharper inputs won't help /
  // stop refining" directive (council-killed; the insight-025 defect class).
  assumptionMarketFloorNote:
    'Part of the range around your answer is the market itself — randomness an honest projection carries rather than removes.',
  assumptionLongevityName: 'How long the plan runs',
  assumptionLongevityValue:
    'Survival odds from the Social Security Administration’s cohort life tables (2024 Trustees Report), taken per person by sex — the plan runs on odds, never one fixed end age.',
  assumptionSurvivorSsName: 'Social Security if one of you is on your own',
  assumptionSurvivorSsValue:
    'Figured by federal law’s own survivor-benefit rule (Section 202 of the Social Security Act) — law the plan applies, not a setting it exposes.',
  assumptionOutliveName: 'Who outlives whom',
  assumptionOutliveValue:
    'Never one fixed guess: every simulated future draws each person’s span from the same survival tables, so both orderings are weighed at their real odds.',
  assumptionConversionTaxName: 'How a conversion’s tax is paid',
  // The v1 per-policy funding rule + its CONSERVATIVE direction, disclosed (roth.ts:33-41;
  // the taxable-first slice is the filed R7-editable upgrade). SWAPPED 2026-09-23 (the register's
  // "never oversold" entry — Card 7 of the 2026-09-13 sibling-sheets walk; the words RULED by
  // Briggsy cold, "that reads clean"): the old tail — "…so the lever's benefit reads understated,
  // never oversold." — asserted the channel's direction from the PRICED rules alone, while the
  // Roth sheet one door over disclosed one lean the other way (the post-2035 Part D hold) — and
  // that sheet renders only for an all-65+ household, so a pre-65 couple read "never oversold"
  // with no counter-disclosure anywhere. The row now names BOTH directions in plain words and is
  // SELF-CONTAINED (the hold, its year, its consequence — never "see the Roth sheet", which
  // dangles for the pre-65 household); the year is the engine's own table edge and the
  // consequence clause is the ONE constant the sheet also reads
  // (`MEDICARE_PART_D_HOLD_CONSEQUENCE`) — `conversionTaxDisclosure.test.ts` pins both to the
  // shipped hold (`buildPartBPricingSchedule`). RE-RULED the same sitting after the 153-agent
  // review (Briggsy: "looks good"): the hold's lean is CONDITIONAL ("can lean the other way" — it
  // under-prices post-edge surcharges in BOTH arms, so only the conversion's own far-out bill is
  // the proven direction); "year-by-year figures" (the Trustees PROJECT 75 years — the printed
  // table ends at 2035); "Medicare's income surcharge" named in-row (no antecedent otherwise);
  // "the tool makes" (whose choice). The direction words are pinned in order by that test.
  assumptionConversionTaxValue:
    `Tax on a Roth conversion comes out of the year’s withdrawals in the same order as everything else. Paying it that way makes converting look a little less worthwhile than it might really be, so this part of the answer leans against converting, not for it. One other choice the tool makes can lean the other way: Medicare’s own year-by-year figures stop at 2035, and past that the drug-plan piece of Medicare’s income surcharge is held at its last level, ${MEDICARE_PART_D_HOLD_CONSEQUENCE}`,
  // The working-year tax row (R13 — the working-year tax floor, 2026-10-20,
  // `docs/plans/features/working-year-tax-floor-build-spec.md` U7; council wf_ef6cf7c5-a2b, 7/10: the
  // disclosure ships in the SAME commit as the engine change). What it describes: in a §7-CLAMPED year
  // (any living member still working) the portfolio takes nothing for living costs — the clamp never
  // compares pay with spending (`simulate.ts` `cashTermsForYear`: net = 0 whatever the pay) — and funds
  // only the tax its OWN income adds on top of the household's pay (B) and entered working-year
  // investment income (I), I read at the COSTLIEST of three characters (excluded / ordinary /
  // preferential, KTD11) because the wire carries no tax character for it.
  // PLAIN WORDS, BY HIS RULING (2026-10-20, on the first Caddie walk's draft: "I feel like I need a PHD
  // or lawyer with me to read our own verbiage"): the row says what a couple needs, never how the floor
  // computes it — "a few ways", not the three readings by name. Three short paragraphs, one job each:
  //  - the premise and its one-way cost. The clamp's direction is NOT regime-conditional — it only ever
  //    removes draws, so the answer is optimistic iff the household really draws from savings while
  //    working (`docs/decisions/accumulation-fuck-off-date.md` §7, whose required disclosure never
  //    shipped before this row). Then what savings still pays in those years, and that its tax sits on
  //    top of pay + I (KTD1); I's own tax is never portfolio-funded (R3);
  //  - the costliest of the readings, and that a mix can cost MORE (the 20/80 witness in
  //    `workingYearTaxDisclosure.test.ts`, by hand: $2,700 against the $2,500 the max charges);
  //  - what is left out: I counts only for a working member (`buildDateInput` force-zeroes a retired
  //    member's slot). Its second sentence, his NIIT words (`recDiscNiit`, 2026-10-05), left with the surtax
  //    build's U5: U3 charges the surtax on I in the readings that tax it.
  // The second walk (`wf_78c8c7fe-9e0`) moved three things: pay also has to fund what goes into savings
  // each year (the clamp adds the contributions while drawing nothing), so "all of that" names the
  // whole load; a conversion MOVES money inside savings, so savings "create taxable income" rather than
  // money "coming out"; and the costliest reading can sit above OR below a household's real tax (a mix
  // costs more, a pure character other than the max costs less), so P2 says exactly that.
  // NO all-years yield sentence (2026-10-21): the one he chose after the first walk read to the second
  // walk as a tax rule ("dividends aren't taxed until withdrawn" — false in real life), and a row
  // explaining the shortcut instead was, in his words, "another example of we are way off course". The
  // yearly yield build closed that gap (U4 charges the yield every year); its U5 names the yield in both arms' lists of
  // what savings can still create, and Tax Assumptions' "Interest and dividends" row says how it is figured.
  // BANNED in every string this row renders (the Hawk's narrowed ban, pinned by
  // `workingYearTaxDisclosure.test.ts`): "conservative", "worst case", "only later" — the floor's own
  // simplifications are regime-conditional (KTD4). `assumption*` ⇒ hedge- and verdict-exempt chrome;
  // the three universal gates still bind. The "Income Medicare looks at" heading (`qWorkIncomeHeading`)
  // stays as written (his, flagged in `docs/council-log.md` 2026-10-20).
  assumptionWorkingYearTaxName: 'Tax while either of you is still working',
  assumptionWorkingYearTaxValue:
    'While either of you is still working, the tool treats your pay as covering your living costs, the tax on your pay and investment income, and what you put into savings each year. It doesn’t check that your pay really covers all of that, so if it falls short, this answer looks better than it really is. Savings can still create taxable income in those years, like a Roth conversion, a required withdrawal, the interest and dividends a brokerage account pays, or money taken out for Medicare costs. That income is taxed on top of your pay and investment income, and the tax is paid from savings.',
  // The U6 fix round (M34): the unknown split is only the typed working-year figure's; a brokerage account's split is
  // its forms' box 1b or the estimate's qualified share, never part of the guess.
  assumptionWorkingYearTaxReadings:
    'The other investment income you enter for a working year can be taxed like pay or at the lower rate for dividends and gains, and the tool doesn’t ask how it splits. So it figures the tax on income from savings a few ways and uses whichever comes out highest. Depending on your mix, your real tax could still be higher or lower. A brokerage account’s interest and dividends aren’t part of that guess: their split comes from the account’s forms or the estimate.',
  assumptionWorkingYearTaxOmissions:
    'The investment income you enter for a working year counts only for whoever is still working; the tool doesn’t ask for it from someone who has stopped.',
  // The surtax build's U5 (KTD11): Settings → Tax Assumptions' row on the 3.8% tax on investment income, after the
  // working-year row. Its name carries no figure; its body is `slots.assumptionInvestmentTaxLine`, fed from `niit.value`.
  // PILOT-DRAFTED, shipped flagged (the plan's U5 step 3).
  assumptionInvestmentTaxName: 'Tax on investment income',
  // The yearly yield build's U5 (R17): the row after it, on how the yield is figured; its body is `slots.assumptionYieldLine`,
  // fed the yield table's as-of date. PILOT-DRAFTED, shipped flagged.
  assumptionYieldName: 'Interest and dividends',
  // THE PAY CHECK'S ARM of the same row (U9, R17; `docs/plans/features/working-year-pay-check-build-spec.md`).
  // It renders INSTEAD of `assumptionWorkingYearTaxValue` for a household whose run carries W (the arm is
  // the BUILT run's, `intakeMap.workingYearCostForRun` — insight 132), and on the date route while W is still owed (no
  // answer shows then, council wf_4e81f0de-84e); an all-retired household keeps the paragraph above verbatim (KTD22). One whole paragraph, never a split of the old key (insight 086): its
  // first two sentences are rewritten (the check now runs on the household's own figure, and a short year is
  // drawn from savings), its last two carry over word for word. The Readings and Omissions paragraphs render
  // unchanged after it (the surtax got no key of its own here; since the surtax build's U3 it is charged, and the Tax
  // Assumptions tab's own row says how). Then ONE key per open register gap that can move the check, each naming its lean in plain words —
  // looks better than it really is, could go either way, looks a little worse — in that pinned order; and,
  // between the either-way and the a-little-worse groups, build 2's left-over family, which names no lean
  // (one line per shown state, below). The build that closes a gap deletes its key. K14 is retired (the RIB-LIM read settled it); K15 is the
  // 2026-10-29 measurement's (the register's *A retired spouse's share of the plan at work stays in W…*).
  // Each lean was derived in build 1 through the short year alone, the only way these gaps reach an answer
  // that carries no left-over figure (absent, spent, not sure). For a "saved" answer, a gap that moves a
  // working year's cash can also move the left over the run credits (build 2's R8), and nobody has measured
  // which way that moves the answer (R16; U11 measures the "saved" runs), so for that answer a lean holds
  // only through the short year. The words are unchanged at the go-live.
  // The Hawk's narrowed ban binds every one; PILOT-DRAFTED, shipped flagged (KTD19).
  assumptionWorkingYearCheckValue:
    'While either of you is still working, the tool checks each year’s pay against what you said a working year costs. It adds your pay, any Social Security actually paid, and any other income, then takes out payroll tax, the income tax the tool works out on that income and on your investment income, what you put into savings, and your working-year figure; if a year comes up short, the difference comes out of savings like any other withdrawal. Savings can still create taxable income in those years, like a Roth conversion, a required withdrawal, the interest and dividends a brokerage account pays, or money taken out for Medicare costs. That income is taxed on top of your pay and investment income, and the tax is paid from savings.',
  // Leans better than real (K1–K5).
  assumptionWorkingYearCheckEarlyCharge:
    'A short year covered from a retirement account before age 59½ isn’t charged the 10% early-withdrawal penalty here, so that year looks a little better than it really is.',
  assumptionWorkingYearCheckSelfEmployed:
    'Someone who works for themselves pays both halves of Social Security and Medicare tax; the tool counts only an employee’s half, so the answer can look better than it really is.',
  assumptionWorkingYearCheckIraDeduction:
    'Every traditional IRA deposit is treated as tax-deductible, even where a plan at work and higher pay would limit the deduction, so the answer can look a little better than it really is.',
  assumptionWorkingYearCheckRothCatchUp:
    'Catch-up deposits the law now requires higher earners to make as Roth, after tax, are treated here as going in before tax, so the answer can look a little better than it really is.',
  assumptionWorkingYearCheckFullYearClaim:
    'A Social Security benefit that starts at full retirement age is counted for that whole year, though checks begin in the birth month, and the same goes for a widow’s or widower’s benefit that starts that year. Until the tool asks your birth month, that year can look a little better than it really is.',
  // K7 by the W answer's state reading (the whole-file review, 2026-10-30; `methodologyLines` picks ONE of
  // the three per household). A state with no income tax charges a working year none, the least any
  // state can — so working somewhere that taxes pay can only flatter the answer through a short year: the
  // rosy group (for a "saved" answer, the untaxed pay can also move the credited left over, an unmeasured
  // reach: the arm's block comment above).
  assumptionWorkingYearCheckWorkStateNoTax:
    'Your working years are taxed by the state you said you’ll live in once you stop, which has no income tax, not the state you work in now. If the state you work in taxes pay, the answer looks better than it really is.',
  // PA (its tax on pay isn't priced for working years) and an unpriced state: the run charges no state
  // tax on pay, so it counts only where the household added it to W (the W step's help asks it to). A
  // "yes" to the spending quote leaves it out, since spending figures leave state income tax out.
  assumptionWorkingYearCheckStateTaxInW:
    'If your state taxes pay, the tool doesn’t work that tax out for your working years: it counts only if you added it to your figure for a working year, and if you didn’t, the answer looks better than it really is.',
  // Could go either way (K6–K8).
  assumptionWorkingYearCheckSteadyPay:
    'Pay is one steady figure, in today’s dollars, all the way to the stop date. If your pay falls before you stop, the answer looks better than it really is; if it rises, a little worse.',
  assumptionWorkingYearCheckWorkState:
    'Your working years are taxed by the state you said you’ll live in once you stop, not the state you work in now, which could go either way.',
  assumptionWorkingYearCheckWageFigures:
    'Two Social Security figures that rise with wages each year are held at today’s level: the most of your pay that Social Security tax applies to, and the earnings limit that decides how much of an early benefit is held back. So pay above that most is taxed a little low, and a little more of an early benefit is held back than the law would.',
  // BUILD 2's left-over family (`docs/plans/features/working-year-surplus-build-spec.md` KTD11, R14, R16): it
  // replaced K9 ("pay left over isn't added… a little worse"), which the left-over question closed. ONE static
  // line per shown state (R3) — the household reads its own state's line, chosen by the one selector
  // (`methodologyLines`, `LEFT_OVER_KEY`). No dollars (the question's own line under its radios carries them),
  // and NO lean: the credit's reach can run either way (insight 143), so no line says which way it moves the
  // answer. It sits where K9 sat, between the either-way group and the a-little-worse group, belonging to
  // neither. Under "saved" an entered W set too low credits a left over that isn't real; the saved line says so
  // in words (U8), and so does the moved line, which credits too (b9-6's walk found it silent). PILOT-DRAFTED,
  // shipped flagged for the Caddie walk.
  assumptionWorkingYearCheckLeftOverNotAsked:
    'A working year’s money left over is added to your savings only when your first working year shows some left over and you say all of it is saved.',
  // Waiting on W, in the act's verb with the reader acting (U11 walk 5's (bn); `WORKING_COST_ACT_COPY` picks one).
  assumptionWorkingYearCheckLeftOverWaitingUpdate:
    'Until you update your figure for a working year, no money left over is added to your savings.',
  assumptionWorkingYearCheckLeftOverWaitingConfirm:
    'Until you confirm or change your figure for a working year, no money left over is added to your savings.',
  // U11 walk 6's R3, B only (the seat's twins above, `workingLedgerLeftOverWaitingUpdateNone` and
  // `slots.workingLedgerLeftOverWaitingShort`): no "until", and why an update at today's spending brings nothing back.
  // U11 walk 7's R5 splits it by year 0's sign at the quote, as the Result does: comes up short (no dollars here: the
  // seat carries them), or exactly $0 (the old words, their update clause reworded with B's at walk 9's R9 (1)).
  // U11 walk 8's W8-R10 (b): "at that cost" and "the short years" named no figure and no years. The refuter's fix put
  // the seat's dollars and its lean here, but this row is build 2's R14 line (`docs/plans/features/
  // working-year-surplus-build-spec.md`): one static line by the shown state, no dollars and no direction word, because
  // it reads the live draft far above the seat and a line that re-flows on every spending blur moves what sits below it
  // mid-press (`AssumptionPanel.tsx`'s `ArmedMethodologyLines`; insight 035). So it names its referents in words — "your
  // spending figures", the working years short there — and the seat in the same sheet carries the dollars and the lean
  // (the walk-8 form spec's U4, the pilot's call, flagged for walk 9).
  // U11 walk 9's R9 (1)–(2) (the walk-9 form spec's U3), reworded in place, R14 holding: "Updating it" sat after "No money
  // left over is added to your savings", so its "it" could take the money; "It does put" was a second "it" for the act;
  // "to your spending figures" updated one figure to several; and "puts each working year … into your answer" said the
  // years were missing from the answer, when they are in it at the old figure with their shortfalls left out (the seat's
  // own "leaves those shortfalls out"), beside a list that says "the answer" everywhere else. Now the figure and the act
  // are named, the cost is "what your spending figures come to" (the W row's stale note: "Your spending figures … now
  // come to $X a year") and then "that cost", and updating "counts the shortfall". No answer noun at all, so the list's
  // "the answer" stands alone. The exactly-$0 twin below and its seat (`workingLedgerLeftOverWaitingUpdateNone`) share
  // the clause, so they move with it (insight 086). Flagged for walk 10.
  assumptionWorkingYearCheckLeftOverWaitingUpdateShort:
    'Your figure for a working year needs an update. No money left over is added to your savings. Updating your figure to what your spending figures come to, or more, won’t change that, because at that cost your first working year comes up short. Updating does count the shortfall of each working year that comes up short at that cost.',
  // …and C's (W8-R10 (a)): where year 0 at the quote leaves money over but a LATER working year there comes up short, the
  // sheet said S's words and never named the short years. R14's form, as B's above: the years by what they are, no
  // dollars and no direction (the seat carries both, `workingYearLeftOverWaitingSeat`). Reworded with B's (walk 9's R9 (2)).
  assumptionWorkingYearCheckLeftOverWaitingUpdateLaterShort:
    'Until you update your figure for a working year, no money left over is added to your savings. Updating your figure to what your spending figures come to also counts the shortfall of each later working year that comes up short at that cost.',
  assumptionWorkingYearCheckLeftOverWaitingUpdateNone:
    'Your figure for a working year needs an update. No money left over is added to your savings. Updating your figure to what your spending figures come to, or more, won’t change that, because at that cost your first working year has nothing left over.',
  assumptionWorkingYearCheckLeftOverAbsent:
    'Money left over in a working year isn’t added to your savings until you say what happens to it.',
  // U11 walk 7's R8 (a): "figure" here meant the left over, beside "your figure for a working year" (the $84,000) in the
  // next sentence, so the cap could read as the $84,000 (the rosy misread). Named as an amount, still no dollars.
  // U11 walk 8's W8-R5 (b) (the form spec's U2): "all of it" had no referent in the sheet, so the row names its noun,
  // here and in its moved twin below.
  assumptionWorkingYearCheckLeftOverSaved:
    'You said all the money left over in a working year is saved, so in each working year you’re both alive, what’s left over is added to your savings, up to the amount your first working year has left over. The left over is only as real as your figure for a working year: if that figure is too low, the plan adds money that isn’t really left over.',
  assumptionWorkingYearCheckLeftOverSavedMoved:
    'You said all the money left over in a working year is saved, but your first working year’s left over has changed since, so each working year adds at most the smaller of the two amounts, then and now. The left over is only as real as your figure for a working year: if that figure is too low, the plan adds money that isn’t really left over.',
  assumptionWorkingYearCheckLeftOverSpent:
    'You said it’s spent or kept as cash, so no working year’s left over is added to your savings.',
  assumptionWorkingYearCheckLeftOverNotSure:
    'You weren’t sure, or save only some of it. The tool doesn’t ask how much yet, so no working year’s left over is added to your savings.',
  // Leans a little worse than real (K10–K13, K15).
  assumptionWorkingYearCheckBirthMonth:
    'In the year you reach full retirement age, the tool holds back the most Social Security that year could and counts no later raise for it, because it doesn’t know your birth month, so that year and the benefit after it can look a little worse than they really are.',
  assumptionWorkingYearCheckPreTaxBenefits:
    'Health premiums and health savings account money taken from pay before tax are treated as taxed, so the tax on pay reads a little high and the answer a little worse than it really is.',
  assumptionWorkingYearCheckNoSocialSecurityJob:
    'A job that doesn’t pay into Social Security, like some government jobs, is still charged Social Security tax here, so the answer can look a little worse than it really is.',
  assumptionWorkingYearCheckEarlierHeldBack:
    'If Social Security has already held back some of your checks because of your pay, before this plan starts, those months aren’t credited back later, so your later benefit can read a little low.',
  assumptionWorkingYearCheckSpouseMedicare:
    'If one of you is on the other’s plan at work and starts Medicare while the other still works, your working-year figure keeps paying for that plan after Medicare starts, so those years can look a little worse than they really are.',
  // --- P3·U13 — the re-entry gate + the staleness notes ---------------------------------
  // LAW: `reentry*` / `staleness*` are chrome/note prefixes (the `assumption*` precedent) —
  // factual read-back labels + calm drift disclosures, hedge-EXEMPT and verdict-EXEMPT
  // (they carry no odds and recommend nothing). The confirm is a PROMPT, never an
  // attestation (council 2026-07-09 constraint (c)); nothing here claims "confirmed".
  // FIRST-DRAFT craftsman's-lead wording throughout — the re-entry copy is an Act-3
  // exit-condition cold-read subject.
  reentryHeading: 'Are these still your numbers?',
  reentryIntro:
    'Your answer is figured from the balances below, exactly as you last entered them. Markets and paychecks move — a quick look keeps the reading honest.',
  // The ROUTE-TRUE intro for an all-retired household (Caddie card #1, pilot-cleared with a
  // fix 2026-07-10): "paychecks" at a household with none was the spouse walker's primary
  // stumble ("does this thing even know we stopped working?"). Same sentence, honest register.
  reentryIntroRetired:
    'Your answer is figured from the balances below, exactly as you last entered them. Markets and benefit checks move — a quick look keeps the reading honest.',
  // The gate over a plan that owes a fact (the same 2026-12-10 entry): "Your answer is figured from the balances
  // below" names an answer the pages behind it do not show. The view prints setup's lead (`setupMissingLead`, or the
  // withheld lead) and the pages' "Still needed" lines first (`missingFactLines`), then these, which claim no answer.
  reentryIntroOwed:
    'The balances below are exactly as you last entered them. Markets and paychecks move, so a quick look keeps your plan honest.',
  reentryIntroOwedRetired:
    'The balances below are exactly as you last entered them. Markets and benefit checks move, so a quick look keeps your plan honest.',
  reentryBalancesLegend: 'Account balances, as saved',
  // The FRAME GLOSS (Caddie card #1, pilot-cleared with a fix 2026-07-10): a couple already
  // claiming receives a different check than the at-FRA figure, and the gate's own question
  // invites comparing against the real deposit — the clause names WHICH figure this is, so
  // they neither "correct" a right number nor okay one they can't verify.
  reentryBenefitsLegend:
    'Social Security, monthly at full retirement age — the statement figure your plan models from',
  reentryBucketPretax: 'Pre-tax accounts — 401(k), 403(b), traditional IRA',
  reentryBucketRoth: 'Roth accounts',
  reentryBucketTaxable: 'Brokerage',
  reentryBucketHsa: 'HSA',
  reentryBucketInherited: 'Inherited IRAs',
  // "Balances" names what the button affirms (council `wf_22858e04-f7a`, hunter F7 at U11 walk 6: A and S would press
  // "Still about right" as if it confirmed the W row's "Yes, that’s about right"; it affirms the read-back alone).
  reentryAffirmCta: 'Balances still about right — show my answer',
  reentryUpdateCta: 'Something’s changed — update them',
  reentryContinueCta: 'Continue to your answer',
  // Their twins over a plan that owes a fact: the button opens the plan, where "Still needed" stands for the answer.
  // "Go to", never "open": the unlock card's own button, one screen earlier, is "Open my plan" (the review).
  reentryAffirmCtaPlan: 'Balances still about right — go to my plan',
  reentryContinueCtaPlan: 'Continue to your plan',
  // The calm per-clock drift lines (Q1 — the disclosure that rides WITH the recompute; each
  // names its own rulebook, none names a direction — the answer itself carries the verdict).
  stalenessAppDefault:
    'We’ve updated our default planning assumptions since your save — this reading uses the new ones.',
  stalenessTax: 'Tax rules have been updated since your save — this reading uses today’s.',
  // S4/S5.4 — the state-tax staleness clock's own line (the `controls.stateTaxMoved` predicate):
  // a priced household's state rules moved since its save. Its OWN line, never aliased onto
  // stalenessTax — the two clocks fire independently (an NC rate step must not read as a federal
  // change, and vice versa).
  stalenessStateTax: 'State tax rules have been updated since your save — this reading uses today’s.',
  // (stalenessSeniorBonus was REMOVED by the U13 ultramode review 2026-07-09: the crossing
  // changes nothing about a saved answer — see the supersession note in staleness.ts.)
  //
  // U17 §S4 — `stalenessHealthcare` (ONE line off the OR-collapse of all seven healthcare
  // clocks) is SPLIT into the two families, each behind its own exposure read. The collapsed
  // line told an all-65+ household "Health-coverage rules have been updated" on a moved
  // acaStatus stamp — they price ZERO ACA (the Medicare-only overlay branch ships no quote
  // pair), so the sentence was false for them: insight 101 inverted. Insight 086 binds the
  // rename — both renderers (`reentryChrome.ts`, and its assertion in `reentry.test.tsx`) are
  // re-pointed in this same commit.
  //
  // The ACA family (`aca-status`, `fpl-guideline`, and the ACA half of `coverage-year`): the
  // marketplace rulebook. Named ONLY where the run priced a marketplace year.
  stalenessAca:
    'Marketplace health-plan rules have been updated since your save — this reading uses today’s.',
  // The Medicare family (`part-b`, `part-b-trend`, `extras-typical`, `irmaa-freeze`, and the
  // Medicare half of `coverage-year`). These are COST FIGURES, not rules — the premium dollar,
  // the cost-growth table, the typical Part D/Medigap figure, the IRMAA surcharge ladder — so
  // the line says "cost figures", never "rules". No direction is claimed: the answer itself
  // carries the verdict.
  stalenessMedicare:
    'Medicare cost figures have been updated since your save — this reading uses today’s.',
  // The price path's edition (`part-b-trend`), where the run prices a spending line at its own rate (gap 4's leftover
  // (c)) or a loan (gap 4's U6): each is measured against the expected rise in prices, so a new edition moves it. Shipped
  // flagged.
  stalenessRatedSpending:
    'The expected rise in prices has been updated since your save. Spending lines that stay the same dollar amount or go up by their own percent, and loan payments, are measured against it, so this reading uses today’s.',
  // U17 §S4 — narrowed to the CONTRIBUTION clock alone. The fund-data (blend) clause moved out
  // to the nameless aggregate below: `BLEND_SNAPSHOT_AS_OF` is one MAX date over the whole
  // ticker table, so it fires for a household holding none of the re-dated funds, and naming
  // "the fund data we read your accounts against" to a household reading manual blends is the
  // same falsehood the healthcare split kills. (The Caddie card #2 fix that purged "fund
  // snapshots" stands — the jargon word never returns.) `stalenessBlendSpine`, the all-retired
  // sibling of that clause, is REMOVED with it: the blend clock no longer names itself on
  // either route, so a household with no date is now covered by the aggregate line.
  stalenessDate:
    'The retirement-account contribution limits behind your date have been updated since your save — this reading uses today’s.',
  // The pay check's U13 — the working-years clock (`WORKING_YEARS_VINTAGE`: payroll tax and the
  // Social Security earnings test). Named only where the run reads the table: a date-route plan
  // that answered W (the exposure read `workingYearCost`). It joins `rulesMoved`, like its
  // siblings; no direction is claimed. PILOT-DRAFTED, shipped flagged (KTD19).
  // Re-worded on b9-7's U10 Caddie card (`?vault=wyclock`, its first read): "the payroll tax and
  // Social Security figures … have been updated" sat beside the gate's one block NOT tagged "as
  // saved" — each person's Social Security monthly figure — and five of six seats read it as "the
  // tool refreshed our benefit", a reason to affirm without checking the statement (refuted, survived).
  // The line now names the two rules the table holds, in the methodology row's own words ("the earnings
  // limit that decides how much of an early benefit is held back") and the intake's name for the tax,
  // and says the household's own numbers are as saved.
  stalenessWorkingYears:
    'The rules for your working years have been updated since your save: the Social Security and Medicare tax on pay, and the earnings limit that decides how much of an early Social Security benefit is held back. This reading uses today’s rules, with your own numbers below as you saved them.',
  // The pay check's KTD21 — the household's own W answer no longer matches what it was given
  // against (the quote's inputs, or the state-tax reading). It is NOT a rules change, so it feeds
  // `anyStale` only, never the hero's "today's rules" echo; the engine keeps using the last figure
  // the household gave (R4), and for a "saved" left-over answer it carries no left over until W is
  // checked (build 2's R7). A static, digit-free line — now the FALLBACK only: since b9-7's U10
  // Caddie card the gate speaks W's one stale line (below), and this line renders only
  // if `composeReentry` is handed no sentence while the report calls W stale. PILOT-DRAFTED, shipped
  // flagged (KTD19).
  stalenessWorkingYearCost:
    'Your figure for what a year costs while you’re working no longer matches the spending or state you entered. Worth a look.',
  // The gate's KTD21 line (b9-7, `?vault=datecoststale`'s first read): the static line above quoted no
  // figure, hedged "spending or state" where the tool knew which, and its "Worth a look" had nothing on
  // the gate to look at — six seats. The caller (`IntakeApp`, which holds the hydrated draft) passes W's
  // one stale line (`workingYearCostStaleLine`): the W step's own stale note (`workingYearCostStaleNote` — both
  // figures, the cause, and its lean where the spending rose), then, for a "saved" left-over answer waiting on W,
  // build 2's dollars clause and, where the spending rose, what a check at the quote adds (R12; the U11 walk's
  // (ae)) — framed by this lead and, where the tab can save, this pointer to where it changes.
  stalenessPayCheckGateLead: 'Your answer still uses your last figure for what a year costs while you’re working.',
  // BOTH gate choices reach W (b9-7, three first looks asked which button fixes it): "Still about right"
  // lands on the answer, whose standing line opens the panel at the W row; "Something’s changed" routes
  // into the walk (`IntakeApp` `onUpdate`), whose W step will not complete on a stale answer. The door sentence
  // is a slot in the draft's act since U11 walk 5's (bj) (`slots.workingCostStaleGateDoorUpdate` / `…Confirm`).
  // The moved left-over line's own door sentence (build 2's R12), unchanged words under their own key since the W
  // line's door took the act's: its "it" and "below" are the register's *The moved left-over note gives no year…*.
  stalenessLeftOverGateDoor: 'Either choice below leads to where you can change it.',
  // The ROSY-side warning, said after a risen stale sentence (`workingYearLeftOver.workingYearCostStaleNote`)
  // when the household's spending now comes to MORE than the figure it said yes to, or kept (build 2's KTD10)
  // (b9-7, the U10 Caddie card's False-PASS hunt, refuted and survived). Its reason, re-derived for each
  // left-over answer (build 2's R15; `docs/plans/features/working-year-surplus-build-spec.md` U8; the U11 walk's
  // (ae)):
  //  · ABSENT, SPENT, NOT SURE — b9-7's reason holds: the run treats a figure above what pay leaves as a short
  //    year drawn from savings and credits no left over (R7), so W's level reaches the answer only through a
  //    short year, and a figure set too LOW can hide one and make the answer look better than it is
  //    (`taxOverlay.ts`, the working-year check).
  //  · "SAVED", WAITING ON W — NOT SAID (the U11 walk's (ae), council `wf_fc80029e-d93`). While W is stale nothing
  //    is credited (R7), while the checked run credits up to year 0's left over at the quote (R8). U11 measured
  //    the risen household's stale answer GLOOMIER than its checked twin (no date against 9 years out), so this
  //    sentence was a false alarm there, and across the predicate's extension the whole answer can run either
  //    way (survivor and later years cost more at a higher W while crediting nothing: insight 143). Its seat
  //    goes to `slots.workingCostStaleLeftOverYearsCheaper` (single years only), and "can look better" rides
  //    there only beside a short year at the quote (`slots.workingCostStaleShortLaterYear`,
  //    `slots.workingCostStaleShortUntilChecked`), where it is true by mechanism.
  //  · "SAVED", NOT ASKED (the picture already shows no left over at the held figure): the higher checked figure
  //    shows none either (W comes off year 0's cash dollar for dollar), nothing is carried at either figure, and
  //    the reason above holds as for an absent answer — so this sentence rides.
  // ONE-SIDED BY DESIGN: the card's first draft also said "can look worse" where spending fell, and on
  // `datecoststale` — where neither figure makes a year short, so the answer is identical (measured on runs
  // that carry no left-over figure: that seed stores no answer, and build 1 had none to carry) — two seats
  // read it as "the real answer is better than shown", the rosy over-read. A false alarm here errs gloomy;
  // that one did not. Spent and not sure carry no figure either, so their date input is absent's, exactly
  // (`intakeMap.buildDateInput`), and the measurement covers them. For a "saved" answer the two runs are not
  // identical wherever the checked W's picture shows a left over: that run carries the stored figure again
  // and credits up to it in each working year everyone is alive (R8). The mirror stays unsaid there too (R16,
  // and the council at (ae) vetoed "worse" on every surface): the dollars clause names the left over that is
  // not added, and, where the spending rose, the most a check at the quote adds.
  // Never said where the state answer moved ALONE: the figures alone cannot tell which way a state's tax on
  // pay runs. Where the spending rose past the figure as well, it rides (the U11 walk's (ac)): the sentence
  // speaks of the spending alone, which a state's tax can only add to in W, never take back below.
  // Saying which way it MOVES the answer, measured, is the register's *The gate's working-year
  // lines can't say whether a change touches this household…*. The sentence itself is a SLOT
  // (`slots.workingCostStaleLeansBetter`) — the final hunt: "costs more" named no figure to compare.
  // THE AGGREGATE (U17 §S4, bucket 3) — the ONE nameless sentence for every clock that fired
  // where no producer read can attribute it to THIS household. Its members after the F-pass
  // correction: the BLEND snapshot for a household that DOES read the ticker table (the stamp is
  // one MAX `asOf` across all rows, so even there it cannot say WHICH fund moved), plus the
  // unbuildable-draft residual. NOT the vintage markers: `coverage-year` and `irmaa-freeze` date
  // tables the run genuinely consumes, so they name their family — see staleness.ts's header.
  //
  // IT MUST BE TRUE OF EVERY MEMBER OF THAT SET, so it may say ONLY that a reference table the
  // app reads has a newer version than the save was figured under. It names no rulebook; it
  // never claims the household's answer moved; and it deliberately does NOT carry the
  // "this reading uses today's" clause the named lines carry — that clause invites the
  // inference this line exists to refuse. It stays OUT of the "rules changed" register
  // (`unattributed` feeds `anyStale` only), which is why the second sentence says plainly what
  // we cannot tell. Silencing this set instead would open a silent-stale hole — the opposite sin.
  // NUMBER-NEUTRAL ON PURPOSE (a reviewer's catch, 2026-07-25): after the exposure split pulled
  // `coverage-year`/`irmaa-freeze` out to their families and the inert-household gate silenced the
  // manual-blend case, the only production-reachable member of this bucket is the blend snapshot
  // ALONE. "Some of the reference tables … any of them" is a BREADTH claim, and it was false for
  // every household that could actually hear it — a plural about a singleton, which no copyGuard
  // arm can see. The wording below is true whether the bucket holds one member or several, so it
  // stays honest as the set changes rather than needing a re-count each time.
  stalenessReferenceTables:
    'Reference data this tool reads has been updated since your save. We can’t tell from here whether it touches your own numbers.',
  // THE ENGINE'S OWN METHOD (the engine-domain council, 2026-09-27, wf_bc99b1b1-f34 — `report.pricing`,
  // off `src/engine/pricingVersion.ts`'s ledger). A change to how the ENGINE CODE works a figure out,
  // with no reference table re-dated — so these lines never say "rules" (no law moved — insight 074
  // inverted), never "reference data" (nothing was re-dated), never "improved" / "refined" /
  // "corrected" (each reads as "your number got better"), and never a direction: a rosier and a
  // harsher move read the same, the recompute itself carries the verdict. They feed `anyStale` only —
  // never the hero's "today's rules" echo, never the record card's "rules have moved". PILOT-DRAFTED
  // WORDS (the council's yours-to-close tier), RULED by Briggsy's cold read 2026-09-28 — they stand.
  //
  // The named line composes the EXPOSED families' phrases (`slots.stalenessPricing`); Medicare's
  // phrase names the income levels where the surcharge starts, because the method change moved those
  // lines themselves (the conversion room a household may have planned against), not only a cost.
  stalenessPricingTax: 'your taxes',
  stalenessPricingStateTax: 'your state tax',
  stalenessPricingContributions: 'your retirement-account contribution limits',
  stalenessPricingAca: 'your Marketplace health-plan costs',
  // The `spending` family (ledger v11 — the 2026-10-08 survivor-medical lean): a budgetless couple's
  // entered out-of-pocket medical is now held whole in the years one of them is on their own.
  // PILOT-DRAFTED, KEPT as shipped by Briggsy 2026-10-12 (the council's yours-to-close — wf_7eb3303c-7f3,
  // "the staleness phrase" — closed);
  // it borrows the survivor-ratio label's own calm frame ("if one of you is on your own").
  stalenessPricingSpending: 'your spending if one of you is on your own',
  stalenessPricingMedicare: 'your Medicare costs, including the income levels where the Medicare surcharge starts',
  // The nameless twin — a method change the household may or may not have crossed (saved ON its ship
  // day), or crossed with exposure no producer read can decide. Code-true: it never claims reference
  // data moved (the aggregate's sentence would be false here) and never names a figure.
  stalenessPricingHedged:
    'We changed how this tool works out some figures around the time of your save. We can’t tell from here whether that touches your own numbers.',
  // The INPUT re-confirm (the ledger's `reconfirm-input` rows — the 2026-07-10 / -11 Medicare flips):
  // a vault saved before the plan priced these premiums itself may still carry them inside its typed
  // spending, a double count (conservative). Conditional, never a directive; it mirrors the intake's
  // own boundary sentence (`spendHelp`'s "Leave out the Medicare premiums the tool prices itself").
  stalenessReconfirmMedicareSpending:
    'If the spending you entered still includes the Medicare premiums the plan now prices itself — Part B, its income surcharge, or any Part D, Medigap or Medicare Advantage premium — they’re counted twice. Worth a look.',
  // Act-4 · U16 §S1 — the SOLVE channel's invalidation card (the `SolveAnswer` stale/re-solve arm,
  // machine label 'inputs-changed'). A draft edit changed a ranking-affecting input since the last
  // strategy read (source-bound to solverRunFingerprint), so that read no longer describes the current
  // household — the store demotes it, never rendering a stale rec as current and never auto-re-solving.
  // Re-solving is INVITED (R11), like the beat itself; this is a calm status card, not a nag.
  //
  // F-B (U16 chair fix, cold-read panel): the stale note becomes ONE coherent card — a calm HEADING,
  // a BODY carrying the honest truths, and the re-open CONTROL rendered INSIDE the card (recommendation.tsx;
  // its label pulled at the render). THREE truths the wording holds: (1) the ANSWER above is current —
  // only the strategy read went stale (the edit recomputes the headline; the solve channel does NOT
  // auto-re-solve); (2) TRUE whether the predecessor was a recommendation OR the HELD card — so NEVER
  // "since we found this" (nothing is "found" on a hold); (3) NO blame register ("your numbers have
  // changed" is neutral, never a fault). DISTINCT from the save-vintage staleness clocks above — those
  // name a rulebook that moved under a SAVED answer; this names the user's OWN in-session edits moving
  // out from under an unsaved strategy read. `recommend*` = verdict-scoped (superlative/free-numeral
  // gated), no figure to hedge — the recommendNoPretaxNote precedent.
  recommendStaleHeading: 'This strategy read is out of date',
  recommendStaleBody:
    'Some of your numbers have changed. Your plan’s answer already reflects them; this strategy read doesn’t yet.',

  // --- Act-4 · U17 §S5 — the save GESTURE (`recommendSave*`) + the saved-record CARD
  //     (`recommendRecord*`) ---
  // SCOPE: both families inherit VERDICT scope from `VERDICT_KEY_PREFIXES`' existing 'recommend'
  // entry (copyGuard.ts:64-66) — no gate-source edit — and correctly stay OUTSIDE control scope
  // (the record carries enums, never a figure). Every line here is DIGIT-FREE: the free-numeral
  // gate is /\d/, so "two passphrases" is spelled out and the mint year rides
  // `slots.recommendRecordSavedIn`.
  //
  // `recommendSaveSavedBadge` IS THE ONLY KEY IN EITHER FAMILY PERMITTED TO CLAIM A COMPLETED SAVE.
  // Every refusal below claims NOTHING about a save, and that is a CORRECTION, not a style call:
  // the gesture returns before `appModel.update` and before the write, so on BOTH routes nothing
  // reached the device. The obligation as originally filed — "we saved your plan, we could not save
  // the recommendation" — was drafted for a save-proceeds-then-drops-the-atom flow that
  // scenarioCodec.ts:1349-1353 instructs S5 to make UNREACHABLE. Shipping that sentence would have
  // been the cardinal sin pointed the other way: a save reported that never happened.
  // R1 AND R2, both named BEFORE the tap. The no-vault route escalates a "keep this" tap into vault
  // setup, and the write is whole-plan either way (`session.save()` commits the entire scenario) —
  // so the CONTROL says both, rather than letting a confirmation explain what already happened.
  // Two sentences by design; step 14 measures the fold, and content is never trimmed to fit layout.
  recommendSaveHintCeremony:
    'This keeps everything you’ve entered, along with this strategy read. It also sets up your vault on this device — you’ll pick two passphrases and download a backup copy.',
  // R2 alone — the vault already exists, but the write is still the whole plan, not a note.
  recommendSaveHintUpdate: 'This keeps everything you’ve entered, along with this strategy read.',
  recommendSavePending: 'Keeping your plan and this strategy read…',
  recommendSaveSavedBadge: 'Saved to this device — your plan and this strategy read',
  // THE REFUSALS. None carries a retry control: the mint is deterministic, so a retry re-fails
  // identically, and an affordance that cannot succeed is the lying-remedy shape
  // (SaveSlot.tsx:44-62). Each says what did NOT happen, in the reader's frame.
  recommendSaveRefusalRecordInvalidHeading: 'This strategy read couldn’t be kept',
  recommendSaveRefusalRecordInvalidBody:
    'We couldn’t build a record of it, so nothing reached this device — your plan here is exactly as you left it. The answer above is still current.',
  recommendSaveRefusalWriteHeading: 'Nothing reached this device',
  recommendSaveRefusalWriteBody:
    'The write didn’t go through, so your plan here is exactly as you left it. The answer above is still current.',
  // The recovery-unlocked state: the passphrase wrap is not current, so no write can land at all.
  // Names the state and the way out — never a dead control with no explanation.
  recommendSaveRefusalRecoveryLockedHeading: 'This device is open with your recovery passphrase',
  recommendSaveRefusalRecoveryLockedBody:
    'Nothing new can be written here until you pick a new everyday passphrase. Once you have, this strategy read can go with your plan.',

  // THE CARD (R3 — minimal by ruling): that a saved read exists, how old it is, whether it still
  // holds, and the way back. The remembered grade/verdict enums stay PERSISTED BUT UNQUOTED — a
  // card that quotes a remembered figure as if it were current is precisely what the preserved
  // council dissent aims at, and leaving them out means the card can grow later with no schema
  // change.
  recommendRecordHeading: 'Your saved strategy read',
  // ⚠️ THE HOLDS LINE — REWORDED 2026-08-03, and nothing defended it before that. It read
  // "It still matches your plan as it stands today." Cold-read Card 8 graded that HARD-FLAG.
  //
  // WHAT IT IS ALLOWED TO CLAIM: conjunct 1 ONLY — fingerprint identity. The household's
  // ranking-affecting inputs hash the same as when the record was minted (`intakeMap.ts` builds the
  // params, `solveAnchor.ts` the candidate roster, `solverRunFingerprint.ts` serializes both).
  // That is the sole COMPUTED guarantee behind this face, so it is the only thing the sentence says.
  //
  // WHAT IT MUST NOT CLAIM, AND WHY THE OBVIOUS REWRITE IS BANNED: "Nothing has moved since then
  // that would change it" — and every universal-negative of that shape — is broader than the three
  // conjuncts can support, i.e. ROSIER than the sentence it would be replacing. The fingerprint
  // EXCLUDES constant vintages BY DESIGN (`savedRecommendation.ts` header), and `blendMoved` is
  // DELIBERATELY absent from `rulesMoved` (`staleness.ts` — a nameless re-base may not demote a
  // record). So a rulebook can move, params stay byte-identical, and this card would assert
  // "nothing has moved" in the same session that the re-entry gate says we cannot tell whether it
  // touched their numbers. Never write the universal negative here.
  //
  // NOR DOES IT CLAIM ANYONE EXECUTED ANYTHING. `drawdownPolicy` IS inside the fingerprint, so a
  // household that ACTS on a sequencing recommendation trips 'inputs-changed' and gets the
  // SUPERSEDED card. This face is therefore reachable only for a household whose sequencing has NOT
  // moved: taking the advice demotes the memory, ignoring it earns the reassurance. "Matches your
  // plan" invited exactly the inference that reassurance was about their PLAN OF ACTION. "The
  // numbers you've entered" cannot be read that way — it names the data, which is what was checked.
  //
  // ⚠️ NEVER DEFEND THIS LINE WITH `noChange`. `select.ts` keys `noChange` on the CONVENTIONAL
  // baseline's provenance, never on the entered `drawdownPolicy` — citing it here would attach a
  // true-sounding proof that is about a different comparison entirely.
  //
  // WIDTH IS GATE-ARBITRATED, NEVER GUESSED (the sibling's own law at `recommendRecordSuperseded`
  // below): 50 chars, one line, verified under `pnpm verify:fit` on the `rec` plant.
  recommendRecordHolds: 'It still lines up with the numbers you’ve entered.',
  // THE SUPERSEDED LEAD — the negative mirror of `recommendRecordHolds`, and it exists because the
  // superseded arm's cause clauses MAY BE EMPTY (`SavedRecordStanding`, recommendationSaveView.ts:254-259:
  // the fail-closed output of the broken-contract split, where the store demoted the record without
  // reporting a cause). Without a lead the card would draw a heading over nothing — a blank exactly
  // where the disclosure belongs — so this line is what the non-colour marker stands on with zero
  // clauses beneath it.
  //
  // ⚠️ THE VERB IS ABOUT THE ADVICE, NEVER ABOUT THE DISPLAY — and it must never become a showing-verb
  // again. This line shipped for a while as "We can no longer show this as current", which reads as a
  // claim about OUR RENDERING: the household infers the display is stale and the strategy still
  // stands. On `?vault=recold` every cause clause sits BELOW the 791px fold, so that sentence was the
  // only thing in frame — a reader still executing the saved conversions was told, in effect, to carry
  // on. That is the cardinal calm-but-wrong sin wearing a calm face (cold-read-log.md card 7,
  // HARD-FLAG/BLOCKER). Naming the STATE was the right instinct; naming the state of the SCREEN was
  // not.
  //
  // WHY "may … fit" AND NOT THE TIDY MIRROR. "It no longer matches your plan" is FALSE on the
  // 'inputs-unavailable' cause, which says the opposite — that we cannot line it up at all. The hedge
  // is therefore load-bearing rather than soft: this sentence must be true across FIVE arms, not four
  // — the four named causes plus the fail-CLOSED broken-contract arm (recommendationSaveView.ts:322-325),
  // where the card renders this line ALONE over an empty list. "May no longer fit" is honest on all
  // five, including the one where the honest content is our own uncertainty, and it claims no
  // knowledge the trichotomy does not have. It speaks the household's frame ("the two of you"), never
  // the mechanism's.
  //
  // LENGTH IS A CONSTRAINT HERE, and the constraint is ONE LINE — never a character count. MEASURED at
  // his 1440×731 @ 2 window on the old answer page (`verify:fit`, both plants, 2026-11-20): this line's
  // bottom sat at 707px with 24px of frame left, and a second line cost ~28px, so ANY wrap put the card's
  // whole meaning below the fold. `vertical-fit.spec.ts` asserted that bottom against the frame on BOTH
  // plants (RED on a two-line variant: 801px, the Dell's 791 frame) until RC8 moved the card to Tax
  // Strategies; today `e2e/rc-screens.spec.ts`'s `?vault=rec` arm holds the whole record card inside his
  // 731px frame, and its `?vault=recold` arm reads the card's words, with no frame check.
  //
  // ⚠️ DO NOT RE-REJECT A CANDIDATE ON A GUESSED WIDTH. "It may no longer be the right read for the two
  // of you." (54 chars) was filed as being "one wrap from eating the fold slack"; measured, it wraps
  // not at all and lands on the SAME bottom (774px at the Dell's frame). It lost on tone, not on pixels:
  // the shipped line names the consequence to the household rather than to the reading, which is the
  // whole point of the fix. The gate is the arbiter of width; prose estimates of it have been wrong before.
  recommendRecordSuperseded: 'It may no longer fit the two of you.',
  // ONE clause per `SavedRecommendationSupersededCause`. Each names WHAT moved, in the reader's
  // frame, with no blame register — "your numbers have changed" is neutral, never a fault.
  recommendRecordSupersededInputs: 'Your numbers have changed since then.',
  recommendRecordSupersededUnavailable:
    'There isn’t enough in your plan right now to line it up against.',
  recommendRecordSupersededSolver: 'The way strategies are worked out has changed since then.',
  recommendRecordSupersededRules: 'The tax and health-cost rules have moved since then.',
  recommendRecordReopenCta: 'Work out the current strategy',
  // The cost, worded the way `recommendPendingLabel` does (true and untrue in the same places — see it): a
  // real duration in plain words, never a spinner, a percentage, or a fabricated progress clock.
  recommendRecordReopenCost: 'This can take a few minutes.',
  // The standing hero note (renders WITH the first verdict when any clock fired — never
  // after it; the answer is already recomputed under today's rules, this line says so).
  // DELIBERATELY ONE LINE at the reading measure: the full per-clock disclosure lives at
  // the re-entry gate the user just read; a two-line echo here pushed the PROTECTED R13
  // disclaimer below the one-frame fold at 1536×791 (measured live, 2026-07-09).
  // REWORDED 2026-07-10 (the Caddie False-PASS Hunter, chair-verified against fold.json):
  // the old tail ("this answer uses today's") was the reassuring HALF alone — in-frame it
  // read as whole-answer currency while the balances-are-your-save-vintage truth sat below
  // the fold (date route) or nowhere (spine route). One line cannot carry all three claims,
  // so the echo keeps the two STANDING epistemic facts — rules currency + input vintage —
  // and the "what changed" alarm stays at the gate (just affirmed through, per-clock).
  stalenessHeroNote: 'Figured under today’s rules, from the numbers you saved.',
  // The what-if rules line (filed 2026-12-07 by the step card's Caddie pre-walk, Tier 0): once "If the bigger discount
  // returns" is applied through Action items, every figure on a figured page is the plan's run under rules that are not
  // law (Health Care's lifetime premiums read ~$345,000 against ~$380,000 under current law on `healthnc`), and before
  // this line only Health Care's marketplace note, below the fold, said so. It rides the StaleBanner on every figured
  // page, after the staleness note it qualifies ("today’s rules" there means every rule but this one). Its Caddie
  // pre-walk (b9-cloud-29, `wf_f8ee18e6-5c3`) kept the place and moved the words: the line now says which way the figures
  // lean (2 of 2 refuters on two seats: "not current law" alone left the reader to derive "rosier"), and names "your plan"
  // rather than "a what-if", which Probability's "New what-if" side took for itself. Its fresh spouse seat moved them
  // again: "health cover can cost more than shown" named no figure on Probability or Snapshot (they show odds, not
  // premiums), so the direction now covers every figure the page shows; and "discount returns" read as investment
  // returns. "Can": a household too high-income for either discount reads the same under both rules.
  staleRulesWhatIf: 'Your plan assumes the bigger marketplace discount comes back, which isn’t current law. Under current law, these figures can read worse.',
  /** Its door names what its landing shows. Until b9-cloud-30 it named its place ("Open the discount rules in the action
   *  items"), because "Try current law" promised current law's answer and the landing (the tray at the subsidy row,
   *  nothing run) showed the plan's own 9 of 10 beside it (the spouse seat, high). The door now runs current law and lands
   *  on the comparison, Probability's two sides, so it names the comparison. */
  staleRulesWhatIfDoor: 'Compare your plan with current law',
  /** Its door over a what-if not yet kept, asked on the page the door was pressed on: current law opens as a new what-if on
   *  Analysis's left side, replacing the working one (the left picker's ask, `probabilityOpenDropsAsk`, in the door's
   *  terms; "kept" meant nothing to the spouse seat, so the words say where the what-if is). */
  staleRulesWhatIfDoorAsk: 'Comparing with current law replaces the what-if you were trying on Analysis, which isn’t kept. Your plan stays as it is.',
  staleRulesWhatIfDoorGo: 'Compare with current law',
  // The pay check's KTD21 standing line on the result: the household's W no longer matches what it
  // was given against, and the engine keeps using the last figure it gave (R4) — so the date says so,
  // calmly, in the `.fod-note` register. Never role=alert. The door opens the assumptions panel at
  // the W row; a read-only tab gets the sentences alone (no dead-end door). This lead is digit-free;
  // the sentence after it is the W step's own stale note (`workingYearCostStaleNote` — both figures
  // and the cause that really moved, one home for every surface; the b9-3 walk read "your last
  // figure … the spending or state you entered" as a figure it could not see and a state never set),
  // and, for a "saved" left-over answer waiting on W, build 2's dollars clause after it: the Result reads
  // `workingYearCostStaleLine`, which appends it (R12; nothing left over is carried while W is stale, R7),
  // and, where the spending rose, what a check at the quote adds (the U11 walk's (ae)).
  // "This answer", never "this date": the line also stands beside the no-date reading, where there is
  // no date to speak of. PILOT-DRAFTED, shipped flagged (KTD19).
  stalenessPayCheckNote: 'This answer still uses your last figure for what a year costs while you’re working.',
  // The door names the act that counts (U11 walk 3, b9-4, (au)): the W row's question takes "Yes, that's about
  // right" or "No — I'll enter a different figure", and "Look at that figure" let a look-and-close read as done.
  // Which act is the draft's (`WORKING_COST_ACT_COPY`, council `wf_7fa86902-35c`): "Confirm or change" only where
  // the W row offers the Keep door; where the held figure sits below today's spending it offers none (ruling 34),
  // and "confirm … your $84,000 figure" sent two walk-4 readers hunting a door that is not there ((ba)), so
  // there the door says "Update", named for the figure it opens.
  stalenessPayCheckCta: 'Confirm or change your figure',
  stalenessPayCheckCtaUpdate: 'Update your figure for a working year',
  // Build 2's moved left over (R12): the household's "All of it" was given against a year-0 figure that has since
  // changed. The lead here; both figures in `slots.stalenessLeftOverMoved`; the door opens the left-over seat.
  // The gate reads the same lead and sentence, plus the W line's door sentence where the tab can save.
  stalenessLeftOverNote: 'The money left over in your first working year has changed since you answered.',
  stalenessLeftOverCta: 'Look at that answer',
  // Act-4 · U16 §S2 — the ENTRY surfaces (the recommend-second's invited affordance, the GoalPicker,
  // the pending tell). All calm, plain-language, hedge-free-where-a-hedge-would-mush (a door label and
  // a status line carry no figure to hedge — the require-hedge scope must stay on the GRADE/figure keys
  // S3 adds, never a bare `recommend` sweep that would demand a modal on THESE two). No count-up, no ETA.
  //
  // Act-4 · U16 §S1/§Q5 (F3, REWORDED by the steer-seed increment 2026-07-23) — the pre-dispatch
  // `blocked{no-pretax}` calm steer. THE OLD LINE WAS FALSE ON EVERY REACHABLE HOUSEHOLD (insight
  // 100's class): it claimed "your savings are entered as one lump sum", but the intake's account
  // kinds are MANDATORY — a lump-sum entry cannot exist. The TRUE precondition both reachable arms
  // share (a split household with no pre-tax dollars; the degenerate no-accounts household) is that
  // there are no pre-tax (IRA/401k) dollars for a withdrawal-order/conversion strategy to work
  // with — so the note names THAT, in the household's own frame. A DECLARATIVE steer in the calm
  // stale-note voice — no imperative, no figure to hedge; rides `recommend*` = verdict-scoped
  // (superlative/free-numeral gated) but NOT control-swept (no forced modal on a terse steer),
  // exactly like recommendUnavailable.
  // ("401(k)" is deliberately absent — the verdict scope's free-numeral gate; "a pre-tax workplace
  // plan" is the numeral-free equivalent, and the re-entry read-back teaches the full roster.)
  // REWORDED same-day (review wf_6f89fe6f-35a P1, refuters 2-0): the first draft claimed "this plan
  // has none entered" — FALSE on the small-IRA arm (candidates.ts:718 rejects every rail-anchored
  // conversion amount above the post-RMD headroom, so a household with a $25k IRA below every rail
  // ALSO lands no-pretax). "needs more … than this plan has entered" is true on BOTH sub-arms (zero
  // entered, and entered-but-under-every-rail — extension-monotone, insight 101), and the steer's
  // promise ("with more…") is the one the self-heal genuinely fulfills.
  // TIGHTENED by the A/B walk's chair (wf_91a3fa9a-b2e): the three-line draft pushed the protected
  // R13 disclaimer 38px past the 1536×791 fold on the steer-note frame (the Sonnet copy-law seat's
  // survivor, confirmed against fold.json) — the shorter TRUE sentence is the layout fix (insight
  // 097's law), and naming "a withdrawal strategy" outright also cures the panel's unglossed-"order"
  // stumble (two spouse lenses).
  recommendNoPretaxNote:
    'A withdrawal strategy needs more pre-tax savings — a traditional IRA or a pre-tax workplace plan — than this plan has entered. With more in the picture, we can work one out.',
  // The same refusal beside an inherited IRA (R24, KTD22): it sits outside the withdrawal order and can't be converted, so
  // "with more in the picture" would send the household to enter what is already there. "More … than this plan has
  // entered", as its sibling: the gap also fires on own pre-tax savings too small for any conversion (`solveDispatch.ts`).
  recommendNoPretaxInheritedNote:
    'A withdrawal strategy needs more pre-tax savings of your own — a traditional IRA or a pre-tax workplace plan — than this plan has entered. An inherited IRA can’t be converted and comes out on its own schedule, so it doesn’t count toward that.',
  // The `blocked{spine-unready}` sibling (the steer-seed increment): the strategy read FOLLOWS the
  // main answer, and on a facts-broken re-dispatch (a committed rec goes stale, a fact is cleared,
  // the stale card's re-open control survives) the old note blamed the ACCOUNTS — a false diagnosis.
  // This arm names the true dependency without re-diagnosing the missing fact (the answer's own
  // incomplete strip above already names it). Same calm declarative register.
  recommendSpineUnreadyNote:
    'This strategy builds on your plan’s answer. Once that answer is complete again, this can run.',
  // Act-4 · U16 §S4 — the goal RE-PICK door (the committed beat's "aim at something else"): the
  // un-saved hypothetical is freely re-aimable, and a re-pick VISIBLY re-solves (both futures
  // update). A calm door label, NOT an imperative advice verb ("aim" is not a directive verb, so it
  // never trips copyGuard) — `recommend*` = verdict-scoped, so no forced hedge mushes it.
  recommendRepickCta: 'Aim at a different goal',
  // The solve's pending tell — the shipped thinking-breathe family's plain-language label (burned/045
  // clear-after-announce owns the a11y side). Its duration phrase exists so the reader never wonders if it
  // stalled, so it must be TRUE. It was not (8.9–26.0 min on the 2026-10-01 production build); since the
  // worker pool it is, at his laptop: `retired` 36.5 s, `nc` 39.8 s, `healthnc` 150.9 s invite → lockup
  // on the 2026-10-03 production build (12 eval workers, SOLVER_CODE_VERSION 9's rosters) — `healthnc` in
  // the ~2× slow laptop state (~5 min) is the phrase's edge, so the next roster growth re-times it first. Still UNTRUE where the pool cannot run (≤ 3 logical cores ⇒ the single worker, `healthnc`
  // ~9 min at v8; unmeasured at v9) and UNMEASURED on his phone (register *The recommendation's pending line…*). Ends with the ellipsis glyph; NO
  // spinner / % / count / ETA / countdown (a real duration in plain words reassures; a fabricated
  // progress clock would lie).
  recommendPendingLabel: 'Working out your strategy — this can take a few minutes…',
  // The GoalPicker (the Tier-2 goal that precedes the solve — RECOMMENDATION_GOALS, model.ts). A real
  // labelled-radio dialog; three-goals-each-a-gloss per the spec, live vocabulary = {leave-more,
  // pay-less-tax} today (live-bigger-now is deferred). Unset sentinel — no goal is pre-selected.
  goalPickerTitle: 'What should your plan aim for?',
  goalPickerIntro: 'With the basics covered, pick the one thing your plan should lean toward.',
  // Card 14(a) — the blocked confirm's REASON, rendered at rest above the actions row AND announced on
  // a blocked press through the same key, so the seen word and the spoken word cannot drift. It states
  // the DIALOG'S precondition ("no radio is selected"), never the household's situation — which is why
  // it is the one sentence that may render on the cohort whose LEAD is omitted. Shape borrowed from its
  // Card 9 sibling `budgetApplyEmpty` (state → the way forward), at half the length so it stays one line
  // on a 390 px phone. `goalPicker*` is neither verdict- nor control-scoped (copyGuard's isVerdictKey /
  // isControlKey), so it rides the three universal gates only; 'pick' is on FIELD_OP_ALLOWLIST and absent
  // from DIRECTIVE_VERBS, so the clause-initial imperative after the em dash is legal.
  goalPickerConfirmBlocked: 'No goal is picked yet — pick one above.',
  // The goal options — a plain label + a one-line noun-phrase gloss each (no imperative verb, no jargon).
  // `leave-more` = the after-tax-to-heirs bequest (first-order §1014/IRD at the disclosed heir bracket —
  // never the gross figure); the gloss names the after-tax frame honestly.
  goalLeaveMoreLabel: 'Leave more behind',
  goalLeaveMoreGloss: 'More left for your heirs, after taxes.',
  // `pay-less-tax` = minimize lifetime ALL-IN cost: income tax + the ACA premium after the credit +
  // Medicare (base Part B + IRMAA + the extras) — RULED 2026-10-05 by Briggsy, "All-in cost" (register
  // Tier 0, "Pay-less-tax ranks on income tax alone…"). The label and the id stay (his call); the gloss
  // is HIS words, ONE line on BOTH arms of the built pricing state — "the premiums this tool counts" is
  // true on a healthcare-priced run AND on an unpriced one (where no premium is counted), so it needs no
  // gate where the hero does (`recDeltaPayLessTax` / `recDeltaPayLessTaxUnpriced`).
  goalPayLessTaxLabel: 'Pay less tax',
  goalPayLessTaxGloss: 'Less paid over your lifetime in tax, and in the health-insurance premiums this tool counts.',

  // --- Act-4 · U16 §S3 — the COMMITTED beat (the honesty arc). PREFIX LAW (copyGuard):
  //   · GRADE WORDS + nameplate + the calm-unavailable + the withheld HEADINGS ride the `recommend*`
  //     prefix = isVerdictKey (superlative/free-numeral gated) but NOT control-swept — terse verdicts
  //     wear no forced modal (the "On track" precedent), so a grade word never mushes into a hedge.
  //   · PLAN-MOVING CLAIMS ride the new control prefixes (recDelta / recSkew / recGradeNote /
  //     recCompose / recHold / recRunnerUp) = require-hedge-swept: a figure/direction/confidence claim
  //     that moves a plan must WEAR its modal. The enum ids 'just-do-it'/'coin-flip' stay INTERNAL —
  //     never authored here (the render maps them to these humane words). All FIRST-DRAFT wording — the
  //     exact reframe TONE is the N=1 cold-read's call (spec ⚑ #2). ---

  // The grade WORDS (the calibrated-confidence lockup headline; hedged-confident, never an absolute).
  // just-do-it → a confident lean; coin-flip → a close call. Terse verdicts (recommend* = verdict-scoped).
  recommendGradeConfident: 'A confident lean',
  recommendGradeCoinFlip: 'A close call',
  // The no-action baseline nameplate (Q7) — a STATIC label, NO number, the A↔B residual never rendered.
  //
  // ⚠️ THIS SENTENCE WAS FALSE UNTIL 2026-08-03, AND THE FIX WAS IN THE ENGINE, NOT HERE. `solve.ts`
  // built the displayed baseline from `search.conventionalBaseline` — the FIXED
  // `taxable-first`/conversion-0 candidate, never the household's entered order — so for anyone whose
  // order was not `taxable-first` (including the DEFAULT `proportional` draft) the dollar hero was
  // measured against a plan they never chose, under a label saying it was theirs. It now builds from
  // `search.userBaseline` (unconditionally injected by `enumerateSolveCandidates`).
  //
  // ⚠️ AND IT TOOK TWO FIXES, BECAUSE THE PLAN HAS TWO CONTROLS. The first pass re-anchored the
  // WITHDRAWAL ORDER and left the other coupled control behind: `enumerateCandidates` had no field in
  // which a conversion could be expressed, so the baseline was minted `conversion: null` and
  // `applyCandidate` stripped the base's schedule — for a household running the shipped Roth lever,
  // "your plan today" was their order with their conversion DELETED, a different "today" from the one
  // the spine band directly above it draws. Closed the same day: the household's own
  // `draft.rothConversion` is threaded through `solveDispatch` → `enumerateSolveCandidates` →
  // the baseline arm, and `solveAnchor.test.ts` pins the identity as a REDUCE-TO-SPINE assertion
  // (`applyCandidate(base, userBaseline)` deep-equals the household's own params).
  //
  // FIVE STRINGS RIDE THAT ONE SEAM: this nameplate, `recVizWithoutLabel` ("Your plan today"), and
  // ALL THREE hero slots (`recDeltaLeaveMore` / `recDeltaPayLessTax` / `recDeltaPayLessTaxUnpriced`,
  // "than today's plan"). They are worded as claims about the READER'S OWN plan and are only true while the displayed baseline is the user
  // baseline AND that baseline carries BOTH of the household's controls. ⛔ IF YOU EVER RE-ANCHOR
  // `solve.ts`'s displayed baseline back to the conventional arm — OR DROP EITHER CONTROL FROM THE
  // INJECTED BASELINE — ALL FIVE BECOME LIES IN THE SAME COMMIT: rename them in that commit or do not
  // make the change. `solve.test.ts` pins the display seam and `solveAnchor.test.ts` pins the
  // baseline's contents, so neither half can drift silently.
  recommendBaselineNameplate: 'Compared with your plan today',

  // The winning-plan card's three labels (`recommendAction*`) retired with `RecommendationSurface.tsx` at Act 6's RC8: the
  // Winner card names the winner's levers as chips and states the crowned plan in one sentence (`strategiesView.ts`).
  // The calm couldn't-work-it-out state (a solve refusal / mint-failure / demotion-withhold — each a
  // structured bin, surfaced as ONE honest retry line, never a raw reason code or a blank).
  recommendUnavailable:
    'We couldn’t work out a recommendation just now — adjust a number, or re-open this, to try again.',
  // The withheld-render HEADINGS (calm-competent, never an alarm / red badge). The whole-solve hold
  // (a household waiting on a certification) and the conversion-only hold (the sequencing rec ships).
  recommendHeldHeading: 'Holding this recommendation for now',
  recommendWithheldConversionsHeading: 'Roth conversions — held for now',

  // The DELTA-as-hero comparative is a SLOT (recDelta*, below). These are the non-figure claim lines.

  // The compose state (surplus + no-change): NO-dollar reassurance, the word "already" carrying the
  // relief, the inherited confidence carrying the honesty. Never a fabricated dollar hero, never "safe
  // either way" (DEAD COPY). recCompose* ⇒ require-hedge-swept ("likely" carries it).
  // ⚠️ GATED ON THREE DISJUNCTS (`recommendationView.ts` `noDollar`): `noChange` OR a seed-B display inversion
  // OR a delta that formats to $0. `noChange` CHANGED MEANING 2026-08-03: it once meant "the winner is the
  // CONVENTIONAL default" (so a household told to switch off its order read "already"); now "the crowned plan IS
  // yours" (by PLAN, `select.ts`'s `isNoChange`). On the other two the crown is NOT their plan: "already" rides the
  // two being display-indistinguishable on the goal's dollars. The grade's `subTenthCollapse` was a fourth until
  // milestone 2's review, round 3 (a P0): it compares winner and runner-up, never the household's plan, so `order`
  // read "already" while switching saved ~$45,000.
  recComposeAlready:
    'You’re already on one of the strongest paths we tested — nothing else we tried looks likely to pull clearly ahead.',

  // The ShapeDisclosure note (composeShapeDisclosure → HUMANE): the grade's LEVEL rides methodology
  // substrate that isn't final, so treat the exact edge as a lean, not a lock. recGradeNote* ⇒ swept
  // ("could" carries it). ⚠️ LIVE ON ESSENTIALLY EVERY REAL RUN (corrected 2026-08-20 — this line
  // said "dormant" while the note rendered): `methodology.productionMarket` and
  // `methodology.survivorSpendingRatio` are both directional methodology-substrate, and the pinning
  // walk consumes them whenever the run carries the default bytes — i.e. any household that has not
  // overridden those assumptions. Witnessed rendering on the ?seed=buckets leave-more commit.
  recGradeNoteShape:
    'A couple of the figures behind this are still being finalized, so the exact gap could shift — it’s a lean here, not a lock.',
  // The coin-flip HINGE — names WHAT IT HINGES ON from the payload's named driver (never a fabricated
  // cause). The ACA-regime probe, the sampling-noise sentinel, and a fail-closed generic for any future
  // probe name. recGradeNote* ⇒ swept ("can" carries each). The generic has a SECOND role since council
  // wf_be96737b-9a7 (2026-12-03): the conversion demotion's fallback (`recommendationView` `hingeNote`) where the payload
  // names no plan that converts nothing (a payload from before the field), or where the plan it read ranks below the
  // household's plan today — a plan today that itself converts, ranked above that plan, while the recommendation is a
  // switch. There its "which one comes out ahead" speaks of the two shown loosely; naming the plan read would point at a
  // plan placed below the household's own (the council's ruling).
  recGradeNoteHingeAca:
    'Which one comes out ahead can hinge on whether the enhanced ACA discount returns — and we can’t call that yet.',
  recGradeNoteHingeSampling:
    'These two run so close that which one edges ahead can come down to chance across the futures we tested.',
  recGradeNoteHingeGeneric:
    'Which one comes out ahead can hinge on an assumption we can’t pin down yet, so it’s a lean here, not a lock.',
  // The conversion demotion's hinge (solver 18, council wf_61a00a4d-cc4): the close call is against a plan that converts
  // nothing while the two shown sit clear of the noise, so it OUTRANKS the named-driver lines above (`recommendationView`
  // `hingeNote`: `demotionFired` and every member beyond its band). Since council wf_be96737b-9a7 (2026-12-03) it NAMES the
  // plan the demotion read (`payload.noConversionComparator`) and the CAUSE (the projections can flatter converting: the
  // demotion guards that shape residual, `gradeCalibration.ts`'s header), never an odds tie or a direction, never a figure
  // (a converting-vs-not dollar gap is ungraded and leans toward conversion), never the twin ranked against the plan
  // today. The old line named no plan, and on `health` "a plan that converts nothing" read as "this order minus its
  // conversion", a plan that measures worse than the plan today. Three whole lines here (the plan today, the winner's own
  // order with no conversion, the runner-up in that order) and four slots for a plan in another order (`slots`, the
  // `recGradeNoteHingeNoConversion*Order*` family, whose two parameters are `WINNER_STRATEGY_KEY` labels: the plan read's
  // order and the recommended one's).
  // recGradeNote* ⇒ swept ("can" / "could" carry each). ⚑ Every branch's words are Briggsy's to close.
  recGradeNoteHingeNoConversionPlanToday:
    'Our projections can overstate what converting gains, and that could explain the gap to your plan today, which converts nothing, so whether to convert at all could go either way.',
  recGradeNoteHingeNoConversionTwin:
    'Our projections can overstate what converting gains, and that could explain the gap to this same order with no conversion, so whether to convert at all could go either way.',
  recGradeNoteHingeNoConversionRunnerUp:
    'Our projections can overstate what converting gains, and that could explain the gap to the runner-up below, this same order with no conversion, so whether to convert at all could go either way.',
  // The calm caveat when the confidence GRADE couldn't be computed (a one-arm set, or the paths were
  // too few) — the delta still shows, but the "how close is this call" read is withheld honestly.
  recGradeNoteUngraded:
    'We couldn’t grade how close this call is here, so the exact edge could be rough — lean on the numbers, not a confidence read.',

  // The runner-up, one tap down as TEXT (R23 — retained + reachable; stripping it fails the suite).
  // recRunnerUp* ⇒ swept ("often" carries it).
  // The ranking's own rule, true on every crown (`select.ts`): odds first, then the goal's figure (milestone 2's review,
  // round 3: "came out ahead" alone read as the figure, though a crown can be won on odds alone with the runner-up's
  // figure ahead on both sets of futures; and "ran close" was unsupported where the runner-up trails by a wide margin).
  // The RULE only, never a survival win or tie for the crown (`SURVIVAL_CLAIMS`, council `wf_6e72eca9-c20`).
  recRunnerUpWhy:
    'The strategies are ranked on a separate set of futures, the odds the money lasts first and this goal’s figure only after that, so a hair’s difference in those odds, or the figure as it reads there, can be what puts this one ahead of the runner-up.',

  // The WITHHELD reasons — one humane string per WithheldReason arm (Q5: the TRUE reason, the DIRECTION
  // honestly, framed as REFUSING TO GUESS; an unclassified reason fails CLOSED with the generic). The
  // state-cert arm is a SLOT (recHoldStateCert, below — it names the state). recHold* ⇒ swept.
  recHoldTrend:
    'We’re holding off on ranking Roth conversions here — the numbers hinge on how Medicare’s costs climb over the years, and we won’t lean on an estimate we can’t yet stand behind. Converting could help or hurt, so we’d rather wait than guess.',
  recHoldAcaUnverified:
    'Our health-insurance figures are past their re-check date, so we’re holding the recommendation until we re-verify the marketplace rules — a stale read there could tip which strategy comes out ahead.',
  recHoldPrimaryDirectional:
    'A figure this recommendation leans on hasn’t been finalized yet, so we’re holding off rather than rank on a number that could still move.',
  recHoldEpsilon:
    'One of the tool’s own calibration numbers isn’t set, so we’re holding the recommendation rather than risk a ranking that could be off.',
  recHoldGeneric:
    'We’re holding this recommendation back for now — leaning on a number we can’t yet stand behind could mislead, and we’d rather wait than guess.',
  // The DEMOTION-AXIS hold (the Tier-0 crash fix, 2026-08-03). Before this key existed, a well-funded
  // household whose winning strategy converts hit `gradeCalibration`'s plain throw, which `solve.ts`
  // rethrows — landing them on the GENERIC compute-error card, indistinguishable from "the worker
  // died". Both goals now route to a structured withhold, and this is its humane face.
  // ⚠️ It is NOT about the two strategies being CLOSE. The guard fires on the shape alone (a
  // converting winner over a non-converting runner-up on a dollar axis) BEFORE any margin is read —
  // the honest claim is that we cannot tell how close the call is, never that it IS close. Wording
  // that says "these two are neck and neck" would be a fabricated finding.
  // Names the direction honestly (it may well be the right move) — a hold is not a warning against it.
  recHoldDemotionAxis:
    'We’re holding this recommendation back — the strategy that came out ahead uses a Roth conversion, and on this goal we can’t yet tell how close that call really is. It could well be the better path; we’d rather wait than hand you a confidence we haven’t earned.',
  // The COUPLING caveat (Q5, from the red team's Attack 4): withdrawal order and conversions rank
  // JOINTLY, so a sequencing-only winner is a coupled sub-solution — the read for now, not the last word.
  recHoldCoupling:
    'Withdrawal order and conversions are weighed together, so this could still shift once those rates are certified — it’s the read for now, not the last word.',

  // --- Act-4 · U16 §S3b — the disclosures adjacent to the delta (R7 nets) + the viz arm labels + the
  //     grade-signal standalone aria name. recDisc* ⇒ require-hedge-swept (each wears its modal — a
  //     methodology caveat that qualifies a plan-moving figure); the viz arm labels are plain nouns
  //     (not plan-moving), and the viz aria SLOT below wears the hedge. ---
  // The SS claim-age held-fixed note (a disclosure seat — NOT optimized in the comparison). "assume" hedges.
  recDiscSsClaimFixed:
    'We assume you each claim Social Security at the ages you entered, and hold those steady while we compare.',
  // The NIIT scope note (`recDiscNiit`, HIS words 2026-10-05: "A federal surtax on higher investment income isn't
  // counted here, and it could apply.") left with the surtax build's U5: U3 charges the surtax in every federal figure the
  // comparison ranks on, so the sentence became false. Settings → Tax Assumptions' row says how it is counted.
  // The held-pace note (the Act 5 plan's U13, KTD21): only on a plan with an inherited IRA; the solver keeps its pace.
  recDiscInheritedPace:
    'We assume each inherited IRA keeps the withdrawal pace set for it, and hold that steady while we compare.',
  // The state-tax scope note — priced only for the roster states; elsewhere the state piece is left
  // out. HIS words (2026-10-05): "compares federal tax only" became false on pay-less-tax once premiums
  // are in the comparison, and renders on BOTH goals. Drops for a priced state (stateTaxDisclosure.ts).
  recDiscStateTax:
    'Where we can’t yet price a state’s income tax, it’s left out of this comparison — the state piece could move it either way.',
  // The pay-less-tax ALL-IN scope note (HIS words 2026-10-05; its tail refined 2026-10-06 on the pre-land Caddie read, from "differences in plan cost-sharing" to the plain "changes to your copays and deductibles") — rendered ONLY on a pay-less-tax run
  // whose BUILT overlay priced healthcare (`healthcarePriced`, recommendationView.ts). It names the
  // residual the hero cannot: "premiums" must never read as out-of-pocket costs, and plan cost-sharing
  // (deductibles, copays) is not in the objective. "could" hedges.
  recDiscAllInScope:
    'This counts your income tax plus the health-insurance premiums a strategy can move; changes to your copays and deductibles aren’t counted and could move this.',
  // The ACA SLCSP/CSR caveat, by reference — shown only when the delta LEANS ON ACA. "could" hedges.
  recDiscAcaSlcsp:
    'This leans on your marketplace benchmark and cost-sharing figures; if those shift, the edge here could move.',
  // The two sides' names, on the Summary bars' legend and the Comparison charts (RC8). Plain nouns.
  recVizWithLabel: 'The recommended strategy',
  // Names the household's OWN plan — true only while `solve.ts` displays `search.userBaseline`.
  // See the coupling warning on `recommendBaselineNameplate`; all five strings move together.
  recVizWithoutLabel: 'Your plan today',
  // The runner-up's one-tap-down toggle label (R23: retained + reachable). NOT control-scoped (a
  // disclosure TOGGLE, never a plan-moving claim — the claim itself is `recRunnerUpWhy`, hedged).
  recSeeRunnerUp: 'How the runner-up compared',
  // --- The workbench room (Act 5, U6): the door on the answer's quiet row, the room's own chrome, its load
  // failure and its leave-with-an-open-entry ask. The pilot's drafts, shipped flagged for Briggsy's cold read. ---
  workbenchDoorCta: 'See your plan’s pages',
  workbenchBack: 'Back to your answer',
  workbenchLoadFailed: 'These pages didn’t load. Your plan and your answers are untouched.',
  // After a retry has failed too: some browsers keep a failed load for the whole visit, so only a reload fetches it again.
  workbenchLoadFailedAgain:
    'It still didn’t load. Reloading the page fetches it fresh; if you have changes you haven’t saved, the browser asks first.',
  // Since U8 the open entry can be a group of facts mid-edit, whose finished changes are already in the plan: the
  // words say what a Back keeps and what it drops, true for both.
  workbenchLeaveAsk:
    'You have something open here. Going back closes it: changes you finished stay in your plan, and an entry not yet added is dropped.',
  workbenchLeaveGo: 'Go back',
  workbenchLeaveStay: 'Stay here',
  // --- Act 6 · RC2, the shell (plan docs/plans/6-rightcapital-ui-plan.md, section 3.1): the top bar, the pages, the
  // phone's menu and the lock menu (the one save machine's states, `src/ui/shell/lockMenu.ts`). ---
  // `shellMark` lives in `entryCopy.ts` since Act 6 · RC19: the unlock card and the cold start (entry chunk) draw the mark.
  shellHomeLabel: 'The Back Nine: back to Snapshot',
  shellModulesLabel: 'Sections',
  shellPagesLabel: 'Pages in this section',
  shellModuleRetirement: 'Retirement',
  shellModuleProfile: 'Profile',
  shellPageAnalysis: 'Analysis',
  shellPageCashFlows: 'Cash Flows',
  shellMenuOpen: 'Menu',
  shellMenuTitle: 'Go to a page',
  shellMenuClose: 'Close',
  // A Back press (or the wordmark) that would leave these pages while a what-if holds a change: a what-if is never
  // part of the plan, so leaving drops it and changes nothing saved.
  shellLeaveWhatIf: 'Your what-if isn’t kept anywhere. Leaving these pages drops it; your plan stays as it is.',
  lockMenuLabel: 'Your saved plan',
  // Read before the lock's word by a screen reader ("Your saved plan: Saved"); never seen.
  lockMenuLead: 'Your saved plan:',
  lockWordNotSaved: 'Not saved',
  lockWordSaved: 'Saved',
  lockWordUnsaved: 'Unsaved changes',
  lockWordSaving: 'Saving…',
  lockWordViewOnly: 'View only',
  lockNoneNote: 'Some answers are missing, so this plan can’t be saved yet.',
  // --- Act 6 · RC3, Dashboard → Snapshot (plan docs/plans/6-rightcapital-ui-plan.md, RC3): the home's cards. Every
  // count rides the X-of-10 slots (`ringReading.ts`); every projected figure wears `~` through the slots below. ---
  shellModuleDashboard: 'Dashboard',
  shellPageSnapshot: 'Snapshot',
  snapshotRingTitle: 'Your plan across many futures',
  // The ring's caption where the reading carries no outcome word (a what-if or answer the engine could not grade).
  snapshotRingNoReading: 'Not enough to read yet',
  snapshotRingOpen: 'Open the Analysis page',
  snapshotStatRateShort: 'Withdrawal rate',
  snapshotStatRateLabel: 'Withdrawal rate in your first retired year, in the steady future',
  snapshotStatTaxShort: 'Income tax',
  snapshotStatTaxRetiredLabel: 'Lifetime income tax, in the steady future',
  snapshotStatTaxWorkingLabel: 'Income tax after you stop working, in the steady future',
  snapshotStatWaiting: 'Being worked out from the steady future…',
  snapshotStatError: 'The steady future couldn’t be worked out, so these figures wait.',
  snapshotStatNoRate: 'No invested money at the start of that year, so there’s no rate to show.',
  // The tax dial where no year it counts is paid: the money runs out first (its ran-out year's tax was only asked for, never
  // paid; milestone 4's review, A3), so the dial prints no figure rather than ~$0.
  snapshotStatNoTaxRetired: 'The money runs out in the first year, so there’s no income tax paid to show.',
  snapshotStatNoTaxWorking: 'The money runs out by the first year after work stops, so there’s no income tax paid to show.',
  // Under both dials when the steady future's rows are the essentials-only pass (a floor-keyed band: the lifestyle track
  // has no date in the window, so the date and its table ride essentials, `tableRun.ts`'s `ledgerTrack`).
  snapshotStatFloorTrack: 'Both figures use essentials-only spending once work stops, not your full budget.',
  // Under every ring that reads the essentials-only pass (plan and what-if alike; a floor-keyed band), so its count is
  // never read as the full budget's. Under the ring, not in it: the ring's caption box holds two lines.
  snapshotRingEssentialsNote: 'These odds use essentials-only spending, not your full budget.',
  snapshotStatOpen: 'Open the Cash Flows page',
  snapshotInvestedTitle: 'Invested accounts',
  snapshotInvestedTaxable: 'Taxable',
  snapshotInvestedPretax: 'Pre-tax',
  snapshotInvestedRoth: 'Roth',
  snapshotInvestedHsa: 'HSA',
  snapshotInvestedInherited: 'Inherited IRA',
  snapshotInvestedTotal: 'Total',
  snapshotInvestedAsEntered: 'Balances as you entered them.',
  snapshotInvestedStopgap: 'B9 doesn’t count your home or bank accounts yet.',
  // …on a plan holding a home sale (U11's Caddie pre-walk: "doesn't count your home" beside a counted sale read as the
  // house still in reserve on top of the answer).
  snapshotInvestedStopgapSale: 'Your home isn’t counted beyond the home sale in your plan, and bank accounts aren’t counted yet.',
  snapshotInvestedOpen: 'See your accounts',
  // --- Act 6 · RC16, Dashboard → Balance Sheet (plan RC16; `balanceSheetView.ts`): the invested accounts by kind. Never
  // "net worth" and no liabilities bar (B9 holds no home or bank accounts: the stopgap line says so; since gap 4's U13 the
  // loans are listed, in parentheses, never netted out of the total, R9). Every figure is one the household entered (a
  // fact, so no "~"); the balances' premise, the stopgaps and the loans' rows are Snapshot's and Net Worth's own. ---
  shellPageBalanceSheet: 'Balance Sheet',
  balanceSheetIntro: 'What your invested accounts hold, by how each kind is taxed.',
  balanceSheetTabsLabel: 'Balance sheet views',
  balanceSheetTabCurrent: 'Current',
  balanceSheetTabDetails: 'Details',
  balanceSheetHandle: 'Details',
  balanceSheetChartTitle: 'Your invested accounts by kind',
  balanceSheetDescription:
    'One bar for each kind of account (taxable, pre-tax, Roth and HSA), each standing to the balance you entered. Each bar prints its figure.',
  balanceSheetZero: 'Every account you entered holds $0, so there are no bars to draw.',
  balanceSheetDetailsTitle: 'Your accounts by kind',
  balanceSheetChangeAccounts: 'Add or change accounts',
  snapshotFanTitle: 'Your savings across many futures',
  snapshotFanOuter: 'Eight in ten futures',
  snapshotFanInner: 'The middle half of futures',
  // The fan's p50 is "the middle" (Briggsy 2026-12-09, Comparisons' word), never "the most likely path": these futures
  // spread far upward, so the likeliest balance sits below the median.
  snapshotFanMedian: 'The middle of your futures',
  // The words printed INSIDE each range (short, so they fit a phone's plot); the legend carries the full names above.
  snapshotFanOuterWords: 'Eight in ten',
  snapshotFanInnerWords: 'Middle half',
  snapshotFanDescription:
    'Your savings in today’s dollars, year by year: the middle of your futures (half above it, half below), the middle half of futures, and the range eight in ten futures fall inside.',
  snapshotFanNone: 'There’s no range to draw: your plan holds no invested money to chart.',
  snapshotFanAgeAxisYou: 'Age',
  snapshotFanNoDate: 'Your answer has no date yet, so there’s no range to draw.',
  snapshotFanWaiting: 'The range waits for your answer.',
  snapshotRecTitle: 'Recommendations',
  snapshotRecNone: 'No recommendation yet.',
  snapshotRecFindOne: 'Find one on the Tax Strategies page',
  snapshotRecKeep: 'Keep this recommendation',
  snapshotRecTry: 'Try it in the plan',
  snapshotRecSuperseded: 'No longer current',
  // --- Act 6 · RC4, Retirement → Analysis → Probability (plan docs/plans/6-rightcapital-ui-plan.md, RC4;
  // `probabilityView.ts`). Every count rides the X-of-10 slots; every projected figure wears `~`. The shell is the home
  // from this unit, so the old answer page's words that named it now name the page that holds each thing. ---
  // Highcharts' own spoken words, in our words (`src/viz/charts/chartA11y.ts`). `{creditsStr}` and `{itemName}` are
  // Highcharts' placeholders, filled in by the chart.
  chartCredits: 'Chart drawn with {creditsStr}',
  chartEnd: 'End of the chart.',
  chartLegend: 'Chart key',
  chartLegendItem: 'Show or hide {itemName}',
  shellModuleTax: 'Tax',
  shellPageTaxStrategies: 'Tax Strategies',
  shellPageHealthCare: 'Health Care',
  // The gear (RC18): it opens Settings, the assumptions behind the plan.
  shellGear: 'Settings',
  shellGearLabel: 'Settings: the assumptions behind your plan',
  // --- Act 6 · RC18, Settings (`settingsView.ts`, `Settings.tsx`; ref 2.20) ---
  settingsTitle: 'Settings',
  settingsIntro:
    'How your plan is figured, and the choices it runs on. Under each setting, a line says what it means for your answer; to change one, its button opens the place where it’s changed.',
  settingsIntroReadOnly:
    'How your plan is figured, and the choices it runs on. This tab is read-only: it shows each setting and changes nothing.',
  settingsTabsLabel: 'Groups of settings',
  settingsTabMethodology: 'Methodology',
  settingsTabReturns: 'Return Assumptions',
  settingsTabTax: 'Tax Assumptions',
  settingsTabHealth: 'Health Care Assumptions',
  settingsTabOther: 'Other Assumptions',
  settingsHeadMethodology: 'Calculation options',
  settingsHeadReturns: 'What the markets are assumed to do',
  settingsHeadTax: 'How taxes are figured',
  settingsHeadHealth: 'How health costs are figured',
  settingsHeadOther: 'Lifespans and Social Security',
  settingsRothNoneLine:
    'No money moves from pre-tax savings to Roth. A conversion pays some tax now so less is taxed later: try one in the action items, and apply it there if it helps.',
  settingsRothNoneLineReadOnly:
    'No money moves from pre-tax savings to Roth. A conversion pays some tax now so less is taxed later: try one in the action items.',
  // No reading yet, so no action items to try one in (milestone 3's review, round 2).
  settingsRothNoneLineNoTray: 'No money moves from pre-tax savings to Roth. A conversion pays some tax now so less is taxed later.',
  settingsRothNoneNoPretax: 'No money moves to Roth: a conversion moves pre-tax savings, and the plan holds no pre-tax savings today.',
  // A household whose only pre-tax money is inherited (R24: an heir can't convert inherited money): "holds no pre-tax
  // savings" would be false beside the inherited IRA, and entering more of it could not help.
  settingsRothNoneInheritedOnly:
    'No money moves to Roth: a conversion moves your own pre-tax savings, the plan holds none today, and an inherited IRA can’t be converted.',
  // Its planned-conversion twin (a conversion applied, then the household's own pre-tax account removed).
  settingsRothPlanInheritedOnly:
    'Each year of the conversion, that much would go from your own pre-tax savings to Roth, but the plan holds none of your own today and an inherited IRA can’t be converted, so nothing converts until the plan holds some of your own.',
  settingsRothPlanNoPretax:
    'Each year of the conversion, that much would go from pre-tax savings to Roth, but the plan holds no pre-tax savings today, so nothing converts until it holds some.',
  settingsRothPlanLine:
    'Each year of the conversion, that much moves from pre-tax savings to Roth. Tax Assumptions says how its tax is paid.',
  settingsSurvivorRatioDoor: 'Change it in Living expenses',
  // --- Gap 9's U9, part B: the methodology seat (R24), Settings → Methodology's three spending-style rows. The lead's words
  // (b9-98, `seat-words-v3.md`), each a paragraph of its row. Every MEASURED figure below is a fixed fact of the record,
  // typed exactly as `docs/decisions/spending-rule-measure.md` gives it (the line each was confirmed on sits beside it);
  // every SETTING is read from the draft or the defaults' one home (`spendingRuleDefaults.ts`), through the slots. ---
  settingsSpendRuleName: 'Spending style',
  settingsSpendRuleDoor: 'Change it in Living expenses',
  settingsSpendRuleHoldUnanswered: 'How much has to hold isn’t answered yet, so the rule isn’t worked out',
  /** 1.2, Floor and Ceiling (row 1 on a plan that holds it; row 3's first line on a Guardrails plan). */
  settingsSpendRuleFloorCeilingDoes:
    'What it does: each year, as the year opens, Floor and Ceiling sets your living spending by your savings. It compares your savings with where a steady market would have left them, and spends that same share of what you entered for the year, kept between a lower and an upper limit. When savings are ahead, the raise is the smaller of two gaps: how far they are ahead of the steady market, and how far they stand above where they were in the rule’s first year, in today’s dollars. So while your savings are below that first-year level, no raise comes.',
  settingsSpendRuleNoCut: 'Your plan’s Guardrails makes no cut.',
  settingsSpendRuleNoRaise: 'Your plan’s Guardrails makes no raise.',
  settingsSpendRuleSkipOff: 'Your plan’s Guardrails never skips a raise for inflation.',
  settingsSpendRuleStartWorking: 'The rule starts from the share of your savings you draw in its first year, worked out in each future.',
  settingsSpendRuleStartRetired:
    'The rule starts from the share of your savings you draw in your plan’s first year, which is the rule’s first year. B9 works that out in each future; with no one working, each future starts from the same year.',
  /** 1.5, a one-figure plan. */
  settingsSpendRuleFolded:
    'With one spending figure, anything you folded into that figure can’t be told apart from living spending: a premium, a tax, a loan payment, or medical costs you did not enter on their own. A raise lifts it too. A cut takes it down too, unless the amount that has to hold is large enough to cover it: that amount is the only thing that keeps a cut off those bills. It is also what keeps a cut off the housing, food and other spending you could not go without.',
  /** 1.9. Measured: `m` 1549 to 1568 (U4.5): the gap 0.39% to 0.41% at 56% to 61% stocks, 0.03% to 0.05% at 97% to 98%;
   *  year 10 above the steady savings 52.7% to 56.1% at 56% to 61% stocks, 49.7% to 50.7% at 97% to 98%. */
  settingsSpendRuleSteady:
    'A steady market, here and on the rule’s charts, means stocks and bonds each earning their own middle return every year (the return that half of years beat and half fall short of), on the dollars your plan draws as entered. It is a yardstick, never a forecast. A mixed portfolio’s own middle future grows a little faster than that yardstick: about 0.4% a year at 60% stocks, under 0.1% near all stocks. On B9’s test plans, ten years in, a little over half of futures sat ahead of it (the raise side of the check) at about 60% stocks, and about half near all stocks.',
  /** 1.10, row 1's last line: the legend for the two rows that say how B9 reads each rule (no direction: at his window
   *  they sit beside this row, U10's walk, A-W9). */
  settingsSpendRuleLegend:
    'The two rows that say how B9 reads each rule also give what B9 measured when it tried another reading. Those measurements come from B9’s own 20 test plans, never from your plan; your own figures are on Probability. “Points” are percentage points of the share of futures that last. A “count” is one test plan’s “N of 10”. “Lower” and “higher” say what the other reading did to that share, compared with B9’s reading. A higher share is not by itself the better reading, since a rule can lift it by cutting spending deeper; each reading was ruled on its own grounds.',
  /** 2.2. */
  settingsSpendRuleGuardrailsIntro:
    'Each point below is B9’s reading, where RightCapital’s pages are silent or where B9 departs from them. Guardrails was run on each of the 20 test plans with the skipped raise for inflation on and with it off: 40 runs, so the counts below are out of 40.',
  /** 2.3 (R5e). */
  settingsSpendRuleGuardrailsByYear:
    'B9 works from each year’s own spending in your plan, so when a budget line starts or ends, your spending under the rule steps with it. RightCapital’s pages don’t say how the rule meets spending that changes by year.',
  /** 2.3m. Measured: `m` 11726 to 11785 ("start year's living spending, level"), counts `m` 11571: 17 plans lower, 3
   *  unchanged, the deepest `datefixed` skip off −58.91 (`m` 11784); counts 8 + 9 = 17 of 40. */
  settingsSpendRuleGuardrailsByYearM:
    'The other way, measured: working from your first retirement year’s spending in every year, so a plan whose budget steps down later is held at its first year’s spending for life. That is still Guardrails, not a plan with no rule. It lowered the share of futures that last on 17 of the 20 test plans and left it unchanged on 3, by as much as 58.91 points; 17 of the 40 counts fell.',
  /** 2.5 (R5p (1)). */
  settingsSpendRuleLaterYears:
    'Over later years your plan does reach the check. Once the markets have moved your savings off the steady path, the dollars your plan draws change how far off it reads, since a fixed draw weighs more on smaller savings; the parts that read the year’s dollars add to that. So your plan’s own events shift when Guardrails acts in later years, in both directions. Your own plan’s cuts and raises are on Probability and Retirement Details.',
  /** 2.5m. Measured: the direction table, `m` 11172 to 11177; the worst year, `m` 11165 (`offtracktypical`, skip off,
   *  year 6, 132 of 1,989). */
  settingsSpendRuleLaterYearsM:
    'Measured: B9 took each kind of plan event out of the test plans and found, in each future, the first cut or raise that came out differently. That counts each future’s first difference, not how often the rule acts. With Social Security in the plan: fewer cuts and more raises than without it. With required withdrawals: fewer cuts and fewer raises. With Medicare’s bill: slightly more cuts and more raises. With a loan’s payments: more cuts and more raises. In the worst single year, on one test plan with the skip off, taking Social Security out changed the first cut or raise in 132 of the 1,989 futures with a benefit in force that year (6.64%).',
  /** 2.6 (R5p, the income clause): ONE paragraph, never split. Measured: `m` 9401 (`retired`, the skip on): cuts 310
   *  and 1,104; the deepest year 75.06% and 67.03%; lasting 99.10% and 97.85%, both 9; as entered 88.05%. "At least 16
   *  of the 20": `m` 7397 to 7408, and `docs/decisions/spending-rule-council-fourth.md` 521. */
  settingsSpendRuleIncome:
    'Where income pays part of your spending, B9’s check and a check on the withdrawal rate part ways, and B9 changed from one to the other. B9’s own earlier rule checked the rate, which reads the year’s own dollars: a planned step, like a Social Security claim starting, Medicare at 65 or a required withdrawal, could make a cut or a raise come due by itself. Measured, that happened on at least 16 of the 20 test plans. This rule’s check holds no dollar of the year. The change has a cost. Say you spend $100,000 on living costs, income pays $50,000 and savings pay the other $50,000. A 10% cut takes $10,000 off your spending. B9’s check moves by that 10%. The withdrawal rate falls by 20%, because $10,000 is a fifth of what you draw (tax and premiums aside). So in a plan like this a check on the rate is satisfied sooner, and B9 cuts more often. (Where loan payments, medical, premiums and tax take more of what you draw than income pays, it runs the other way.) On one test plan with the skip on, this rule made 1,104 cuts where the earlier one made 310. In the worst 1 in 10 futures its leanest year was 67.03% of the plan’s spending or less, where the earlier rule’s was 75.06% or less. And the share of futures that last was 97.85%, where the earlier rule’s was 99.10% (the same count both times; 88.05% with no rule). So on that plan the change cost cuts and a little of the share that lasts. When spending stands above your plan it runs the other way: B9 raises again, or leaves a cut untaken, where the earlier rule would not have.',
  /** 2.7 (R5b, R5r). */
  settingsSpendRuleStartShare:
    'The starting share is the share of your savings you draw in the rule’s first year, worked out in each future from that future’s own first year with no one working.',
  /** 2.7m. Measured: the flip table, `m` 11424 to 11463 (R5b +2.53 to +4.38 on four still-working plans), counts
   *  `m` 11378 to 11385. */
  settingsSpendRuleStartShareM:
    'The other way, measured: one figure for the whole plan. Higher by 2.5 to 4.4 points on the four still-working test plans whose first year with no one working differs by future, no change on the others; no count moved. A third way, working it out from the year’s whole spending before income, was not built: measured before the rule was built, it made a raise come due in the first year itself, in every future of a plan with income that year.',
  /** 2.9 (R5d). */
  settingsSpendRuleDrawCounts:
    'The share of your savings you draw in a year counts the dollars that leave savings to pay for the year: spending, tax and health premiums, after income. A Roth conversion’s amount doesn’t count, nor does the part of a required withdrawal you don’t spend, which moves to your brokerage account; the tax a conversion causes does.',
  /** 2.9m. Measured: `m` 11724 to 11785 and 11569 to 11575 (R5d literal: `healthgap` −2.70 and −2.90, every other row
   *  within 0.26). */
  settingsSpendRuleDrawCountsM:
    'The other way, measured: RightCapital’s rate counts the conversion and the moved withdrawal too. Counted that way: lower by 2.70 and 2.90 points on one test plan that converts in its first year (2 counts fell), within 0.26 points on every other. Leaving premiums and a conversion’s tax out instead: within 2 points either way; no count moved.',
  /** 2.10 (R5i). */
  settingsSpendRuleLoss:
    '“Earns nothing or loses money” is read before inflation: your investments ended the year flat or down in that year’s own dollars. A skipped raise is the size of that year’s inflation on B9’s own price measure, the yearly price rise it uses to turn a fixed dollar amount into today’s dollars.',
  /** 2.10m. Measured: R5i to +2.05, `datefixed` −0.01 (`m` 11724 to 11785). */
  settingsSpendRuleLossM: 'The other way, measured: sized by the one inflation figure the market’s returns are measured against. Higher by up to 2.05 points (0.01 lower on one plan); no count moved.',
  /** 2.11 (R5c). */
  settingsSpendRuleNeverMadeUp: 'A skipped raise is never made up.',
  /** 2.11m. Measured: R5c every row 0 or lower, to −11.60 (`m` 11424 to 11463). */
  settingsSpendRuleNeverMadeUpM: 'The other way, measured: made up in the next year with no skip. Never higher, and lower by as much as 11.60 points; 4 counts fell.',
  /** 2.12 (R5j). */
  settingsSpendRuleBothDue:
    'When a skipped raise and a raise fall in the same year, both apply. When a skipped raise and a cut do, B9 takes the smaller of the two alone if that alone makes next year a covered year (below), else the larger alone if that does, else both.',
  /** 2.12m. Measured: R5j every row 0 or lower, to −0.95 (`m` 11424 to 11463). */
  settingsSpendRuleBothDueM: 'The other way, measured: letting the cut or the raise win over the skip. Never higher, and lower by under 1 point; no count moved.',
  /** 2.13 (R5m). */
  settingsSpendRuleRepeats: 'Cuts and raises repeat: each year the check sits past its trigger, it acts again.',
  /** 2.13m. Measured: R5m −6.85 to +10.15 (`m` 11424 to 11463). */
  settingsSpendRuleRepeatsM: 'The other way, measured: acting once per crossing. Mixed, from 6.85 points lower to 10.15 higher; 2 counts rose and 1 fell.',
  /** 2.14 (R5n, R5s, R5t): one paragraph, so they cannot part. */
  settingsSpendRuleCovered:
    'Years your income already covers. A year is covered when your income pays all of its spending, loan payments and out-of-pocket medical included. In a covered year, and in the year before one, no new cut is made and no raise for inflation is skipped. Decided in the year before, either would land in the covered year, where it could not lower what you draw. Decided in the covered year itself, it is held back by B9’s rule, even where the year after draws again. A cut made earlier still stands, but in a covered year it is counted only down to what income alone pays, and never above your plan’s own spending; what the year draws from savings is the same either way. A raise can still come due. If it would land in a covered year it goes no higher than your plan’s own spending, and from at or above your plan it does not happen. And a year your plan as entered draws nothing from savings in has no check at all.',
  /** 2.14m. Measured: the plan's R5s and R5t rows, and `m` 11401 to 11406 (137,065 years "ran out as entered"). */
  settingsSpendRuleCoveredM:
    'Measured: before the raise’s stop at the plan was built, it held back 2,074 raises on one test plan and 4,118 on another, trimmed none, and moved no count. Counting a covered year’s cut that way changes no money: every future’s dollars were exactly equal with and without it. No test plan has a year that draws nothing as entered while its plan still has money, so that other reading could not be measured.',
  /** 2.15m. Measured: `m` 9189 to 9195 (`dip` and `daterepeat`: 0.05 to 0.08 points) and `m` 11042 to 11043. */
  settingsSpendRuleEssentialsBoundM:
    'The other way, measured: B9’s first form of this, which reset the rule’s level to the essentials in every year that stood at them (so a year with nothing to cut forgot every earlier cut) and had no bound at the year a cut lands in. Lower by 0.05 to 0.08 points on the two test plans with budget windows that the record compares.',
  /** 2.16, a household of one. */
  settingsSpendRuleAgesOne: 'The cut’s age and the raise’s age are your own.',
  /** 2.17m. Measured: R5f no restart −7.20 to +1.65; the multiplier back to 1, −8.10 to +0.82 (`m` 11424 to 11463). */
  settingsSpendRuleRestartM:
    'The other way, measured: with no restart: mixed, from 7.20 points lower, on plans that often run out, to 1.65 higher; 4 counts fell. With spending put back to your plan’s level at the restart: from 8.10 points lower to 0.82 higher; 2 counts fell.',
  /** 2.18 (R5p (3), against no restart). */
  settingsSpendRuleRestartDiffers: 'After a restart, a later cut or raise can differ from what the rule would do with no restart at all.',
  /** 2.18m. Measured: the plan's R5p row (line 76), sentence (3). */
  settingsSpendRuleRestartDiffersM:
    'Measured: of 225,755 test futures with a restart year, 54,858 had one differ. In each one’s first differing year, 15,218 cuts and 27,774 raises came only without the restart, and 6,491 cuts and 5,375 raises only with it. So, counting first differences, the restart more often takes a later cut or raise away than adds one, raises most of all.',
  /** 2.19 (R5p (3), the done-gate council's count): ONE paragraph, never split. Measured: `m` 10114 to 10119, 10811 to
   *  10824, 10300 to 10322, 10803 to 10805, 11069 to 11086 and 11104 to 11114. */
  settingsSpendRuleRestartCost:
    'What the restart can cost you: how it sets its new start can decide whether a later cut is made, and in a rare future that decides whether the money lasts. B9 traced the test futures that lasted under its earlier rule and run out under this one, on the runs where this rule lasts in fewer futures: 750 of them. They are the cost side of the move from the earlier rule to this one, and it is not mostly cuts: in 663 of the 750 this rule spent more than the earlier one at the first difference, most often (585) a raise where the earlier rule called nothing, from spending that stood above the plan (above, the last sentence of “Where income pays part of your spending”). In 1 of the 750 the outcome turned on how the restart sizes the new start: a cut went untaken and the money ran out. In the others the first thing the two rules did differently was something else, most often the check itself. (The earlier rule sized the new start by how much it drew that year against what your plan drew. Counted with your plan’s own level as the new start, which neither rule uses, the outcome turns on the restart in 3 of the 750.) On the runs where this rule’s share did not fall, 211 more such futures were traced the same way, and the restart’s sizing turned the call in 3 of them. The futures that went the other way, lasting under this rule and not the earlier one, were not traced. The same trace against no restart at all was not run.',
  /** 2.20 (R5h). */
  settingsSpendRuleStress: 'A market drop from a stress would count as that year’s return for the skip; no screen runs the rule under a stress today.',
  /** 3.8, the first other reading (only the limits); from "Which way it pushes" on, the chair's words
   *  (`docs/decisions/spending-rule-council-r5e-bounds.md` line 49), checked against the "bounds alone" column. */
  settingsSpendRuleLevelLimitsM:
    'The other way, measured: only the limits held level from the first year, with spending still following each year’s plan, as in the example above. Floor and Ceiling was run once on each of the 20 test plans, so its counts are out of 20. Which way it pushes: on B9’s 20 test plans, limits held level lowered the share of futures that last on 17 plans, left it unchanged on 3 and raised it on none. Six counts fell. The largest drop was from 95.94% to 18.17%, and the biggest drops all came from one test household’s plans with stepped spending. Level limits hold spending higher in the years a plan sets lower than its first year.',
  /** 3.5 (R5e), the second other reading (everything from the first year). Measured: `m` 11726 to 11785, the deepest
   *  `datefixed` −81.85 (`m` 11785); 8 of 20 counts. */
  settingsSpendRuleFirstYearM:
    'A wider other reading, measured: everything taken from the first retirement year, the spending the rule works from and its limits both. That is still Floor and Ceiling, not a plan with no rule. It lowered the share of futures that last on 17 of the 20 test plans and left it unchanged on 3, by as much as 81.85 points; 8 of the 20 counts fell.',
  /** 3.4 (R5p for this rule, with R2's raise test). */
  settingsSpendRuleBetweenLimits:
    'Between the limits, spending follows your savings against a steady market. This is B9’s reading; RightCapital’s follows them against the first year’s savings alone. On a steady market a planned drawdown moves your savings and the steady path alike, so it makes no cut by itself. Once the markets have moved your savings off that path, the same draw weighs more on smaller savings; B9 measured that effect for Guardrails only, not for this rule. A raise keeps RightCapital’s test as well: spending goes above your plan by no larger share than your savings stand above where they were in the rule’s first year, in today’s dollars, so a drawdown below that level holds a raise back.',
  /** 3.7 (R5k), a couple. */
  settingsSpendRuleNoRestart:
    'Floor and Ceiling does not start again when one of you is left on your own, and that year moves nothing by itself: what the one of you left draws is in the steady path too.',
  settingsWorkingCostDoor: 'Open Pre-retirement living expenses',
  settingsLeftOverDoor: 'Answer it in Pre-retirement living expenses',
  settingsLeftOverChangeDoor: 'Change it in Pre-retirement living expenses',
  settingsStateDoor: 'Change your retirement state',
  settingsStateLine:
    'The plan prices this state’s income tax on your retirement income where B9 knows the state’s rules; each figured page’s state line says whether it does.',
  settingsHeirDoor: 'Change it on Tax Strategies',
  settingsAcaDoor: 'Try the other rules in the action items',
  // The inherited-IRA pace row (U17): one row, one line per account, its door the tray's pace rows.
  settingsPaceLine:
    'How fast money comes out of each inherited IRA. Each year takes at least what the law requires, and the law’s last year takes whatever is left.',
  settingsPaceDoor: 'Try another pace in the action items',
  // How an inheritance or gift counts (gap 5's U5, R14): one row, a line per item, no door (each item's home is its
  // Profile → Income drawer). The heir line only where an item is one person's (KTD12). Shipped flagged.
  // Since gap 5's U11 the row's first line holds for both kinds, and the tax lines follow by the kinds the plan holds:
  // "adds nothing to any tax" is a gift's alone (a home sale's gain is taxed).
  settingsOneTimeLine:
    'Each is your own estimate, counted as you entered it. Its money joins your taxable savings at the end of its year, so none of it pays that year’s bills. In a future where your savings run out by its year, none of it is counted.',
  settingsOneTimeGiftLine: 'An inheritance or gift adds nothing to any tax, and none of the amount itself is taxed when it’s taken out later.',
  settingsOneTimeSaleUnknowable: 'What a home will sell for, nobody can know ahead of time.',
  settingsOneTimeHeirLine:
    'One that comes to one of you counts only in futures where that person is living in its year, unless you said it would still come to the other.',
  settingsMedicareDoor: 'Change it in Medicare',
  settingsNotShownHere:
    'The facts you gave (your ages, savings, income and spending) live on the Profile pages, each in its own card.',
  // --- Act 6 · RC18, the Display drawer (`DisplayDrawer.tsx`; ref 2.20, `FRAME_display-settings-drawer.png`) ---
  displayTitle: 'Display settings',
  displayLead: 'How the figures and charts read',
  displayDoorLabel: 'Display settings: today’s dollars',
  displayTodaysDollars: 'Today’s dollars',
  displayTodaysDollarsLine:
    'Every figure is in today’s dollars: what the money would buy now, with inflation taken out. A view in future dollars isn’t offered yet.',
  displaySameScale: 'Same scale for both halves',
  displaySameScaleOn: 'Probability’s two balance bars share one scale, so their heights compare.',
  displaySameScaleOff:
    'Each balance bar on Probability takes its own scale: each reads more easily alone, but their heights no longer compare.',
  displayYears: 'Show years instead of ages',
  displayYearsOn: 'Every chart over the plan’s years counts along the calendar year.',
  displayYearsOff: 'Every chart over the plan’s years counts along the first person’s age.',
  displaySessionNote: 'These choices last until you close B9; they aren’t saved with your plan.',
  analysisTitle: 'Retirement Analysis',
  analysisTabsLabel: 'Ways to read your plan',
  probabilityTab: 'Probability',
  probabilityChartRings: 'Your odds, side by side',
  probabilityChartOdds: 'Odds by stop year',
  probabilityChartMenu: 'Choose the chart',
  probabilityPickerLabel: 'What to set beside your plan',
  probabilityPickNew: 'New what-if',
  /** The working what-if's name where it changes the subsidy rules alone, away from the plan's (the rules line group's
   *  (b), b9-32; flagged for Briggsy's read): the side says which law it runs, beside "Your plan". "Current law" is
   *  the tray's own choice word (`leverHealthRegimeReverted`); the other reads as the rules line names it. In a sentence
   *  a built-in name is lowered ("current law reads 9 of 10"). `workingWhatIfName` picks it. */
  probabilityPickCurrentLaw: 'Current law',
  probabilityPickBiggerDiscount: 'The bigger discount',
  probabilityPickRecommended: 'Recommended',
  probabilityPlanTitle: 'Your plan',
  probabilityVs: 'vs',
  probabilityNoChanges: 'No changes yet: this side reads your plan as it stands.',
  probabilityWaitingFinal: 'This side waits until your answer’s final reading lands.',
  probabilityLoading: 'Loading…',
  probabilitySurvivorStopgap: 'The survivor reading shows once everyone has stopped working.',
  probabilityBarLabel: 'Savings left when the second of you dies, in the middle future',
  /** The bars' one visible title over both halves where a side shown holds a spending style (measured ruling 5, b9-100,
   *  U10's C-H2: the label and the scope reached a screen reader only, and two equal bars read as "both rules leave the
   *  same"; the chair's rounds 2 and 3: one line, in the scoped words, true of a side that keeps pace as well). Measured:
   *  the rule's own pass leaves more in the middle future than every bar shows, on all five walked cases. */
  probabilityBarTitle: 'Savings left when the second of you dies, in the middle future, with spending as entered',
  probabilityBarNote: 'Or at the plan’s last year, if that comes first. In today’s dollars.',
  // Both medians are $0: half or more of the futures have used up their savings by then, so there is no bar to draw.
  probabilityBarNone:
    'In the middle future, the savings are used up before the second of you dies, so there is no balance to show.',
  probabilityBarDescription:
    'Each side’s savings when the second of you dies, or at the plan’s last year if that comes first, in the middle future, in today’s dollars.',
  probabilityTodaysDollars: 'Today’s dollars',
  probabilityOpenStrategies: 'Open the Tax Strategies page',
  // --- Gap 9's U7, the spending rule's row and its four facts on Probability (the retired route;
  // docs/plans/features/reacting-spending-build-spec.md, R9, R11, R13, R14, R16, KTD16; the seat ruled by council
  // wf_5caeedc6-ba0, docs/decisions/spending-rule-council-u7-seat.md). The templated forms are `slots.probabilityRule*`.
  // The rule's word law (the rails' councils): it reacts to the markets, and the reference is "a steady market", never
  // "the typical future"; it never says every cut is the markets'. R9: it never ASKS for less than the essentials, and no
  // string promises spending cannot fall below them. No "safer" and no "about 0" (R14). Every sentence that compares the
  // rule with spending "as entered" names THIS SIDE's own run (`probabilityRuleSelfPlan` on your plan's own reading,
  // `probabilityRuleSelfWhatIf` on a what-if side): on this page "Your plan" is the right half's title, with its own count. ---
  /** Every caption that carries a reading, after the sentence that names the rule (the rails' council's two clauses). */
  probabilityRuleReacts: 'It reacts to the markets, and it can’t repair a plan that runs out on a steady market.',
  /** Where the four facts are, naming the after-a-death fact in the survivor lexicon ("on your own"). */
  probabilityRuleFactsBelowCouple: 'Four facts below, one for when one of you is on your own.',
  probabilityRuleFactsBelowSingle: 'Its facts are below.',
  /** The side a rule sentence compares with: your plan's own reading, or a what-if's own run as entered. */
  probabilityRuleSelfPlan: 'your plan',
  probabilityRuleSelfWhatIf: 'this what-if',
  /** R16's hold cause, its middle sentence: where the missing answer is asked. */
  probabilityRuleUnreadHoldWhere: 'Living expenses asks it, under Profile → Expenses.',
  /** The essentials the rule never asks below (R9), by the plan's frame: a budget's essential lines, or the hold figure. */
  probabilityRuleEssentialsBudget: 'your essentials',
  probabilityRuleEssentialsHold: 'the part of your spending that has to hold',
  /** The hold figure's part past the out-of-pocket medical, where R9's line quotes its figure on a plan with medical: the
   *  hold covers the medical too (the hold figure is never below it, KTD13), and the four facts count living spending with
   *  the medical left out, so the quoted floor is the hold less the medical. */
  probabilityRuleEssentialsHoldPastMedical: 'the part of your spending that has to hold, not counting your out-of-pocket medical',
  /** KTD16's pointer to the left half when its bundle is empty beside a kept what-if: that half reads your plan under a
   *  picker that names the new what-if, so no picker on the page reads "Your plan" (insight 206: a pointer names what is
   *  there). */
  probabilityRuleSideAsPlan: 'the ring that reads your plan',
  /** A share of the plan that rounds to 100% while it sits below or above it (insight 174: a size beside a count must
   *  hold across its bin; "100%" beside a figure the row calls below the plan reads as a contradiction). */
  probabilityRuleJustUnder: 'just under 100%',
  probabilityRuleJustOver: 'just over 100%',
  /** The four facts' labels (R13: each names the futures it counts; the sentence beside it says how many). Fact 2 counts
   *  the rule's own cut step only (a skipped inflation raise is not a cut there); fact 4 counts the cuts landing in the
   *  year one of you is left on your own or the three after, and later ones sit in fact 2. */
  probabilityRuleFactDriftLabel: 'Typical spending, later in life',
  probabilityRuleFactCutsLabel: 'Futures with one of its cuts',
  probabilityRuleFactLimitLabel: 'Futures at its lowest spending',
  probabilityRuleFactRunOutsLabel: 'Futures that still run out',
  probabilityRuleFactSurvivorCutsLabel: 'Cuts just after one of you is on your own',
  probabilityRuleFactSurvivorLabel: 'Once one of you is on your own',
  /** Floor and Ceiling's fact 2, after its count of futures on a limit (pass 4, the Caddie's re-read): the rule also trims
   *  a year by less, anywhere between the plan and the limit, and the count leaves those years out. Printed only where
   *  the rule's lower share is above 0 and the count is not a count of none; never in the caption. */
  probabilityRuleFactLimitCutLess: 'A year cut by less than that is not counted here.',
  /** Fact 3's stopgap where any future runs out (the run-out population council, wf_a4311f41-1e3, 2026-12-13): the engine
   *  models no year after a future's money is gone, so no figure here counts those years; what such a year can spend is
   *  said in words, true by construction (a household with no savings left spends what its other income pays). A D7
   *  stopgap: the after-run-out income build (a pass after the loop) deletes it. */
  probabilityRuleFactRunOutsAfter: 'Once a future’s money is gone, it spends only what your other income pays.',
  /** KTD16: a style-only what-if whose two rings print one count (they always do: both read their runs as entered), each
   *  side's rule read. "Reading", never "count": a row can read "not worked out". */
  probabilityRuleStyleOnlyBoth: 'These differ only in how spending reacts to the markets. Each side’s reading with its rule is the first row under its ring.',
  // --- Gap 9's U7, the DATE route (R12, R16, R23, KTD16; the seat ruled by council wf_22a9236a-e6a,
  // docs/decisions/spending-rule-council-u7-date-seat.md): the rule's date beside the entered date, in one block under
  // the entered date's odds line. Each date is named the way the date lead names one (`datePhrase`, `dateHero.ts`); every line names
  // the rule and your plan; the templated forms are `slots.probabilityRuleDate*`. ---
  /** A date at the plan's own start, inside a sentence (the date lead's "today"). */
  probabilityRuleDateToday: 'today',
  /** The provisional tier's tag on the rule's date line (the answer is the fast first pass; its final follows). */
  probabilityRuleDateProvisional: 'Not final yet.',
  /** Where the rule's date sits, for the "where" clause and KTD16's line: under the entered date's odds line (its words,
   *  "Stopping in 2035", quoted: `slots.probabilityRuleDateAtStopping`), under the no-date line, on this tab (a no-date
   *  plan with no year left to read; and the short place for the unread and neither forms), on the Probability tab (the
   *  other four tabs), or under the chart (Odds by stop year, which draws no odds line). */
  probabilityRuleDateAtNearest: 'under “The nearest any year came”',
  probabilityRuleDateAtTop: 'on this tab',
  probabilityRuleDateAtTab: 'on the Probability tab',
  /** Gap 9's U9: the place {@link slots.probabilityRuleDateWhere} names on a page off the Analysis tabs (Snapshot, still
   *  working): the full path, so the date sentence is said exactly as the Analysis tabs say it. */
  ruleScopeAtProbability: 'on Retirement → Analysis → Probability',
  /** Gap 9's U9, Cash Flows' paired form still working, where the what-if holds a style: R12's scope
   *  (`probabilityRuleDateWhatIfStyleOnly`'s lexicon). */
  ruleScopeWorkingWhatIf: 'While you’re still working, a spending rule is read only on your plan, not on a what-if.',
  probabilityRuleDateAtChart: 'under the chart',
  /** The rule's date at the window's edge (its track `window-edge-unconfirmed`): no later year was looked at, so nothing
   *  confirms the date holds (the entered date's own tell, `dateWindowEdgeNote`, in the block's words). */
  probabilityRuleDateEdge: 'That date is the last year this math looks at, so the math can’t confirm it holds.',
  /** The rings view's pointer to the four facts (on the phone and by ear the facts come before the key-metric column, so
   *  "below" would be false there; Odds by stop year keeps "below", where they do follow). */
  probabilityRuleDateFactsUnderCouple: 'Four facts under the rings, one for when one of you is on your own.',
  probabilityRuleDateFactsUnderSingle: 'Its facts are under the rings.',
  /** KTD16 on the date route where your plan holds no style and a what-if adds one: a what-if runs at one stop year, so
   *  its rule has no reading (R12). "Reading" words, never "count". */
  probabilityRuleDateWhatIfStyleOnly: 'Both rings read spending as entered. While you’re still working, a spending rule is read only on your plan, not on a what-if.',
  // --- Act 6 · RC17, Analysis's Comparisons, Savings and Retirement Details tabs (`comparisonsView.ts`,
  // `savingsView.ts`, `retirementDetailsView.ts`, over `analysisRuns.ts`). Each reads one named future's ledger rows of
  // the two sides Probability shows; every metric names its market (plan 4.0: a one-path picture is never the odds). ---
  comparisonsTab: 'Comparisons',
  analysisSavingsTab: 'Savings',
  retirementDetailsTab: 'Retirement Details',
  analysisRunsWaiting: 'Working out these plans year by year…',
  analysisRunsError: 'These year-by-year runs couldn’t be worked out just now. Your plan and your answer are untouched.',
  // Stocks and bonds EACH at their own middle return (b9-37's Caddie card: three seats read 'the middle return' as one rate
  // with no swings, so the middle line's why had no step to stand on; the steady path is each leg at its z = 0 return,
  // `steadyGrowthFactor`, src/engine/simulate.ts).
  analysisSteadyOne: STEADY_ONE,
  analysisSteadyWhat: `${STEADY_ONE} Never a forecast.`,
  analysisFloorTrack: 'Once work stops, these figures count only the essentials, the level your answer’s date is figured on.',
  cmpChartAssets: 'Invested assets over time',
  cmpChartTax: 'Income tax each year',
  cmpChartAtRetirement: 'Invested assets as retirement begins',
  // The same chart on the all-retired route: row one's opening is the balance the household entered, not a retirement
  // start (milestone 4's review, X4).
  cmpChartToday: 'Invested assets today',
  // These two each ran a near-empty last line ("it here.", "today’s dollars.") on Comparisons' tightest frame; the
  // shorter forms keep every fact and free the line the steady path's low-end sentence needs (`cmpSteadyLow`, b9-42).
  cmpNoWhatIf:
    'Nothing is set beside your plan yet, so this shows your plan alone. To compare, change something in Action items or pick a kept what-if on Probability.',
  cmpAssetsNote: 'Invested assets are your accounts’ year-end total, in today’s dollars.',
  cmpAtRetirementNote: 'Each bar is what that side holds as its first year with no pay begins, before that year’s withdrawals.',
  cmpTodayNote: 'Each bar is what that side holds today, as you entered it, before this year’s withdrawals.',
  // The tax chart (milestone 4's review, X1 and round 2's R2F1): in a working year `taxPaid` is only what savings' own
  // income adds on top of pay; the tax on pay rides the pay check (`workingYear.taxOnOutsideIncome`, priced only where
  // W is given). Your plan alone shows its years after work stops; where the chart speaks of pay, one of the three
  // pointers says where the tax on pay shows, gated on Cash Flows' own test for drawing that column (A4).
  cmpTaxWorkingNote: 'This chart starts when work stops.',
  cmpPayTaxShown: 'Cash Flows’ “Pay check’s income tax” column shows the income tax on pay by itself.',
  cmpPayTaxNone: 'Cash Flows shows no income tax on pay in the working years.',
  rdChartIncomeComparison: 'Income comparison',
  rdChartSpendingComparison: 'Spending comparison',
  rdSourceSocialSecurity: 'Social Security',
  rdSourceOther: 'Other income',
  rdSourceTaxable: 'From taxable',
  rdSourcePretax: 'From pre-tax',
  rdSourceRoth: 'From Roth',
  rdSourceHsa: 'From the HSA',
  rdSourceInherited: 'From inherited IRAs',
  rdRanOutBand: 'Money ran out this year',
  rdRateName: 'Withdrawal rate',
  rdRateNote:
    'The withdrawal rate is what a year takes from your accounts toward its spending, tax and premiums, HSA spending included, over what they held as the year began. Roth conversions and any withdrawal moved to taxable are left out.',
  rdSpendSpending: 'Spending',
  rdSpendTax: 'Income tax',
  rdSpendPremiums: 'Health premiums',
  rdSpendNote:
    'Spending is your budget, out-of-pocket medical included. Health premiums are the marketplace premium after its credit, Medicare with its surcharge, and the extras you entered. Income tax is the tax on the year’s Social Security, other income, withdrawals and any Roth conversion together.',
  // Where a shown year charges a loan (its row's `loanPayments`): the Spending bars hold the payments (the row's
  // `spending` does), so the first sentence says so (b9-56, the loan half's review). The rest as `rdSpendNote`.
  rdSpendNoteLoans:
    'Spending is your budget, out-of-pocket medical included, plus your loan payments. Health premiums are the marketplace premium after its credit, Medicare with its surcharge, and the extras you entered. Income tax is the tax on the year’s Social Security, other income, withdrawals and any Roth conversion together.',
  // The share leaves out income the tool doesn't keep; the columns draw every dollar paid (never a scaled Social Security
  // figure nobody was paid). Printed only where a shown year has some.
  rdNotKeptNote: 'The share above leaves out income past what a year spends, which the tool doesn’t keep; the columns show every dollar paid.',
  rdNotKeptShares: 'The shares leave out income past what a year spends, which the tool doesn’t keep.',
  rdNotWithdrawal: 'In the middle: what isn’t a withdrawal',
  // --- Gap 9's U8, Retirement Details' two rule charts (the reacting-spending plan's U8, "Step 3 as ruled"; the council's
  // ruling, `docs/decisions/spending-rule-council-u8-chart.md`). The check chart's title, axis, legend, line labels and
  // bar sentences never use the ruling's banned words (`rdRuleWords.test.ts` greps every key below, with no exemption:
  // the old warning "100% is not on plan." left at U10's fix round, `slots.rdRuleBarDoesntShow` in its place). The
  // figures and years arrive in `slots`. ---
  rdRuleCheckTitle: 'The rule’s yearly check',
  /** The spending chart's heading and its area's legend item (the one string for both). */
  rdRuleTakenGuardrails: 'Living spending with Guardrails',
  rdRuleTakenFloorCeiling: 'Living spending with Floor and Ceiling',
  rdRuleEntered: 'Living spending as entered',
  rdRuleCut: 'Cut',
  rdRuleRaise: 'Raise',
  rdRuleSkip: 'Skipped raise',
  /** The explainer's three sentences (a calculated starting rate); a typed one puts `slots.rdRuleTypedStart` in the
   *  middle sentence's place. With the warning after them they make the pair's one lead paragraph, across the panel
   *  ABOVE both charts (round 2), so the first sentence names the chart it reads. */
  rdRuleExplainerLead:
    'In the rule’s yearly check, each bar compares your spending, as a share of what you entered, with your savings, as a share of where a steady market would have left them.',
  rdRuleExplainerMatch: '100% means the two match.',
  rdRuleExplainerHigher: 'Higher means savings fell further than spending.',
  rdRuleNothingFired: 'In this future the rule made no cut and no raise, and skipped no raise for inflation.',
  /** A rough future in which Floor and Ceiling moved no year (the steady future takes `slots.rdRuleFloorCeilingSteady`:
   *  on a steady market it never moves spending, for any plan, so this line there read as relief; U10's B-H4). */
  rdFloorCeilingNothingMoved: 'In this future Floor and Ceiling left spending as entered in every year.',
  /** Floor and Ceiling's lead line, above its chart (U10's B-W6): what moves spending between the limits, from
   *  `openRuleYear` (`m = min(S ÷ steady, max(1, S ÷ S_start))`, held between the two limits). */
  rdFloorCeilingLead:
    'Floor and Ceiling moves your living spending with your savings: when savings fall behind where a steady market would have left them, spending falls by the same share, at most to the lower limit; it rises above what you entered only when savings are ahead of that path and of where they started, at most to the upper limit.',
  savNoDeposits: 'Nothing goes into your accounts this year.',
  savRetiredNote: 'With no one working, this tab shows this year’s deposits only.',
  savMatchNote: 'Deposits here include any employer match.',
  savShareName: 'Your own deposits as a share of pay',
  savLeftOverName: 'Left over',
  savShortName: 'Short, drawn from savings',
  savLeftOverNote: 'A working year that runs short draws the difference from your savings.',
  // --- Act 6 · RC18, the Display drawer's choices as the charts read them (`displaySettings.ts`) ---
  // A time axis on the calendar year ("Show years instead of ages").
  chartAxisYear: 'Year',
  // "Same scale for both halves" turned off: each balance bar on its own scale, so heights stop comparing (said in words).
  probabilityBarOwnScales: 'Each bar is drawn on its own scale here, so their heights don’t compare: read the figures above them.',
  // Confidence's run-out chart on the calendar-year axis: its words say "year" where the age axis's say "age".
  confidenceRunOutNameYear: 'Futures run out by this year',
  confidenceRunOutStopgapYear:
    'How many futures run out of money by each year will show here once your plan is read in full at the year you stop working.',
  // --- Act 6 · RC4b, the Action Items tray (`trayView.ts`, `ActionItemsTray.tsx`) ---
  trayHandle: 'Action items',
  trayClose: 'Close the action items',
  traySectionGoals: 'Financial goals',
  traySectionSavings: 'Savings',
  traySectionExpenses: 'Expenses',
  traySectionStrategies: 'Strategies',
  traySocialSecurity: 'Social Security',
  trayReset: 'Reset',
  trayEdit: 'Edit',
  trayRefresh: 'Refresh',
  /** A pulled row's own way back, drawn under the plan's value it puts back, so it names that value's use: "Undo" there
   *  read as undoing the value above it (beside "If the bigger discount returns", as undoing the bigger discount; the
   *  rules line's door Caddie panels, b9-cloud-30). Short: at the 1088 seam the compared column is ~116 px, and "Back to
   *  your plan’s" (166 px with its arrow) ran past it on every row (measured b9-cloud-31). Its full name is
   *  `workbenchRailBackName`, which starts with these words (label in name). */
  trayBack: 'Use this',
  /** A budget line's picker: its kind, or taken out of this what-if. */
  trayLineOut: 'Taken out',
  trayPending: 'Your changes show once you press Refresh.',
  trayApplyRefreshFirst: 'Apply waits for Refresh: the changes in the action items aren’t worked out yet.',
  /** Beside an open Apply while the what-if changes the marketplace subsidy rules (the rules line group's (d), b9-32;
   *  flagged for Briggsy's read): what Apply writes, named; the door's walk found no worded route from the comparison to
   *  making current law the plan. The bigger discount's form says it isn't current law (the rosier side). */
  trayApplyRulesCurrent: 'Applying puts your plan on current law’s marketplace discount.',
  trayApplyRulesBigger: 'Applying puts your plan on the bigger marketplace discount, which isn’t current law.',
  trayInvalidWhole: 'That didn’t read as a whole number, like 2031.',
  trayRothNeedsAmount: 'Roth conversions wait for a yearly amount.',
  // Gap 6's U7: the tray's fill to a line. The picker row's name, its wait words, and, where either column fills to a
  // Medicare surcharge line, what that line is when the money moves (U5's published-line aim, the words Details' Medicare
  // note carries: `taxStratIrmaaLineNote`). Shipped flagged for Briggsy's read.
  trayRothLineLabel: 'Up to which line',
  trayRothNeedsLine: 'Roth conversions wait for a line to fill up to.',
  trayRothMedicareLineNote:
    'A Medicare surcharge line for a year’s income is set only after that year, once prices are known. So a fill to one stops at the line already published when that year’s money moves, about a year’s rise below the line the year is judged against, and the year stays under it unless prices fall. For years further out, even that published line is still a forecast here, so if prices barely rise, a filled year could land a little over its line.',
  trayRothNeedsStart: 'Roth conversions wait for a first year.',
  trayRothNeedsYears: 'Roth conversions wait for how many years.',
  // The inherited-IRA pace (the Act 5 plan's U17, KTD21). The pilot's drafts, shipped flagged for Briggsy's read. No
  // word says a faster or slower pace helps or costs (R20): the left half's counts say what it does.
  trayPaceTitle: 'Inherited IRA pace',
  trayPaceLawMinimum: 'Only what the law requires',
  trayPaceChosen: 'Even amounts, ending in a year you pick',
  trayPaceYear: 'Last year',
  trayPaceNote: 'Each year takes at least what the law requires, and the law’s last year takes whatever is left.',
  // The spending style (map gap 9, the reacting-spending plan's U6, R18, KTD14; RightCapital's "Retirement Spending" row).
  // The choices are the drawer's own three names (`spendStyleNone`, `spendStyleGuardrails`, `spendStyleFloorCeiling`);
  // each rule's second line, in the list alone (insight 209), says which settings picking it runs. The notes line of a
  // plan that offers no rule names where the hold figure is asked: the Living expenses drawer asks it only once a rule is
  // picked there (R8), so it says so. No word says a style helps or costs, or that spending can't fall below the
  // essentials (R9).
  trayStyleTitle: 'Retirement spending',
  trayStylePlanSettings: 'With your plan’s settings',
  trayStyleUsualSettings: 'With the usual settings',
  trayStyleOwnSettings: 'With this what-if’s own settings',
  trayStyleNeedsHold:
    'Guardrails and Floor and Ceiling need to know how much of your spending has to hold. Living expenses asks it, under Profile → Expenses, once you pick one of them there.',
  // One-time money (the one-time what-if plan's U4, KTD7; RightCapital's "Existing asset sales"). The pilot's drafts,
  // shipped flagged for Briggsy's read. No word says leaving an item out or moving it helps or costs (R4).
  traySectionOneTime: 'One-time money',
  trayOneTimeOut: 'Leave it out',
  trayOneTimeOther: 'A different year',
  trayOneTimeYear: 'Year',
  trayEditTitle: 'Add or remove action items',
  trayEditSections: 'The rows to show',
  trayEditSelectAll: 'Select all',
  trayEditHideNote: 'A row you hide goes back to your plan’s own figure at the next Refresh.',
  trayEditAddNew: 'Add new items',
  trayEditAddLine: 'A spending line',
  traySave: 'Save',
  trayCancel: 'Cancel',
  trayLineTitle: 'A spending line in this what-if',
  trayLineDelete: 'Take it out',
  // --- Act 6 · RC5, the plan list and kept what-ifs (`planListView.ts`, `PlanListDrawer.tsx`) and the two pickers ---
  /** The right picker's name (read by a screen reader; the picker sits over the right half). */
  probabilityComparedLabel: 'What to compare it with',
  /** The pencil beside the right picker: its visible word, and its full name. */
  planListOpenWord: 'Edit',
  planListOpenLabel: 'Edit your list of kept what-ifs',
  planListTitle: 'Your kept what-ifs',
  planListClose: 'Close the list',
  planListDone: 'Done',
  planListEmpty:
    'No what-ifs kept yet. Change something in Action items, press Refresh, then keep it here under a name of its own.',
  planListKeep: 'Keep this what-if',
  planListNameLabel: 'Name for this what-if',
  planListNameConfirm: 'Keep',
  planListRenameConfirm: 'Save the name',
  /** A row's mark when a picker shows it now. */
  planListShownLeft: 'on the left now',
  planListShownRight: 'on the right now',
  planListNameCancel: 'Cancel',
  planListNameEmpty: 'A name is needed to keep it.',
  planListNameTaken: 'Another kept what-if already has that name.',
  planListCopy: 'Copy',
  planListRename: 'Rename',
  planListDelete: 'Delete',
  planListDeleteGo: 'Delete it',
  planListDeleteStay: 'Keep it',
  planListWritesDirty:
    'Keeping, renaming or moving a what-if saves your plan, and your plan has changes you haven’t saved. Save them first from the lock menu at the top.',
  planListWritesSaving: 'Your plan is saving. This list can be changed once that’s done.',
  planListWritesFailed: 'Your last save didn’t finish. Try it again from the lock menu at the top before changing this list.',
  planListWritesNone: 'Your plan can’t be saved yet (an answer is still missing), so a what-if can’t be kept yet.',
  planListFirstNote: 'Your plan isn’t saved on this device yet. Keeping a what-if opens the steps that save it.',
  planListFirstListNote:
    'Your plan isn’t saved on this device yet. These what-ifs are saved with it; keeping another opens the steps that save it.',
  planListKeepEmpty: 'Nothing to keep yet: this what-if changes nothing in your plan.',
  planListKeepRefreshFirst: 'Press Refresh in Action items first: the changes there aren’t worked out yet.',
  planListKeepRecommended:
    'A saved recommendation lives on the Tax Strategies page. Pick New what-if on the left to keep one of your own.',
  planListSaveFailed: 'The list changed in your plan, but saving didn’t finish. The lock menu at the top has Try again.',
  planListRefused: 'That change couldn’t be made: the list moved on before it landed. Your saved plan is as it was.',
  /** A reopened kept what-if, edited and not kept again (the left half's note). */
  probabilityKeptChangedNote: 'Changed since it was kept. Keeping it again from the list replaces the kept one.',
  /** Opening another what-if on the left over an unkept one (the ask's words and its go). */
  probabilityOpenDropsAsk: 'Your what-if isn’t kept. Opening another one drops it; your plan stays as it is.',
  probabilityOpenGo: 'Open the other one',
  /** The lock menu's save or backup steps over an unkept what-if or an open entry (the shell unmounts for them). */
  shellCeremonyWhatIf:
    'Your what-if isn’t kept. Saving or backing up opens its own steps, which drops the what-if; your plan stays as it is. To hold on to it, keep it first from the list beside Your plan.',
  shellCeremonyOpenEntry:
    'You have something open here. Going on closes it: changes you finished stay in your plan, and an entry not yet added is dropped.',
  shellCeremonyGo: 'Go on',
  /** A Keep with no saved plan yet opens the save steps (the shell unmounts for them) while a deposit change in Action
   *  items still waits for the employer's figure: that change was never in the what-if being kept. */
  shellKeepDropsWaiting:
    'A deposit change in Action items still waits for the employer’s figure, so it isn’t in the what-if you’re keeping. Keeping now opens the save steps, which drops that change.',
  oddsChartDescription:
    'The odds of staying work-optional for each year you could stop working, each read against the on-track line.',
  oddsAxisYear: 'Year you stop working',
  oddsSeriesHero: 'Odds with your full spending',
  oddsSeriesFloor: 'Odds on just the essentials',
  oddsSeriesSingle: 'Your odds',
  oddsDipWord: 'doesn’t hold',
  // A chart whose picture failed to load (its own boundary, `ChartBoundary.tsx`): the page's words stand without it.
  chartLoadFailed: 'This chart didn’t load. The figures in words on this page still stand.',
  // --- The year-by-year table (Act 5, U7). The pilot's drafts, shipped flagged for Briggsy's cold read. The heading
  // is bound by `docs/decisions/workbench-one-future.md` §5: steady is never typical, average, expected or median, nor
  // placed in the middle of the range (copyGuard's ONE_FUTURE_BANNED sweeps every workbench string), and the rough
  // view is history's worst start for a retiree with half in stocks, at the plan's market level, never "the worst"
  // and never a floor. ---
  // The answer pinned beside the table (R9): the many-futures answer, the store's own.
  workbenchPinnedLabel: 'Your answer, read across many futures',
  workbenchPinnedWorking: 'Working out your answer…',
  workbenchPinnedRefiguring: 'Being worked out again for your latest change.',
  workbenchViewLegend: 'This future’s market',
  workbenchViewSteady: 'Steady market',
  workbenchViewRough: 'Rough market',
  workbenchSteadyWhat:
    'One future, in a steady market: stocks and bonds each earn the same return every year. It is one future among many, never a forecast; the answer pinned here reads all of them.',
  workbenchApproxNote: 'A figure marked ~ is worked out by the tool. This year’s pay and spending show as you entered them.',
  workbenchMatchNote: 'What’s put into each account includes any employer match.',
  // The pay check's income tax line holds the tax on everything that comes in outside savings, not only pay (the U7
  // review's W1), named by the run's state reading as the money picture names its own tax line ("federal" or "federal
  // and state", `workingLedgerIncomeTaxFederal…`). Where the W step asked the household to ADD its state's tax on pay
  // to W (unpriced, or PA), a second sentence says where that tax went: W is what a working year's Spending shows. Since
  // the yearly yield build's U4 a working year's yield is taxed in the portfolio's increment (`taxPaid`, AE12), never in
  // the pay check's line, so the column's second sentence names it (U5's review; the Maps pair below says the same).
  workbenchPayCheckNoteFederal:
    'In a working year, the pay check’s income tax is the federal income tax on your pay, Social Security, other income and any investment income you entered. The income tax column holds what your savings add: what drawing on them adds, money moved to Roth included, and the tax on what a brokerage account pays.',
  workbenchPayCheckNoteFederalState:
    'In a working year, the pay check’s income tax is the federal and state income tax on your pay, Social Security, other income and any investment income you entered. The income tax column holds what your savings add: what drawing on them adds, money moved to Roth included, and the tax on what a brokerage account pays.',
  workbenchPayCheckStateInW:
    'If your state taxes pay, that tax isn’t in the pay check’s income tax: it belongs in your figure for a working year, which shows under Spending.',
  workbenchPayCheckStatePayInW:
    'Your state’s tax on pay isn’t in the pay check’s income tax: it belongs in your figure for a working year, which shows under Spending.',
  // "Required" sits in Pre-tax moves beside Put in and To Roth, but it is not a move of its own (the U7 review's W7).
  workbenchRequiredNote:
    'Required is the least that must come out of pre-tax savings in a year. It’s paid through what’s taken out, not on top of it; any part the year doesn’t need moves to taxable, and the row says so.',
  // The paired table's Required note: its rows carry no per-year sentence for the part that moved, so no "the row says so".
  workbenchRequiredPairedNote:
    'Required is the least that must come out of pre-tax savings in a year. It’s paid through what’s taken out, not on top of it; any part the year doesn’t need moves to taxable.',
  // The kinds stopgap line (U10 and U13 add kinds); it comes out with its build. (KTD32's yield stopgap left with the
  // yearly yield build's U4, which charges the yield in every year.)
  workbenchKindsMissing: 'Bank accounts aren’t in this table yet: the tool doesn’t take them so far.',
  workbenchColYear: 'Year',
  workbenchLinePay: 'Pay',
  workbenchLineOther: 'Other income',
  workbenchColSocialSecurity: 'Social Security',
  workbenchColSpending: 'Spending',
  workbenchColIncomeTax: 'Income tax',
  workbenchColPayCheck: 'Pay check',
  // As short as the "Tax on pay" it replaced (a header line never wraps, and the widest household has about 80 px to
  // spare at 1280); what it holds, by the run's state reading, is the footnote's (`workbenchPayCheckNote…`).
  workbenchLinePayIncomeTax: 'Income tax',
  workbenchLinePayroll: 'Payroll tax',
  workbenchColFromPay: 'From pay',
  workbenchLineIntoSavings: 'Into savings',
  workbenchLineLeftOver: 'Left over',
  workbenchLineKeptInTaxable: 'Kept in taxable',
  workbenchColHealth: 'Health premiums',
  workbenchLineMarketplace: 'Marketplace plan',
  workbenchLineMedicare: 'Medicare',
  workbenchLineMedicareExtras: 'Medicare extras',
  workbenchColPretaxMoves: 'Pre-tax moves',
  workbenchLineRequired: 'Required',
  workbenchLineToRoth: 'To Roth',
  workbenchSourceTaxable: 'Taxable',
  workbenchSourcePretax: 'Pre-tax',
  workbenchSourceRoth: 'Roth',
  workbenchSourceHsa: 'HSA',
  workbenchLinePutIn: 'Put in',
  workbenchLineTakenOut: 'Taken out',
  workbenchLineSpent: 'Spent',
  workbenchLineLeft: 'Left',
  workbenchSourcesHeading: 'What each savings column holds',
  workbenchSourceNoAccount: 'no account entered; money the plan moves here',
  // A row's sentences (R13's flags and the plan's two known omissions).
  workbenchRowRanOut: 'The money runs out this year in this future.',
  workbenchRowEarlyDraw:
    'This year takes money from a pre-tax account at 59 or younger. The tool charges no early-withdrawal penalty on it; a real withdrawal that young can owe one.',
  // The table's three states, and why it is held back.
  workbenchTableLoading: 'Working out your plan year by year…',
  workbenchTableUpdating: 'Updating: these rows are from before your latest change.',
  workbenchTableError: 'The year-by-year table couldn’t be worked out. Your plan and your answer are untouched.',
  /** The answer itself hit a snag (`compute-error`): the table has nothing to be built on, and the retry is Analysis's. */
  workbenchTableAnswerError: 'Your answer couldn’t be worked out, so there’s no table to show. The Analysis page has Try again.',
  workbenchWithheldNoRun: 'The table needs the same facts your answer does. Your answer names any that are missing.',
  workbenchWithheldNoDate: 'The table waits for your answer’s dates.',
  workbenchWithheldBand: 'Your answer has a date but not the run behind it, so this table can’t be shown for it.',
  // `buildOverlay`'s own condition: no account, no pension or other income stream, no health premium entered. Social
  // Security is not among them, so the words never say the plan has no income (the U7 review's W10).
  workbenchWithheldNoLedger:
    'Your plan has no savings, no pension or other income, and no health premium entered, so there’s no year-by-year table to follow.',
  // --- Retirement → Cash Flows (Act 6 · RC6): RightCapital's year table, its folder tabs, its selects and its drills.
  // Every figure is one field of the run's row; no total of B9's own making is printed (the pilot's call, b9-6). ---
  cashFlowsTabsLabel: 'Cash flow tables',
  cashFlowsTabSummary: 'Summary',
  cashFlowsTabAccounts: 'Accounts',
  cashFlowsPlanLabel: 'Plan shown',
  cashFlowsPickPaired: 'Your plan beside the what-if',
  cashFlowsDownload: 'Download',
  cashFlowsDownloadLabel: 'Download this table as a spreadsheet file (CSV)',
  cashFlowsBreadcrumbLabel: 'Where you are in the table',
  cashFlowsBandIn: 'Cash inflows',
  cashFlowsBandOut: 'Cash outflows',
  cashFlowsBandOwn: 'Also in this plan',
  cashFlowsGroupIncome: 'Income inflows',
  cashFlowsGroupDistribution: 'Planned distribution',
  cashFlowsGroupExpenses: 'Expenses',
  cashFlowsGroupSaving: 'Planned saving',
  cashFlowsColAge: 'Age',
  cashFlowsColRun: 'Plan',
  cashFlowsColHsaSpent: 'HSA, spent on care',
  // Held in two lines, "Pay check’s" over "income tax" (two no-break spaces, \u00a0): left free, the narrow figures under it
  // broke the header into three or four lines at his 1440 window (milestone 1's review, known input (c)). Every word
  // stays: the plan's settled heading, never a second "Income tax" (RC6).
  cashFlowsColPayIncomeTax: 'Pay\u00a0check’s income\u00a0tax',
  cashFlowsColRmdMoved: 'Required, moved to taxable',
  cashFlowsColIrmaa: 'Income surcharge, part of Medicare',
  // Gap 4's U10 (R10, KTD8): the year's loan payments, a part of Spending (the row's `spending` holds them), never on top.
  cashFlowsColLoanPayments: 'Loan payments, part of Spending',
  cashFlowsLoanNote:
    'Loan payments are part of Spending, not added on top of it. A loan’s payment stays the same number of dollars, so in today’s dollars it shrinks each year until the loan is paid off.',
  // After it, where a loan carries an early payoff year (`TableMeta.loanPaidOffEarly`): that year's cell holds the lump,
  // never a payment (b9-56, the loan half's review).
  cashFlowsLoanPaidOffEarlyNote: 'In the year a loan is paid off early, this holds what was still owed on it, paid at once.',
  cashFlowsColNotKept: 'Income not kept',
  cashFlowsColShortYear: 'Short year',
  cashFlowsShortYear: 'Runs out',
  cashFlowsColTotal: 'Total',
  cashFlowsAccountsLabel: 'Accounts table',
  cashFlowsAccountsEnd: 'Ending balance by account',
  cashFlowsAccountsDeposits: 'Additions to accounts',
  cashFlowsAccountsWithdrawals: 'Withdrawals from accounts',
  cashFlowsAccountsRmd: 'Required withdrawals',
  cashFlowsAccountsConversions: 'Roth conversions',
  cashFlowsYearNotesHeading: 'Notes by year',
  cashFlowsEndTotalNote: 'Total is the tool’s own sum of the year-end balances shown beside it.',
  // Each inherited IRA's group on Required withdrawals (the Act 5 plan's U13), under its account's name.
  cashFlowsInheritedRequired: 'Required',
  cashFlowsInheritedTaken: 'Taken out',
  cashFlowsInheritedBooked: 'Already out',
  cashFlowsInheritedMovedShort: 'Moved to taxable',
  cashFlowsInheritedRequiredNote:
    'An inherited IRA’s Required is the least the law says must come out of it in a year; in its last year, that is everything left. What is taken out follows the pace set for it and is never less. Any part the year doesn’t need moves to taxable.',
  cashFlowsInheritedBookedNote:
    'Already out is money that came out of an inherited IRA before the balance you entered for it. It counts as that year’s income, but it was no longer in the account.',
  // An inheritance or gift (gap 5's U5, KTD9): RightCapital's Other Inflows, its total and each item by the household's
  // own name in the drill (the item's name is its header there), the same total kept in taxable under Planned saving,
  // and the Additions table's taxable line. Shipped flagged for Briggsy's read.
  cashFlowsGroupOther: 'Other inflows',
  cashFlowsColOneTime: 'Inheritances and gifts',
  cashFlowsColOneTimeKept: 'Inheritances and gifts, kept in taxable',
  cashFlowsColOneTimeTaxable: 'Taxable, from inheritances and gifts',
  cashFlowsOneTimeNote:
    'An inheritance or gift is counted as you entered it, at the end of its year: none of it pays that year’s bills. It goes into your taxable savings, so on the Summary it also shows under Planned saving, kept in taxable. In a future where your savings run out first, none of it is counted.',
  // The same columns and note on a plan holding a home sale (gap 5's U11): named by the kinds the plan holds, so a sale's
  // kept money is never called a gift (`oneTimeMixOf` in `tableRun.ts` picks the set).
  cashFlowsColOneTimeSale: 'Kept from home sales',
  cashFlowsColOneTimeKeptSale: 'Kept from home sales, in taxable',
  cashFlowsColOneTimeTaxableSale: 'Taxable, kept from home sales',
  cashFlowsOneTimeNoteSale:
    'Money kept from a home sale is counted as you entered it, at the end of its year: none of it pays that year’s bills, not even the tax on the sale. It goes into your taxable savings, so on the Summary it also shows under Planned saving, kept in taxable. In a future where your savings run out first, none of it is counted.',
  cashFlowsColOneTimeBoth: 'Inheritances, gifts and home sales',
  cashFlowsColOneTimeKeptBoth: 'Inheritances, gifts and home sales, kept in taxable',
  cashFlowsColOneTimeTaxableBoth: 'Taxable, from inheritances, gifts and home sales',
  cashFlowsOneTimeNoteBoth:
    'An inheritance, a gift or money kept from a home sale is counted as you entered it, at the end of its year: none of it pays that year’s bills. It goes into your taxable savings, so on the Summary it also shows under Planned saving, kept in taxable. In a future where your savings run out first, none of it is counted.',
  // The same three notes under "Your plan beside the what-if", whose table has no Planned saving column to point at
  // (the one-time what-if plan's U5 card).
  cashFlowsOneTimeNotePaired:
    'An inheritance or gift is counted as you entered it, at the end of its year: none of it pays that year’s bills. It goes into your taxable savings. In a future where your savings run out first, none of it is counted.',
  cashFlowsOneTimeNotePairedSale:
    'Money kept from a home sale is counted as you entered it, at the end of its year: none of it pays that year’s bills, not even the tax on the sale. It goes into your taxable savings. In a future where your savings run out first, none of it is counted.',
  cashFlowsOneTimeNotePairedBoth:
    'An inheritance, a gift or money kept from a home sale is counted as you entered it, at the end of its year: none of it pays that year’s bills. It goes into your taxable savings. In a future where your savings run out first, none of it is counted.',
  // A home sale's taxed slice in the Income drill (KTD9): income with no money moved, its tax inside Income tax.
  cashFlowsHomeSaleTaxed: 'Home sale gain counted for tax',
  cashFlowsHomeSaleTaxedNote:
    'Home sale gain counted for tax is the part of a sale’s gain above what’s left out of tax. It counts as that year’s income, so its tax is inside Income tax, but it isn’t money coming in: the money is what was kept, under Other inflows.',
  // The year's yield in the Income drill (the yearly yield build's U5, R23; KTD17), on the home sale's pattern above: income
  // with no money moved, its tax inside Income tax. Tax-free interest is left out of the figure. PILOT-DRAFTED, shipped flagged.
  // The U6 fix round: the header says the money stays in the account (M35; the note now sits directly under the table,
  // `CfView.tableNotes`), and the note's first sentence holds whether or not a brokerage account was entered (M36: the
  // run charges the yield on the whole taxable balance, money it moved there included).
  cashFlowsYieldTaxed: 'Interest and dividends kept in the account (counted for tax)',
  cashFlowsYieldTaxedNote:
    'Interest and dividends kept in the account are what the money in Taxable pays in the year: any brokerage account you entered, and money the plan moves there, such as required withdrawals you don’t spend. They count as that year’s income, so their tax is inside Income tax, but the tool doesn’t count them as money coming in: it keeps them in the account, as if reinvested, so they’re already part of its growth. Tax-exempt interest isn’t in this figure.',
  cashFlowsPairedNote: 'Each year shows your plan’s row over the what-if’s, each named. The what-if is the one open on Analysis.',
  /** The steady sentence over a table that isn't your plan alone (a what-if's, or the paired form): the answer pinned
   *  above is your plan's, never this table's run. */
  cashFlowsSteadyWhatOther:
    'One future, in a steady market: stocks and bonds each earn the same return every year. It is one future among many, never a forecast; the answer pinned here reads your plan across all of them.',
  // --- Retirement → Cash Flows → Maps (Act 6 · RC20): one year of the shown run's rows as a flow of money in and out
  // (RightCapital's Sankey) or as tiles (its Breakdown). Every amount is a figure the Summary prints for that year, or a
  // sum of those, named; the employer's deposits and the moves inside savings stay off the map, said so. ---
  cashFlowsTabMaps: 'Maps',
  mapsViewLabel: 'Map view',
  mapsViewFlow: 'Flow',
  mapsViewBreakdown: 'Breakdown',
  mapsYearLabel: 'Year shown',
  mapsWorkStops: 'Work stops',
  mapsTotalIn: 'Total inflows',
  mapsTotalOut: 'Total outflows',
  mapsGroupTaxes: 'Taxes',
  mapsGap: 'Not explained by the year’s figures',
  mapsGapNote:
    'This year’s money in and money out don’t match. The difference shows as “Not explained by the year’s figures” rather than being hidden.',
  mapsRoundingNote: 'Each figure is rounded down to the dollar, so the two totals can differ by a few dollars.',
  mapsEmployerNote:
    'Into savings is your own money put away. Any deposits from your employer go straight into the accounts and aren’t your cash, so the map leaves them out; the Accounts tab’s Additions to accounts shows each account’s whole deposit.',
  mapsRmdOff: 'The part of the required withdrawal that moved to taxable stays inside your savings, so it isn’t on the map.',
  // A Sankey narrower than the laptop tier can't print its names beside its flows without them meeting (the RC20 review
  // measured collisions at 820 and 900 px): below it the same figures show as tiles.
  mapsPhoneTiles: 'On a narrower window the map shows as tiles: the same figures as the flow.',
  // The Summary's words where they name a table or a column, worded for Maps (one year's figures, no rows).
  // An inherited IRA's withdrawal beyond the year's need (the Act 5 plan's U13): drawn, so the sentence says where.
  mapsInheritedMoved:
    'Part of an inherited IRA’s withdrawal was more than this year needed. It stays in your savings, so the map shows it going out again, moved to taxable.',
  // An inheritance or gift's year (gap 5's U5): drawn coming in under Other inflows and going out under Planned saving.
  mapsOneTimeKept:
    'An inheritance or gift arrives at the end of its year, so none of it pays this year’s bills. It goes into your savings, so the map shows it going out again, kept in taxable.',
  // …named by the kinds that bring money in that year (gap 5's U11).
  mapsOneTimeKeptSale:
    'Money kept from a home sale arrives at the end of its year, so none of it pays this year’s bills, the tax on the sale included. It goes into your savings, so the map shows it going out again, kept in taxable.',
  mapsOneTimeKeptBoth:
    'An inheritance, a gift or money kept from a home sale arrives at the end of its year, so none of it pays this year’s bills. It goes into your savings, so the map shows it going out again, kept in taxable.',
  mapsKindsMissing: 'Bank accounts aren’t in these figures yet: the tool doesn’t take them so far.',
  mapsPayCheckNoteFederal:
    'In a working year, the pay check’s income tax is the federal income tax on your pay, Social Security, other income and any investment income you entered. The Income tax figure holds what your savings add: what drawing on them adds, money moved to Roth included, and the tax on what a brokerage account pays.',
  mapsPayCheckNoteFederalState:
    'In a working year, the pay check’s income tax is the federal and state income tax on your pay, Social Security, other income and any investment income you entered. The Income tax figure holds what your savings add: what drawing on them adds, money moved to Roth included, and the tax on what a brokerage account pays.',
  mapsUpdating: 'Updating: these figures are from before your latest change.',
  mapsSourcesHeading: 'What each savings source holds',
  // --- A fact's words where a Profile card or Health Care's tray prints it (Act 5, U8's facts page, which RC13b retired;
  // these outlived it). Facts read exactly (R11): no "~" and no "about" on a figure the household gave. ---
  workbenchFactsEdit: 'Edit',
  workbenchFactBlank: 'Left blank',
  /** The out-of-pocket card's row under a budget while its figure is owed (`budgetOopOwed`): W's own form
   *  (`assumptionWorkingCostUnanswered`), so the card the still-needed door opens says the answer waits for it. */
  profileMedicalOwed: 'Not given yet. With a budget, your answer waits for it.',
  // --- The lever rail (Act 5, U15; since Act 6 · RC4b the Action Items tray reads these words). A what-if is a copy of the plan with some choices changed; it
  // reads beside the plan on the same futures. The words speak each run's count under its own name and never say a
  // change helps or costs (R20). The pilot's drafts, shipped flagged for Briggsy's read. ---
  workbenchRailPlanLabel: 'Your plan',
  workbenchRailWhatIfLabel: 'This what-if',
  workbenchRailEmptyReading: 'No change yet. Change something under “Changes to try” and it shows here.',
  workbenchRailWorking: 'Working this out…',
  workbenchRailError: 'This what-if couldn’t be worked out. Your plan is untouched.',
  workbenchRailUpdating: 'Updating: this is from before your latest change.',
  workbenchRailNoCount: 'No reading: a fact it needs is missing.',
  workbenchRailFloorUnread:
    'Your answer’s date is figured on essentials-only spending, and this what-if changes only extra lines, so its odds can’t move from your plan’s.',
  workbenchRailPlanValueNone: 'Your plan: none',
  // The stop year.
  workbenchRailStopLabel: 'The year work stops',
  workbenchRailStopNote: 'A stop year can be tried here but not applied: your plan’s stop year is your answer’s date, which the tool works out.',
  // Spending.
  workbenchRailSpendTitle: 'Spending',
  workbenchRailSpendTotalLabel: 'Spending, dollars a year',
  workbenchRailSpendUnnamed: 'A budget line saved before lines had their own mark can’t be changed here.',
  workbenchRailAddLineNeeds: 'A new line needs its dollars a year and a first year.',
  workbenchRailLineNew: 'Added in this what-if.',
  workbenchRailDepositsSpent: 'Money no longer deposited counts as spent in this what-if, not saved.',
  workbenchRailEmployerLabel: 'The employer’s yearly deposit at this amount',
  workbenchRailEmployerWaiting: 'This change waits for the employer’s figure at the lower deposit.',
  // The mix.
  workbenchRailMixTitle: 'How your savings are invested',
  workbenchRailMixStocks: 'Stocks, %',
  workbenchRailMixBonds: 'Bonds, %',
  workbenchRailMixCash: 'Cash, %',
  // A mix the tray holds and has not made a lever (`mixCommit`): Refresh and Apply stop on these words.
  workbenchRailMixNeedsAll: 'Stocks, bonds and cash each need a figure.',
  workbenchRailMixPartRange: 'Each part has to be from 0 to 100.',
  workbenchRailMixNote:
    'A mix can be tried here but not applied: each account’s own mix is set on Profile’s Net Worth page, and your plan runs on their blend.',
  // Roth conversions.
  workbenchRailRothTitle: 'Roth conversions',
  workbenchRailRothNone: 'None',
  workbenchRailRothAmount: 'A set amount each year',
  /** Gap 6's U7: the Roth row's third choice, a fill to a line the row's picker names. */
  workbenchRailRothFill: 'Fill up to a line',
  // Gap 6's lines a Roth plan can fill to (`ConversionLine`, KTD2), each named once (`rothLinePlan.ts`'s exhaustive
  // `CONVERSION_LINE_NAME_KEY`). The full vocabulary, the two the tray does not offer included, so a saved line always
  // has its words. Shipped flagged for Briggsy's read (gap 6, U3).
  conversionLineBracket10: 'the top of the 10% tax bracket',
  conversionLineBracket12: 'the top of the 12% tax bracket',
  conversionLineBracket22: 'the top of the 22% tax bracket',
  conversionLineBracket24: 'the top of the 24% tax bracket',
  conversionLineBracket32: 'the top of the 32% tax bracket',
  conversionLineBracket35: 'the top of the 35% tax bracket',
  conversionLineMedicare1: 'the first Medicare surcharge line',
  conversionLineMedicare2: 'the second Medicare surcharge line',
  conversionLineMedicare3: 'the third Medicare surcharge line',
  conversionLineMedicare4: 'the fourth Medicare surcharge line',
  conversionLineMedicare5: 'the fifth Medicare surcharge line',
  conversionLineMarketplaceLimit: 'the income limit for the marketplace discount',
  // Withdrawal order.
  workbenchRailOrderTitle: 'Withdrawal order',
  // The marketplace regime, named as the rules line, the Apply line and the Roth notes name it (the register's *The rules
  // line's door lands on the comparison…* (h): one mechanism had four names; "Help with marketplace premiums" also read as
  // help the household gets, not the rules its choices pick).
  workbenchRailAcaTitle: 'Marketplace discount',
  // Apply.
  workbenchRailApply: 'Apply to my plan',
  workbenchRailApplyEmpty: 'Nothing to apply yet.',
  workbenchRailApplyWaiting: 'Apply waits until this what-if is worked out on your latest answer.',
  workbenchRailApplyDone: 'Applied. Your plan now holds these changes. Save your plan to keep them.',
  // Apply from the Recommended pick: the household's own what-if comes back on its side (never dropped by a mode), so
  // "these changes" would point at it; the words name the recommendation's, and say where the own what-if now stands.
  workbenchRailApplyDoneRec: 'Applied. Your plan now holds the recommendation’s changes. Save your plan to keep them.',
  workbenchRailApplyOwnStays: 'Your own what-if is still open, now tried on your plan with those changes in it.',
  workbenchRailApplyWithheldStop:
    'Apply waits: this what-if holds a stop year, which can be tried here but not applied. Put the stop year back to the plan and the rest applies exactly as compared.',
  workbenchRailApplyWithheldMix:
    'Apply waits: this what-if holds a mix, which can be tried here but not applied. Put the mix back to the plan and the rest applies exactly as compared.',
  workbenchRailApplyWithheldBoth:
    'Apply waits: this what-if holds a stop year and a mix, which can be tried here but not applied. Put both back to the plan and the rest applies exactly as compared.',
  // A kept what-if's rule on a plan with no budget and no hold figure (`applyState`; map gap 9's KTD14): the what-if
  // runs with no rule, so "can be tried here" would be false. It names the missing answer in the tray's own words
  // (`trayStyleNeedsHold`), where it is asked, and the way back. Its own line, never that notes line again: the style's
  // row already prints it in the same tray.
  workbenchRailApplyWithheldStyle:
    'Apply waits: this what-if holds a spending style that can’t run on your plan yet, because your plan doesn’t say how much of your spending has to hold. Pick the style in Living expenses, under Profile → Expenses, which asks that. Or put the spending style back to the plan and the rest applies exactly as compared.',
  // "Differ", never which way (build 2's whole-file review, round 1, F3): R16 bans naming the credit's direction, and the
  // plan's note asked only that the answer differs from the comparison.
  workbenchRailApplyLeftOver:
    'Applying this moves your spending, so your figure for a working year stays as you gave it and needs confirming again. Until you confirm it, your answer counts none of the left over from pay as saved, so it can differ from this comparison.',
  // The same note by what the applied plan's figure can still do (`LEFT_OVER_STOPS_NOTE`, railChrome.ts; build 2's
  // whole-file review, round 3). Spending ROSE: the figure's row offers no confirm, so the act is "update" (his
  // 2026-11-09 ruling)…
  workbenchRailApplyLeftOverUpdate:
    'Applying this moves your spending, so your figure for a working year stays as you gave it and needs an update. Until you update it, your answer counts none of the left over from pay as saved, so it can differ from this comparison.',
  // …and where the new spending leaves the first working year short, or with exactly nothing over, no "until": an update
  // brings none of the left over back. The second sentence on is the waiting line's own
  // (`assumptionWorkingYearCheckLeftOverWaitingUpdateShort` / `…UpdateNone`), so the tray and Settings say one thing.
  workbenchRailApplyLeftOverUpdateShort:
    'Applying this moves your spending, so your figure for a working year stays as you gave it and needs an update. Your answer then counts none of the left over from pay as saved. Updating your figure to what your spending figures come to, or more, won’t change that, because at that cost your first working year comes up short. So your answer can differ from this comparison.',
  workbenchRailApplyLeftOverUpdateNone:
    'Applying this moves your spending, so your figure for a working year stays as you gave it and needs an update. Your answer then counts none of the left over from pay as saved. Updating your figure to what your spending figures come to, or more, won’t change that, because at that cost your first working year has nothing left over. So your answer can differ from this comparison.',
  // The other direction (build 2's whole-file review, round 2): the plan counts none today though "All of it" is stored
  // (its question was hidden, or its working-year figure was out of date), a what-if carries only the PLAN's credit
  // (U14), and this bundle leaves an applied plan that does count it. "Differ", never which way (R16). True beside
  // Apply and after the press, where it rides Apply's own words.
  workbenchRailApplyLeftOverStarts:
    'This comparison counts none of the left over from pay as saved. Once this is applied, your answer does count it, because you said all of it is saved, so your answer can differ from this comparison.',
  workbenchRailApplyReadOnly: 'This tab can try changes but not apply them.',
  // The saved recommendation's row (R22).
  workbenchRailRecLeave: 'Back to my own changes',
  workbenchRailRecShowing: 'Showing the saved recommendation beside your plan. It can’t be changed here.',
  workbenchRailRecStale:
    'Your plan or the rules have changed since this recommendation was saved, so it isn’t tried here. A fresh one can be found on the Tax Strategies page.',
  workbenchRailRecOld:
    'This recommendation was saved before the tool kept its Roth conversion plan, so it can’t be tried here as it was recommended. A fresh one can be found on the Tax Strategies page.',
  workbenchRailRecRothNone: 'none',
  // Refusals, by name.
  workbenchRailRefusedDuplicate: 'This what-if changes one thing twice, so it isn’t run.',
  workbenchRailRefusedAllRetired: 'Everyone has stopped work, so there is no stop year to change.',
  workbenchRailRefusedLineGone: 'A spending line this what-if changes is no longer in your plan, so it isn’t run.',
  // Gap 4's U9 (KTD13): the plan line's repeat moved after the what-if was kept, so its amount means something else now.
  workbenchRailRefusedLineRepeat:
    'A spending line this what-if changes now repeats on a different schedule in your plan, so it isn’t run.',
  // Gap 4's review, leftover (a): a repeating line's plan start moved after the what-if was kept, so its charge years would shift.
  workbenchRailRefusedLineStart:
    'A spending line this what-if changes repeats, and it now starts in a different year in your plan, so the years it’s charged would shift. It isn’t run.',
  workbenchRailRefusedLineThere: 'A line this what-if adds is already in your plan, so it isn’t run.',
  workbenchRailRefusedNoBudget: 'Your plan has no budget lines, so a line can’t be added or changed here; the one spending figure can.',
  workbenchRailRefusedTotalOnBudget: 'Your plan’s spending is set by its budget lines, so the one figure can’t be changed here; the lines can.',
  workbenchRailRefusedBudgetDropped:
    'This what-if takes out every budget line, which the tool can’t run. Keep at least one line in it.',
  workbenchRailRefusedAccountGone: 'An account this what-if changes is no longer in your plan, so it isn’t run.',
  workbenchRailRefusedOwnerRetired: 'Deposits are changed only for someone still working, so this what-if isn’t run.',
  workbenchRailRefusedEmployerField: 'An employer figure doesn’t apply to that account, so this what-if isn’t run.',
  workbenchRailRefusedTakesNoDeposits: 'That account can’t take new deposits, so this what-if isn’t run.',
  workbenchRailRefusedPaceNotInherited: 'That account isn’t an inherited IRA, so this what-if isn’t run.',
  workbenchRailRefusedPaceYear: 'The chosen last year falls outside this year to the year the law says the inherited IRA must be empty, so this what-if isn’t run.',
  workbenchRailRefusedOverLimit:
    'These deposits go over the yearly limit for one person’s accounts together, so the tool would trim them. Lower one of them to try it.',
  workbenchRailRefusedPersonGone: 'A person this what-if changes is no longer in your plan, so it isn’t run.',
  workbenchRailRefusedClaimed: 'Social Security has already started for them, so its age can’t be changed.',
  workbenchRailRefusedClaimPast: 'That age has already passed, so Social Security can’t start then.',
  workbenchRailRefusedNoSeed: 'This what-if waits for your answer’s first run.',
  workbenchRailRefusedFutures: 'This what-if couldn’t be read on the same futures as your plan, so no comparison is shown.',
  /** The one-time what-if plan's KTD6: a one-time lever on an item no longer in the plan (R6). Names no item (it is gone;
   *  the lever keeps only its id). U4's draft with "a" before "gift" and "home sale": copyGuard reads a clause that opens
   *  on "gift" as the directive verb. Shipped flagged for Briggsy's read. */
  workbenchRailRefusedOneTimeGone: 'An inheritance, a gift or a home sale this what-if changes is no longer in your plan, so it isn’t run.',
  // The paired form.
  workbenchPairToRoth: 'Moved to Roth',
  workbenchPairRequired: 'Required withdrawal',
  workbenchPairEndTotal: 'All savings at year’s end',
  // --- Retirement → Analysis → Confidence (Act 6 · RC7; `confidenceView.ts`): the plan's fan full size, its named
  // moments, and on the retired route how many futures have run out of money by each age. A share of futures is said
  // "about N in 100 futures", never a percent and never "0 in 100" while any future runs out (the slots below). ---
  confidenceTab: 'Confidence',
  confidenceChartTitle: 'Range of balances, your plan',
  confidenceRunOutName: 'Futures run out by this age',
  confidenceRunOutStopgap:
    'How many futures run out of money by each age will show here once your plan is read in full at the year you stop working.',
  // The share words with no count in them (`RunOutShareKind`); the counted kinds are slots (the numeric channel). A share
  // of none is never "no future" (a sample's zero is a bound, the false certainty the 10-of-10 clamp refuses): it reads
  // as `confidenceShareFewer`, true of any sample with none run out.
  confidenceShareEvery: 'every future',
  // --- Tax → Tax Strategies (Act 6 · RC8; `strategiesView.ts`, `summaryView.ts`, `taxRunsView.ts`): the solve's page.
  // The Strategies tab finds the recommendation; Summary, Comparison and Details read it. A one-future chart or table
  // names its market (steady or rough) in its title, so a single path is never read as the odds. ---
  taxStratTabsLabel: 'Tax strategy views',
  taxStratTabStrategies: 'Strategies',
  taxStratTabSummary: 'Summary',
  taxStratTabComparison: 'Comparison',
  taxStratTabDetails: 'Details',
  // --- Tax → Tax Strategies → Calibration (gap 6's U8, `calibrationView.ts`): each year's income against the lines it is
  // weighed against, with the plan's conversions and without them. The plan as it stands, before any solve, on both
  // routes. Every figure leans the cautious way: income and an overage round up, a gap under a line rounds down, and a gap
  // is a gap in that income, never an amount to add or convert (R12). The pilot's words, shipped flagged for Briggsy's
  // read. ---
  taxStratTabCalibration: 'Calibration',
  calibrationChartBrackets: 'Tax brackets',
  calibrationChartMedicare: 'Medicare surcharge lines',
  calibrationChartMarketplace: 'Marketplace income limit',
  calibrationTitleBrackets: 'Taxable income against the tax bracket tops',
  calibrationTitleMedicare: 'Income for Medicare against the surcharge lines',
  calibrationTitleMarketplace: 'Income for the marketplace against its discount limit',
  /** The plan's own area: with its conversions where it holds a Roth plan, else the plan alone. */
  calibrationWith: 'Your plan, with its conversions',
  calibrationWithout: 'Your plan without its conversions',
  calibrationPlanAlone: 'Your plan',
  calibrationLimitEnd: 'Limit',
  calibrationWaiting: 'Working out your plan year by year…',
  /** The guard a gap under the marketplace limit or a Medicare aim carries in its own sentence (gap 6's U11, insight 162:
   *  a reader nets the figure beside it): the gap is income, and a conversion's tax draws can count as income too. Said
   *  ONCE per readout, on whichever chart it sits: after the gap under the marketplace limit wherever the readout names
   *  one (the cliff a reader can reach: U11 round 3 found it bare in 61% of such readouts when the guard followed a
   *  Medicare gap $150,000 away), else after its last gap under a Medicare aim. "Even part of that": the runs cross at
   *  72% to 98% of the printed gap (round 3). Shipped flagged for Briggsy's read. */
  calibrationGapGuard:
    'That is income, not an amount to convert: the tax on a conversion is paid from savings that can count as income too, so converting even part of that can put the year over.',
  calibrationError: 'Your plan’s years couldn’t be worked out just now.',
  calibrationWithoutFailed: 'The run without your conversions couldn’t be worked out just now, so only your plan is drawn.',
  calibrationTrayRoth: 'Your action items hold a Roth change that isn’t applied. This page draws your plan as it stands.',
  // The bracket chart's income is the ledger's `bracketIncome` (gap 6's U6): ordinary taxable income, long-term gains
  // stacked above it and taxed at their own rates, so it can sit below the return's whole taxable income.
  calibrationBracketsNote:
    'Taxable income here is what the ordinary tax brackets apply to, after deductions. Long-term gains and qualified dividends are taxed on top of it at their own rates.',
  calibrationMarketplaceNote:
    'A year at the limit keeps its discount. One dollar over it loses the whole year’s discount.',
  // The Medicare and marketplace charts' incomes, defined as the bracket chart's is (the Tier 2 Calibration leftovers'
  // (e), b9-34: "Income for Medicare in 2035: ~$10,545" read as what the couple would live on, and of the page's three
  // incomes only the brackets' was defined). Each is the engine's own sum: `irmaaMagi` (AGI plus tax-free interest) and
  // `acaMagi` (that plus the untaxed part of Social Security, so all of it), `src/engine/healthOverlay.ts`. Flagged for
  // his read.
  calibrationMedicareIncomeNote:
    'Income for Medicare here is your income for tax before deductions, plus any tax-free interest. It isn’t what you live on: money drawn from a Roth account isn’t in it, and a sale from a brokerage account counts only its gain.',
  calibrationMarketplaceIncomeNote:
    'Income for the marketplace here is your income for tax before deductions, plus any tax-free interest and all of your Social Security. It isn’t what you live on: money drawn from a Roth account isn’t in it, and a sale from a brokerage account counts only its gain.',
  // Council `wf_02dc59f7-de3` step 2: shown where a year of the chart sits at the limit. Flagged for Briggsy's read.
  calibrationMarketplaceFillNote: 'Your plan fills a year to the limit as if that year’s income were known to the dollar.',
  calibrationLinesLabel: 'Where this year’s income sits',
  // The working route's stopgap (plan RC8): the solve runs on the all-retired route only (`solveDispatch.ts`), so a plan
  // with working years ahead gets this line and no goal picker or Find button, and of the other tabs only Calibration
  // (gap 6's U8: it reads the plan, not a solve). Snapshot's card reads it too.
  taxStratWorkingRoute:
    'B9 works out a withdrawal and Roth strategy once everyone in the plan has stopped working; that build comes next.',
  taxStratTopTitle: 'Top strategies',
  taxStratAsk:
    'Pick a goal, and B9 compares withdrawal orders and Roth conversion plans to find the strategy that does the most for it.',
  taxStratFind: 'Find the best strategy',
  taxStratAnswerWaiting: 'Your plan’s answer is still being worked out. Once it lands, this can run.',
  taxStratCalculating: 'Calculating',
  taxStratWinner: 'Winner',
  taxStratHeroAverage: '(average across futures)',
  taxStratLevers: 'What it changes',
  taxStratNoConversion: 'No Roth conversions',
  taxStratRowWinner: 'Recommended',
  taxStratRowRunnerUp: 'Runner-up',
  taxStratRowBaseline: 'Your plan today',
  taxStratRowBaselineRunnerUp: 'Your plan today, the runner-up',
  taxStratRowNearTie: 'Too close to call apart',
  // The near-tie on the SURVIVAL grade axis (a plan that is not over-funded, `gradeAxisFor`): the call is on the odds the
  // money lasts, not on the dollar figures printed beside it, which can sit well apart.
  taxStratRowNearTieOdds: 'Too close to call apart on the odds the money lasts',
  taxStratListStrategy: 'Strategy',
  taxStratMetricLeaveMore: 'Left to your heirs, after taxes',
  taxStratMetricPayLessTax: 'Lifetime tax and health premiums',
  taxStratMetricPayLessTaxUnpriced: 'Lifetime income tax',
  taxStratListCaption: 'The recommended strategy, the runner-up and your plan today, each with its average across futures.',
  taxStratWaiting: 'This view fills in once the Strategies tab has found a strategy.',
  taxStratToStrategies: 'Go to Strategies',
  taxStratSameAsPlan: 'The recommended strategy is your plan as it stands, so there is nothing to compare year by year.',
  taxStratSummaryTitle: 'Summary of the recommendation',
  taxStratSummaryDescription:
    'Two bars: the recommended strategy’s average across futures beside your plan today’s, each with its value printed above it.',
  taxStratMarketLabel: 'Market',
  taxStratPlanLabel: 'Strategy shown',
  taxStratChartAssets: 'Invested assets',
  taxStratChartTax: 'Income tax',
  taxStratChartRmd: 'Required withdrawals',
  taxStratChartWithdrawals: 'Withdrawals',
  taxStratChartConversions: 'Roth conversions',
  taxStratSourceTaxable: 'Taxable',
  taxStratSourcePretax: 'Pre-tax',
  taxStratSourceRoth: 'Roth',
  taxStratSourceHsa: 'HSA',
  taxStratSourceInherited: 'Inherited IRAs',
  // Invested assets count pre-tax money at its full balance; the leave-more figure on Strategies is what heirs keep after the
  // tax on it, so a strategy that converts can hold less here and still leave more (insight 160: explain the figure).
  taxStratAssetsNote:
    'Invested assets count pre-tax savings at their full balance, before the income tax owed when the money comes out. A strategy that moves money to Roth pays that tax sooner, so it can hold less here and still leave more after tax.',
  taxStratStackOrder: 'Stacked from the bottom: taxable (solid), pre-tax (hatched), Roth (dotted), HSA (lined).',
  taxStratStackOrderInherited:
    'Stacked from the bottom: taxable (solid), pre-tax (hatched), Roth (dotted), HSA (lined), inherited IRAs (zigzag).',
  taxStratRunsWaiting: 'Working out both strategies year by year…',
  taxStratRunsError: 'These year-by-year runs couldn’t be worked out just now.',
  taxStratDetailsTitle: 'Details',
  taxStratTableLabel: 'Table',
  taxStratTableWithdrawals: 'Withdrawal and conversion',
  taxStratTableMedicare: 'Medicare premium',
  taxStratColYear: 'Year',
  taxStratColAge: 'Age',
  taxStratColConversion: 'Moved to Roth',
  taxStratColFromTaxable: 'From taxable',
  taxStratColFromPretax: 'From pre-tax',
  taxStratColFromRoth: 'From Roth',
  taxStratColTaxableEnd: 'Taxable at year’s end',
  taxStratColPretaxEnd: 'Pre-tax at year’s end',
  taxStratColRothEnd: 'Roth at year’s end',
  // Gap 3's review: a household holding an inherited IRA. Without these the table showed near-zero withdrawals in years
  // the inherited IRA paid, and taxable rising from nothing in the year the law emptied it.
  taxStratColFromInherited: 'From inherited IRAs',
  taxStratColInheritedEnd: 'Inherited IRAs at year’s end',
  taxStratDetailsInheritedNote:
    'From inherited IRAs counts what they paid toward the year. Any part of a withdrawal the year doesn’t need moves to taxable savings, so Taxable at year’s end includes it.',
  // The comparison's required-withdrawals line is the household's own: each inherited IRA keeps its pace on both sides.
  taxStratRmdInheritedNote:
    'This counts the required withdrawals from your own pre-tax savings. The inherited IRAs’ required withdrawals aren’t in it; Retirement → Cash Flows → Accounts → Required withdrawals shows them.',
  // The ledger records each year's income for the Medicare bill two years later (the lookback, `irmaaIncome`), so the row's
  // income never sets the same row's bill.
  taxStratColIrmaaIncome: 'This year’s income, which sets the Medicare bill two years later',
  taxStratColIrmaaLine: 'That bill’s surcharge starts above',
  // The bill columns are the row's own year's bill (set by the income two rows up), never "that bill" two years on.
  taxStratColMedicareBase: 'This year’s Medicare premium before the surcharge',
  // Never "This year's income surcharge": beside the first column it reads as the surcharge this year's income sets.
  taxStratColSurcharge: 'This year’s surcharge, set by income two years earlier',
  taxStratColMedicareTotal: 'This year’s Medicare premium in all',
  taxStratMedicareNone: 'No Medicare years in this run.',
  // --- Retirement → Social Security (Act 6 · RC9; `socialSecurityView.ts`): a few fixed claiming ages compared, each a
  // claim-age what-if on the plan. Every yearly figure is the steady market's, so each chart and sentence names it; the
  // odds under each Summary bar are that strategy's many-futures reading. B9 does not search every claiming age yet (map
  // gap 7), so nothing here is called the one that does the most, and the stopgap line says so. ---
  shellPageSocialSecurity: 'Social Security',
  claimsIntro: 'When each of you starts Social Security changes what it pays and how your plan holds up. Compare a few claiming ages.',
  claimsTabsLabel: 'Social Security views',
  claimsTabComparison: 'Comparison',
  claimsTabSummary: 'Summary',
  claimsChartAnnual: 'Social Security each year',
  claimsChartCumulative: 'Social Security added up over the years',
  claimsPickerA: 'Strategy shown solid',
  claimsPickerB: 'Compared with (hatched or dashed)',
  claimsStrategyPlan: 'Your plan’s ages',
  claimsStrategyEarliest: 'As early as possible',
  claimsStrategyFra: 'Full retirement age',
  claimsStrategySeventy: 'Age 70',
  claimsPhrasePlan: 'your plan’s own ages',
  claimsPhraseEarliest: 'claiming as early as possible',
  claimsPhraseFra: 'claiming at full retirement age',
  claimsPhraseSeventy: 'claiming at 70',
  claimsStopgap:
    'B9 doesn’t yet search every claiming age for the ones that do the most for your plan, so these are fixed choices to compare.',
  claimsSummaryTitle: 'Lifetime Social Security by strategy',
  claimsBarsOther: 'The other strategies',
  claimsOddsNote: 'Under each bar: your plan’s odds with those ages, read across its many futures as Analysis reads them.',
  claimsWaiting: 'This page fills in once your plan’s answer is worked out.',
  claimsRunsWaiting: 'Working out each strategy year by year…',
  claimsRunsError: 'These year-by-year runs couldn’t be worked out just now.',
  claimsPickTwo: 'Both pickers show the same strategy. Pick a different one on either side to compare them.',
  claimsNone: 'No one in this plan has a Social Security benefit, so there is no claiming age to compare.',
  claimsNoChoiceLeft: 'Social Security has already started for everyone in this plan, so there is no claiming age left to choose.',
  claimsNoTotal: 'No lifetime total',
  claimsAboutSame: 'About the same',
  /** The steady rows on a floor-keyed band (the lifestyle track undated) are the essentials-only pass once work stops:
   *  the ran-out lines and "No lifetime total" come from it (Health Care's and Cash Flows' words, with no table). */
  claimsFloorTrack:
    'Once work stops, these year-by-year figures use essentials-only spending, not your full budget: your answer’s date is figured on that level. Each year’s Social Security doesn’t depend on spending, but on your full budget the money could run out sooner.',
  claimsNoBreakEven: 'No break-even',
  claimsAnnualDescription:
    'Paired bars, one pair per year: the first strategy solid, the one it is compared with hatched, each the Social Security paid that year in the steady market.',
  claimsCumulativeDescription:
    'Two lines of Social Security added up year by year in the steady market: the first strategy solid, the one it is compared with dashed, a ring where the lead changes for good.',
  claimsBarsDescription:
    'One bar per strategy, with its lifetime Social Security in the steady market printed beside it and your plan’s odds with those ages under it. Your plan’s own ages are hatched.',
  claimsStepsNote: 'B9 files nothing for you. These are the ages this strategy uses; filing is done with Social Security itself.',
  // --- The words a figured page with no table prints while it has no answer to read (Social Security, Health Care,
  // Stress Test). Cash Flows keeps its own table words (`workbenchWithheld*`). ---
  pageWordsAnswerError: 'Your answer couldn’t be worked out, so this page has nothing to show. The Analysis page has Try again.',
  pageWordsWithheldBand: 'Your answer has a date but not the run behind it, so this page can’t be shown for it.',
  pageWordsWithheldNoLedger:
    'Your plan has no savings, no pension or other income, and no health premium entered, so there are no year-by-year figures to show here.',
  // --- Retirement → Health Care (Act 6 · RC10; `healthCareView.ts`): the premiums the tool adds on top of the spending,
  // one small chart per part on one dollar scale. No part is ever stacked on another: a sum of middle costs is not the
  // middle total, and the surcharge's middle cost reads $0 in any year fewer than half the futures pay it. The readout is
  // the household's together, never per person, so the words say "the two of you together", never who is on Medicare. ---
  healthIntro:
    'What your health coverage costs each year, on top of your spending: marketplace cover before Medicare, then Medicare and the coverage beyond it.',
  healthTabsLabel: 'Health Care views',
  healthTabCost: 'Cost Analysis',
  healthChartTitle: 'Health premiums each year, for the two of you together',
  healthPartAca: 'Marketplace cover, after the discount',
  healthPartMedicare: 'Medicare Part B, before any surcharge',
  healthPartIrmaa: 'Medicare income surcharge',
  healthPartExtras: 'Coverage beyond Part B',
  healthLegendMiddle: 'Middle cost each year',
  healthLegendSteady: 'Cost each year in the steady market',
  healthDescription:
    'Four small bar charts on one dollar scale, one for each part of your health premiums: each bar is that part’s middle cost that year across the futures. The parts are never stacked.',
  healthDescriptionSteady:
    'Four small bar charts on one dollar scale, one for each part of your health premiums: each bar is that part’s cost that year in the steady market. The parts are never stacked.',
  healthWaiting: 'This page fills in once your plan’s answer is worked out.',
  healthRowsWaiting: 'Working out the steady market year by year…',
  healthRowsError: 'The steady market’s year-by-year run couldn’t be worked out just now.',
  healthNone: 'Your plan prices no health premiums of its own, so there is nothing to chart here.',
  /** The readout prices a year only for the futures that can still pay for it: where most futures' money runs out before
   *  the first year the page can chart, it charts nothing rather than a flat $0 (its medians over no future). */
  healthRunsOutWords: 'In most futures your plan’s money runs out before this page has a year it can chart, so there are no health premiums to show here.',
  healthHeroLine: 'in health premiums over your lifetimes in the middle future, on top of your spending',
  healthHeroLineSteady: 'in health premiums over your lifetimes in the steady market, on top of your spending',
  /** A floor-keyed band (the lifestyle track undated): the steady rows are the essentials-only pass once work stops. */
  healthHeroLineSteadyEssentials: 'in health premiums over your lifetimes in the steady market, on top of essentials-only spending once work stops',
  healthFloorTrack:
    'Once work stops, these figures use essentials-only spending, not your full budget: your answer’s date is figured on that level. Less spending can mean less income, and so lower premiums than your full budget would bring.',
  healthLifetimeEachOwn: 'Each figure is the middle of its own spread of futures, so the parts need not add up to the total.',
  /** Each future's lifetime sums accrue only the years it could pay for (the rosy direction where money runs out). */
  healthLifetimeStopsAtRunOut: 'In a future where the money runs out, these lifetime figures stop the year it runs out: no premiums after that are counted, so they can read low.',
  /** The survivor and omissions notes for a household with no marketplace years (everyone 65 or older): the Medicare
   *  items alone (the marketplace ones speak of a discount and cost-sharing it never buys). */
  /** The survivor note under the bigger discount (b9-cloud-29's pre-walk): those rules have no line where the discount
   *  disappears, so `controlHealthSurvivorNote`'s "the discount disappears right away" was false there. One person's
   *  poverty line is lower, so the same income earns a smaller discount, never none by a line. */
  healthSurvivorNoteEnhanced:
    'If one of you is on your own later, the same income can earn a smaller marketplace discount and trip the Medicare surcharge sooner; the surcharge shows up about two years later, since Medicare looks back two years at income.',
  healthSurvivorNoteMedicare:
    'If one of you is on your own later, the same income can trip the Medicare surcharge sooner; it shows up about two years later, since Medicare looks back two years at income.',
  healthOmissionsNoteMedicare:
    'Not counted here: a surviving spouse’s chance to have the Medicare surcharge rechecked sooner — it could move this picture.',
  healthCliffKey:
    'The counts under the marketplace chart: about how many of 10 of the futures that buy marketplace cover that year have income past the line, so that year’s discount disappears entirely.',
  healthIrmaaStopgap:
    'A middle cost of $0 means fewer than half the futures pay a surcharge that year. How many do pay one isn’t shown here yet.',
  healthWorkingStopgap:
    'These are the steady market’s figures alone. The spread across all the futures comes once B9 reads a working plan at its date the way it reads a retired one.',
  healthTrayTry: 'Try a change',
  healthTrayTryAca: 'Try the other rules on Analysis',
  healthTrayFacts: 'What your plan uses',
  healthTrayFactsNote: 'These are facts your plan runs on: changing one changes your plan itself, not a what-if.',
  healthTrayReadOnly: 'This tab can’t change your plan, so these facts open nowhere here.',
  // --- Retirement → Stress Test (Act 6 · RC11; `stressView.ts`): one bar per stress on a fixed scale of 0 to 10, each a
  // copy of the plan with one input made worse, run on the plan's own futures. Every count rides the X-of-10 slots
  // (through the ring's one composer, `ringFace`); the stresses that need the engine wait for their build (map gap 8). ---
  shellPageStressTest: 'Stress Test',
  stressIntro:
    'What happens to your odds when things go worse than your plan assumes. Each bar runs your plan again with one thing made worse, on the same futures as your plan, so the bars compare with each other and with your plan as it stands.',
  stressTitle: 'Stress test: odds of success',
  stressAxisTitle: 'Futures out of 10',
  stressDescription:
    'One bar per stress on a scale from 0 to 10: how many of 10 futures your money lasts in. Your plan as it stands is the outlined bar first, all of the stresses at once the cross-hatched bar last, and each bar prints its count.',
  stressBaseline: 'Baseline',
  stressBaselineSub: 'your plan',
  stressCombined: 'Combined',
  stressCombinedSub: 'all of these at once',
  stressSocialSecurity: 'Social Security',
  stressOutOfPocket: 'Out-of-pocket medical',
  stressSubsidyRules: 'Marketplace discount',
  stressSubsidySub: 'current law',
  stressLowerReturns: 'Lower returns',
  stressDropNow: 'Market drop now',
  stressDropAtRetirement: 'Market drop at retirement',
  stressLongerLife: 'Longer life',
  stressHigherTaxes: 'Higher taxes',
  stressHigherInflation: 'Higher inflation',
  stressWaiting: 'This page fills in once your plan’s answer is worked out.',
  stressNoReading: 'Your plan’s answer gives no odds to compare against yet, so there is nothing to stress.',
  stressRunsWaiting: 'Working out each stress on your plan’s futures…',
  /** A failed bar's why, without its name: the note's sentence after the name (`stressBarError`) and the bar's spoken count
   *  (the whole-file review: a failed bar was voiced as "Working out…" or "Not enough to read yet", a promise R11 bans). */
  stressBarErrorWhy: 'this stress couldn’t be worked out, so it shows no count',
  /** The runner's one refusal that means it (`futures-differ`): the two runs would not share futures. */
  stressBarWithheldWhy: 'this stress couldn’t run on the same futures as your plan, so it shows no count',
  /** Every other refusal and every withheld base: true of each, naming no cause the page cannot know. */
  stressBarNotRunWhy: 'this stress couldn’t be run on your plan, so it shows no count',
  stressRefusedNoBenefit: 'Social Security: nobody in your plan has a Social Security benefit, so there is nothing to lower.',
  /** A BLANK out-of-pocket card, which only a plan with no budget can show bars over (under a budget the answer waits for
   *  the figure: `missingRequiredFacts`). There the spending figure is asked all in, medical included, so every bar
   *  already counts these costs and the one thing missing is how much of the spending they are. The words say that:
   *  the old "your plan has no out-of-pocket figure" read as a plan that leaves the cost out (the 2026-12-10 Caddie
   *  card's hold). "Is meant to include", never "already includes": the question asked for these costs, and the tool
   *  can't see what the household's figure holds. The tray's line also says the figure, once given, only splits the
   *  spending and never raises it (with no budget, `writeOopMedical` leaves the spending alone): the fresh read could
   *  not tell, beside the budget card's "on top". */
  stressRefusedNoOop:
    'Out-of-pocket medical: your spending figure is meant to include these costs, but the tool doesn’t know how much of it they are, so it can’t raise just that part. Adding that figure under Profile → Expenses runs this stress too, and leaves your spending as it is.',
  /** The household answered $0 for these costs: its own answer, so the stress truly has nothing to act on. It names
   *  where to change the answer: "nothing to raise" alone backed up a careless 0 (the fresh read). */
  stressRefusedZeroOop: 'Out-of-pocket medical: you entered $0 for these costs, so there is nothing to raise. If that isn’t right, change it under Profile → Expenses.',
  /** The not-run note's own sentence for a blank out-of-pocket card (U7's Caddie walk): a missing figure, never a stress
   *  that doesn't apply, so it leaves the not-run list. An answered $0 stays in that list: it is the household's answer. */
  stressNotRunNoOop: 'Out-of-pocket medical isn’t run: your spending figure is meant to include these costs, but the tool doesn’t know how much of it they are.',
  stressRefusedNoMarketplace: 'Marketplace discount: nobody in your plan buys health insurance on the marketplace before 65, so the discount never applies.',
  stressRefusedCurrentLaw:
    'Marketplace discount: your plan already uses current law’s smaller discount, the cautious case, so the only switch, to the bigger discount, could only help. It isn’t a stress for your plan.',
  stressTraySs: 'Social Security pays less than your statements say, from the start',
  stressTrayOop: 'Out-of-pocket medical costs run higher than your figure',
  stressTrayAca: 'The marketplace discount drops back to current law',
  stressTrayAcaOn: 'Current law',
  stressTrayReturns: 'Stocks and bonds each earn less on average every year than your plan assumes',
  stressTrayDropNow: 'Stocks fall right away, at the start of your plan',
  stressTrayDropAtRetirement: 'Stocks fall in the year you stop working',
  stressTrayLongerLife: 'Everyone in your plan lives longer than the life tables expect',
  // Higher taxes (the engine-stresses plan's U5): RightCapital's own example in dollars rides the line under this sentence
  // (`stressBaseTaxes`, at the size the slider holds), so "20% higher" reads as a share of the tax, never 20 points on
  // every bracket beside the points-sized rows.
  stressTrayTaxes: 'Every tax you pay rises by this share, every year',
  // Higher inflation (the engine-stresses plan's U6, R4): RightCapital's definition, prices up and the returns not following.
  stressTrayInflation: 'Prices rise faster every year than your plan assumes, and your investments’ returns don’t keep up',
  // Where higher taxes can't reach part of a state's income tax (U5 step 5), under its tray row: a state the tool doesn't
  // price, and Pennsylvania's tax on pay, which the working years leave to the household's own figure.
  stressTaxesStateUnpriced: 'Higher taxes doesn’t raise state income tax, which isn’t priced yet.',
  stressTaxesPennsylvaniaPay: 'Higher taxes doesn’t raise Pennsylvania’s tax on your pay in your working years.',
  stressTrayNote: 'Each stress is a copy of your plan with one input made worse, run on the same futures as your plan. Nothing here changes your plan.',
  stressTrayOff: 'Off',
  stressEditTitle: 'Choose the stresses',
  stressEditSection: 'Stresses',
  stressEditNote: 'A stress turned off draws no bar. Combined runs every stress left on at once, and shows once two or more are on.',
  // --- Investment → Asset Allocation and Tax Allocation (Act 6 · RC12; `investmentView.ts`): the mix each account holds,
  // read as the run reads it, against the what-if open on Analysis; the savings by tax treatment. Percents are shares of
  // the savings (never odds); the run grows cash as bonds, and the page says so wherever cash is drawn. ---
  shellModuleInvestment: 'Investment',
  shellPageAssetAllocation: 'Asset Allocation',
  shellPageTaxAllocation: 'Tax Allocation',
  assetIntro: 'How your savings are split between stocks, bonds and cash, beside the mix of the what-if open on Analysis.',
  assetTabsLabel: 'Asset allocation views',
  assetTabSummary: 'Summary',
  assetTabDetail: 'Detail',
  assetCurrentTitle: 'Current mix',
  assetWhatIfTitle: 'What-if mix',
  assetScopeLabel: 'Accounts shown',
  assetScopeAll: 'All accounts',
  assetCentreWords: 'Stocks / bonds and cash',
  assetStocks: 'Stocks',
  assetBonds: 'Bonds',
  assetCash: 'Cash',
  assetColCurrent: 'Current',
  assetColPart: 'Held as',
  assetColWhatIf: 'What-if',
  assetColGrowsLike: 'Grows like',
  assetTableTitle: 'Your mix, current and what-if',
  assetNoWhatIf: 'No what-if mix',
  assetNoWhatIfOpen: 'No what-if is open on Analysis.',
  assetNoWhatIfMix: 'The what-if open on Analysis keeps your plan’s mix.',
  assetTryMix: 'Try a mix',
  assetOneSplitNote: 'B9 holds one split of stocks, bonds and cash for each account, so the mix has these three parts.',
  assetCashLine:
    'Your plan grows cash the way it grows bonds: the same return and the same ups and downs. Treating cash on its own comes with a later build.',
  assetDonutDescription: 'A ring split into stocks, bonds and cash, each part’s share of the accounts shown. The table beside it prints each share.',
  assetWhatIfDescription: 'A ring split into stocks, bonds and cash: the what-if’s mix. The table beside it prints each share.',
  assetShiftTitle: 'How the what-if moves each part',
  assetShiftDescription:
    'One bar per part: how many percentage points more (to the right) or fewer (to the left) of the accounts shown the what-if mix holds than the current mix. Each bar prints its figure.',
  assetNoAccounts: 'No accounts are entered yet, so there is no mix to draw.',
  assetZero: 'Your accounts hold $0, so there is no mix to draw.',
  taxAllocNoAccounts: 'No accounts are entered yet, so there are no savings to split by how they’re taxed.',
  taxAllocZero: 'Your accounts hold $0, so there are no savings to split by how they’re taxed.',
  taxAllocIntro: 'Your savings by how they’re taxed. Pick a part, on the ring or by its figure, to list its accounts.',
  taxAllocTitle: 'Your savings by tax treatment',
  taxAllocCentre: 'Your savings',
  taxAllocDescription: 'A ring split by how each account is taxed, each part’s share of your savings. Each part’s figure prints beside the ring.',
  taxAllocHint: 'Pick a part to list its accounts.',
  taxAllocPartsLabel: 'Your savings by tax treatment, each part’s total',
  investBucketTaxable: 'Taxable',
  investBucketPretax: 'Pre-tax',
  investBucketRoth: 'Roth',
  investBucketHsa: 'HSA',
  investBucketInherited: 'Inherited IRA',
  // --- Profile → Family, Income, Savings and Net Worth (Act 6 · RC13a; `profileView.ts`, the drawers in
  // `src/ui/screens/profile/drawers/`): RightCapital's card grids and right drawers over B9's own facts. A drawer's fields
  // reuse the walk's labels and help (written once, above); these are the pages', the cards' and the drawer frame's own
  // words. Every figure here is one the household entered (a fact, so no "~"). ---
  shellPageNetWorth: 'Net Worth',
  shellPageIncome: 'Income',
  shellPageSavings: 'Savings',
  shellPageFamily: 'Family',
  profileFamilyIntro: 'The two of you, and the state you live in. Pick a card to change it.',
  profileIncomeIntro: 'Pay, Social Security and the other income your plan counts. Pick a card to change it.',
  profileSavingsIntro: 'What goes into each account every year while its owner still works. Pick a card to change it.',
  profileSavingsIntroNoCards: 'What goes into each account every year while its owner still works.',
  profileNetWorthIntro: 'Your accounts and what each holds today, and any mortgage or other loan. Pick one to change it.',
  profileAddIncome: 'Add income',
  profileAddSaving: 'Add saving',
  profileAddAccount: 'Add account',
  profileKindClient: 'Client',
  profileKindCoClient: 'Co-client',
  profileKindHomeState: 'Home state',
  profileKindSalary: 'Salary',
  profileKindSocialSecurity: 'Social Security',
  profileKindWorkInvest: 'Investment income',
  profileRowBorn: 'Born',
  profileRowWork: 'Work',
  profileRowYearlyPay: 'Yearly pay',
  profileRowMonthlyAtFra: 'Monthly at full retirement age',
  profileRowStarts: 'Starts',
  profileRowClaiming: 'Already claiming',
  profileRowEachYear: 'Each year',
  profileRowPays: 'Pays',
  profileRowWhileWorking: 'Each year while working',
  profileRowLimit: 'Yearly limit',
  profileYes: 'Yes',
  profileNo: 'No',
  profileNone: 'None',
  profileNotAnswered: 'Not answered yet',
  profileNoLimit: 'No legal limit',
  profileRowAgainstInflation: 'Against inflation',
  profileHomeStateName: 'Where you live in retirement',
  profileStateUnanswered: 'Not answered yet: no state’s income tax is in your numbers until you pick one.',
  profileSavingsNoneWorking: 'Deposits count only while their owner still works, and neither of you is working, so there are none to set.',
  profileSavingsNoAccounts: 'No accounts belong to someone still working yet. Add one with Add saving.',
  // The same lines on a view-only tab, which has no Add menu to name (milestone 3's review, X12).
  profileSavingsNoAccountsReadOnly: 'No accounts belong to someone still working yet.',
  profileIncomeOtherNoneReadOnly: 'No other income is entered.',
  profileNetWorthNoAccountsReadOnly: 'No accounts yet.',
  profileSavingsLimitsNote:
    'Each person’s deposits are held to this year’s legal limits, counted across all of that person’s accounts of one kind. Open an account to see its limit.',
  profileIncomeOtherNone: 'No other income is entered. Add a pension, rental, annuity, other income, an inheritance or gift, or a home sale with Add income.',
  // With an inheritance or gift's card on the page and no ongoing income (gap 5's U4): "no other income" would be false.
  profileIncomeOngoingNone: 'No pension, rental, annuity or other ongoing income is entered. Add one with Add income.',
  profileIncomeOngoingNoneReadOnly: 'No pension, rental, annuity or other ongoing income is entered.',
  // --- AN INHERITANCE OR GIFT ON INCOME (gap 5's U4; `profileView.ts`'s card, `drawers/OneTimeDrawer.tsx`, the fields'
  //     pure half `drawers/oneTimeFields.ts`; R1 to R3, R11, R14, R15, R17). The drawer's refusals are U3's `errOneTime*`
  //     (above). Shipped flagged for Briggsy's later read (his 2026-11-22 rulings: the words ship). ---
  oneTimeKind: 'Inheritance or gift',
  oneTimeNewTitle: 'New inheritance or gift',
  profileRowComesIn: 'Comes in',
  profileRowFor: 'For',
  oneTimeNameLabel: 'Name',
  oneTimeNameHelp: 'Your own name for it, such as “Mom’s estate”.',
  oneTimeYearFieldLabel: 'Year it comes in',
  oneTimeArrivedYes: 'Yes, it had',
  oneTimeArrivedNo: 'No, not yet',
  // R17 while the balances on screen are being entered now (a plan never saved, or balances changed since the last
  // save; `balancesYearFor` in `resultSave.ts`): asked in the present tense, since on the stepper's Income step the
  // balances may not be entered yet. The gift half's review, round 1.
  oneTimeArrivedLegendNow: 'Has this money already come in?',
  oneTimeArrivedYesNow: 'Yes, it has',
  // R15's in-year flag in that same case: the balances are this year's, so no year is named.
  oneTimeFlagInYearNow: 'If this money has already come in, your account balances hold it, and it counts twice until this item is deleted.',
  oneTimeAmountLabel: 'Amount, in today’s dollars',
  // R3: what belongs in the amount, and the kinds that don't (taxed as money comes out; the giver's cost kept; a home
  // sale, whose gain can be taxed, until the plan's home-sale half is built: the gift half's review, round 1).
  oneTimeAmountHelp:
    'The cash or investments you expect to receive, after any estate or inheritance tax, or a gift of cash. An IRA, 401(k), 403(b) or annuity doesn’t go here, because it’s taxed as money comes out of it, and neither do shares given by someone living, which keep the giver’s cost. Money from selling a home goes in a home sale instead, under Add income, where the tax on its gain is counted.',
  oneTimeWhoseLegend: 'Who is it coming to?',
  oneTimeLeftToNo: 'No, it would go to someone else',
  // R14 with D7's one unknowable: the household's own year and amount are counted as entered.
  oneTimeEstimateNote:
    'When an estate settles, and what it leaves, nobody can know ahead of time. The year and amount are your own estimate, and the answer counts them as you enter them.',
  // R11's no-savings arm: a $0 plan runs out in its first year (`stepYear`: nothing left after the year's draw), so the
  // year-end credit is never reached. The spine route only: the date route asks for an account first (`addAccount`).
  oneTimeNoSavings: 'With $0 in savings, the plan runs out in its first year, so the answer counts none of this money.',
  // --- A HOME SALE ON INCOME (gap 5's U11; `profileView.ts`'s card, `drawers/HomeSaleDrawer.tsx`, the pure half in
  //     `drawers/oneTimeFields.ts`; R1, R4, R11, R14, R15, R17). The refusals are U10's `errOneTime*` (above); every
  //     figure rides a slot (`slots.homeSale*`), the exclusion's amounts from `homeSaleExclusion`, never typed here.
  //     Shipped flagged for Briggsy's later read. ---
  homeSaleKind: 'Home sale',
  homeSaleNewTitle: 'New home sale',
  homeSaleNameHelp: 'Your own name for it, such as “Selling the house”.',
  homeSaleYearFieldLabel: 'Year it closes',
  // R17 for a sale, asked of a sale dated in or before the year the balances were saved; the help says why it matters,
  // so the drawer needs no separate flag for a sale with money kept (the card's flag points here).
  homeSaleClosedLegendNow: 'Has this sale already closed?',
  homeSaleClosedYes: 'Yes, it had',
  homeSaleClosedYesNow: 'Yes, it has',
  homeSaleClosedNo: 'No, not yet',
  homeSaleClosedHelp: 'If it had, the answer adds none of its money, counting only what those balances hold, and still counts the tax on its gain.',
  homeSaleClosedHelpNow: 'If it has, the answer adds none of its money, counting only what your balances hold, and still counts the tax on its gain.',
  homeSaleSoldForLabel: 'What it would sell for, in today’s dollars',
  homeSaleSoldForHelp: 'What it would bring now, after agent fees and closing costs. The answer grows it with prices to the year it closes.',
  // R4's price paid in full (U10's review): the basis the law reads, in the dollars actually paid, never re-priced.
  homeSalePaidLabel: 'What you paid for it, in the dollars you paid',
  homeSalePaidHelp:
    'The price, plus the closing costs you paid when buying it and what any improvements cost, each in the dollars actually paid back then, never adjusted for prices since. Less any home energy tax credit claimed on the home or its improvements, any insurance money for damage (or casualty loss deducted) not spent on repairs, and any gain rolled into it from a home sold before May 1997.',
  homeSaleKeptLabel: 'Kept to invest, in today’s dollars',
  homeSaleKeptHelp: 'What’s left after paying off any loan on it and buying the next home, before any income tax on the sale. $0 if nothing is left.',
  // R4: the law's joint test, §121(b)(2)(A): everyone lived in it, either of them owned it (a home only one of them lived
  // in answers no: the gloomy side, the plan's non-goals). "Owned and lived in" by everyone (U11 as built) sent a couple
  // with one name on the deed to "no" and $0 left out (U11's Caddie pre-walk, 2026-11-28).
  homeSaleMainHomeLegend: 'For at least 2 of the 5 years before the sale, will you have owned it and lived in it as your main home?',
  homeSaleMainHomeLegendCouple: 'For at least 2 of the 5 years before the sale, will both of you have lived in it as your main home, with at least one of you owning it?',
  homeSaleMainHomeHelp: 'And no gain on another main home left out of tax in the 2 years before it. If so, part of this gain is left out of tax.',
  homeSaleRentedLegend:
    'Was any part of it ever rented out or used for work, such as a home office, or was it a rental or second home after 2008 before it became the main home?',
  // R14 with D7's one unknowable for a sale.
  homeSaleEstimateNote:
    'What a home will sell for, nobody can know ahead of time. The year and figures are your own estimate, and the answer counts them as you enter them.',
  homeSaleKeptNone: 'With nothing kept to invest, the answer adds no money from this sale. The tax on its gain still counts.',
  // R11's state lines: the plan's one state is read for the whole plan (the plan's Scope Boundaries).
  homeSaleStateUnpriced: 'State income tax on the gain isn’t counted: the tool doesn’t work out this plan’s state yet.',
  homeSaleOtherStateNote: 'If the home is in another state, that state can tax this gain too, and that tax isn’t counted, so the sale year’s tax may read low.',
  // The card (R17): a closed sale says it closed and that its gain's tax counts, never "Adds $0".
  profileRowKept: 'Kept to invest',
  profileRowClosed: 'Closed',
  profileRowGainTax: 'Tax on its gain',
  homeSaleTileClosed: 'Closed; its tax still counts',
  // R15 on a sale's card with money kept, dated the save year while the balances are this session's (the gift's
  // `oneTimeFlagInYearNow` arm): no year named. Never "delete" (U10's review).
  homeSaleFlagOpenInYearNow: 'If this sale has already closed, open it and say so: its money then counts once, and its tax still counts.',
  // Blueprint's Goals legend on a plan holding both kinds (each tile still prints its own kind's word).
  blueprintCatOneTimeBoth: 'One-time money',
  profileSalaryStopgap:
    'B9 holds pay as one steady yearly figure in today’s dollars until work stops. Raises and part-time years come with a later build.',
  profileNetWorthInvestment: 'Investment',
  profileNetWorthNoAccounts: 'No accounts yet. Add one with Add account.',
  profileNetWorthCategoriesLabel: 'Kinds of account',
  profileNetWorthAccountsLabel: 'Your accounts',
  // Gap 4's U7 (R5, R9): Net Worth's Loans, a kind beside Investment (a debt, never added into the band's total: the
  // house is not in the model).
  profileNetWorthLoans: 'Loans',
  profileNetWorthLoansLabel: 'Your loans',
  profileNetWorthNoLoans: 'No loans. Add a mortgage or other loan with Add account.',
  profileNetWorthNoLoansReadOnly: 'No loans.',
  loanRowNeverPaidOff: 'Not paid off at this payment',
  // The loan drawer (gap 4's U7; R5, R11, R12; KTD7, KTD10).
  loanKind: 'Loan',
  loanNewTitle: 'New loan',
  loanNameLabel: 'Name',
  loanNameHelp: 'Your own name for it, such as “Mortgage” or “Car loan”.',
  errLoanName: 'Give this loan a name, such as “Mortgage”.',
  loanOwnerLegend: 'Whose is it?',
  errLoanOwner: 'Pick whose loan this is.',
  loanBalanceLabel: 'Balance owed today',
  loanBalanceHelp: 'What’s still owed, from your latest statement.',
  errLoanBalance: 'Type what’s still owed, above $0.',
  loanRateLabel: 'Interest rate',
  loanRateHelp: 'The yearly rate on your statement.',
  loanPaymentLabel: 'Monthly payment',
  loanPaymentHelp: 'Principal and interest only. Property tax and insurance stay in your living expenses.',
  errLoanPayment: 'Type the monthly payment, above $0.',
  // Round 2 of the loan half's review: Save pressed straight from a figure's box holds the drawer once, the payoff
  // read-back under this line in the notice slot (`loanSaveHolds`), so the statement check is never skipped.
  loanSaveCheckPrompt: 'Check the payoff month below against your statement, then Save again.',
  loanPayoffLabel: 'Year it’s paid off early (optional)',
  loanPayoffHelp:
    'The year you plan to pay off what’s left all at once: one payment of what’s left that year, not extra payments along the way. Leave it blank if it’s paid on schedule.',
  // KTD10: the payment is charged on its own, so it is left out of every figure that could already hold it. A household
  // with nobody working has no working-year cost, so its words name only the spending (an undefined referent is a bug).
  loanLeaveOutWorking:
    'This payment is counted on its own. Leave it out of your spending figure or your list of living expenses, and out of what a working year costs, or it counts twice.',
  loanLeaveOutRetired: 'This payment is counted on its own. Leave it out of your spending figure or your list of living expenses, or it counts twice.',
  // D7's can't-know lines: future rates on a loan whose rate can change, and the pace of prices against a fixed payment.
  loanVariableRate: 'If your rate can change, this uses today’s payment for every year: nobody can know what future rates will be.',
  loanFixedDollars:
    'Your payment stays the same number of dollars. If prices rise more slowly than expected, it costs more in today’s dollars than this plan shows.',
  profileMixNone: 'No mix yet: your plan needs one before it can run.',
  profileMixTickerNone: 'A fund B9 doesn’t know: its mix is still needed before your plan can run.',
  // The drawer frame (`ProfileDrawer.tsx`).
  profileDrawerClose: 'Close',
  profileDrawerCancel: 'Cancel',
  profileDrawerSave: 'Save',
  profileDrawerDelete: 'Delete',
  profileDrawerDeleteConfirm: 'Press again to delete',
  profileUnsavedAsk: 'These changes aren’t saved yet.',
  profileUnsavedKeep: 'Keep editing',
  profileUnsavedDrop: 'Drop the changes',
  // In the shell's own Back ask while a drawer holds changes (`workbenchLeaveAsk`'s place there): the drawer's changes
  // are not in the plan until Save, so Go drops them.
  profileLeaveAskUnsaved: 'You have changes in this drawer that aren’t saved. Going back closes it and drops them.',
  profileChoose: 'Choose one',
  profileInvalidMoney: 'That didn’t read as a dollar figure, like 80,000.',
  profileInvalidAge: 'That didn’t read as a whole number, like 65.',
  // A budget line's From / Through boxes count years from this year (0 = this year), never an age or a calendar year
  // (the Living worksheet and the tray's line drawer).
  profileInvalidYearOffset: 'That didn’t read as a whole number of years, like 3.',
  profileInvalidYear: 'That didn’t read as a year, like 1962.',
  profileInvalidPercent: 'That didn’t read as a percent, like 50.',
  profilePlaceOther: 'another of your facts',
  // The account drawer's mix and deposits.
  profileOwnerLabel: 'Owner',
  profileKindLabel: 'Kind of account',
  profileMixHow: 'How its mix is entered',
  profileMixByHand: 'Typed in by hand',
  profileMixByTicker: 'By the fund it holds',
  profileTickerLabel: 'The fund’s ticker',
  profileTickerHelp: 'One fund for the whole account, like VTI or VFIFX. B9 knows the mix of about 160 common funds.',
  profileTickerUnknownLegend: 'B9 doesn’t know this fund. How is it invested?',
  profileTickerUnknownHelp: 'From the fund’s fact sheet. B9 uses this mix for every account that holds this fund.',
  errProfileTickerRequired: 'Still need the fund’s ticker.',
  profileDepositsHeading: 'Each year, while its owner still works',
  profileDepositsRetired: 'Its owner has stopped working, so nothing more goes in.',
  // An owner whose work status is still blank (milestone 3's review, X9): deposits are set only for someone still working.
  profileDepositsWorkUnanswered: 'Whether its owner still works isn’t answered yet. Answer it on Family; deposits are set here only while they work.',
  profileHoldingsHeading: 'What it holds',
  // The income drawer's choice words.
  profileIncomeTypeLabel: 'Kind of income',
  profileIncomeWhen: 'When it pays',
  // The person drawer.
  profileStateLabel: 'Your home state',
  // --- Profile → Expenses and Goals (Act 6 · RC13b; `profileView.ts`'s `expensesView` and `goalsView`, the drawers in
  // `ExpensesDrawers.tsx`, `WorkingCostDrawer.tsx` and `GoalsDrawers.tsx`). A drawer's fields reuse the walk's labels and
  // help (written once, above), the out-of-pocket figure's containment law with them; these are the pages' and cards' own
  // words. ---
  shellPageGoals: 'Goals',
  shellPageExpenses: 'Expenses',
  profileExpensesIntro: 'What the two of you spend, and the medical costs you pay yourself. Pick a card to change it.',
  profileExpensesIntroWorking:
    'What the two of you spend, the medical costs you pay yourself, and what a year costs while either of you still works. Pick a card to change it.',
  profileGoalsIntro: 'When each of you stops working, and what health care costs before and on Medicare. Pick a card to change it.',
  profileKindLiving: 'Living expenses',
  profileLivingName: 'Household spending',
  profileRowSpending: 'Spending',
  profileRowBudget: 'Set by your budget',
  profileRowSurvivor: 'Spending if one of you is on your own',
  profileKindMedical: 'Out-of-pocket medical',
  profileMedicalName: 'Medical costs you pay yourself',
  profileKindWorkingCost: 'Pre-retirement',
  profileWorkingCostName: 'Pre-retirement living expenses',
  profileRowWorkingYear: 'A working year',
  profileRowLeftOver: 'Left over',
  profileKindRetirement: 'Retirement',
  profileFindsDate: 'Still working: B9 finds your work-optional date',
  profileKindHealth: 'Before Medicare',
  profileHealthName: 'Health care before Medicare',
  profileRowPremium: 'Your premium',
  profileRowBenchmark: 'Benchmark plan',
  profileRowCoverage: 'While the other works',
  profileKindMedicare: 'Medicare',
  profileMedicareName: 'Medicare',
  profileKindMoneyPicture: 'Working years',
  profileMoneyPictureName: 'Your money while working',
  profileMoneyPictureNoW:
    'Not drawn yet: it needs what a year costs while either of you still works. Give that figure on the Pre-retirement living expenses card.',
  // --- Profile → Blueprint (Act 6 · RC15; `blueprintView.ts`, `Blueprint.tsx`): the plan on one page, as tiles that each
  // open the same drawer as their Profile card. Every figure is one the household entered (a fact, so no "~"), except
  // the work-optional date, which is the answer's own sentence (`heroLead`). ---
  shellPageBlueprint: 'Blueprint',
  blueprintIntro: 'Your plan on one page: what you hold, when things happen, and the money coming in and going out. Pick a tile to change it.',
  blueprintTabsLabel: 'Blueprint views',
  blueprintTabIse: 'Income, Savings, Expenses',
  blueprintLegendLabel: 'What each colour stands for',
  blueprintEdit: 'Edit',
  blueprintEditLegend: 'Show on this page',
  blueprintAdd: 'Add',
  blueprintAddIncome: 'Income',
  blueprintAddAccount: 'Account',
  blueprintCatSpending: 'Spending',
  blueprintNothingGoesIn: 'Nothing goes in once work has stopped.',
  blueprintBothOfYou: 'Both of you',
  blueprintMedicareRetired: 'Eligible at 65',
  blueprintMedicareWorking: 'From 65, or from when work stops if that comes later',
  blueprintAfterHeading: 'After work stops',
  blueprintAfterIntro:
    'These are counted from the year work stops, which is the answer B9 finds. They take calendar years once your answer names that year.',
  blueprintUnplacedHeading: 'Not on the timeline yet',
  blueprintSpendingOneFigure:
    'Your spending is one yearly figure, so it has no start or end year. A budget, line by line, on the Expenses page gives each line its own years.',
  // The Living expenses drawer: one figure, or a budget line by line (RightCapital's "Expense approach").
  profileLivingApproachLegend: 'How you give your spending',
  profileLivingApproachOne: 'One figure',
  profileLivingApproachBudget: 'A budget, line by line',
  profileLivingBudgetHeading: 'Your budget',
  profileLivingSurvivorHeading: 'If one of you is on your own',
  // The Living expenses drawer's spending style (map gap 9, the reacting-spending plan's U6; R4, R8, R9, R17; RightCapital's
  // Retirement Expense strategy select, its words never copied). "Withdrawal rate" is said in plain words: the share of
  // your savings you draw in a year. R9: a cut never ASKS for less than the essentials; no line promises spending can't
  // fall below them. The age clauses, the starting rate's first choice, the hold question and the refusals carry a figure
  // and live in `slots`.
  profileRowSpendStyle: 'Spending style',
  spendStyleLegend: 'How your spending moves with the markets',
  spendStyleHelp:
    'Keeping pace with inflation means the same spending in today’s dollars, whatever the markets do. Guardrails and Floor and Ceiling let your spending move down or up after bad and good years.',
  spendStyleNone: 'Keeps pace with inflation',
  spendStyleGuardrails: 'Guardrails',
  spendStyleFloorCeiling: 'Floor and Ceiling',
  spendStyleGuardrailsLegend: 'Guardrails: a cut when your savings fall further behind a steady market than your spending has come down, a raise when they run further ahead',
  // Gap 9's U8 ("Step 3 as ruled", item 11): the trigger words say the check's own comparison, both shares, so they stay
  // exact after the first cut or skip (the old savings-only words were exact only before it).
  spendStyleGuardrailsHelp:
    'Each year the tool compares your spending, as a share of what you entered, with your savings, as a share of where a steady market would have left them, and checks the cut and the raise below.',
  /** What "a steady market" means, after each rule's help (U10's walk, A-W3): the first two sentences of Settings'
   *  `settingsSpendRuleSteady`, which b9-98's three fact-checks cleared, said of the drawer alone. */
  spendStyleSteady:
    'A steady market here means stocks and bonds each earning their own middle return every year (the return that half of years beat and half fall short of), on the dollars your plan draws as entered. It is a yardstick, never a forecast.',
  spendStyleEssentialsBudget: 'A cut never asks you to spend less than the lines you marked essential.',
  spendStyleEssentialsHold: 'A cut never asks you to spend less than the amount you say has to hold, below.',
  spendStyleCutLegend: 'The cut',
  spendStyleRaiseLegend: 'The raise',
  spendStyleCutTriggerLabel: 'A cut comes when the spending share is this much higher than the savings share',
  spendStyleRaiseTriggerLabel: 'A raise comes when the spending share is this much lower than the savings share',
  spendStyleCutSizeLabel: 'Each cut lowers your spending by',
  spendStyleRaiseSizeLabel: 'Each raise lifts your spending by',
  spendStyleSkipLabel: 'Skip the next year’s raise for inflation after a year your investments earn nothing or lose money',
  spendStyleSkipHelp: 'A skipped raise is never made up later.',
  spendStyleStartLegend: 'Where the rule starts: the share of your savings you draw in a year',
  spendStyleStartWorkedOut: 'Worked out in each future from its first year with no one working',
  spendStyleStartOwn: 'A share you choose',
  spendStyleStartOwnLabel: 'The share of your savings drawn in a year that the rule starts from',
  // Measured ruling 2 (b9-100): a typed share's direction, before the restart. Above the plan's own share the check
  // starts nearer its raise line and further from its cut line (`spendingRule.ts`: the scale is the typed share over the
  // future's own, so the first check reads own ÷ typed), and the raise's level line is 0.8 of the typed share.
  spendStyleStartOwnHelp:
    'A share above what your plan really draws means fewer cuts and earlier raises, and fewer futures that last. A share below it means cuts sooner, in any market. If one of you is later on your own, the rule starts again from that year’s own share.',
  spendStyleFloorCeilingLegend: 'Floor and Ceiling: your spending follows your savings, between a lower and an upper limit',
  spendStyleFloorCeilingHelp:
    'Each year your spending moves with how your savings compare with where a steady market would have left them, kept within the two limits below.',
  spendStyleLowerLabel: 'Your spending can go this far below the plan’s spending for that year',
  spendStyleUpperLabel: 'Your spending can go this far above the plan’s spending for that year',
  errSpendStyleHoldBlank: 'Still need how much has to hold. A spending style isn’t saved without it.',
  profileBudgetRemove: 'Remove',
  // The Pre-retirement living expenses drawer's two parts below W (the money picture's own words do the rest).
  profileWorkingPictureHeading: 'Your first working year, and the years that change',
  profileWorkingLeftOverHeading: 'Money left over in a working year',
  // The Medicare drawer's look-back part.
  profileMedicareIncomeHeading: 'Income Medicare looks back at',
  // The Health care before Medicare drawer's coverage part.
  profileHealthCoverageHeading: 'While one of you still works',
  // --- The first-run stepper (Act 6 · RC14; `src/ui/screens/setup/`; ref 2.3, `rc-shell/dataentry-03.png` to `-09.png`):
  // "Start a new plan" asks the two first names, then six steps of Profile's cards. The cards and their drawers keep
  // their own words (above); these are the stepper's frame, each step's head and its one sentence. ---
  setupNewPlanTitle: 'Start a new plan',
  setupNewPlanNote: 'Your first names. The rest of your plan comes one step at a time after this.',
  setupNameYou: 'Your first name',
  setupNameSpouse: 'Your spouse’s first name',
  setupNewPlanStart: 'Start',
  setupStepsLabel: 'Setting up your plan',
  setupStepDone: 'done',
  setupHeadFamily: 'Family',
  setupHeadIncome: 'Pay and other income',
  setupHeadSavings: 'Saving from pay',
  setupHeadNetWorth: 'Your accounts',
  setupHeadExpenses: 'Spending',
  setupHeadGoals: 'Retirement and health care',
  setupIntroFamily:
    'Start with the two of you: the year each of you was born, whether you still work, and the state you live in. Pick a card to fill it in.',
  setupIntroIncome:
    'Pay while you work, Social Security, and any other income, such as a pension, rent or an annuity. Pick a card to fill it in, and add other income with Add income.',
  setupIntroSavings:
    'What goes into each account every year while its owner still works. Pick a card to fill it in, and add another account with Add saving.',
  setupSavingsPremade:
    'Each card here starts as a 401(k) for one of you who still works. Pick it to fill it in; you can change its kind there, or add another account with Add saving.',
  setupIntroNetWorth: 'Every account the two of you hold today: what is in it, and how it is invested. Add each one with Add account, and any mortgage or other loan the same way.',
  setupIntroExpenses: 'What the two of you spend in a year, and the medical costs you pay yourselves. Pick a card to fill it in.',
  setupIntroExpensesWorking:
    'What the two of you spend in a year in retirement, the medical costs you pay yourselves, and what a year costs while either of you still works. Pick a card to fill it in.',
  setupIntroGoals:
    'When each of you stops working, and what health care costs before Medicare and on it. Pick a card to fill it in; Complete then opens your plan.',
  setupMissingLead: 'Your answer is still waiting on a few facts.',
  setupMissingOpens: 'Complete still opens your plan.',
  setupMissingUntil: 'Until these are in, your plan’s pages say what the answer is waiting for.',
  setupPrevious: 'Previous',
  setupNext: 'Next',
  setupComplete: 'Complete',
  // THE ENTRY SLICE, composed in LAST: the words the first-load chunk renders live in `entryCopy.ts` (see its
  // header). Spread last, a key typed above that the slice also holds fails to compile (TS2783), so the two
  // halves stay disjoint and `copy` stays ONE whole catalog for `CopyKey`, every copyGuard sweep and every lazy surface.
  ...entryCopy,
} as const satisfies Record<string, string>

export type CopyKey = keyof typeof copy

/** One base's figures in the pinned caption ({@link slots.probabilityRulePinned}): the limit, then the plan's living
 *  spending, each exact to the dollar. */
export interface RuleLimitFigures {
  readonly limitLow: string
  readonly limitHigh: string
  readonly planLow: string
  readonly planHigh: string
}

/**
 * What the pinned caption names (gap 9's U7, passes 3 to 3c; the engine's `deepest.limit`, read over the years its count
 * includes): the limit it names (`lead`) and each base's dollars (`couple` / `alone`, null where that base is absent;
 * `twoPeople` names a lone base for a couple). The lead: Floor and Ceiling's lower limit with its percent where every
 * counted year met it, the essentials where every one met them, else "as far as it can cut … whichever is higher" (its
 * percent wherever a counted year met the lower limit; `thatYear` where the plan's spending moves among those years).
 * Every printed end is a figure some counted year met. The dollars: limit and plan where each is one figure ("$X
 * instead of $Y"), the limit alone where only the plan moves, the limit's range where it moves ("$A to $B a year …,
 * depending on the year"); two bases with the same figures print once. `essentials`: the plan's own word for them.
 * Guardrails' essentials read "a year at" them, never "cut to": a skipped raise for inflation, which fact 2 says is not
 * one of its cuts, can bring a year there with no cut at all (29 of 370 such futures on `budgetguardrails`, pass 3).
 */
export interface RulePinnedForm {
  readonly lead:
    | { readonly kind: 'lower'; readonly share: string; readonly self: string; readonly thatYear: boolean }
    | { readonly kind: 'essentials'; readonly cut: boolean; readonly essentials: string }
    | { readonly kind: 'either'; readonly share: string | null; readonly self: string; readonly essentials: string; readonly thatYear: boolean }
  readonly couple: RuleLimitFigures | null
  readonly alone: RuleLimitFigures | null
  readonly twoPeople: boolean
}

/**
 * THE ACT W's stale line names (council `wf_7fa86902-35c`, U11 walk 4's (az) and (ba)): what the household does to
 * the held figure, named by the exits the W row REALLY offers this draft (`workingYearQuote.workingYearCostAct`,
 * keyed on `heldYesBelowQuote`, the rule that withholds the Keep door). `'update'` — a yes, or a figure kept from
 * one, now below today's spending: no Keep door (ruling 34), only "Yes" at today's figure or a figure of their
 * own, so "confirm … your $84,000 figure" named a door that is not there. `'confirmOrChange'` — every other stale
 * W (the spending fell, the state moved, a typed figure): the Keep door is real. "Update" over the council dissent's
 * one defined "check" is RULED by Briggsy (2026-11-09, b9-8): walk 5's risen readers all took "update" as "raise it",
 * the honest steer there (today's spending already exceeds the held figure), and "check" had read as a paycheck
 * (walk 2) and as "verified, done" (walk 4). The dissent's flip condition no longer flips it.
 */
export type WorkingCostAct = 'update' | 'confirmOrChange'

/** Each act's words, exhaustive (insight 147) — the ONE home of every string that names the act, so a ruled verb
 *  swaps here alone: the either-way lead's gerund, the Result's door label, the waiting lines on the sheet (U11 walk
 *  5's (bn)), and the slots that carry a figure — why this answer adds none of the stored figure ((bh)), the
 *  Result's sentence before its door and the gate's door sentence ((bj)). Catalog and slot keys, so every sweep that
 *  reads `copy` or renders `slots` reads them. (Words said only on the risen arms, "Updating your figure", are the
 *  update act's by construction and live in their own slots.) */
export const WORKING_COST_ACT_COPY: Readonly<
  Record<
    WorkingCostAct,
    {
      readonly eitherWay: CopyKey
      readonly resultDoor: CopyKey
      readonly waitingSeat: CopyKey
      readonly waitingMethod: CopyKey
      readonly leftOverNone: 'workingCostStaleLeftOverNoneUpdate' | 'workingCostStaleLeftOverNoneConfirm'
      readonly resultDoorLead: 'workingCostStaleResultDoorUpdate' | 'workingCostStaleResultDoorConfirm'
      readonly gateScope: 'workingCostStaleGateScopeUpdate' | 'workingCostStaleGateScopeConfirm'
      readonly doorHeading: 'workingCostStaleDoorHeadingUpdate' | 'workingCostStaleDoorHeadingConfirm'
    }
  >
> = {
  update: {
    eitherWay: 'workingCostStaleEitherWayUpdate',
    resultDoor: 'stalenessPayCheckCtaUpdate',
    waitingSeat: 'workingLedgerLeftOverWaitingUpdate',
    waitingMethod: 'assumptionWorkingYearCheckLeftOverWaitingUpdate',
    leftOverNone: 'workingCostStaleLeftOverNoneUpdate',
    resultDoorLead: 'workingCostStaleResultDoorUpdate',
    gateScope: 'workingCostStaleGateScopeUpdate',
    doorHeading: 'workingCostStaleDoorHeadingUpdate',
  },
  confirmOrChange: {
    eitherWay: 'workingCostStaleEitherWayConfirm',
    resultDoor: 'stalenessPayCheckCta',
    waitingSeat: 'workingLedgerLeftOverWaitingConfirm',
    waitingMethod: 'assumptionWorkingYearCheckLeftOverWaitingConfirm',
    leftOverNone: 'workingCostStaleLeftOverNoneConfirm',
    resultDoorLead: 'workingCostStaleResultDoorConfirm',
    gateScope: 'workingCostStaleGateScopeConfirm',
    doorHeading: 'workingCostStaleDoorHeadingConfirm',
  },
}

/** Which words the left-over question's "waiting on W" face and its methodology line speak: the act's own, or — U11
 *  walk 6's R3, B only — the update act's where a working year at today's quote leaves year 0 nothing over, so
 *  updating carries nothing either (`workingYearLeftOver.workingYearLeftOverWaitingWords` decides). U11 walk 7's R5
 *  splits B's form by year 0's sign there: `updateShort` (it comes up short) and `updateNone` (exactly $0). U11 walk
 *  8's W8-R10 (a) adds C's: `updateLaterShort`, year 0 at the quote leaves money over and a later working year there comes
 *  up short (the walk-8 form spec's U4). */
export type LeftOverWaitingWords = WorkingCostAct | 'updateShort' | 'updateNone' | 'updateLaterShort'

/** Each waiting form's seat and methodology keys, exhaustive (insight 147): the two acts read their own
 *  (`WORKING_COST_ACT_COPY`, the act's one home), and B's two forms their pairs — but `updateShort`'s seat, whose words
 *  carry the draft's dollars (the run of short years: `workingYearLeftOverWaitingSeat` composes them), has no key. */
export const LEFT_OVER_WAITING_COPY: {
  readonly [K in LeftOverWaitingWords]: K extends 'updateShort' | 'updateLaterShort'
    ? { readonly method: CopyKey }
    : { readonly seat: CopyKey; readonly method: CopyKey }
} = {
  update: { seat: WORKING_COST_ACT_COPY.update.waitingSeat, method: WORKING_COST_ACT_COPY.update.waitingMethod },
  updateShort: { method: 'assumptionWorkingYearCheckLeftOverWaitingUpdateShort' },
  // C's seat composes its dollars too (W8-R10 (a)): the act's waiting words, then the later run and its lean.
  updateLaterShort: { method: 'assumptionWorkingYearCheckLeftOverWaitingUpdateLaterShort' },
  updateNone: { seat: 'workingLedgerLeftOverWaitingUpdateNone', method: 'assumptionWorkingYearCheckLeftOverWaitingUpdateNone' },
  confirmOrChange: { seat: WORKING_COST_ACT_COPY.confirmOrChange.waitingSeat, method: WORKING_COST_ACT_COPY.confirmOrChange.waitingMethod },
}

/** The W help's count list (R1), in reading order — ONE home for the W row's list and the Result door's: the door
 *  lists the items past "what you spend" (`workingCostExtras`), in the help's own words, so the two can never name
 *  different costs (council `wf_22858e04-f7a` (4): "the cost <ul> from the HelpList copy keys"). */
export const WORKING_COST_HELP_COUNT: readonly CopyKey[] = [
  'workingCostHelpCountSpend',
  'workingCostHelpCountPremiums',
  'workingCostHelpCountMedicare',
  'workingCostHelpCountLocalTax',
  'workingCostHelpCountStateDeduction',
]
/** The W help's count list as drawn: the items in order, with the state's tax on pay after the local tax where the W help
 *  asks the household to ADD it (`stateTax`: `stateTaxBelongsInW`, unpriced or class-based). ONE list for both hosts of
 *  the "costs listed" test: the W row's help (which Keep's condition calls "the costs listed below") and the Result
 *  door's list, so a figure kept on the W row is tested against the same costs as on the Result (the walk-6 round
 *  review's L3-1: without the state item there, a PA or unpriced household passed Keep's test with a figure too low). */
export function workingCostHelpCountItems(stateTax: boolean): readonly string[] {
  return WORKING_COST_HELP_COUNT.flatMap((k) =>
    k === 'workingCostHelpCountLocalTax' && stateTax ? [copy[k], copy.workingCostDoorItemStateTax] : [copy[k]],
  )
}
/** The door's cost list: the count list as drawn, past "what you spend". */
export function workingCostExtras(stateTax: boolean): readonly string[] {
  return workingCostHelpCountItems(stateTax).slice(1)
}

/**
 * The slotted-ERROR message channel (F10). The two ceiling errors are the only R19 messages
 * that carry a figure — the statutory limit the message quotes — so a violation may ride a
 * slot key + PRE-formatted params instead of a static catalog key. ONE typed contract shared
 * by the violation channel (src/intake/sanity.ts) and the renderer (FieldError):
 * `params` present ⇔ `messageKey` names a slot template — the renderer routes it through
 * `slots[messageKey](params.limitFormatted)`, and every param-less violation renders
 * `copy[messageKey]` byte-identically to before.
 */
export type SlottedErrorKey =
  | 'errContributionCeiling'
  | 'errAdditionsCeiling'
  | 'errRothStartPast'
  | 'errOneTimeYearFrom'
  | 'errOneTimeSaleYearFrom'
  | 'errOneTimeKeptAboveSoldFor'
export interface SlottedErrorParams {
  /** The quoted bound, PRE-formatted at fire time — for the two ceiling errors the statutory
   *  limit dollar (intake money formatter: digits + grouping, no `$` — the slot template
   *  supplies the glyph), computed from the canonical year-keyed constants (age-dependent;
   *  catch-up bands exist), never a re-typed dollar. For `errRothStartPast` (U17 §S1) it is the
   *  earliest startable CALENDAR YEAR (the wall year, from Result's one anchor — never a second
   *  clock read), plain digits. */
  readonly limitFormatted: string
}
/**
 * The W step gate's two STALE-FIGURE messages (`working-cost-unanswered`; the U11 Caddie walk's (ad)). The
 * gate's own message, "answer it above", is true only where the step shows no answer (W absent, or a stale
 * yes, which checks no option). Over a stale HELD FIGURE — typed, or kept from a yes (build 2's KTD10) — the
 * step shows "A different figure" checked with the figure in its box, so that line named no way out and the
 * moves a reader tries first blocked again (insight 109: an answered fact under the "still needed" frame). Each
 * message names the ways out that are ON SCREEN for its case, from the same core the stale note's door reads
 * (`workingYearQuote.workingYearCostGateMessage`): below today's quote there is no Keep door (ruling 34), so
 * "Yes" at today's figure or a retype; otherwise the door, by its own label, or a retype. Their params are
 * PRE-formatted (the slotted channel's law): the figures by the intake money formatter, the label by
 * `workingYearCostKeepLabel`, the door's own words.
 */
export interface WorkingCostStaleBelowQuoteParams {
  readonly heldFormatted: string
  readonly quoteFormatted: string
}
export interface WorkingCostStaleKeepParams {
  readonly keepLabel: string
}
/** Gap 5's U3: an inheritance or gift's year outside the plan's years names both ends of the range (the engine's own:
 *  the plan's first year through its last horizon year), each plain digits. */
export interface OneTimeYearRangeParams {
  readonly firstYear: string
  readonly lastYear: string
}
export type CatalogMessage =
  | { readonly messageKey: CopyKey; readonly params?: undefined }
  | { readonly messageKey: SlottedErrorKey; readonly params: SlottedErrorParams }
  | { readonly messageKey: 'errWorkingCostStaleBelowQuote'; readonly params: WorkingCostStaleBelowQuoteParams }
  | { readonly messageKey: 'errWorkingCostStaleKeep'; readonly params: WorkingCostStaleKeepParams }
  | { readonly messageKey: 'errOneTimeYearRange' | 'errOneTimeSaleYearRange'; readonly params: OneTimeYearRangeParams }

/**
 * The hedge vocabulary — the words a probabilistic reading is authored FROM (U10's
 * `require-hedge` copyGuard gate reads THIS same set, never a hand-copied list —
 * burned/063 single-source-the-gate). Where SLOT DISCIPLINE governs how a NUMBER
 * enters copy, this governs how CERTAINTY does: a control readout or a recommendation
 * headline must WEAR one of these — "could / about / N of 10 / looks to be" — so the
 * plan-moving claim is never a bald deterministic "buys you 3 years" (R12; calm-but-
 * wrong is the sin). Reach for one when you write a control/recommendation line:
 *
 *   - modal possibility — could · can · may · might · would
 *   - approximation ("humane precision") — about · around · roughly · the "~" glyph
 *   - non-committal direction (a nudge, never an asserted arrival) — toward · towards
 *   - the natural-frequency frame (the spine's honest odds) — "of 10" · "in 10"
 *   - typical-not-always — often · usually · tends · tend
 *   - stated likelihood ("most likely" carries it) — likely
 *   - a reading, not a verdict — "looks to be" · "appears to"
 *   - named as an estimate / a disclosed assumption — estimate(d/s) · assume(s) · "we assume"
 *
 * Matching semantics (word-boundary where the edge is a letter/digit, literal for the
 * "~" glyph; case-insensitive) live in copyGuard.ts, mirroring the ban lexicons. The
 * gate needs only ONE token present — the honesty is in the modal, not the exact word.
 */
export const HEDGE_TOKENS = [
  'could', 'can', 'may', 'might', 'would',
  'about', 'around', 'roughly', '~',
  'toward', 'towards',
  'of 10', 'in 10',
  'often', 'usually', 'tends', 'tend',
  'likely',
  'looks to be', 'appears to',
  'estimate', 'estimated', 'estimates', 'we assume', 'assume', 'assumes',
] as const

/** A small count as a WORD ("two years") — the calm register for a span of years; ten and up
 *  stay digits. Hoisted: the `slots` above call it at render, never at module evaluation. */
function countWord(n: number): string {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
  return Number.isInteger(n) && n >= 0 && n < words.length ? words[n]! : String(n)
}

/** A distance as the reader counts it — "seven years from now" — for a line that ALSO names the
 *  calendar year (Briggsy's 2026-09-24 eye on the Medicare card: "years out" from WHAT?). */
function yearsFromNowPhrase(n: number): string {
  return n === 1 ? 'a year from now' : `${countWord(n)} years from now`
}

/** The over-funded near-ceiling reading, SINGLE-SOURCED (the verdict surface calls it by name via
 *  {@link slots.xOfTenAtCeiling}, and {@link slots.xOfTen}'s defensive clamp falls back to it). A
 *  PROPORTION ("9 in 10") — never a count ("9 of 10", which snaps to "10 of 10"), never a bald
 *  "10 of 10" (the honesty clamp). */
const XOFTEN_CEILING = 'better than 9 in 10'

/** The ceiling for an ADVERSE-event frequency (the ACA over-cliff odds) — valence-neutral
 *  "more than", NEVER {@link XOFTEN_CEILING}'s good-news "better than": on a bad-news count
 *  ("the discount disappears") the good-news frame reads as reassurance — the calm-but-wrong
 *  shape (council 2026-07-18, the hawk's veto). Same proportion form, same never-"10 of 10". */
const XOFTEN_CEILING_ADVERSE = 'more than 9 in 10'

/** The date route's two no-date claims, each SINGLE-SOURCED across its arms (W9-R7, KTD6): the settled
 *  arm carries {@link ENTERED_SO_FAR_TAIL}, the re-figuring arm drops it (the hero line above it makes
 *  it false), and the floor's "either" arm leans on the hero line's tail. One head per claim, so an
 *  edit to the claim can never reach one arm and not the other. */
const noDateClaim = (windowYears: number): string => `No fuck-off date within the next ${windowYears} years`
const floorNotWithinClaim = (windowYears: number): string =>
  `Covering just the essentials doesn’t clear within the next ${windowYears} years`
const ENTERED_SO_FAR_TAIL = ' — with what you’ve entered so far.'

/** The adverse-frequency phrase: the hedged count below the ceiling, the valence-neutral
 *  proportion AT it. Branches on the unclamped count — never on sniffing a rendered string
 *  (a string sniff would silently orphan the adverse constant when a wording moves). The
 *  "about" hedge applies only below the ceiling; "more than" IS the bound at it (the Q2
 *  de-stack law: a bound never wears a second hedge). Below the ceiling the count rides
 *  {@link slots.xOfTen} — ONE home for the count format (call-time reference; safe). */
const adverseOddsPhrase = (worstOfTen: number): string =>
  worstOfTen >= 10 ? XOFTEN_CEILING_ADVERSE : `about ${slots.xOfTen(worstOfTen)}`

/** The Medicare step card's bill sentence (council wf_5bb94d33-81d, 2026-12-07): where the card prints the income Medicare's
 *  first bill looks back to, it names that bill and that year, so a year before anyone's Medicare never reads as a stray.
 *  A fact the run decided (the bill's year, from the compared schedule), so it carries no hedge; never "first" (a
 *  household already on Medicare in its second plan year has an earlier bill, judged on the income it entered). */
const irmaaStepBillLooksBack = (billYear: number, incomeYear: number): string =>
  `Medicare’s premium bill in ${billYear} looks back to ${incomeYear}’s income.`

/** The stored "All of it" figure, dated to the answer (U11 walk 3, b9-4): undated, its present-tense "left over"
 *  sat beside "short" on `datesavedrisenshort` (rule 6, three reads), and on `datesavedrisenlater` it read as
 *  today's figure at $84,000, where an income that began since makes it $26,985 ((al)'s rise arm: "when you
 *  answered", never "at $84,000"). "All of it" is what they answered ((aq)). */
const leftOverAnswered = (storedFormatted: string): string =>
  `When you answered, $${storedFormatted} a year was left over from your pay, and you chose to save all of it.`

/** How a short working year is covered, in the money picture's own words (`workingLedgerShortNote`,
 *  `workingLedgerSavingsTax`). U11 walk 3, b9-4, (as): the paragraph named a short run's only consequence as "adds
 *  none" and B's run read as "we'd just tread water", where each shortfall is drawn from savings; and the tax on
 *  taking it out rides, or a reader who nets gains against shortfalls comes out rosier than the draw (refuter
 *  R1's check 2). "Would be" (U11 walk 4, (bc)): every sentence it joins sits under "If a working year costs $X:",
 *  a condition — the present tense there read as this answer drawing it. */
const SHORTFALL_EACH = 'Each year’s shortfall would be taken from your savings, plus any income tax on taking it out.'
const SHORTFALL_ONE = 'That shortfall would be taken from your savings, plus any income tax on taking it out.'

/** A run of calendar years as W's stale line names it: one year alone, or "first through last". */
const yearSpan = (firstYear: number, lastYear: number): string => (firstYear === lastYear ? `${firstYear}` : `${firstYear} through ${lastYear}`)

/** A figure's window opening a sentence: "From 2031 through 2058", or "In 2035" where it is one year (milestone 4's
 *  review, round 2: "From 2035 through 2035"). Every from/through slot on Analysis's tabs opens with it. */
const fromThrough = (from: number, through: number): string => (from === through ? `In ${from}` : `From ${from} through ${through}`)

/** The years a one-time item may move to, as the tray's range words say them (the one-time what-if plan's U4): "Pick a
 *  year from 2027 to 2088."; from the first year on while an age is unknown (the plan has no last year yet); and, where
 *  the first year is past the last (a sale in the plan's last year), that no year is open. */
const oneTimePickYear = (first: number, last: number | undefined): string =>
  last === undefined ? `Pick a year from ${first} on.` : first > last ? 'Your plan has no year it can move to.' : `Pick a year from ${first} to ${last}.`

/** Why a home sale moves only later (R14): the tray's year words and the year refusal's, one sentence. */
const oneTimeSaleLater = (saleYear: number): string =>
  `A home sale moves only to a later year here, because what you told us about living there, and what you’d keep, is for ${saleYear}.`

/** A gift's year R15's rule flags against the balances on screen (R8): the tray's year words and the refusal's. The Income
 *  page asks whether the money came only for the balances' own year (`asksArrivedBySave`), so only that year's words send
 *  the household there: a year before it saves with no question and counts twice (the whole-file review, round 1). */
const oneTimeInBalances = (year: number, balancesYear: number): string =>
  `Your balances are as of ${balancesYear}, so money that came in ${year} may already be in them and count twice.${year === balancesYear ? ` To plan on it in ${year}, change its year on the Income page, which asks whether it has come in.` : ''}`

/** The subject of a run of two or more short working years on W's stale line and its waiting seat. Under the survivor
 *  scope (U11 walk 8's W8-R12 (a), the walk-8 form spec's U4) the years lead and the scope rides the head noun, the
 *  typed-below line's own words (insight 140): "each working year you’re both alive from 2029 through 2032" would read as
 *  both alive for the whole run. */
const shortRunHead = (firstYear: number, lastYear: number, bothAlive: boolean): string =>
  bothAlive ? `From ${firstYear} through ${lastYear}, each working year you’re both alive` : `Each working year from ${firstYear} through ${lastYear}`
/** A sentence-opening phrase set mid-sentence (after "At $X a year,"). */
const lowerFirst = (s: string): string => `${s.charAt(0).toLowerCase()}${s.slice(1)}`

/** The plan's marketplace subsidy rules, as a room or trim sentence names them where a side on screen runs other rules
 *  (council `wf_22c66859-ea9`, b9-cloud-31): the plan assumes the bigger discount, or the plan is on current law. */
export type VerdictRules = 'bigger' | 'current'
const VERDICT_RULES_HEAD: Record<VerdictRules, string> = { bigger: 'Under the bigger discount your plan assumes', current: 'Under current law' }
/** The room or trim sentence with the plan's rules at its head: absent, the sentence as it was, byte for byte. The scope
 *  rides the sentence's own head (insight 140), before "room" or a target is claimed, so "Above that" keeps its one
 *  referent. A STOPGAP: the Tier 0 *The room in a frame that changes the subsidy rules is the plan's alone…* is its
 *  build (D7: figure current law's own room). */
const underPlanRules = (sentence: string, rules: VerdictRules | undefined): string =>
  rules === undefined ? sentence : `${VERDICT_RULES_HEAD[rules]}, ${lowerFirst(sentence)}`
/** U10's walk (B-W2, C-W7, D-W4; the untagged plan-state lines): where the plan holds a spending style, its room and trim
 *  sentences read the plan with spending as entered, said at the sentence's head before room or a target is claimed
 *  (insight 140), the rule named (`rule`). Absent, the sentence as it was, byte for byte. The plan's subsidy rules, where
 *  named, go before it (`underPlanRules` wraps this). */
const asEnteredHead = (sentence: string, rule: string | undefined): string => (rule === undefined ? sentence : `With spending as entered, without ${rule}, ${lowerFirst(sentence)}`)

/** What updating W to the quote or more does with the stored figure where year 0 at the quote leaves nothing over
 *  (`firstShort` / `firstNone`): R7 carries nothing there (the shown state is "not asked"), so it adds none of the
 *  figure answered. The figure is named, never "none of it" (U11 walk 4: the stored figure sits a label and three
 *  sentences up). U11 walk 5's (bp): "still adds none of that $16,985" held the sum as money being held back, so the
 *  figure is dated in the past tense, and year 0 at that cost is the reason. "When you answered", never "at $84,000":
 *  the held figure need not be the one the answer was given at (a later "Yes" at another figure, then a rise past it),
 *  the rule `leftOverAnswered` keeps for (al). `year0` — the clause naming year 0 at the quote.
 *  U11 walk 6's R3: B's readers lost the thread at "adds none of it … until you update your figure" beside "$105,000
 *  or more adds none", and with no floor "$105,000 or more" pulled toward a lower figure — so B's "This answer now"
 *  ends on what is true today, and this sentence carries A's and C's reason and says the money doesn't come back. */
const addsNoneBecause = (quoteFormatted: string, storedFormatted: string, year0: string): string =>
  `${SINCE_AT_LEAST_SPENDING}, updating your figure to $${quoteFormatted} or more brings none of the $${storedFormatted} back, because ${year0} at that cost.`

/** The at-most sentence's floor (U11 walk 5's (bm), the refuter's words): "updating your figure to $90,000 or more
 *  adds at most $10,985" beside the dated $16,985 read as a dial the update turns down, and invited the retype; the
 *  reason the cap sits where it does is the spending, which a working year almost never costs less than
 *  (`heldYesBelowQuote`'s premise, ruling 34). */
const SINCE_AT_LEAST_SPENDING = 'Since a working year almost always costs at least what you spend'

/** The typed-below note's lean (`slots.workingCostBelowSpending` / `…Budget`): the whole answer where it holds, else
 *  the year-level fact in the stale note's own words (`workingCostStaleLeftOverYearsCheaper`). The typed-below LINE's
 *  lean is its own slot since the walk-9 form council (`slots.workingCostTypedBelowLean`: it names the quote in dollars);
 *  this one keeps serving the W step's and the panel W row's notes, which carry no comparison. */
const belowLean = (typedFormatted: string, answerLean: boolean): string =>
  answerLean
    ? 'A working year almost always costs at least what you spend, so this answer can look better than it really is.'
    : `A working year almost always costs at least what you spend, so your $${typedFormatted} figure makes any working year your pay doesn’t cover look cheaper than it really is.`

/** Which answer the typed-below line names (`slots.workingCostTypedBelowCounts`): "This" on the Result, beside the
 *  answer; "Your" on the re-entry gate, which shows no answer yet — the pair W's own leads keep
 *  (`stalenessPayCheckNote` / `stalenessPayCheckGateLead`). */
export type TypedBelowAnswer = 'This' | 'Your'

/** How one span of the typed-below line is said (the whole-window rebuild's KTD7,
 *  `docs/plans/features/typed-below-whole-window-rebuild-spec.md`; council `wf_f74697d1-f2e`'s shape, its words drafts
 *  flagged for walk 8): `answer` — the answer named; `opener` — a one-span line (no label, no lead): its credit kinds open
 *  their first sentence "Each working year," (the line names no years then), and every kind keeps its three beats (the
 *  walk-9 form council's call (1): only a list's credit runs pair their first two beats), except T's twin (call (2)), which
 *  draws two; `oneYear` — a span of one year
 *  takes "that working year" and "that shortfall"; `typed` and `quote` — the typed-below pair exactly as the W surfaces
 *  print it (to the cent a cent apart, `workingYearCostTypedBelowQuote`); `source` — where the quote comes from: the
 *  spending, or the budget's first year after work stops, named in the shorter "your budget’s $Q a year" (KD2's third
 *  pilot call: the opening's counts twin already names the year); `bothAlive` — the survivor-path build's scope
 *  (`docs/plans/features/typed-below-survivor-path-build-spec.md`, KTD7; council `wf_dfb7949b-4a7`): where the engine can
 *  draw a working year with one of you dead and the other still working, every comparison is the all-alive picture's, so
 *  the one-span opener and the short kinds' year subject say "you’re both alive" on their own head noun, in every span (a
 *  lead three items up is a context rescue for a sentence with its own year noun: the council's red team). Required, so
 *  every frame states it.
 *  THE RESTATEMENT PREDICATES (the walk-9 form council `wf_9f28e691-1dc`, call (1b);
 *  `docs/plans/features/typed-below-walk9-form-build-spec.md`), each the composer's own read of what THIS line has
 *  already printed, never a host's or a kind's: `quoteNamed` — the lean printed the quote's dollars earlier on the line,
 *  so the spending side says "your spending" / "your budget"; `typedNamed` — the counts sentence or an earlier run
 *  sentence printed the typed figure's dollars, so the typed side says "your figure"; `savingsNamed` — the lead ("What
 *  each answer adds to your savings…") was drawn, so the typed side's credit drops "to your savings". The composer:
 *  `workingYearCostTypedBelowLine`. */
export interface TypedBelowSpanFrame {
  readonly answer: TypedBelowAnswer
  readonly opener: boolean
  readonly oneYear: boolean
  readonly typed: string
  readonly quote: string
  readonly source: TypedBelowQuoteSource
  readonly bothAlive: boolean
  readonly quoteNamed: boolean
  readonly typedNamed: boolean
  readonly savingsNamed: boolean
}
/** Where today's quote comes from (`WorkingYearQuote['source']`, restated here because the catalog imports no feature
 *  layer; the composer passes its own reading, so a third source fails to compile until it is worded here). */
export type TypedBelowQuoteSource = 'spending' | 'budget'
/** A run of a run's years whose figure prints alike: the figure (whole dollars, formatted) and its first and last calendar
 *  year (consecutive years: a span is a run of consecutive calendar years). */
export interface TypedBelowYearGroup {
  readonly figure: string
  readonly firstYear: number
  readonly lastYear: number
}
/** A run's figure as its words print it, in whole dollars — ONE amount rule for every sentence that prints a run's figure,
 *  on the typed-below line, on W's stale line and on the waiting seats (the walk-9 form council's call (1), R4 (b), and
 *  walk 9's flip (iii); insight 101): `one` — every year prints the same figure ("$X a year"; "$X" on a one-year run);
 *  `two` — two groups of consecutive equal figures, each said with its own years, in year order ("$3,005 in 2030 and
 *  $3,368 in 2031"), so no reader can pair a figure with the other group's years; `band` — three or more groups, the
 *  least and the most, naming no order ("between $19,722 and $20,985 a year"). The core decides which
 *  (`workingYearLeftOver.ts`'s `typedBelowAmountOf`, from the run's per-year printed figures); the words never group or
 *  sort a figure themselves. */
export type TypedBelowAmount =
  | { readonly kind: 'one'; readonly figure: string }
  | { readonly kind: 'two'; readonly groups: readonly [TypedBelowYearGroup, TypedBelowYearGroup] }
  | { readonly kind: 'band'; readonly least: string; readonly most: string }
/** What each figure of an amount carries after it in its sentence: nothing on a credit; "short" on a shortfall; "less in
 *  your savings" on a close's first figure and "less" on its second (the spec's "$21,000 less in your savings in 2029
 *  through 2030 and $20,637 less in 2031 through 2032"). */
interface AmountNoun {
  readonly first: string
  readonly later: string
}
const CREDIT_NOUN: AmountNoun = { first: '', later: '' }
const SHORT_NOUN: AmountNoun = { first: ' short', later: ' short' }
const LESS_NOUN: AmountNoun = { first: ' less in your savings', later: ' less' }
/** An amount in words, the noun after each figure. `perYear` adds "a year" to a credit or a difference said as one figure
 *  or a band (never on a one-year run, W8-R5 (c)); two groups never take it (each figure is said with its own years), and
 *  a shortfall never does ("each working year … comes up $S short"). */
const amountWords = (a: TypedBelowAmount, perYear: boolean, noun: AmountNoun): string => {
  const year = perYear ? ' a year' : ''
  if (a.kind === 'one') return `$${a.figure}${year}${noun.first}`
  if (a.kind === 'band') return `between $${a.least} and $${a.most}${year}${noun.first}`
  const [g0, g1] = a.groups
  return `$${g0.figure}${noun.first} in ${yearSpan(g0.firstYear, g0.lastYear)} and $${g1.figure}${noun.later} in ${yearSpan(g1.firstYear, g1.lastYear)}`
}
/** A run of short years' shortfall, as W's stale line, its waiting seat and the typed-below line say it ("comes up …"):
 *  the one amount rule, "short" after each figure, never "a year". */
const shortWords = (a: TypedBelowAmount): string => amountWords(a, false, SHORT_NOUN)
/** A credit's words: "a year" except on a one-year run. */
const creditWords = (a: TypedBelowAmount, f: TypedBelowSpanFrame): string => amountWords(a, !f.oneYear, CREDIT_NOUN)
/** The quote by its source (R9): "your spending of $Q a year", or the budget twin (an exhaustive Record, insight 147). The
 *  one home for the quote's dollars on the line: the lean says them ({@link slots.workingCostTypedBelowLean}). */
/** The budget quote as the W below-notes name it: "your budget’s first year after work stops, which comes to $Q a year",
 *  or, where the quote is no year's own total (`quoteIsAveraged`), the lead's own words, "your budget after work stops,
 *  which counts here as $Q a year" (`workingCostQuoteBudgetAveraged`; the line half's review, round 2). */
const budgetQuoteNamed = (quoteFormatted: string, averaged: boolean): string =>
  averaged
    ? `your budget after work stops, which counts here as $${quoteFormatted} a year`
    : `your budget’s first year after work stops, which comes to $${quoteFormatted} a year`
const SPAN_QUOTE: Readonly<Record<TypedBelowQuoteSource, (quoteFormatted: string) => string>> = {
  spending: (q) => `your spending of $${q} a year`,
  budget: (q) => `your budget’s $${q} a year`,
}
/** The quote once the line has printed its dollars (the walk-9 form council's call (1b): the lean says them first on every
 *  host): "your spending", "your budget". */
const QUOTE_NAMED: Readonly<Record<TypedBelowQuoteSource, string>> = {
  spending: 'your spending',
  budget: 'your budget',
}
const spanQuote = (f: TypedBelowSpanFrame): string => (f.quoteNamed ? QUOTE_NAMED[f.source] : SPAN_QUOTE[f.source](f.quote))
/** "At [Q]," opening a sentence on the spending side. */
const atQuote = (f: TypedBelowSpanFrame): string => `At ${spanQuote(f)},`
/** The typed figure on the typed side: in full ("your figure of $T a year") on its first mention on the line, else "your
 *  figure" (call (1b)). */
const typedFigure = (f: TypedBelowSpanFrame): string => (f.typedNamed ? 'your figure' : `your figure of $${f.typed} a year`)
/** "to your savings" after a typed-side credit, where no lead above the runs has said it (call (1b)). */
const toSavings = (f: TypedBelowSpanFrame): string => (f.savingsNamed ? '' : ' to your savings')
/** NL's third limit (the walk-9 form council's call (1)): where this answer's credit prints below its own cap (the smaller
 *  of the stored figure and its first working year's left over) in EVERY year of the run, the typed side names why — the
 *  run's own left over binds it. `oneYear` — "that year". The core decides it from the read's own figures. */
const allLeftOverTail = (allLeftOver: boolean, f: TypedBelowSpanFrame): string =>
  allLeftOver ? `, all that’s left over at your figure in ${f.oneYear ? 'that year' : 'those years'}` : ''
/** The answer the spending would give, after its quote has been said in the sentence (council `wf_98d8bc0e-e0a`'s
 *  [AQ]; the walk-8 card's W8-R2: never the couple's own answer's name), in its source's words. */
const SAME_ANSWER: Readonly<Record<TypedBelowQuoteSource, string>> = {
  spending: 'the answer at that spending',
  budget: 'the answer at that budget',
}
/** The close's opening, in its source's words: "At your spending" or "At your budget". */
const CLOSE_AT: Readonly<Record<TypedBelowQuoteSource, string>> = {
  spending: 'At your spending',
  budget: 'At your budget',
}
/** A credit kind's first sentence opens on the answer at the quote (the spending side first, KD4): "The answer at [Q]"; on
 *  a one-span line, which has no label and no lead, "Each working year[ you’re both alive], the answer at [Q]" (its scope on
 *  its own head, insight 140). */
const answerAtQuoteHead = (f: TypedBelowSpanFrame): string => {
  const head = `the answer at ${spanQuote(f)}`
  return f.opener ? `Each working year${f.bothAlive ? ' you’re both alive' : ''}, ${head}` : `${head.charAt(0).toUpperCase()}${head.slice(1)}`
}
/** A phrase set at a sentence's head. */
const upperFirst = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}`

/** A list in running text: "a", "a and b", "a, b and c". */
const andList = (items: readonly string[]): string =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]!}`

/** A line plan's years (gap 6's KTD11), with their lead words: one year "in 2027"; one run "each year from 2026 to 2028";
 *  several runs "each year in 2026 to 2028 and 2031" (consecutive years run together). Never called with no years. */
const lineYearsPhrase = (years: readonly number[]): string => {
  const runs: [number, number][] = []
  for (const y of [...new Set(years)].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1]
    if (last !== undefined && y === last[1] + 1) last[1] = y
    else runs.push([y, y])
  }
  const words = runs.map(([a, b]) => (a === b ? String(a) : `${a} to ${b}`))
  if (runs.length === 1) return runs[0]![0] === runs[0]![1] ? `in ${words[0]!}` : `each year from ${words[0]!}`
  return `each year in ${andList(words)}`
}


/** A line plan's years that convert nothing, opening a sentence ("From 2035 to 2040", "In 2031", "In 2031 and 2035 to
 *  2040"): gap 6's U11 (the line exists there, but nothing fits under it or nothing is left to convert). */
const lineNoneYearsLead = (years: readonly number[]): string => {
  const runs: [number, number][] = []
  for (const y of [...new Set(years)].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1]
    if (last !== undefined && y === last[1] + 1) last[1] = y
    else runs.push([y, y])
  }
  const words = runs.map(([a, b]) => (a === b ? String(a) : `${a} to ${b}`))
  if (runs.length === 1 && runs[0]![0] !== runs[0]![1]) return `From ${words[0]!}`
  return `In ${andList(words)}`
}

/** Years in running text, a run of consecutive years as "2026 to 2029" and a pair as "2026 and 2027" ("2026", "2026 and
 *  2030 to 2032"). */
const yearRunWords = (years: readonly number[]): string => {
  const runs: [number, number][] = []
  for (const y of [...new Set(years)].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1]
    if (last !== undefined && y === last[1] + 1) last[1] = y
    else runs.push([y, y])
  }
  const words = runs.flatMap(([a, b]) => (a === b ? [String(a)] : b === a + 1 ? [String(a), String(b)] : [`${a} to ${b}`]))
  return andList(words)
}

/** Gap 9's U8: consecutive years as runs, lowest first. */
const yearRuns = (years: readonly number[]): [number, number][] => {
  const runs: [number, number][] = []
  for (const y of [...new Set(years)].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1]
    if (last !== undefined && y === last[1] + 1) last[1] = y
    else runs.push([y, y])
  }
  return runs
}

/** Years in running text, a run of three or more as "each year from 2036 to 2038" ("2034", "2034 and 2035", "2030 and
 *  each year from 2036 to 2038"). */
const eachYearWords = (years: readonly number[]): string =>
  andList(yearRuns(years).flatMap(([a, b]) => (a === b ? [String(a)] : b === a + 1 ? [String(a), String(b)] : [`each year from ${a} to ${b}`])))

/** Years opening a sentence: "In 2038", one run of three or more "Each year from 2038 to 2042", else "In 2034 and 2035"
 *  or "In 2034 and each year from 2038 to 2040". */
const yearsLead = (years: readonly number[]): string => {
  const runs = yearRuns(years)
  if (runs.length === 1 && runs[0]![1] >= runs[0]![0] + 2) return `Each year from ${runs[0]![0]} to ${runs[0]![1]}`
  return `In ${eachYearWords(years)}`
}

/**
 * Why some years of a line plan's window have no line, in the steady future its committed rows ran
 * (`rothLinePlan.lineAbsentRuns`; the register's Tier 2 *A line plan the tray holds doesn't say which years of its window
 * it fills until it is applied*, its applied-window half). Each is one way the run decided the line is not there:
 *  - `working`: the marketplace limit, in a year someone still works: `both` (a couple, both still working),
 *    `one-of-two` (a couple, one still working and the other covered through that work), `one-other-on-medicare` (a
 *    couple, one still working and the other already on Medicare), `one` (a household of one);
 *  - `on-medicare`: the marketplace limit, in a year everyone living is on Medicare: `both` (a couple, both living),
 *    `one` (a household of one), `one-of-two` (a couple of whom one is living in the steady market);
 *  - `turning-65`: the marketplace limit, in the year the last of them turns 65, which the tool counts whole on
 *    Medicare though the months before the birthday are marketplace cover (`who` as `working`'s, without the Medicare
 *    split);
 *  - `no-limit-rules`: the marketplace limit, priced under the bigger discount's rules, which have no limit;
 *  - `before-first-bill` / `after-last-bill`: a Medicare line, in a year before the first bill's income year or after
 *    the plan's last bill's (each bill is set from the income `incomeYear`, two years before `billYear`);
 *  - `ran-out` / `ended`: the steady future's rows stop where the money runs out in `year`, or at the plan's own last
 *    year `lastYear`;
 *  - `outlived` / `outlived-bill`: the steady future's middle lifespans end before the plan does, with `lastYear` its
 *    last: a window year past it is not in that future, and a year whose bill would fall past it has no bill there
 *    (`outlived`'s `unbilled`, where one window holds both, so the two share one sentence);
 *  - `this-future`: the steady future lacks the line where a future with everyone living has it.
 */
export type LineAbsentReason =
  | { readonly kind: 'working'; readonly who: 'both' | 'one' | 'one-of-two' | 'one-other-on-medicare' }
  | { readonly kind: 'on-medicare'; readonly living: 'both' | 'one' | 'one-of-two' }
  | { readonly kind: 'turning-65'; readonly who: 'both' | 'one' | 'one-of-two' }
  | { readonly kind: 'no-limit-rules' }
  | { readonly kind: 'before-first-bill'; readonly billYear: number; readonly incomeYear: number }
  | { readonly kind: 'after-last-bill'; readonly billYear: number; readonly incomeYear: number }
  | { readonly kind: 'ran-out'; readonly year: number }
  | { readonly kind: 'ended'; readonly lastYear: number }
  | { readonly kind: 'outlived'; readonly lastYear: number; readonly couple: boolean; readonly unbilled?: readonly number[] }
  | { readonly kind: 'outlived-bill'; readonly lastYear: number; readonly couple: boolean }
  | { readonly kind: 'this-future' }

/** The calendar years of a line plan's window that share one {@link LineAbsentReason}. */
export interface LineAbsentRun {
  readonly years: readonly number[]
  readonly reason: LineAbsentReason
}

/** One {@link LineAbsentRun} as a sentence. */
const lineAbsentSentence = ({ years, reason }: LineAbsentRun): string => {
  const lead = lineNoneYearsLead(years)
  const many = years.length > 1
  const noLimit = 'there’s no marketplace limit to fill up to'
  switch (reason.kind) {
    case 'working':
      return reason.who === 'both'
        ? `${lead} you’re both still working, so health cover comes through work, not the marketplace, and ${noLimit}.`
        : reason.who === 'one-of-two'
          ? `${lead} one of you is still working, so health cover comes through work, not the marketplace, and ${noLimit}.`
          : reason.who === 'one-other-on-medicare'
            ? `${lead} one of you is still working and the other is on Medicare, so neither of you is on the marketplace, and ${noLimit}.`
            : `${lead} you’re still working, so your health cover comes through work, not the marketplace, and ${noLimit}.`
    case 'turning-65': {
      const turns = reason.who === 'both' ? 'you both turn 65' : reason.who === 'one-of-two' ? 'one of you turns 65' : 'you turn 65'
      const income = years.length === 1 ? `${years[0]!}’s` : 'that year’s'
      return `${lead} ${turns}. The tool counts that whole year on Medicare, so there’s no limit to fill up to then, though the months before the birthday are still marketplace cover, judged on ${income} income against the limit.`
    }
    case 'on-medicare':
      return reason.living === 'both'
        ? `${lead} you’re both on Medicare, so ${noLimit}.`
        : reason.living === 'one'
          ? `${lead} you’re on Medicare, so ${noLimit}.`
          : `${lead}, in the steady market, one of you is on your own and on Medicare, so ${noLimit}.`
    case 'no-limit-rules':
      return `${lead} your plan prices the bigger discount, which has no income limit, so there’s no limit to fill up to.`
    case 'before-first-bill':
      return `Your first Medicare bill, in ${reason.billYear}, is set from ${reason.incomeYear}’s income, so ${yearRunWords(years)} ${many ? 'have' : 'has'} no surcharge line to fill up to.`
    case 'after-last-bill':
      return `Your plan’s last Medicare bill, in ${reason.billYear}, is set from ${reason.incomeYear}’s income, so ${yearRunWords(years)} ${many ? 'have' : 'has'} no surcharge line to fill up to.`
    case 'ran-out':
      return `In the steady market the money runs out in ${reason.year}, so there’s nothing left to convert after that.`
    case 'ended':
      return `Your plan runs through ${reason.lastYear}, so ${yearRunWords(years)} ${many ? 'aren’t' : 'isn’t'} in it.`
    case 'outlived': {
      const unbilled = reason.unbilled !== undefined && reason.unbilled.length > 0 ? `no Medicare bill there reads the income of ${yearRunWords(reason.unbilled)}, and ` : ''
      return reason.couple
        ? `In the steady market, with its middle lifespans, the last of you lives through ${reason.lastYear}, so ${unbilled}${yearRunWords(years)} ${many ? 'aren’t' : 'isn’t'} in that future; ${many ? 'they stay' : 'it stays'} in your plan for a future where either of you lives longer.`
        : `In the steady market, with its middle lifespan, you live through ${reason.lastYear}, so ${unbilled}${yearRunWords(years)} ${many ? 'aren’t' : 'isn’t'} in that future; ${many ? 'they stay' : 'it stays'} in your plan for a future where you live longer.`
    }
    case 'outlived-bill':
      return reason.couple
        ? `In the steady market, with its middle lifespans, the last of you lives through ${reason.lastYear}, so no Medicare bill there reads the income of ${yearRunWords(years)}.`
        : `In the steady market, with its middle lifespan, you live through ${reason.lastYear}, so no Medicare bill there reads the income of ${yearRunWords(years)}.`
    case 'this-future':
      return `In the steady market ${yearRunWords(years)} ${many ? 'don’t' : 'doesn’t'} have that line, so there’s nothing to fill up to.`
  }
}

/** Stock, bond and cash figures pre-formatted bare of "%" (a mix's whole-percent shares, or the yield table's rates). */
export interface YieldMixWords {
  readonly stock: string
  readonly bond: string
  readonly cash: string
}
/** The survivor part's opening, to its costs (the walk-9 form council's call (4)): the condition it is said under, as a
 *  year's own head noun. */
const SURVIVOR_OPENING = 'In a working year with only one of you alive, that year’s costs'
/** The answer mid-sentence, lower-cased. */
const spanAnswer = (f: TypedBelowSpanFrame): string => `${f.answer.toLowerCase()} answer`
/** The short years' subject (insight 140: "each working year", never a bare "each", carries the scope on its own head);
 *  under the survivor scope it carries "you’re both alive" too ("that working year, if you’re both alive," for one year). */
const spanYears = (f: TypedBelowSpanFrame): string =>
  f.oneYear
    ? f.bothAlive
      ? 'that working year, if you’re both alive,'
      : 'that working year'
    : f.bothAlive
      ? 'each working year you’re both alive'
      : 'each working year'
const spanShortfalls = (f: TypedBelowSpanFrame): string => (f.oneYear ? 'that shortfall' : 'those shortfalls')
/** The rider every comparison the typed-below line makes ends on, its joiner included: each run's close and the survivor
 *  part's (the tax rider build, `docs/plans/features/typed-below-tax-rider-build-spec.md`, KD1, KD2, KTD1; council
 *  `wf_33aa98fe-a26`'s words; "between the two answers" and the retirement of "plus" are the walk-8 form council's KD1 and
 *  KD2, `wf_98d8bc0e-e0a`). Walk 9 fired the Hawk's flip (i) (`docs/plans/features/typed-below-walk9-form-build-spec.md`):
 *  ", except for any difference between the two answers in…", never "plus" and never the old "not including", which
 *  read beside "the same in your savings" as "the same, not counting tax". Its scope is the WHOLE difference in
 *  income tax and Medicare's income surcharge between the two answers in a year, never the tax on one draw: the engine
 *  pays one joint tax a year and never splits it, the credit's full-basis money shifts the tax on every later draw, and
 *  a short year's larger draw at the quote can cross a Medicare surcharge line two years on (the plan's U1 and U1b prove
 *  that this and the printed figure are the whole gap; the Medicare base and extras are equal at both answers, so only
 *  the surcharge is named). It names no direction (the difference runs either way) and no figure (the register's
 *  NEGATIVE). One home, so the same costs are said one way on every host; no word test imports it: every pin types it by
 *  hand. */
const COMPARISON_RIDER = ', except for any difference between the two answers in income tax and Medicare’s income surcharge.'
/** The gloss on a line's FIRST rider only, inside its period (the walk-8 form council's KD3; its words the walk-9 form
 *  council's call (5): a comma, never brackets, which are not voiced; no figure — "high" is the stopgap of the register
 *  entry *The rider's gloss names the Medicare surcharge line in dollars*, D7): what the surcharge is and when it is
 *  charged. `lookbackYears` is the engine's own look-back (`irmaa.value.magiLookbackYears`, passed by the composer, since
 *  the catalog imports no engine), spelled, never typed ("a year" at 1). */
const riderGloss = (lookbackYears: number): string =>
  `, the extra Medicare premium you pay when your income ${lookbackYears === 1 ? 'a year' : `${countWord(lookbackYears)} years`} before was high`
/** A comparison's clause, closed on {@link COMPARISON_RIDER}: the one helper every rider-bearing slot ends through, the
 *  gloss inside its period where `glossYears` is given (the line's first rider; `null` on every later one). */
const withRider = (clause: string, glossYears: number | null): string =>
  glossYears === null ? `${clause}${COMPARISON_RIDER}` : `${clause}${COMPARISON_RIDER.slice(0, -1)}${riderGloss(glossYears)}.`

/** How the typed-below line's survivor part is said (the survivor-path build's KTD5–KTD7, council `wf_dfb7949b-4a7`; its
 *  form the walk-8 council's KD7): `typed` and `quote` — the typed-below pair exactly as the runs print it; `source` —
 *  where the quote comes from; `names` — whether the costs sentence names the two answers beside their figures (the walk-9
 *  form council's call (4)), set by the LINE FAMILY, never per host: `'none'` on the typed-below line, whose runs above
 *  already named each answer; `'answers'` on W's out-of-date line and its waiting seats (A, B, C, F), which compare two
 *  answers nowhere else in dollars. The composers: `workingYearCostTypedBelowLine`, `workingYearCostStaleLine`. */
export interface TypedBelowSurvivorFrame {
  readonly typed: string
  readonly quote: string
  readonly source: TypedBelowQuoteSource
  readonly names: 'none' | 'answers'
}
/** How the typed-below line's lean is said, by host (the walk-9 form council's call (2): its own slot, built from
 *  {@link SPAN_QUOTE}): `your` on the gate; `this` on the answer's notes (`answerNotes.ts`, the `result` host); `bare` in
 *  the working-cost drawer (the `sheet` host), which has no counts sentence and whose W face's note above already says
 *  the "can look better" half. */
export type TypedBelowLeanForm = 'your' | 'this' | 'bare'
const LEAN_TAIL: Readonly<Record<TypedBelowLeanForm, string>> = {
  your: ', so your answer can look better than it really is',
  this: ', so this answer can look better than it really is',
  bare: '',
}
/** The two survivor charges, each pre-formatted (to the cent wherever a whole-dollar pair would print one figure for two,
 *  `formatMoneyPair`): at the typed figure, then at the quote. */
export type TypedBelowSurvivorCharges = readonly [atTyped: string, atQuote: string]
/** The close every run and the survivor part end on (the walk-8 form council's KD4): framed from the spending side — "At
 *  your spending, that’s $D a year less in your savings" — never a typed-side gain ("more", "takes less"), which the ear
 *  heard as good news (the red team's attack 1; the Hawk's veto), then the rider ({@link withRider}). `atMost` rides
 *  exactly where the kind's figure is a bound (the short kinds and the survivor part); `less` is pre-worded, its "less in
 *  your savings" inside it (the amount rule says it after each figure). */
const lessClose = (source: TypedBelowQuoteSource, less: string, atMost: boolean, glossYears: number | null): string =>
  withRider(`${CLOSE_AT[source]}, that’s ${atMost ? 'at most ' : ''}${less}`, glossYears)

/** The moved seat lines' second sentence opens on today's left over — and, where a fresh TYPED figure sits below today's
 *  spending, on the figure it rests on, in the gate's moved-line words (U11 walk 7's R2; since the whole-window rebuild
 *  the spans below the radios name today's quote, "At your spending of $Q a year…", beside this answer's credits, so this
 *  figure wears its definition too, back-nine-design's round-6 law). `slots.workingLedgerLeftOverRoseLine` / `…FellLine` and their `…At` twins share every other word. */
const leftOverNow = (liveFormatted: string, typedFormatted: string | null): string =>
  typedFormatted === null ? `It’s $${liveFormatted} now` : `At your figure of $${typedFormatted} a year, it’s $${liveFormatted} now`
const leftOverRoseLine = (storedFormatted: string, liveFormatted: string, typedFormatted: string | null): string =>
  `You chose this when the left over was $${storedFormatted}. ${leftOverNow(liveFormatted, typedFormatted)}, so each working year adds at most $${storedFormatted} of its left over to your savings, the smaller of the two. If all of this $${liveFormatted} now goes into your savings or investments each year, on top of what you already put in, choose “All of it” once more. Each working year then adds at most $${liveFormatted}. If at least $${storedFormatted} of the $${liveFormatted} still goes in, but not all of it, leave this as it is: each working year still adds at most the $${storedFormatted} you said goes in. If less than $${storedFormatted} of it goes in, choose “Some of it, or not sure”, which adds none of it for now.`
const leftOverFellLine = (storedFormatted: string, liveFormatted: string, typedFormatted: string | null): string =>
  `You chose this when the left over was $${storedFormatted}. ${leftOverNow(liveFormatted, typedFormatted)}, so each working year adds at most $${liveFormatted} of its left over to your savings, the smaller of the two. If all of this $${liveFormatted} still goes into your savings or investments each year, on top of what you already put in, choose “All of it” once more. If less of it goes in, choose “Some of it, or not sure”, which adds none of it for now.`

/** The Keep door's figure in the label's own unit: "$84,000", or "$7,000 a month" beside "Keep $7,000 a month". */
const keepFigure = (keepFormatted: string, keepMonthly: boolean): string => `$${keepFormatted}${keepMonthly ? ' a month' : ''}`

/** The figure to ENTER after "No — I’ll enter a different figure", always in the unit of the box it goes in (the round
 *  review of walk 5's round): a figure held as typed by the month opens its box in months with the unit already
 *  answered, so the period prompt never asks, and a bare "$90,000" typed there would land twelve times over. Every
 *  other box opens its unit unanswered, where the prompt catches a yearly figure typed in months. */
const enterFigure = (enterFormatted: string, enterMonthly: boolean): string => `$${enterFormatted} a ${enterMonthly ? 'month' : 'year'}`

/** The gate's door (U11 walk 5's (bj); its place since council `wf_22858e04-f7a` (2): `section.reentry-door`, the next
 *  sibling after the gate's buttons, so the names sit under the buttons they name). All four walk-5 cold looks hunted
 *  the gate for the W row's "Yes, that’s about right", so it says first that neither of the gate's buttons changes the
 *  figure — the SCOPE sentence, the affirm button's description — then where each leads: the answer's door by its own
 *  label, and the walk, whose W step a stale figure cannot pass (`working-cost-unanswered`; the walk reaches it
 *  second-last, `intakeSteps`). The gate's labels are the catalog's, so it never names a button the gate doesn't draw,
 *  never names the W row's buttons, and never points above or below. `leftOverToo` — the typed-below line carries the
 *  moved left over's clause on this gate (the walk-9 form council's call (1a): its separate note, and that note's door
 *  sentence, are not drawn), so the scope names that fact's noun too, and says no "below" (false at 1536px). */
const gateScope = (actVerb: string, heldFormatted: string, leftOverToo: boolean): string =>
  `Neither button on this page ${actVerb} your $${heldFormatted} figure${leftOverToo ? ' or what you said about the money left over' : ''}; both lead to where you can.`

/** The at-most sentence's reach where a later run prints short at the quote (U11 walk 3, b9-4, (at)): "adds at
 *  most $5,985 a year" read as every year, and two cold readers netted one year of gain against four short
 *  years. Every working year credits at most year 0's print (R8, `taxOverlay.ts`) and a short year credits
 *  nothing, so this is true by mechanism, with no year's figure assumed. */
const atMostReach = (laterShort: boolean): string => (laterShort ? ', in each working year that doesn’t come up short' : '')

/** The Medicare income surcharge a conversion block's conversions raise (the yearly yield build's U8 review): the amount,
 *  pre-formatted, and the years it is billed in, as the composer's span phrase ("in 2028", "from 2028 to 2031"). */
export interface ConversionSurchargeWords {
  readonly amountFormatted: string
  readonly billedSpan: string
}

/** The conversion block's cost sentence where its conversions also raise Medicare's income surcharge (the U8 review): the
 *  whole cost "all told", then each part dated to the years it falls in (the conversion years' tax and discount, then the
 *  surcharge in its bill years), so no stated year is false; the total spans both. `inYear` is the conversion years' parts
 *  already worded, '' where they round to $0. */
const blockCostAllTold = (subject: string, costFormatted: string, span: string, inYear: string, s: ConversionSurchargeWords): string =>
  `So ${subject} could cost about ~$${costFormatted} all told: ${inYear === '' ? '' : `${span}, ${inYear}; and `}about ~$${s.amountFormatted} more in Medicare’s income surcharge, billed ${s.billedSpan}.`

/**
 * Typed quantitative slots — the ONLY way a number enters user-facing copy
 * (the certainty-hygiene slot discipline). Question counts are an allowlisted
 * non-claim numeric; the `~$X` / `~N years` / "X of 10" slots land with the
 * answer surface (their first consumer).
 */
export const slots = {
  /** The derived-age echo under the SS claim-YEAR field — the year the user
   *  enters maps to this whole-year age (a fact echo, so they can sanity-check
   *  the year against the 62–70 window). */
  ssClaimAge: (age: number): string => `That’s starting at age ${age}.`,
  /** The valid claim-YEAR window hint — shown before a year is entered, so the
   *  user is guided into the 62–70 window instead of being told they’re wrong
   *  after. Years are birthYear + the canonical SS_CLAIM_MIN/MAX (sourced in the
   *  render); the 62/70 ages mirror those bounds, as errSsClaimWindow already does. */
  ssClaimWindow: (earliestYear: number, latestYear: number): string =>
    `Anytime from ${earliestYear} (age 62) to ${latestYear} (age 70).`,
  /** The derived full-retirement-age echo under the benefit field — FRA is a
   *  fact of the user's birthYear (the SSA table), so they can confirm the
   *  monthly figure they're copying is the at-FRA one. Months show only when
   *  nonzero (most cohorts are a clean year; 1955–59 land on NNy, Mm). */
  fraEcho: (fraMonths: number): string => {
    const years = Math.floor(fraMonths / 12)
    const months = fraMonths % 12
    return months === 0
      ? `Your full retirement age is ${years}.`
      : `Your full retirement age is ${years} years, ${months} months.`
  },
  /** The widow's-number row note (R40 — surfaces what the SURVIVOR keeps in plain
   *  language, NEVER a raw survivorPct). `survivorPct ∈ [0,1]`; `keeper` is the
   *  OTHER spouse's name/pronoun, `owner` is the stream owner's. "would keep"
   *  reads for both "You would keep" and "Your spouse would keep" (no agreement
   *  trap). 0 ⇒ it ends; 1 ⇒ all of it; else the rounded percent. */
  /** `ownerIsYou`: the owner is the unnamed first person ("you"), so the verb agrees ("if you pass"). */
  incomeSurvivorNote: (keeper: string, owner: string, survivorPct: number, ownerIsYou = false): string => {
    const passes = `${owner} ${ownerIsYou ? 'pass' : 'passes'}`
    if (survivorPct <= 0) return `This ends if ${passes}.`
    const pct = Math.round(survivorPct * 100)
    if (pct >= 100) return `${keeper} would keep all of this if ${passes}.`
    return `${keeper} would keep ${pct}% of this if ${passes}.`
  },
  /** The band household-clock ages at a marker — both spouses, " / " separated (rendered
   *  tabular-nums). A factual age echo, not a claim. */
  bandClockAges: (ageA: number, ageB: number): string => `${ageA} / ${ageB}`,
  /** The "Today" marker's accessible sentence (the reader is color-blind — the marker's meaning
   *  must reach the a11y tree as text, not as a vertical rule alone). */
  bandClockTodayDesc: (ageA: number, ageB: number): string => `Today — ages ${ageA} and ${ageB}`,
  /** The cut edge's accessible sentence (Act 6 · RC7, `bandClockCutLabel`): why the range stops before the plan does. */
  bandClockCutDesc: (ageA: number, ageB: number): string =>
    `The range ends at ages ${ageA} and ${ageB}, the last age at which at least half of the futures still have one of you living; the plan runs on past it`,
  /** Confidence's line saying why its charts stop where the fan is cut, and that the plan runs on (Act 6 · RC7). */
  confidenceCutNote: (ageA: number, ageB: number): string =>
    `The charts stop at ages ${ageA} and ${ageB}, the last age at which at least half of the futures still have one of you living. The plan runs on past it.`,
  /** The aged-plan "Plan built" year-0 endpoint's accessible sentence (the U13 one-time-base
   *  law applied to the chart — see `bandClockBuiltLabel`). Names the BUILD YEAR and the ages
   *  the household entered then — NEVER the save (U17 §S0.2: the save is `savedAt` and a
   *  re-saver's is minutes old, while this column is `startCalendarYear`, untouched by every
   *  re-save). The year is quoted in-sentence so the reader never derives it from the ages. */
  bandClockBuiltDesc: (builtCalendarYear: number, ageA: number, ageB: number): string =>
    `When you built this plan, in ${builtCalendarYear} — ages ${ageA} and ${ageB}`,
  /** The plan-horizon marker's accessible sentence — anchored at the fan's actual last year. */
  bandClockHorizonDesc: (ageA: number, ageB: number): string =>
    `The plan horizon — ages ${ageA} and ${ageB}`,
  /** The DATE-route "work stops" marker's accessible sentence — the future fuck-off moment (the
   *  household's last earner stops). Color-blind law: the marker's meaning reaches the a11y tree as text. */
  bandClockWorkStopsDesc: (ageA: number, ageB: number): string =>
    `Work stops — ages ${ageA} and ${ageB}`,
  /** The SPLIT variant (U17 §S2.5): the marker names the essentials-covered date the band follows,
   *  never a generic "work stops" a reader would bind to the headline's lifestyle date. */
  bandClockWorkStopsSplitDesc: (ageA: number, ageB: number): string =>
    `The essentials-covered date this range follows — ages ${ageA} and ${ageB}`,
  // --- U17 §S2 — the aged band's premise line (the fan ships ONLY beside one of these + the
  // rendered re-confirm control; no fold-legal premise ⇒ the fan withdraws entirely). The
  // residual is spoken as UNDETERMINED — never "conservative": only the fan's WIDTH is
  // conservative, its LOCATION is unknown for a household that overspent or ate a drawdown
  // (the dead-copy law's U17 clause). Craftsman's-lead wording; his eye reads it at the
  // arrived-vault walk (the council's ⚑ #2). ---
  /** ⚑ THE TWO SPENDING LEVELS, NAMED TOGETHER (council 2026-07-30's naming layer; the gap Briggsy
   *  found on the real surface 2026-07-30: "I need to see what my essential spend looks like along
   *  with what my desired spend looks like").
   *
   *  A two-date household has two dates BECAUSE it has two spending levels — and the landing showed
   *  two dates, two sets of odds and a balance picture while naming NEITHER figure. Every dollar on
   *  that screen was a portfolio balance, so the quantity that explains the whole split was the one
   *  quantity absent. These two slots put both levels beside the picture that prices one of them.
   *
   *  WHOSE WORLD IS DRAWN LEADS; the other rides as the contrast, so the sentence always answers
   *  "what am I looking at?" before "what is the alternative?".
   *
   *  "to start" IS LOAD-BEARING, not filler: both figures are retirement-year-0 totals, and a ramped
   *  budget's later years genuinely differ. A bare "$X a year" would be a quiet over-claim on every
   *  ramped plan — the same class of unqualified figure the copy law forbids elsewhere. Saying it
   *  unconditionally beats branching on `isRampedBudget`, because the qualification is TRUE either
   *  way and a reader never has to know which kind of budget they built.
   *
   *  ⚑ "MEDICAL INCLUDED" IS NOT FILLER — IT PREVENTS A CROSS-SURFACE COLLISION, caught live on
   *  ?seed=datesplit 2026-07-30. The budget door states "Essentials about $46,000" (the reader's
   *  TYPED lines) while separately naming "$8,000 a year of out-of-pocket medical carried
   *  automatically". The floor the ENGINE spends is the sum of both — $54,000 — because compileBudget
   *  injects OOP medical into the STICKY floor. So the honest figure here is $54,000 and it does NOT
   *  match the door's "essentials" number by construction. Quoting the door's $46,000 instead would
   *  understate what the essentials world actually costs — calm-but-wrong in the optimistic
   *  direction, on the survival track. Quoting $54,000 bare would give a reader who opens both
   *  screens two different "essentials" totals with no way to reconcile them. The three-word
   *  qualifier is what makes the two surfaces legible together (Briggsy's copy law: a same-named
   *  quantity quoted twice with different values wears its definition on EACH mention).
   *
   *  Figures arrive PRE-FORMATTED: each is a compiled-budget producer's year-0 total (never re-typed, never a line-sum
   *  at the call site — `budgetYearZeroEssentialsTotal` omits neither the injected OOP medical nor the scalable-essentials
   *  tier; both failure modes are mutation-pinned) plus each line that changes at its own rate priced at the band's offset
   *  (`ratedLevelShiftAt`, gap 4's line-half review: the one intended addition, since "to start" is that year).
   *
   *  `afterFull` (gap 4's U15, moved by its review): a sentence about the full budget's first year (a repeat charged in
   *  it, priced at the same offset) sits right after the full figure, never after the essentials one, which may not
   *  hold it. */
  bandPricesFullBudgetWithLevels: (fullFormatted: string, essentialsFormatted: string, afterFull?: string): string =>
    `This range prices your full budget — about $${fullFormatted} a year to start.${afterFull ? ` ${afterFull}` : ''} Your essentials alone, medical included, would be about $${essentialsFormatted}.`,
  /** U11 walk 8's W8-R7 (`docs/plans/features/typed-below-walk8-form-build-spec.md`, U3): the full-budget caption where
   *  the run counts a working year at a figure other than the spending (`workingYearFigureBesideQuote`: its own, or its
   *  last where W's answer is out of date). "This range prices your full budget" read there as the date measured at the
   *  spending in every year, beside a note that the working years count at the lower figure (walk 8: "Is that $90,000
   *  or $84,000? Same life, or not?"). Both figures, each with its years; the same life the date is measured against.
   *  The levels twin keeps its own two figures and names the working-year figure first. Figures pre-formatted. */
  bandCountsWorkingYearsNote: (figureFormatted: string, quoteFormatted: string, last: boolean): string =>
    `This range counts each working year at your ${last ? 'last' : 'own'} figure of $${figureFormatted} a year, and your spending of $${quoteFormatted} a year once you’ve both stopped working. That is the same life your date is measured against.`,
  bandCountsWorkingYearsWithLevels: (figureFormatted: string, last: boolean, fullFormatted: string, essentialsFormatted: string, afterFull?: string): string =>
    `This range counts each working year at your ${last ? 'last' : 'own'} figure of $${figureFormatted} a year. Once you’ve both stopped working, it prices your full budget, about $${fullFormatted} a year to start.${afterFull ? ` ${afterFull}` : ''} Your essentials alone, medical included, would be about $${essentialsFormatted}.`,
  bandPricesEssentialsWithLevels: (essentialsFormatted: string, fullFormatted: string): string =>
    `This range prices your essentials only — about $${essentialsFormatted} a year to start, medical included. Your full budget would be about $${fullFormatted}.`,
  /** Gap 4's U13 (R12's loan half): after a track note that quotes figures (a working year's, the spending, the budget's
   *  two levels), the loan payments that come on top of every one of them, through their last year, in the verdict's own
   *  words (`verdictLoans`). True of the run where it rides: with W, a loan is charged beside W in a working year and in
   *  both the essentials and the full need in a retired one (KTD8), and every date answer carries W (on the date route it
   *  is a missing fact until it does: council wf_4e81f0de-84e, 2026-12-09, which retired b9-56's narrower arm for a run
   *  without it). The notes that quote no figure take none. `lastYear` as
   *  `verdictLoans`'. */
  bandLoansOnTop: (lastYear: number | null): string => `Your loan payments come on top of these figures${lastYear === null ? '' : ` through ${lastYear}`}.`,
  /** Gap 4's U13 (R12, KTD10): where the household gives its spending (the one figure's help, the budget's worksheet),
   *  the loans entered on Net Worth by name, and that they are left out. The loan drawer says the reverse; the money
   *  picture's year-0 row says it for a working year's figure (`workingLedgerLoanOn`), in the same words. */
  spendLoansLeftOut: (names: readonly string[]): string =>
    `Your payments on ${andList(names.map((n) => `“${n}”`))}, entered on Net Worth, are counted on their own. Leave them out here, or they count twice.`,
  /** …and the W question's leave-out list (an item under "Leave out what the tool works out itself:"). */
  workingCostHelpLeaveOutLoans: (names: readonly string[]): string => `your payments on ${andList(names.map((n) => `“${n}”`))}, entered on Net Worth`,
  /** The OLD-SAVE arm: the balances behind the fan were saved in a named past year. (Tightened
   *  at the measured 1536×791 frame — all three facts kept: the vintage, not-today's-accounts,
   *  and the undetermined residual; the re-confirm CTA rides INLINE after this sentence.) */
  bandAgedPremiseSaved: (savedYear: number): string =>
    `Drawn from the balances you saved in ${savedYear} — not today’s accounts. What you actually hold now is undetermined until you re-confirm.`,
  /** The FRESH-SAVE arm (a re-saver: plan years old, save minutes old): the balances are the
   *  latest saved, but the picture still runs from the plan's own build year — its elapsed
   *  years are modeled, not records.
   *
   *  ⚑ U17 §S6 — THE SUBJECT OF "UNDETERMINED" IS THE BALANCE, NEVER THE DATE. Both arms used to
   *  end "Where today sits on it / Where you sit now is undetermined", which names a HORIZONTAL
   *  position — and the same frame draws that position, labels it "Today" (`bandClockTodayLabel`),
   *  prints the ages under it, and gives it the accessible name "Today — ages 63 and 63". Cold-read
   *  live on `?vault=datearrived` (S6 Card 4): three channels contradicting one sentence, and the
   *  error runs the ROSY way — readers took the sentence for a bug, trusted the tick, and then read
   *  the six modeled elapsed years as LIVED HISTORY, which is the exact misreading the premise
   *  exists to prevent.
   *
   *  The intent was never in doubt — the section comment above already says only the fan's WIDTH is
   *  conservative while "its LOCATION is unknown". Location means the VERTICAL axis: the balance a
   *  household that overspent or ate a drawdown is actually standing on. "What you actually hold"
   *  names that and nothing the chart draws.
   *
   *  ⚠️ DO NOT "FIX" THIS BY DROPPING THE TODAY TICK. That inverts the contradiction into the
   *  defect U13/§S0 already fixed — `bandAnnotations.ts:51-56` records it live from the first
   *  `?vault=datestale` walk, and the fit gate's `?vault=datearrived` arm (`e2e/vertical-fit.spec.ts` then: "must still
   *  mark WALL-TIME today") forbids a band that loses its wall clock BY NAME. The tick is right; the sentence was wrong. */
  bandAgedPremiseFresh: (buildYear: number): string =>
    `This range runs from ${buildYear}, when the plan was built — the years since are modeled, not records. What you actually hold today is undetermined until you re-confirm.`,
  /** An intermediate decade-age tick's accessible sentence (the reference marks between Today and
   *  the horizon — just the ages, no named moment). */
  bandClockAgesDesc: (ageA: number, ageB: number): string => `Ages ${ageA} and ${ageB}`,
  /** The screen-reader-only band range sentence (AT portfolio-range parity, Council 2026-06-29). The
   *  sighted reader gets the fan + the hover/scrub readout; this is the SR reader's ONE honest dollar
   *  range. Names the quantity (savings, today's dollars — distinct from the verdict's $/mo), a SURVIVOR-
   *  NEUTRAL time anchor (years-from-now, never ages / "couples"), range-FIRST + median subordinate ("the
   *  middle of them", Briggsy 2026-12-09). `low`/`high`/`median` arrive pre-formatted from the SAME resampled tooltipRows the sighted
   *  scrub shows — single-sourced, byte-identical. FIRST-DRAFT — the word-pick is the N=1 cold-read's call.
   *  O3 RATIFIED AS-DESIGNED (council 2026-07-10 + the low-edge probe, PASS on all three fixtures):
   *  this ONE sentence deliberately carries NO IQR figure, NO tick ladder, NO legend echo — the sighted
   *  scrub itself quotes only p10/p50/p90, so this is parity, not a gap; and the anchor column is the
   *  couple-clean region's WORST low edge (probed: anchorIsCleanMin on date/datesplit/retired — the
   *  docs/council-log.md O3 row has the numbers). Do not extend without a new council. */
  bandAtRange: (years: number, low: string, high: string, median: string): string =>
    `Looking about ${years} years out, your savings land between ${low} and ${high} across eight in ten futures — the middle of them about ${median}, in today’s dollars.`,
  /** The $0-RUIN variant: when the low edge reads $0 (a depleted low-futures path), speak the depletion
   *  AS depletion — "can run out" — never a soft "between $0 and …" (Council 2026-06-29; the cardinal rule
   *  in the one channel with no $0 picture). Median-led, the depletion as the honest caveat. */
  bandAtRangeRuin: (years: number, median: string): string =>
    `Looking about ${years} years out, the middle of your futures sits around ${median} in today’s dollars, but in the hardest futures the savings can run out.`,
  /** The TOTAL-depletion variant: when even the MEDIAN reads $0 at the anchor (an already-failing plan),
   *  the "$0 but the hardest futures run out" framing is self-contradictory (a median of $0 IS the
   *  floor). Speak the depletion plainly — gone in at least half the futures, not a soft range around $0. (Council
   *  2026-06-29 + the ?seed=failing live cold-read.)
   *  Card 5 (2026-09-11): `yearsUntilGone` is the median's FIRST $0 year (wall-time on an aged vault),
   *  NEVER the anchor column's distance — the old "Looking about ${anchor} years out, … have run out"
   *  spoke ~17 years of runway on ?seed=failing, whose median is gone inside its first years. This slot
   *  is the N ≥ 2 shape; ≤ 1 rides `copy.bandAtRangeGoneWithinYear`, < 0 `copy.bandAtRangeGoneAlready`
   *  (the chooser is bandPanelChrome.composeBandAtRange, tested in bandAtRange.test). */
  bandAtRangeGone: (yearsUntilGone: number): string =>
    `In at least half your futures, the savings run out in about ${yearsUntilGone} years.`,
  /** The pinned natural-frequency frame. A count below the ceiling renders "N of 10"; the over-funded
   *  near-ceiling is the PROPORTION {@link slots.xOfTenAtCeiling} ("better than 9 in 10"). The `n >= 10`
   *  branch keeps the honesty clamp as a DEFENSIVE backstop so a stray xOfTen(10) anywhere can never
   *  print "10 of 10" — but the verdict surface routes the ceiling through xOfTenAtCeiling BY NAME, never
   *  this magic sentinel (the engine separately clamps its emitted count to ≤ 9). */
  xOfTen: (n: number): string => (n >= 10 ? XOFTEN_CEILING : `${n} of 10`),
  /** The over-funded near-ceiling reading — a PROPORTION, not a count, so it dodges the integer
   *  snap-to-10. The single named source the verdict surface calls (not the magic xOfTen(10)). */
  xOfTenAtCeiling: (): string => XOFTEN_CEILING,
  /** The provisional date line (~N years — humane precision, R12 hedge). */
  dateInYears: (n: number): string =>
    n === 1 ? 'Your fuck-off date is about a year out' : `Your fuck-off date is about ${n} years out`,
  /** The first-class no-date answer names its own window (§3c). */
  noDateInWindow: (windowYears: number): string => `${noDateClaim(windowYears)}${ENTERED_SO_FAR_TAIL}`,
  /** …and the same claim while the answer is being re-figured (W9-R7, KTD6): the hero line above it
   *  says the shown answer is from BEFORE the latest change, so the entered-so-far tail would be
   *  false. The hero's own render only — the intake strip ignores the flag (M7) and keeps the tail. */
  noDateInWindowRefiguring: (windowYears: number): string => `${noDateClaim(windowYears)}.`,
  /** The floor's no-date arm while the FULL plan is dated (the extreme R27 inversion arm — the
   *  inversion note carries the why; this line only states the fact). Names its own window
   *  (the noDateInWindow precedent — Sonnet-5 audit 2026-07-03). */
  dateFloorNotWithin: (windowYears: number): string => `${floorNotWithinClaim(windowYears)}${ENTERED_SO_FAR_TAIL}`,
  /** …and its tail-less twin while the answer is being re-figured (W9-R7, KTD6; noDateInWindowRefiguring's reason). */
  dateFloorNotWithinRefiguring: (windowYears: number): string => `${floorNotWithinClaim(windowYears)}.`,
  /** The quiet severity disclosure when the lifestyle has no date either — the hero line above
   *  already names the window + carries the entered-so-far tail, so this one leans on it. */
  dateFloorNotWithinEither: (windowYears: number): string => `${floorNotWithinClaim(windowYears)} either.`,
  /** Odds rider for the date line — the below-ceiling arm ("about 8 of 10 odds"). */
  withOdds: (xOfTenText: string): string => `about ${xOfTenText} odds`,
  /** The odds rider AT the ceiling — the bound stands alone, no "about": "better than" IS the
   *  hedge, and stacking them rendered the "about better than 9 in 10 odds" double hedge the
   *  rule-36 sweep killed (council 2026-07-18 Q2; the caller branches on the count, never on
   *  sniffing the rendered string). */
  withOddsAtCeiling: (): string => `${XOFTEN_CEILING} odds`,
  /** The date↔confidence tradeoff (R28) — an EARLIER, lower-odds point than the crowned date, so
   *  the date is never a single deterministic line. `yearsSooner` is whole sim-years before the
   *  crowned offset; `oddsText` is the earlier point's "X of 10" reading (the SAME register as the
   *  headline odds — Briggsy's call). Informational, never an imperative ("you could", never "go
   *  sooner"). FIRST-DRAFT wording — the cold-read's call. */
  dateTradeoff: (yearsSooner: number, oddsText: string): string =>
    yearsSooner === 1
      ? `Or about a year sooner, the odds are nearer ${oddsText}.`
      : `Or about ${yearsSooner} years sooner, the odds are nearer ${oddsText}.`,
  /** A ladder mark's a11y sentence — the reader is color-blind, so every dot reaches the tree as
   *  TEXT (the height/shape signal alone isn't enough). The odds ride the CLAMPED oddsText (never
   *  "10 of 10"); `state` names the non-color reading. `atCeiling` (the mark's own state-derived
   *  flag, curveMarks) drops the "about" — the ceiling text is already a bound, and stacking
   *  rendered the "about better than 9 in 10" double hedge (council 2026-07-18 Q2). */
  ladderMarkAria: (
    offsetYears: number,
    oddsText: string,
    state: 'crown' | 'dip' | 'clears' | 'below',
    atCeiling: boolean,
  ): string => {
    const when =
      offsetYears === 0
        ? 'Stopping today'
        : offsetYears === 1
          ? 'Stopping in a year'
          : `Stopping in ${offsetYears} years`
    // The dip clause tells the whole story in one breath (cold-read 2026-07-03: "clears, but
    // doesn't hold" read as a riddle) — it clears NOW and slips below the line BEFORE the date.
    // The crown clause names the ladder's SHAPE, never a certainty (Caddie card #3, pilot-
    // cleared with a fix 2026-07-10: "where the odds hold from here on" invited the lay read
    // "once we reach our date we're locked in at 90%" — rule 7's certainty shape. The claim is
    // that every later stop-year's odds also clear the line, and now it says exactly that).
    const tail =
      state === 'crown'
        ? ' — your date, the first year the odds clear the line and stay above it for every later start'
        : state === 'dip'
          ? ' at first — but the odds slip below the line in the years after, so it doesn’t last'
          : state === 'clears'
            ? ' — clears the line'
            : ' — below the line'
    return `${when}: ${atCeiling ? oddsText : `about ${oddsText}`}${tail}.`
  },
  /** The ladder caveat's aged-balances clause (council 2026-07-10 — the red team's second-order
   *  catch: dropping the hero/ladder contradiction makes a stale reading MORE believed, so the
   *  balances vintage rides the ladder itself on an aged vault, even when no rules-clock
   *  fired). Names the SAVE YEAR — the persist machine's own `savedAt` year, re-stamped on
   *  every save (review 2026-07-10: NEVER `startCalendarYear`, the BUILD year, which survives
   *  a re-save and would tell a household that just updated its numbers they are stale). A
   *  named year over a re-derived "about N years ago" span: it never drifts across a New Year. */
  ladderCaveatAgedBalances: (savedCalendarYear: number): string =>
    `They also read from your account balances as you entered them in ${savedCalendarYear} — updating your numbers refreshes these odds.`,
  /** The no-date "how close" supplement (the Honesty Hawk's v1 alternative to a plotted no-date
   *  curve): the nearest any year came, short of holding — so a reader knows close-vs-far without a
   *  pickable above-the-line dot. The odds ride slots.xOfTen. Cold-read's call. */
  noDateHowClose: (oddsText: string): string =>
    `The nearest any year came was about ${oddsText} — short of holding all the way through.`,
  /** U9b — the split reading's subordinate essentials line ("essentials covered by ~X", NEVER
   *  "work-optional by ~X" — the claim assignment, council 2026-07-02). `oddsText` arrives
   *  pre-composed (dateOddsText — the same conservative lower-bound register as the hero);
   *  `unconfirmed` folds the floor's own window-edge hedge into the sentence. */
  dateFloorCovered: (years: number, oddsText: string, unconfirmed: boolean): string => {
    const when =
      years === 0
        ? 'The essentials alone are covered from today'
        : years === 1
          ? 'The essentials alone are covered about a year out'
          : `The essentials alone are covered about ${years} years out`
    const edge = unconfirmed ? ' That sits at the edge of what this window can confirm.' : ''
    return `${when} — ${oddsText}.${edge}`
  },
  /** The catch-up step-down disclosure names its year (D1). */
  stepDownNote: (calendarYear: number): string =>
    `From ${calendarYear}, contribution room narrows as a catch-up window closes — the plan assumes the lower limit from then on.`,
  /** The optional OOP-medical reference hint (shown only while the field is empty). The amount is
   *  pre-formatted by the caller (the ui layer can't import the intake money formatter); the figure
   *  + its BLS provenance live in `src/intake/referenceData.ts`.
   *  THE BLANK SENTENCE (council 2026-10-08, wf_7eb3303c-7f3, B3 — the Hawk's narrowed veto rides
   *  on it): the old "Not sure? Leaving it blank is fine, too." is GONE and must not return — a
   *  blank is not neutral. The line says what a blank DOES, mirroring `oopHelp`'s two jobs, and
   *  claims NO direction: for a household with an HSA a blank is the most pessimistic reading
   *  (measured — no qualified OOP draw), for a budgetless couple without one the less cautious
   *  (no survivor lean). "From it": a 65+ owner's Medicare premiums still widen the HSA cap with
   *  the field blank. "No out-of-pocket FIGURE", not "no health amount" (alt. for his read: "…holds
   *  nothing whole from it…").
   *  PILOT-DRAFTED, KEPT as shipped by Briggsy 2026-10-12 (the council’s yours-to-close, closed).
   *  SCOPE since 2026-12-10: the household with NO budget, where B3's "optional" still holds (the spending figure is
   *  asked all in, so a blank is the breakdown missing). A budgeted reader no longer sees this line: `oopHintBudget`. */
  oopHint: (amountFormatted: string, averageFormatted: string): string =>
    `${oopHintLead(amountFormatted, averageFormatted)} If you leave it blank, the tool sizes no HSA tax-free draw from it, and keeps no out-of-pocket figure whole if one of you is on your own later.`,
  /** The BUDGET twin (2026-12-10; the register's *A budget household that leaves the out-of-pocket card blank…*). Under a
   *  governing budget a blank is no longer something the run carries: the budget's help sends these costs here, off the
   *  lines, and the compile adds this figure on top, so the answer waits for it (`missingRequiredFacts`) and the blank
   *  sentence above would be false. It says the wait, why, and that $0 is an answer, for a household that pays nothing
   *  and for one whose budget already holds these costs in a line (a budget built before the help sent them here; a
   *  figure typed on top of that line would count them twice: the review's finding 4). The why claims nothing about what
   *  the household's own lines hold (a line may still carry a medical cost): only what the tool would add for a blank,
   *  nothing. Never "a cost left out": the help above it tells the household to leave these costs out of the lines, the
   *  opposite sense (the build's review, finding 3). B3's "optional" (council wf_7eb3303c-7f3) rested on these costs sitting inside the spending the
   *  household gave; since the budget's help moved them off the lines (`oopHelpBudget`), it holds with no budget only. */
  oopHintBudget: (amountFormatted: string, averageFormatted: string): string =>
    `${oopHintLead(amountFormatted, averageFormatted)} With a budget, your plan’s answer waits for this figure: left blank, the tool would add nothing for these costs. If you pay nothing out of pocket, or one of your budget’s lines already holds these costs, enter 0.`,
  /** The BUDGETLESS M > S note (council 2026-10-08, B2 — the engine clamps m = min(M, S) and never
   *  refuses; this is the calm, NON-BLOCKING note when the household itself entered an out-of-pocket
   *  figure above its whole spending figure). Mirrors the budget builder's F10 line
   *  (`budgetMedicalExceedsTotal`): both dollars quoted in-sentence, annual on both sides (the OOP
   *  question is yearly; the spend is quoted in its canonical annual form whatever unit it was typed
   *  in), the containment contrast restated, no directive. Rendered by `questions.tsx`
   *  `OopExceedsSpendNote` under the OOP field on the intake step and the AssumptionPanel row,
   *  gated by the pure `oopExceedsBudgetlessSpend` (STRICTLY M > S).
   *  PILOT-DRAFTED, KEPT as shipped by Briggsy 2026-10-12 (the council’s yours-to-close, closed). */
  oopExceedsSpend: (medicalFormatted: string, spendFormatted: string): string =>
    `Your out-of-pocket figure, about $${medicalFormatted} a year, is more than your whole spending figure of about $${spendFormatted} a year. Out-of-pocket costs belong inside that spending, so one of the two may be worth a second look.`,
  /** The "still needed" strip's overflow counter — a self-describing list item
   *  (its own span), never a bare "(+N)" glyph fused onto the prior fact name. */
  factsMore: (n: number): string => `${n} more`,
  /** A missing fact two people both owe, named with whose it is (setup's box beside Complete, Act 6 · RC14). */
  missingFactOf: (fact: string, whose: string): string => `${fact} (${whose})`,
  // --- THE PAY CHECK'S W STEP, MONEY PICTURE AND PANEL ROW (U8 — the flat keys' block explains).
  //     Every figure arrives PRE-formatted by the intake money formatter (digits and grouping, no
  //     glyph); the templates add the `$`, the minus sign (U+2212) and the period words, and stay
  //     digit-free (the '§§§' sentinel arm). PILOT-DRAFTED, shipped flagged (KTD19). ---
  /** The quote (KTD5): the household's own figure, named in its own period. */
  workingCostQuoteMonthly: (amountFormatted: string, yearlyFormatted: string): string =>
    `Your spending figure is $${amountFormatted} a month, which is $${yearlyFormatted} a year.`,
  workingCostQuoteYearly: (amountFormatted: string): string => `Your spending figure is $${amountFormatted} a year.`,
  workingCostQuoteBudget: (totalFormatted: string): string =>
    `Your budget’s first year after work stops comes to $${totalFormatted} a year.`,
  workingCostQuoteBudgetMedical: (totalFormatted: string, medicalFormatted: string): string =>
    `Your budget’s first year after work stops, with $${medicalFormatted} of out-of-pocket medical, comes to $${totalFormatted} a year.`,
  /** The budget quote's lead where it counts a line that repeats at its yearly average (gap 4's KTD5) or a line that
   *  changes at its own rate at its plan-first-year price (KTD4; the line half's review, round 2): the figure is no year's
   *  own total after work stops (the engine charges a rated line its price in the year work stops), so it never says
   *  "first year"; the repeat sentences and the rate note after it say how each line counts. */
  workingCostQuoteBudgetAveraged: (totalFormatted: string): string => `Your budget after work stops counts here as $${totalFormatted} a year.`,
  workingCostQuoteBudgetAveragedMedical: (totalFormatted: string, medicalFormatted: string): string =>
    `Your budget after work stops, with $${medicalFormatted} of out-of-pocket medical, counts here as $${totalFormatted} a year.`,
  /** Gap 4's U15 (KTD4's stopgap, U11 files the build): W is one flat figure, so a rated line in the quote is counted at
   *  its price in the plan's first year (`startCalendarYear`: a rated line's factor is exactly 1 there) in every working
   *  year. Named as that year, as Blueprint's tile does ("at its 2026 price"): under a lead that no longer names a year,
   *  the old "first-year price" had no year to point at (the line half's review, round 2). */
  workingCostQuoteRatedNoteAt: (buildYear: number): string =>
    `A line that doesn’t go up with prices counts here at its ${buildYear} price, since this is one figure for every working year.`,
  /** The lines the quote left out (KTD5) — at most three names, then the rest counted. */
  workingCostLeftOut: (names: string): string =>
    `That leaves out extras that end or start in a later year, since those read as plans for after work: ${names}.`,
  workingCostLeftOutMore: (names: string, more: number): string =>
    `That leaves out extras that end or start in a later year, since those read as plans for after work: ${names}, and ${more} more.`,
  /** A repeating line inside the budget quote (gap 4's U3, KTD5): counted at its yearly average, since W is one flat
   *  figure for every working year. One sentence per line, at most three, then the rest counted. */
  workingCostQuoteRepeat: (label: string, amountFormatted: string, everyYears: string, averageFormatted: string): string =>
    `${label}, $${amountFormatted} every ${everyYears}\u00a0years, counts here as $${averageFormatted} a year.`,
  workingCostQuoteRepeatMore: (more: number): string => `${more} more lines that repeat count the same way.`,
  /** The stale note (KTD21, role="note", present before any tap): the last figure, the current
   *  quote where it moved, and which input moved — the spending figures (spending, budget lines or
   *  medical, one cause) and/or the state answer. Both figures yearly, each with its own words. */
  // Two sentences, no em-dash (council `wf_7fa86902-35c`: "the note, with its em-dash split into two"; back-nine-design's
  // one fact per sentence on load-bearing figures, no em-dash appositions). Its kept twin below the same.
  workingCostStaleQuote: (lastFormatted: string, nowFormatted: string): string =>
    `You said yes to $${lastFormatted} a year. Your spending figures have changed since then, and now come to $${nowFormatted} a year.`,
  /** The rosy-side warning after a quote that ROSE past the figure said yes to (b9-7 — the copy's
   *  `stalenessPayCheckGateDoor` neighbourhood carries the full why, per left-over answer); names the figure it
   *  compares. It states the spending as the known fact it is: "If a working year now costs more than $84,000"
   *  hedged a figure printed one sentence earlier, which a working year almost never costs less than
   *  (`heldYesBelowQuote`'s premise; the U11 walk's (af)). It rides the quote-only AND the both-causes sentences:
   *  the spending alone sits above the figure whatever the state did (the walk's (ac)). For a "saved" answer
   *  waiting on W its reach is two-sided, so it stands only as a possibility claim, beside the clause below on
   *  the Result and the re-entry gate (build 2's U8). */
  workingCostStaleLeansBetter: (lastFormatted: string): string =>
    `Your spending alone now comes to more than $${lastFormatted}, so this answer can look better than it really is.`,
  // THE "SAVED" LEAN (U11's fix round (ae), council `wf_fc80029e-d93`, Frame B; the Hawk's counterweight, which the
  // chair ruled onto all four surfaces over six seats' dissent). A "saved" answer waiting on W carries no left over
  // (R7) while its checked twin carries one, so the whole-answer lean above was measured the WRONG way for the
  // household it was written for (U11: the risen stale answer crowns no date, its twin 9 years out). This replaces it
  // one for one on the same toggle (`heldYesBelowQuote`), and says something true of single years only: a working
  // year the pay does not cover draws W from savings, so a W below the spending makes that year look cheaper. It
  // names no direction for the whole answer (R16, insight 133) and never says "worse" (the b9-7 withdrawal). It
  // rides the W step's note and the panel's W row as well as the Result and the gate (`workingYearCostStaleNote`),
  // so the at-most sentence below never stands alone. Dissent (seven seats: drop it) flips if walk 2 reads it as
  // "this household has short years".
  workingCostStaleLeftOverYearsCheaper: (lastFormatted: string): string =>
    `Your $${lastFormatted} figure makes any working year your pay doesn’t cover look cheaper than it really is.`,
  // …and where NO working year comes up short at today's quote (`capped` / `whole` with no later short run): the
  // sentence above names a harm that household doesn't have — two walk-6 readers took it as "we have short years" (the
  // dissent's own flip condition) — and leaves the one it does have unnamed: each working year's left over reads high
  // by the gap (U11 walk 6's R2, the refuter's words). Exact every year there: W comes off each year's cash dollar for
  // dollar and the income tax doesn't depend on it. The either-way lead stays (constraint 3). Two sentences since U11
  // walk 7's R6 (c): one comparison carried both $G figures ("I read this three times"). The refuter's third sentence
  // (year 0's pair in dollars) is not here: this is the NOTE's lean, the W fork's described-by too, which carries no
  // dollars beyond W's own figures and their gap (`workingYearCostStaleNote`'s docblock, the red team's attack 4); the
  // Result's and the gate's line state both endpoints in their own parts.
  // `bothAlive` (U11 walk 8's W8-R12 (a), the walk-8 form spec's U4): with only one of you alive in a working year the
  // engine counts the figure by its survivor rule, so the gap there is not $G (A: $4,500 against $6,000). On the LINE,
  // where the survivor part follows and sizes that year, the comparison carries the scope on its own head noun (insight
  // 140); the W surfaces' note keeps the unscoped words (no survivor part sits beside it there, and a scope never shows
  // without its figure: the survivor build's R10). Unscoped it over-states the gap in such a year: the cautious side.
  workingCostStaleLeftOverInflated: (lastFormatted: string, gapFormatted: string, quoteFormatted: string, bothAlive: boolean): string =>
    `Your $${lastFormatted} figure is $${gapFormatted} below your spending. So every working year${bothAlive ? ' you’re both alive' : ''} looks to leave $${gapFormatted} more of your pay than it would at $${quoteFormatted}.`,
  // Build 2 (R12): "THIS ANSWER NOW:" for a "saved" answer waiting on W — the household said "All of it" and the
  // picture, read on the stale W, still shows a year-0 left over (the shown state "waiting on W"; under "not asked"
  // none of this rides): nothing left over is credited while W is stale (R7). The figure is the one the household
  // answered at (`quotedReal`), never the live print read on the stale W: after a raise that print can sit above
  // the stored figure, and R8 caps every credit at the stored one (KTD7's review). Dated to the answer (U11 walk 3,
  // (ap)'s cure; `leftOverAnswered`), then `copy.workingCostStaleLeftOverNone` says what this answer does with it.
  // Never on the W step's note or the panel's W row (the left-over seat below it says it there).
  workingCostStaleLeftOverAnswered: (storedFormatted: string): string => leftOverAnswered(storedFormatted),
  // …then why this answer adds none of it, in the act's verb (U11 walk 5's (bh): with no reason, "This answer adds none
  // of it to your savings" read as "a bug? a penalty?", and the comparison after it backwards). The answer stays the
  // actor ((bb)); the held figure is the cause.
  workingCostStaleLeftOverNoneUpdate: (storedFormatted: string, heldFormatted: string): string =>
    `Because that $${storedFormatted} depends on your $${heldFormatted} figure, this answer adds none of it to your savings until you update your figure.`,
  workingCostStaleLeftOverNoneConfirm: (storedFormatted: string, heldFormatted: string): string =>
    `Because that $${storedFormatted} depends on your $${heldFormatted} figure, this answer adds none of it to your savings until you confirm or change your figure.`,
  // …where year 0 at today's quote leaves nothing over (`firstShort` / `firstNone`, B): no "until" — updating to the
  // quote or more brings none of it back, so "until you update" promised what the next part takes away (U11 walk 6's
  // R3: "It already adds none. So updating changes nothing?"). It ends on what is true today.
  workingCostStaleLeftOverNoneNow: (storedFormatted: string, heldFormatted: string): string =>
    `Because that $${storedFormatted} depends on your $${heldFormatted} figure, this answer adds none of it to your savings.`,
  // …and why it counts no SMALLER amount either, on the risen arms where a check adds some (U11 walk 6's F6: the zero
  // read as a penalty, 5 of 5; A's probe: "with one sentence on why it's playing safe, I'd call it a sensible rule").
  // The zero is honest — the at-quote figure is a ceiling, since a working year can cost more than the spending (a
  // premium entered nowhere) — and this names the missing input, never a rule. B's form ("a smaller amount"), so the
  // figure "If a working year costs $X" names is said once there, with F7's sentence, and no forward pointer rides the
  // gate (council `wf_22858e04-f7a`: its copy never says above or below).
  workingCostStaleNoSmallerAmount: (quoteFormatted: string): string =>
    `It doesn’t count a smaller amount either, because a working year can cost more than your $${quoteFormatted} of spending, and only you can say how much more.`,
  // …and, first under "This answer now:" on every arm where the spending moved (U11 walk 5's (bl): on the risen arms
  // the spouse and two cold looks could not tell whether retirement runs on $84,000; walk 4's (bf) the same on the
  // fallen one): after work the answer uses the spending figure, door 1's own anchor (`budgetAnchorLead`, the draft's
  // `annualSpendingReal`), never W's quote re-typed. On a state-only move the two figures are the same, so it is not
  // said. `fromSpending` — no budget governs, so the quote the note printed IS this figure: "your spending of $X a
  // year", exact (the refuter's reason for dropping "about"). Under a budget the figure is the budget's year-0 anchor —
  // every line active in its first year, plus medical — which differs from the quote the note printed (a windowed
  // discretionary line rides the anchor, never the quote) and from later years on a ramped plan, so it is named as the
  // budget's and "to start", unconditionally (the round review of walk 5's round: the ramp law, `budgetAnchorRampNote`
  // and the "to start" precedent; one name never wears two figures in one paragraph).
  // With a loan on the plan (`loans`): the spending figure never holds one (KTD8), so the sentence adds the payments
  // still running, never "through YEAR" (b9-56, the loan half's review). The rated arm's twin is
  // `workingCostStaleAfterWorkRatedLoans`.
  workingCostStaleAfterWork: (spendingFormatted: string, fromSpending: boolean, loans = false): string =>
    fromSpending
      ? `Once you’ve both stopped working, it already uses your spending of $${spendingFormatted} a year${loans ? ', plus any loan payments still running' : ''}.`
      : `Once you’ve both stopped working, it already uses your budget, about $${spendingFormatted} a year to start${loans ? ', plus any loan payments still running' : ''}.`,
  // "IF A WORKING YEAR COSTS $X:" — the second label (a condition: the red team's attack on "At today's"), then what
  // updating W to the quote or more does, read off the money picture with W re-confirmed at the quote
  // (`workingYearCheckAtQuote`), never S − (quote − W). The engine credits each both-alive working year at most the
  // smaller of that year's cash, year 0's print at the quote and the stored figure (R8's cap, `taxOverlay.ts`; W
  // comes off year 0's cash dollar for dollar, so "or more" keeps every figure true at any higher W). "Capped": year
  // 0 at the quote prints below the stored figure; "whole": it does not, so the stored figure is the cap ("that
  // $16,985", the figure "This answer now:" just dated; (aq)). No threshold is named (the red team's attack 1 at
  // (ae)). "Updating your figure", one name for the act on these arms (`WORKING_COST_ACT_COPY.update`; walk 4's
  // (az): three names for one act). `laterShort` limits the reach to the years that don't come up short ((at),
  // `atMostReach`), and year 0 is named by its calendar year ((aw)).
  workingCostStaleLabelIf: (quoteFormatted: string): string => `If a working year costs $${quoteFormatted}`,
  workingCostStaleLeftOverIfCapped: (leftOverFormatted: string, year: number, quoteFormatted: string, laterShort: boolean): string =>
    `Your first working year, ${year}, has $${leftOverFormatted} left over. ${SINCE_AT_LEAST_SPENDING}, updating your figure to $${quoteFormatted} or more adds at most $${leftOverFormatted} a year to your savings${atMostReach(laterShort)}.`,
  workingCostStaleLeftOverIfWhole: (
    leftOverFormatted: string,
    year: number,
    quoteFormatted: string,
    storedFormatted: string,
    laterShort: boolean,
  ): string =>
    `Your first working year, ${year}, has $${leftOverFormatted} left over. ${SINCE_AT_LEAST_SPENDING}, updating your figure to $${quoteFormatted} or more adds at most that $${storedFormatted} a year to your savings${atMostReach(laterShort)}.`,
  // …and which years those are, where a later run prints short (U11 walk 4, (be): two readers had to infer them,
  // and "2026 through 2028" alone is false where a working year after the run has money left over again). Read off
  // the ledger's rows (`WorkingYearLaterShort.resumesFrom`): the years before the run, and every working year from
  // the first one the picture lists after it, said only where no year after the run prints short; otherwise the
  // composer leaves the reach to the mechanism phrase above and says no years.
  workingCostStaleLeftOverGainYears: (firstYear: number, lastYear: number, resumesFrom: number): string =>
    `Those are ${yearSpan(firstYear, lastYear)}, and any working year from ${resumesFrom} on.`,
  // …what lowers that cap (U11 walk 6's F7: "'at most', so how much less could it be?"): W comes off year 0's cash
  // dollar for dollar, so each dollar above the quote comes off the at-quote left over until none is left. `capped`
  // only — under `whole` the stored figure is the cap, so the first dollars above the quote take nothing off it.
  workingCostStaleEachDollar: (quoteFormatted: string, leftOverFormatted: string): string =>
    `Each dollar you add above $${quoteFormatted} comes off that $${leftOverFormatted}.`,
  // …and what a figure BELOW the quote does (U11 walk 6's R4: the paragraph priced only the honest figure, and A's
  // readers reached for the retype). A's form, where no working year at the quote comes up short and year 0 there
  // prints below the stored figure (`capped`): a lower figure adds up to the stored figure, money the pay doesn't
  // really leave over. Never under `whole` (the stored figure already caps it there: a lower figure adds no more).
  // Cost first since U11 walk 7's R6 (a): the payoff had a figure and "the extra" none, so the extra is priced (the
  // stored figure less year 0 at the quote) and both endpoints stay.
  // U11 walk 8's W8-R11 (the refuter's words): the colon packed three facts behind one sentence, and "for as much as"
  // tripped the reader, so the cost stands alone and the extra and its total follow.
  workingCostStaleLowerAddsMore: (quoteFormatted: string, leftOverFormatted: string, extraFormatted: string, storedFormatted: string): string =>
    `A figure below $${quoteFormatted} would count money your pay doesn’t really leave over. That could be up to $${extraFormatted} a year more than the $${leftOverFormatted}, so as much as $${storedFormatted} a year.`,
  // …and C's form (a later run comes up short; U11 walk 7's R6 (b)): "count some of it again" had no "it" there, the
  // stored figure last named a labelled part earlier. "More": the at-most sentence already counts some at the quote.
  // The cost first since U11 walk 8's W8-R11, as B's (`copy.workingCostStaleLowerCounts`).
  workingCostStaleLowerCountsMore: (storedFormatted: string): string =>
    `A lower figure would price a working year below what you spend. Only then could it count more of the $${storedFormatted} again.`,
  // …and where year 0 at the quote leaves nothing over (`firstShort` / `firstNone`): updating carries nothing (its
  // shown state is "not asked"), so these replace the at-most sentence. A run of short years from year 0 is named
  // as a run in the money picture's own words (U11 walk 2, (am): one year alone read as a one-off); how each
  // shortfall is covered ((as), `SHORTFALL_*`, "would be": walk 4's (bc)); the year-level lean on those years, in
  // the Hawk's own words ("makes those years look cheaper", walk 4's council: B and C carry it), with no "better"
  // (R16's sweep reads this prefix: the whole-answer lean is B's LEAD, `workingCostStaleShortUntilUpdated`); then
  // what updating still adds, the stored figure named (`stillAddsNone`; walk 4's (bd): B had never said what this
  // answer does with it now — "This answer now:" says it). U11 walk 6's F9 (with R3): B said "look cheaper" three
  // times; the run sentence now says what the held figure does to those years in this answer, in their amount.
  workingCostStaleLeftOverIfFirstShort: (
    year: number,
    shortFormatted: string,
    quoteFormatted: string,
    heldFormatted: string,
    storedFormatted: string,
  ): string =>
    `Your first working year, ${year}, comes up $${shortFormatted} short, and your $${heldFormatted} figure leaves that shortfall out of this answer. ${SHORTFALL_ONE} ${addsNoneBecause(quoteFormatted, storedFormatted, `your first working year, ${year}, comes up short`)}`,
  // The walk-9 form council's call (1), flip (iii): the run's shortfall in the one amount rule (`TypedBelowAmount`), each
  // figure beside its own years where two groups print.
  workingCostStaleLeftOverIfFirstShortRun: (
    firstYear: number,
    lastYear: number,
    short: TypedBelowAmount,
    quoteFormatted: string,
    heldFormatted: string,
    storedFormatted: string,
    bothAlive: boolean,
  ): string =>
    `${shortRunHead(firstYear, lastYear, bothAlive)} comes up ${shortWords(short)}, and your $${heldFormatted} figure leaves those shortfalls out of this answer. ${SHORTFALL_EACH} ${addsNoneBecause(quoteFormatted, storedFormatted, `your first working year, ${firstYear}, comes up short`)}`,
  // First none: one sentence, since the reason names year 0 at that cost (its old "has nothing left over." before it
  // said the same fact twice once (bp)'s reason joined).
  workingCostStaleLeftOverIfFirstNone: (year: number, quoteFormatted: string, storedFormatted: string): string =>
    addsNoneBecause(quoteFormatted, storedFormatted, `your first working year, ${year}, has nothing left over`),
  // B'S LEAD (council `wf_7fa86902-35c`: "B and the short-year-0 arms: 'can look better'"), right after the note:
  // where year 0 at the quote leaves nothing over, the checked run credits nothing and draws more, so the stale
  // answer can look better — true by mechanism across the arm, the safe side (insight 133), so it may lead (two
  // walk-4 readers asked for the direction first). Outside the left-over prefix on purpose (R16's sweep bans
  // "better" there); the guard in `workingYearLeftOver.test.ts` admits it by identity AND position. "Update your
  // $84,000 figure": the act these arms offer (no Keep door below the quote, ruling 34), the held figure by name.
  workingCostStaleShortUntilUpdated: (heldFormatted: string): string =>
    `Until you update your $${heldFormatted} figure, this answer can look better than it really is.`,
  // THE SHORT-YEAR CLOSE (C, the U11 walk's (ae)): where a LATER run prints short at the quote, after the at-most
  // sentence — "can look better" only where a short year makes it true by mechanism (at the quote that year
  // credits nothing in the checked run and draws more than in the stale one, so the over-read errs safe: insight
  // 133). C keeps its close (council `wf_7fa86902-35c`); its lead stays the either-way sentence, because a
  // short-year "better" in the lead slot reads as a whole-answer verdict (red-team attack 3, conceded by every
  // seat). Named OUTSIDE the left-over prefix on purpose (R16). The run in the money picture's own words, its years
  // and its smallest to largest shortfall ((am)); "If you're still working" (the picture's own frame; (aw)(a) is
  // U12's); how it is covered ((as), "would be": (bc)); then the Hawk's year-level lean joined to the whole-answer
  // one by the cause it rests on — this answer, still at the held figure, takes none of those shortfalls ((bc)'s
  // missing middle, in the council's words). No quote here: the label above carries it.
  // U11 walk 5: (bq) the run with no "if" ("If you’re still working from 2029…" under a no-date headline put an "if"
  // only on the short years; the label above already carries the condition), and (bo) the close scoped to the years
  // it is about (four reads took "either way" and an unscoped "so this answer can look better" as a contradiction).
  // U11 walk 6's R5: "in those years this answer can look better" — an answer is one date and one set of odds, it
  // can't look better IN years; the money a hidden shortfall would take stays counted for every year after, which
  // lifts the headline. Three sentences, one fact each; "pull toward" names one side only (the net is (ax)'s).
  // `bothAlive` (U11 walk 8's W8-R12 (a), the walk-8 form spec's U4): the run is the all-alive picture's, so where the
  // engine can draw a working year with one of you dead and the other working, its head noun carries the scope (the
  // typed-below line's words, "each working year you’re both alive"; "that working year, if you’re both alive," for one
  // year), and the survivor part after the segments sizes that year (`workingYearCostStaleLine`'s `closing`).
  workingCostStaleShortLaterYear: (year: number, shortFormatted: string, heldFormatted: string, bothAlive: boolean): string =>
    `The working year ${year}${bothAlive ? ', if you’re both alive,' : ''} comes up $${shortFormatted} short. ${SHORTFALL_ONE} Your $${heldFormatted} figure makes that year look cheaper. The money that shortfall would take is still counted in your savings for every year after. So that year pulls this answer toward looking better than it really is.`,
  workingCostStaleShortLaterYears: (firstYear: number, lastYear: number, short: TypedBelowAmount, heldFormatted: string, bothAlive: boolean): string =>
    `${shortRunHead(firstYear, lastYear, bothAlive)} comes up ${shortWords(short)}. ${SHORTFALL_EACH} Your $${heldFormatted} figure makes those years look cheaper. The money those shortfalls would take is still counted in your savings for every year after. So those years pull this answer toward looking better than it really is.`,
  // THE WAITING SEAT'S LEANS (U11 walk 8's W8-R10; the walk-8 form spec's U4): the left-over seat's "waiting on W" face, in
  // the sheet over the answer page, said the run of short years at the quote with no lean (B) or said nothing of them
  // at all (C and F: S's words, where the answer page names the run and its lean). Each lean is W's, never the credit's,
  // so it lives OUTSIDE the left-over prefix R16's sweep bans "better" in (as B's lead does), and the composer
  // (`workingYearLeftOverWaitingSeat`) sets it after the run. B: the whole-answer lean, true by mechanism where year 0 at
  // the quote comes up short (B's lead's own claim, under any answer: the note's own lean says it for every other one).
  workingCostStaleSeatShortLean: (heldFormatted: string, oneYear: boolean): string =>
    `Your $${heldFormatted} figure leaves ${oneYear ? 'that shortfall' : 'those shortfalls'} out, so this answer can look better than it really is.`,
  // …C and F: the later run at the quote and its lean, in the answer page's words ("pull this answer toward looking
  // better", never a flat "looks better": C's lead is the either-way sentence, red-team attack 3). `bothAlive` as the run
  // sentences' (`shortRunHead`). `short` in the one amount rule (the walk-9 form council's call (1)).
  workingCostStaleSeatLaterShort: (
    quoteFormatted: string,
    firstYear: number,
    lastYear: number,
    short: TypedBelowAmount,
    heldFormatted: string,
    bothAlive: boolean,
  ): string =>
    firstYear === lastYear
      ? `At $${quoteFormatted} a year, the working year ${firstYear}${bothAlive ? ', if you’re both alive,' : ''} comes up ${shortWords(short)}. Your $${heldFormatted} figure leaves that shortfall out, so that year pulls this answer toward looking better than it really is.`
      : `At $${quoteFormatted} a year, ${lowerFirst(shortRunHead(firstYear, lastYear, bothAlive))} comes up ${shortWords(short)}. Your $${heldFormatted} figure leaves those shortfalls out, so those years pull this answer toward looking better than it really is.`,
  // THE DOOR (council `wf_7fa86902-35c`: "define the act once per surface by what the figure holds, naming the sheet's
  // buttons"; its FORM since council `wf_22858e04-f7a`), said only where the tab can save (a read-only tab draws no
  // door, so it is told no buttons to press). Its heading names the act and the held figure — the gate's h3 and the
  // Result door's dt, one name for one door. ON THE GATE: the scope sentence and the route (`gateScope`,
  // `workingCostStaleGateRoute`) and nothing else — the W row's buttons are named only where they can be acted on (the
  // Result's door and the W row itself), so "Yes, that’s about right" never sits beside "Balances still about right"
  // (three walks tried to reword that near-namesake away; insight 100: a routing problem). ON THE RESULT: the
  // condition, the cost list (the W help's own items, `workingCostExtras`, a list the eye can tick through: copylaw
  // F3), the "Yes" sentence, then the button. Each names the buttons the W row really draws for this draft: below
  // today's spending "No" and "Yes" at today's quote (no Keep door, ruling 34); otherwise the Keep door by its own label
  // (`workingYearCostKeepLabel`), "Yes" where there is a quote to offer, and "No". The labels are the catalog's own
  // (`copy.workingCostYes`, `copy.workingCostDifferent`). `enterFormatted` / `enterMonthly` — today's quote in the unit
  // of the box "No" leaves the reader in (`enterFigure`).
  workingCostStaleDoorHeadingUpdate: (heldFormatted: string): string => `To update your $${heldFormatted} figure`,
  workingCostStaleDoorHeadingConfirm: (heldFormatted: string): string => `To confirm or change your $${heldFormatted} figure`,
  workingCostStaleGateScopeUpdate: (heldFormatted: string): string => gateScope('updates', heldFormatted, false),
  workingCostStaleGateScopeConfirm: (heldFormatted: string): string => gateScope('confirms or changes', heldFormatted, false),
  /** The typed-below line's gate door where that line carries the moved left over's clause (the walk-9 form council's call
   *  (1a)): the moved note's door fact moves into the scope sentence, its noun named. Only where the tab can save. */
  workingCostTypedBelowGateScopeMoved: (heldFormatted: string): string => gateScope('updates', heldFormatted, true),
  workingCostStaleGateRoute: (resultDoorLabel: string): string =>
    `After “${copy.reentryAffirmCta}”, press “${resultDoorLabel}” on your answer; “${copy.reentryUpdateCta}” asks about it among its questions.`,
  // The Result's sentence before its door, in the act (`WORKING_COST_ACT_COPY.resultDoorLead`); the label is the
  // button's own (`WORKING_COST_ACT_COPY.resultDoor`), passed in, so the two can never differ.
  workingCostStaleResultDoorUpdate: (buttonLabel: string): string => `To update it, press “${buttonLabel}” below.`,
  workingCostStaleResultDoorConfirm: (buttonLabel: string): string => `To confirm or change it, press “${buttonLabel}” below.`,
  // The update arm (risen): the condition first, then "No", ending on the list it names.
  workingCostStaleDoorIfUpdate: (enterFormatted: string, enterMonthly: boolean): string =>
    `There, if a working year also costs you any of these, choose “${copy.workingCostDifferent}” and enter ${enterFigure(enterFormatted, enterMonthly)} plus them:`,
  // "Yes" after its condition, on both arms (F11's words): "Yes" first read as the default.
  workingCostStaleDoorYes: (quoteFormatted: string): string =>
    `If you have none of them, choose “${copy.workingCostYes}” to use $${quoteFormatted} a year.`,
  // The confirm arm (the spending fell): U11 walk 6's F11 — one sentence held three choices ("I'd want three separate
  // lines"), and the room the held figure leaves was never written. Where the held figure is above today's quote, the
  // gap first, then each choice with its condition first. `heldFormatted` — the yearly figure the note printed.
  workingCostStaleDoorMore: (heldFormatted: string, moreFormatted: string, quoteFormatted: string): string =>
    `Your $${heldFormatted} figure is $${moreFormatted} more than your $${quoteFormatted} of spending.`,
  // U11 walk 8's W8-R12 (c) (the refuter's order): a household with none of the costs met "$6,000 or less" and was
  // steered to Keep, so where the held figure sits above the quote the none choice comes first ("There, …", after the
  // press sentence), then Keep for some costs within the room. The cautious side either way; walk 9 reads the order.
  workingCostStaleDoorYesFirst: (quoteFormatted: string): string =>
    `There, if you have none of them, choose “${copy.workingCostYes}” to use $${quoteFormatted} a year.`,
  workingCostStaleDoorKeepUpTo: (keepLabel: string, moreFormatted: string): string =>
    `If you pay some of them and they come to $${moreFormatted} a year or less, choose “${keepLabel}”.`,
  // …and where it is not above the quote (a state-only move, or a typed figure), the condition in the figure's terms.
  workingCostStaleDoorKeepCovers: (keepLabel: string, keepFormatted: string, keepMonthly: boolean): string =>
    `There, choose “${keepLabel}” only if ${keepFigure(keepFormatted, keepMonthly)} covers your spending plus those costs.`,
  workingCostStaleDoorNoPlus: (enterFormatted: string, enterMonthly: boolean): string =>
    `Or choose “${copy.workingCostDifferent}” to enter ${enterFigure(enterFormatted, enterMonthly)} plus them.`,
  // …and where no spending figure is left to quote: the face draws the Keep door and the figure box, no fork.
  workingCostStaleDoorKeepNoQuote: (keepLabel: string, keepFormatted: string, keepMonthly: boolean): string =>
    `There, choose “${keepLabel}” only if ${keepFigure(keepFormatted, keepMonthly)} covers your spending plus those costs, or type a different figure.`,
  // THE KEEP CONDITION ON THE W ROW (council `wf_22858e04-f7a` (3), the Hawk's condition): once the gate stops naming
  // the W row's choices, Keep — drawn above the cost lists — must not read as a safe confirmation, so its condition sits
  // ABOVE it, its `aria-describedby` (U11 walk 6's F11: "I'd probably just hit 'Keep $84,000' because it's easiest").
  // Above today's quote: the room the figure leaves; otherwise (or with no quote) the figure's own terms. The list below
  // opens with "what you spend", the figure the room sits on top of, so it is set aside by name (U11 walk 7's R7 (a)).
  // U11 walk 8's W8-R12 (c): the condition had no branch for a household with none of the costs, which met "$6,000 or
  // less" and was steered to Keep (the cautious side). The none choice first, then Keep's own condition. The refuter
  // also moved the pair below the list; the placement stays the council's (`wf_22858e04-f7a` (3): above Keep, its
  // described-by, inside the stale note), so "listed below" still points past the button (the pilot's call, flagged
  // for walk 9).
  workingCostKeepConditionUpTo: (keepLabel: string, moreFormatted: string, quoteFormatted: string): string =>
    `If you pay none of the costs listed below besides what you spend, choose “${copy.workingCostYes}”. Choose “${keepLabel}” only if you pay some of them and they come to $${moreFormatted} a year or less on top of your $${quoteFormatted} of spending.`,
  workingCostKeepConditionCovers: (keepLabel: string, keepFormatted: string, keepMonthly: boolean): string =>
    `Choose “${keepLabel}” only if ${keepFigure(keepFormatted, keepMonthly)} covers your spending plus the costs listed below.`,
  workingCostStaleQuoteGone: (lastFormatted: string): string =>
    `You said yes to $${lastFormatted} a year, but your spending figures have changed since, and there’s no spending figure to offer now.`,
  workingCostStaleStateConfirmed: (lastFormatted: string): string =>
    `You said yes to $${lastFormatted} a year before your state answer changed, and that changes which state income tax this figure should hold.`,
  workingCostStaleStateEntered: (lastFormatted: string): string =>
    `You entered $${lastFormatted} a year before your state answer changed, and that changes which state income tax this figure should hold.`,
  // Both causes: "and the state changes which state income tax…" misparsed on the Result (the U11 walk's (ac),
  // refuter at medium): the clause names the new state ANSWER as the subject, and the tax as that state's.
  workingCostStaleBoth: (lastFormatted: string, nowFormatted: string): string =>
    `You said yes to $${lastFormatted} a year, but your spending figures and your state answer have changed since. Your spending now comes to $${nowFormatted} a year, and your new state answer changes which state’s income tax this figure should hold.`,
  workingCostStaleBothGone: (lastFormatted: string): string =>
    `You said yes to $${lastFormatted} a year, but your spending figures and your state answer have changed since, and there’s no spending figure to offer now.`,
  /** A KEPT figure's stale note (build 2's KTD10, R13): a yes kept through the "Keep $X a year" door,
   *  so "You kept", never "You entered" (the household never typed it) and never "You said yes" (the
   *  yes no longer follows the quote). A kept figure stales on the spending only once the spending
   *  comes to MORE than it, so the quote arm always has a second figure and never a "gone" twin; the
   *  quote-only and both-causes arms are followed by `workingCostStaleLeansBetter`, as the yes's own are
   *  where the spending rose past it. PILOT-DRAFTED, walked by the U11 Caddie record (walk 1, b9-5). */
  workingCostStaleKeptQuote: (keptFormatted: string, nowFormatted: string): string =>
    `You kept $${keptFormatted} a year. Your spending figures have changed since then, and now come to $${nowFormatted} a year.`,
  workingCostStaleStateKept: (keptFormatted: string): string =>
    `You kept $${keptFormatted} a year before your state answer changed, and that changes which state income tax this figure should hold.`,
  workingCostStaleKeptBoth: (keptFormatted: string, nowFormatted: string): string =>
    `You kept $${keptFormatted} a year, but your spending figures and your state answer have changed since. Your spending now comes to $${nowFormatted} a year, and your new state answer changes which state’s income tax this figure should hold.`,
  /** The stale ENTERED answer's re-confirm (KTD21: committing it unchanged re-stamps it). */
  workingCostKeepMonthly: (amountFormatted: string): string => `Keep $${amountFormatted} a month`,
  workingCostKeepYearly: (amountFormatted: string): string => `Keep $${amountFormatted} a year`,
  /** The W step gate over a stale HELD FIGURE (the `CatalogMessage` block's why; the U11 walk's (ad)). Below
   *  today's quote: both yearly figures, and the two ways out on screen — "Yes" at today's figure (the fork's
   *  own label, quoted) or a retype. PILOT-DRAFTED from the walk's prescription, for walk 2. */
  errWorkingCostStaleBelowQuote: (heldFormatted: string, quoteFormatted: string): string =>
    `Your $${heldFormatted} a year is below your spending now: choose “${copy.workingCostYes}” to use $${quoteFormatted} a year, or type a new figure.`,
  /** …and where the note's Keep door shows (a figure stale on the state alone, or typed): the door by its own
   *  words, or a retype. */
  errWorkingCostStaleKeep: (keepLabel: string): string => `To go on, choose “${keepLabel}” above, or type a new figure.`,
  /** KTD17's W-below-M note — calm, non-blocking, both figures in-sentence (the `oopExceedsSpend`
   *  precedent); the engine uses W as given. */
  workingCostBelowMedical: (costFormatted: string, medicalFormatted: string): string =>
    `Your figure for a working year, $${costFormatted} a year, is less than the $${medicalFormatted} a year you said you pay out of pocket for medical costs. Out-of-pocket costs belong inside it, so one of the two may be worth a second look — the tool uses your figure as given.`,
  /** The Tier 0 register entry *A figure typed below today's spending clears W's stale line for good…*, prescription
   *  (1), the minimum: a calm, non-blocking note under the W row and on the step wherever a TYPED figure sits below
   *  today's quote (`workingYearCostTypedBelowQuote`), both figures yearly and the lean (a working year almost never
   *  costs less than what the household spends, ruling 34's reason, so the typed figure is the rosy side: it can hide a
   *  short year and, under "All of it", credits more). KTD17's below-medical note is its precedent; the figure is used
   *  as given (D7, the entry's ⚑ NEGATIVE: never block it). U11 walk 5 shipped it with the wording that pointed at the
   *  retype ((bm)). The budget twin names the quote by its own words (`workingCostQuoteBudget`): "your spending figure"
   *  would misname a budget's first-year lines plus medical. `answerLean` — the whole-answer lean holds (a fresh typed
   *  figure, under any answer: a lower figure only cheapens the years and, under "All of it", credits more); `false`
   *  for a "saved" answer waiting on W (the typed figure stale on a state move), credited at neither figure until a Keep
   *  or a new one, so no whole-answer lean holds there and the year-level fact is said instead — the rule
   *  `heldYesBelowQuote`'s docblock and `STALE_LEAN_WORDS` keep (the round review of walk 5's round). The composer
   *  picks: `workingYearCostTypedBelowNote`. */
  workingCostBelowSpending: (typedFormatted: string, quoteFormatted: string, answerLean: boolean): string =>
    `Your $${typedFormatted} a year is below your spending figure of $${quoteFormatted} a year. ${belowLean(typedFormatted, answerLean)}`,
  /** `averaged` (`quoteIsAveraged`: the quote counts a repeat at its average or a rated line at its first-year price):
   *  the quote is no year's own total, so it is named as the lead names it, "counts here as" (the line half's review). */
  workingCostBelowBudget: (typedFormatted: string, quoteFormatted: string, answerLean: boolean, averaged = false): string =>
    `Your $${typedFormatted} a year is below ${budgetQuoteNamed(quoteFormatted, averaged)}. ${belowLean(typedFormatted, answerLean)}`,
  /** U11 walk 6's R1 (the same Tier 0 entry's ⚑ MEASURED bullet: the refuter's prescription, its words): the note above
   *  reaches only the W surfaces, and a household that types the figure and leaves never sees them again, so the
   *  Result's standing line and the re-entry gate say it too, while the typed figure is FRESH (a stale one rides W's own
   *  stale line). Measured through the engine on `datesavedrisen`: the retype credits $16,985 in each working year where
   *  the honest "Yes" credits $10,985, and shows a 0.02 cushion over a crown that sits on its bar with no margin; on
   *  `datesavedrisenshort` it reads one odds rung rosier. The answer named ({@link TypedBelowAnswer}), both figures yearly,
   *  then the whole-answer lean (`belowLean`: under a fresh typed figure a lower figure only cheapens the years and,
   *  under "All of it", credits more). The budget twin names the quote in `workingCostBelowBudget`'s words. Then, for a
   *  "saved" answer the run carries, the spans over the whole working window (the span slots below: in each run of years,
   *  this answer's credit beside the answer at the quote's). One sentence per fact; no em-dash. The composer: `workingYearCostTypedBelowLine`.
   *  The walk-9 form council's call (2) (`wf_9f28e691-1dc`): the counts sentence lost its lean, which is its own slot
   *  now ({@link slots.workingCostTypedBelowLean}), drawn after any moved clause and before the cap sentence. */
  workingCostTypedBelowCounts: (answer: TypedBelowAnswer, typedFormatted: string, quoteFormatted: string): string =>
    `${answer} answer counts a working year at your own figure of $${typedFormatted} a year, below your spending of $${quoteFormatted} a year.`,
  workingCostTypedBelowCountsBudget: (answer: TypedBelowAnswer, typedFormatted: string, quoteFormatted: string, averaged = false): string =>
    `${answer} answer counts a working year at your own figure of $${typedFormatted} a year, below ${budgetQuoteNamed(quoteFormatted, averaged)}.`,
  /** THE LEAN (the walk-9 form council's call (2)): the floor a working year almost never costs less than, in the quote's
   *  own dollars ({@link SPAN_QUOTE}: its one home on the line, so no run reprints them), then the whole-answer lean in the
   *  host's noun (KD9) — or, in the details sheet, the floor alone ({@link TypedBelowLeanForm}). The composer keys the form
   *  by host in an exhaustive Record; `belowLean` keeps serving the W step's and the panel W row's notes. */
  workingCostTypedBelowLean: (source: TypedBelowQuoteSource, quoteFormatted: string, form: TypedBelowLeanForm): string =>
    `A working year almost always costs at least ${SPAN_QUOTE[source](quoteFormatted)}${LEAN_TAIL[form]}.`,
  // …the most a "saved" answer the run carries adds a year, R8's cap, said ONLY where the whole-window read cannot be
  // read (its `unknown` arm: unreachable wherever the typed picture is known, kept fail-safe so the credit is still
  // said; the rebuild plan's Minor faults). Wherever the spans speak, each states this answer's own credit, so this
  // sentence retires there (one cap said twice read as "a math error", U11 walk 7's R3 (c)). Where the left over has
  // also moved, the moved words say the cap instead (`stalenessLeftOverClauseAt`, or the moved line on its own).
  workingCostTypedBelowAdds: (creditFormatted: string): string => `It adds at most $${creditFormatted} a year to your savings.`,
  // THE RUNS' WORDS (the walk-8 form council `wf_98d8bc0e-e0a`, 7/10, executed;
  // `docs/plans/features/typed-below-walk8-form-build-spec.md`, "The words"). Every run is three sentences, each its own
  // paragraph (KD4): the spending side, then the typed side, then the close from the spending side ("At your spending,
  // that’s … less in your savings", never a typed-side gain, which the ear heard as good news), the close carrying the
  // rider and, on the line's first rider only, its gloss (KD3). One side per dollar sentence (R8). Every figure for what an
  // answer adds is "at most"; a shortfall is a fact of the picture; the close states the difference, "at most" exactly
  // where today's kind said so. The walk-9 form council (`wf_9f28e691-1dc`; `docs/plans/features/typed-below-walk9-form-build-spec.md`)
  // kept every pair and changed the form: inside a list (two or more runs), a credit run's first two beats share ONE
  // paragraph and `same`'s merge into one sentence (call (1b)); every figure or phrase the line has already printed drops
  // (the frame's restatement predicates); every figure takes the one amount rule ({@link TypedBelowAmount}); and a one-run
  // line whose cap sentence already said the spending side's figure in every year draws no first beat (T's twin, call
  // (2)). ⚑ The paired paragraph and the label tail are Briggsy's to close on walk 10's card (they ship meanwhile). The
  // composer: `workingYearCostTypedBelowLine`.
  /** A run's label (the walk-9 form council's call (3)): its years (one year alone, else "first through last"), then the
   *  condition, on EVERY run, the first included — keyed by position, the condition read as a stop where there was none
   *  (the red team: "do we stop in 2028?"). "while", never "if" (seven seats read "if" as hypothetical). The money
   *  picture's ledger keeps its "If you’re still working in …" on purpose: its year 0 is its own row, so every later row
   *  it conditions is truly a later year; the line's first run groups year 0 with later ones. Never "fix" one to match
   *  the other (`docs/landmines.md`). */
  workingCostTypedBelowSpanLabel: (firstYear: number, lastYear: number): string => `${yearSpan(firstYear, lastYear)}, while you’re still working`,
  /** The credit kinds' spending side (`bothCredit`, and a one-run `same` with its figure, W8-R5 (a)): the answer at the
   *  quote adds at most its credit. */
  workingCostTypedBelowSpanAtQuoteAdds: (f: TypedBelowSpanFrame, creditAtQuote: TypedBelowAmount): string =>
    `${answerAtQuoteHead(f)} would add at most ${creditWords(creditAtQuote, f)}.`,
  /** `quoteCreditsNothing`'s spending side, and a one-run `same`'s where both answers credit nothing. */
  workingCostTypedBelowSpanAtQuoteNothing: (f: TypedBelowSpanFrame): string => `${answerAtQuoteHead(f)} would add nothing.`,
  /** The credit kinds' typed side: this answer's credit, and, where it prints below its own cap in every year of the run,
   *  why (`allLeftOver`, NL's third limit). Never conditioned on still working (the label carries that). */
  workingCostTypedBelowSpanAdds: (f: TypedBelowSpanFrame, credit: TypedBelowAmount, allLeftOver: boolean): string =>
    `${f.answer} answer adds at most ${creditWords(credit, f)}${toSavings(f)}${allLeftOverTail(allLeftOver, f)}.`,
  /** …and a one-run `same`'s where both answers credit nothing (a year at exactly $0 at both figures). */
  workingCostTypedBelowSpanAddsNothing: (f: TypedBelowSpanFrame): string => `${f.answer} answer adds nothing${toSavings(f)}.`,
  /** `same` inside a list (call (1b)): its two beats as ONE sentence that keeps the shared figure (W8-R5 (a)). */
  workingCostTypedBelowSpanBothAdd: (f: TypedBelowSpanFrame, credit: TypedBelowAmount): string =>
    `Both answers add at most ${creditWords(credit, f)}${toSavings(f)}.`,
  /** …and where both credit nothing. */
  workingCostTypedBelowSpanBothNothing: (f: TypedBelowSpanFrame): string => `Both answers add nothing${toSavings(f)}.`,
  /** The short kinds' spending side (the walk-8 card's W8-R2: where the shortfall is taken from, and the answer at that
   *  spending in its own name), with "the answer at that spending would add nothing" where the typed figure leaves some
   *  over (`shortLeftOverAtTyped`). */
  workingCostTypedBelowSpanShortNothing: (f: TypedBelowSpanFrame, shortAtQuote: TypedBelowAmount): string =>
    `${atQuote(f)} ${spanYears(f)} comes up ${shortWords(shortAtQuote)}, which would be taken from your savings, and ${SAME_ANSWER[f.source]} would add nothing.`,
  /** …and alone where the typed figure is short or even too (`shortStillShortAtTyped`, `shortEvenAtTyped`). */
  workingCostTypedBelowSpanShort: (f: TypedBelowSpanFrame, shortAtQuote: TypedBelowAmount): string =>
    `${atQuote(f)} ${spanYears(f)} comes up ${shortWords(shortAtQuote)}, which would be taken from your savings.`,
  /** `shortLeftOverAtTyped`'s typed side, in council `wf_7fa86902-35c`'s ruled clause ("leaves those shortfalls out of
   *  this answer"; "takes none of those shortfalls" stays struck), and this answer's credit, with NL's third limit where it
   *  holds (`allLeftOver`). */
  workingCostTypedBelowSpanShortOut: (f: TypedBelowSpanFrame, credit: TypedBelowAmount, allLeftOver: boolean): string =>
    `${upperFirst(typedFigure(f))} leaves ${spanShortfalls(f)} out of ${spanAnswer(f)}, which adds at most ${creditWords(credit, f)}${toSavings(f)}${allLeftOverTail(allLeftOver, f)}.`,
  /** `shortStillShortAtTyped`'s typed side: short there too. */
  workingCostTypedBelowSpanStillShort: (f: TypedBelowSpanFrame, shortAtTyped: TypedBelowAmount): string =>
    `At ${typedFigure(f)}, ${spanYears(f)} still comes up ${shortWords(shortAtTyped)}, which would be taken from your savings, and ${spanAnswer(f)} adds nothing.`,
  /** `shortEvenAtTyped`'s typed side: exactly $0 there. */
  workingCostTypedBelowSpanEven: (f: TypedBelowSpanFrame): string => `At ${typedFigure(f)}, ${spanYears(f)} leaves nothing over and nothing short.`,
  /** The close on every kind but `same`: the difference from the spending side, "at most" where the kind's figure is a
   *  bound (`atMost`: the short kinds), then the rider, glossed where `glossYears` is given (the line's first rider). */
  workingCostTypedBelowSpanLess: (f: TypedBelowSpanFrame, difference: TypedBelowAmount, atMost: boolean, glossYears: number | null): string =>
    lessClose(f.source, amountWords(difference, !f.oneYear, LESS_NOUN), atMost, glossYears),
  /** T's twin's close (the walk-9 form council's call (2), W9-R5 (d)): a one-run line whose cap sentence already said the
   *  spending side's figure draws no first beat, so the both-alive scope moves onto the close's own claim ("in each working
   *  year you’re both alive"); with the survivor gate off, "a year". The cap sentence keeps its wider "in any working year"
   *  (true in survivor years too). The composer draws it only where the difference is one figure (`one`). */
  workingCostTypedBelowSpanLessTwin: (f: TypedBelowSpanFrame, difference: TypedBelowAmount, glossYears: number | null): string =>
    lessClose(
      f.source,
      f.bothAlive ? `${amountWords(difference, false, LESS_NOUN)} in each working year you’re both alive` : amountWords(difference, !f.oneYear, LESS_NOUN),
      false,
      glossYears,
    ),
  /** `same`'s close: both answers add and draw alike there, so no difference (the two answers' income tax can still differ:
   *  round 3 measured $48.52 beside `whole`'s "adds the same"), then the rider. */
  workingCostTypedBelowSpanSame: (f: TypedBelowSpanFrame, glossYears: number | null): string =>
    withRider(`${CLOSE_AT[f.source]}, that’s the same in your savings`, glossYears),
  // THE CAP SENTENCE (the walk-8 form council's KD5; the walk-8 card's W8-R3 (c), "why $11,000 when the gap is $21,000?"):
  // the answer at the spending has its own cap, the smaller of the stored figure and its first working year's left over
  // (the rebuild's KTD4). Said in the opening, after the lean (and the moved clause before it) and before the lead, on
  // every host, where year 0 at the spending binds it; where the stored figure binds it as it binds this answer, no
  // sentence. The walk-9 form council's call (2): it drops the quote's dollars, which the lean said one sentence earlier on
  // every host, and the floor aside ("the least a working year almost always costs") retires. The composer picks by
  // `TypedBelowQuoteCap`.
  /** Year 0 at the spending leaves less over than the stored figure: that is its cap. */
  workingCostTypedBelowCapLeftOver: (source: TypedBelowQuoteSource, leftOverFormatted: string): string =>
    `${CLOSE_AT[source]}, your first working year would have $${leftOverFormatted} left over, so ${SAME_ANSWER[source]} would add at most $${leftOverFormatted} in any working year.`,
  /** Year 0 at the spending comes up short: the answer there is never asked (R5's gate), so it adds nothing. */
  workingCostTypedBelowCapShort: (source: TypedBelowQuoteSource, shortFormatted: string): string =>
    `${CLOSE_AT[source]}, your first working year would come up $${shortFormatted} short, so ${SAME_ANSWER[source]} would add nothing in any working year.`,
  /** Year 0 at the spending has exactly nothing left over (the council named two states; this third is the same rule's,
   *  worded alike): never asked, so it adds nothing. */
  workingCostTypedBelowCapNone: (source: TypedBelowQuoteSource): string =>
    `${CLOSE_AT[source]}, your first working year would have nothing left over, so ${SAME_ANSWER[source]} would add nothing in any working year.`,
  // THE SURVIVOR PART (the survivor-path build, council `wf_dfb7949b-4a7`; its form the walk-8 council's KD7): every run
  // above is the ALL-ALIVE picture's. Where the engine can draw a working year with one of you dead and the other still
  // working, it credits nothing there and counts the working cost by its survivor rule, so the two answers differ by the
  // difference of their two survivor charges. A paragraph after the runs' list, never a fourth list item (WCAG 1.3.1):
  // the costs first, then the runs' own close, "at most" (X rounded up, the survivor plan's KTD4), with the rider. Never
  // "on your own" (the catalog's word for a living one-earner year), never a survivor ratio or "three-quarters" (false on
  // a budget that holds some part whole), never a reason ("all housing" is false at a ratio of 1), and never that
  // nothing left over is added (the credit-0 rule stays unsaid). Its opening since the walk-9 form council's call (4):
  // "In a working year with only one of you alive" (the old "If only one of you is alive…" read as one more run's
  // condition); on the out-of-date family the two answers are named beside their figures (`TypedBelowSurvivorFrame`'s
  // `names`, set by the line family).
  /** The costs where they differ by some other rule than the whole gap (KTD5's `survivorCharges`): the two survivor
   *  charges, each beside its figure (and, on the out-of-date family, its answer). */
  workingCostTypedBelowSurvivorCharges: (f: TypedBelowSurvivorFrame, [atTyped, atQuote]: TypedBelowSurvivorCharges): string =>
    f.names === 'answers'
      ? `${SURVIVOR_OPENING} count as $${atTyped} in this answer at your figure of $${f.typed} a year, and $${atQuote} in the answer at ${SPAN_QUOTE[f.source](f.quote)}.`
      : `${SURVIVOR_OPENING} count as $${atTyped} at your figure of $${f.typed} a year and $${atQuote} at ${SPAN_QUOTE[f.source](f.quote)}.`,
  /** …and where the whole gap holds (KTD5's `wholeGap`: an all-sticky budget, or a survivor ratio of 1): both figures in
   *  full. The old "That $X a year is the whole gap…" echo retires: both whole costs now come before the rider. */
  workingCostTypedBelowSurvivorWholeGap: (f: TypedBelowSurvivorFrame): string =>
    f.names === 'answers'
      ? `${SURVIVOR_OPENING} still count in full: your figure of $${f.typed} a year in this answer, and ${SPAN_QUOTE[f.source](f.quote)} in ${SAME_ANSWER[f.source]}.`
      : `${SURVIVOR_OPENING} still count in full: your figure of $${f.typed} a year and ${SPAN_QUOTE[f.source](f.quote)}.`,
  /** The survivor part's close: X, "at most", in the runs' close and its rider — glossed where it is its line's first rider
   *  (`glossYears`): never on the typed-below line, whose first rider is a run's; always on W's stale line and its waiting
   *  seat, which carry no other (the walk-8 form spec's U4). */
  workingCostTypedBelowSurvivorLess: (f: TypedBelowSurvivorFrame, mostFormatted: string, glossYears: number | null): string =>
    lessClose(f.source, `$${mostFormatted} a year less in your savings`, true, glossYears),
  /** The fork's legend, naming the figure "Yes" sets (copy-law F8 at U11 walk 5; the yearly quote, as the stale note
   *  names it). Drawn only where there is a quote to offer. */
  workingCostLegendFigure: (quoteFormatted: string): string => `Is $${quoteFormatted} a year about what a year costs while you’re working?`,
  /** Under the fork's legend, before either choice can be pressed (the Tier 0 register entry *One "Yes" on the
   *  working-year quote counts no health premium…*, council `wf_4e81f0de-84e`'s dissent; reworded by its review,
   *  round 1): "Yes" must never read as "premiums included". It says what the tool did NOT add, never "with nothing
   *  added" (a budget's quote has the out-of-pocket medical added, named on the line above it) and never "is not in it"
   *  (the tool cannot see what a household put in its own figure, so "usually"). The reason covers both ways a premium
   *  goes missing: taken from pay, it never shows in what a household spends; paid directly, the spending question asks
   *  for it to be left out, and since 2026-12-10 so does the budget's leave-out list (`copy.budgetLeaveOutPre65`), so its
   *  arm gives the same second reason in its own words. Said of every
   *  household the quote is offered to, never only one with someone under 65: a worker on Medicare has premiums the run
   *  does not charge either (the count list's own item; insight 101). The list is named by its lead ("the first list
   *  above" read as the nearer one, the leave-out list). THE ACT NAMES NO FIGURE TO ADD TO AND NO UNIT: "enter $84,000 a
   *  year plus what they cost" beside a premium named by the month invited adding $1,100 once, which left `date` at
   *  $110,000 of pay on 10 years where the year's $13,200 finds no date (the adversary's run), and the figure box's unit
   *  can differ from any unit named here. `canAct` false (a tab that cannot save): the facts alone, no button named.
   *  PILOT-DRAFTED. */
  workingCostForkNothingAdded: (quoteFormatted: string, source: 'spending' | 'budget', canAct: boolean): string => {
    const facts =
      `The tool has added no health premium to that $${quoteFormatted}, and none of the other costs in the “Count everything” list above. ` +
      (source === 'budget'
        ? 'Health premiums for anyone still working, or covered by a plan at their work, are usually missing from a budget: one taken from pay never reaches your bank account, and the list above your budget’s lines asks you to leave out one you pay yourself. '
        : 'Health premiums for anyone still working, or covered by a plan at their work, are usually missing from a spending figure: one taken from pay never reaches your bank account, and the spending question asks you to leave out one you pay yourself. ') +
      'The tool counts them in a working year only if this figure holds them.'
    return canAct
      ? `${facts} If yours are missing, or you pay another cost from that list, choose “${copy.workingCostDifferent}” and enter one figure for all of it: what you spend plus what those cost, both by the month or both by the year. Choose “${copy.workingCostYes}” only if $${quoteFormatted} a year already covers all of it.`
      : facts
  },
  /** Under the count list, where the household entered a premium on Goals → Health care before Medicare and that card
   *  shows (someone under 65: the same entry's prescription, name the entered premium so it is never read as already
   *  counted here). The run zeroes that premium in every year someone still works and charges it from the year the last
   *  worker stops, to whoever is under 65 then (`windowGate`, `src/engine/healthcareStreams.ts`). What the TOOL did, never
   *  "is not in this figure": a household that pays it today may already have typed it in (the review's fidelity seat).
   *  Both units, so it is added in the unit of the figure being typed. It is a quote for cover bought once work stops,
   *  so it is never called what the household pays now (insight 163), and the tool never adds it to this figure itself
   *  (the entry's ⚑ NEGATIVE). */
  workingCostEnteredPremiumLater: (premiumMonthlyFormatted: string, premiumYearlyFormatted: string): string =>
    `The tool hasn’t added the $${premiumMonthlyFormatted} a month ($${premiumYearlyFormatted} a year) under “${copy.profileHealthName}” to this figure. It adds that premium only once the last of you stops working, for anyone not on Medicare yet. If you pay it today, this figure should hold it.`,
  /** The picture's lead (KTD12, the plan clock): an aged plan says it shows its first year as entered. */
  workingLedgerLead: (year: number): string =>
    `Your plan’s first year, ${year}, with the pay and figures you entered, in today’s dollars.`,
  workingLedgerLeadAged: (year: number): string =>
    `Your plan’s first year as you entered it, ${year}, in that year’s dollars.`,
  workingLedgerAmount: (amountFormatted: string): string => `$${amountFormatted}`,
  workingLedgerOutflow: (amountFormatted: string): string => `−$${amountFormatted}`,
  /** The Social Security row's own words when the earnings test holds some back (R16): the row's
   *  figure is what is PAID, and the held-back amount is named inside the row, never in the sum.
   *  The FRA-year arm carries the stopgap words (K10). */
  workingLedgerSsHeldBack: (heldFormatted: string): string =>
    `This is what’s paid after $${heldFormatted} is held back this year because of pay.`,
  workingLedgerSsHeldBackAtMost: (heldFormatted: string): string =>
    `This is what’s paid after $${heldFormatted} is held back this year because of pay. That’s the most that year can hold back, until the tool asks your birth month.`,
  /** The tax line's detail when the run carries working-year investment income (R5 keeps that income
   *  out of Coming in, but its tax is in this line's figure). b9-7's U10 Caddie card: the missing reason
   *  read as a dropped cushion (three seats; the refuter kept it, medium, gloomy). A two-branch rewrite
   *  was withdrawn the same session — `date` enters only a 401(k) and a Roth, where such income is never
   *  taxed, so "from the savings you entered" could not be true there. The words wait on the register's
   *  *Investment income is asked only of whoever still works…* (which money). */
  workingLedgerIncomeTaxInvestment: (investmentFormatted: string): string =>
    `Includes the tax on the $${investmentFormatted} a year of investment income you entered, which isn’t counted as coming in.`,
  workingLedgerMedicareSurcharge: (surchargeFormatted: string): string =>
    `Including $${surchargeFormatted} of income surcharge`,
  /** A W the household gave monthly, echoed in its own unit beside the yearly line. */
  workingLedgerMonthlyEcho: (monthlyFormatted: string): string => `$${monthlyFormatted} a month, as you gave it`,
  /** A CONFIRMED quote's monthly echo — no "as you gave it": its unit is the quote's, not a choice the
   *  draft records. */
  workingLedgerMonthlyPlain: (monthlyFormatted: string): string => `$${monthlyFormatted} a month`,
  /** Later working years — every one worded conditionally: the picture never reads a crown. */
  workingLedgerLaterYear: (year: number): string => `If you’re still working in ${year}`,
  workingLedgerLaterRun: (firstYear: number, lastYear: number): string =>
    `If you’re still working from ${firstYear} through ${lastYear}`,
  workingLedgerLaterLeftOver: (amountFormatted: string): string => `Left over: $${amountFormatted}`,
  workingLedgerLaterShort: (amountFormatted: string): string => `Short: −$${amountFormatted}`,
  workingLedgerLaterShortEach: (amountFormatted: string): string => `Short each year: −$${amountFormatted}`,
  workingLedgerLaterShortRange: (smallerFormatted: string, largerFormatted: string): string =>
    `Short each year: −$${smallerFormatted} to −$${largerFormatted}`,
  workingLedgerStillShortSince: (year: number): string => `Still short, as in ${year}.`,
  // Build 2's moved left over (R12): the two figures, never a cause (the code observes both, never why). The
  // line after `copy.stalenessLeftOverNote`, and the clause a fired tax, state-tax or working-years line carries
  // instead where one fired (insight 101: one cause, one line).
  // Each names the figure the engine credits at most (`smallerFormatted`, the smaller of the two, R8) and where it
  // goes: b9-6's walk found "adds at most the smaller of the two" made the reader pick it, with no object, so a
  // skim stopping at today's figure read that one as added.
  stalenessLeftOverMoved: (storedFormatted: string, liveFormatted: string, smallerFormatted: string): string =>
    `You said all of it goes into your savings when it was $${storedFormatted}. It’s $${liveFormatted} now, so each working year adds at most $${smallerFormatted} of its left over to your savings, the smaller of the two.`,
  stalenessLeftOverClause: (storedFormatted: string, liveFormatted: string, smallerFormatted: string): string =>
    `The money left over in your first working year is $${liveFormatted} now, not the $${storedFormatted} you answered at, so each working year adds at most $${smallerFormatted} of its left over to your savings, the smaller of the two.`,
  // …and their twins where a fresh TYPED figure sits below today's spending (the walk-6 round review's L3-3 / L1-5 /
  // L2-5): today's figure is year 0 at the typed figure, while the typed-below line beside it (R1's) names figures at
  // today's spending (since the whole-window rebuild, its spans: "At your spending of $105,000 a year, it would add at most
  // $5,985…"), so figures at two costs sit a sentence apart, and each names the figure it rests on (back-nine-design's
  // round-6 law: a same-named quantity quoted twice with different values wears its definition on EACH mention). The
  // typed figure comes first, in the spans' own "At your … a year" shape, so the pair reads as the contrast it is. `typedFormatted` is yearly (the line's
  // counts sentence names it so). The composer picks: `workingYearLeftOverMovedText` / `…Clause`.
  stalenessLeftOverMovedAt: (typedFormatted: string, storedFormatted: string, liveFormatted: string, smallerFormatted: string): string =>
    `You said all of it goes into your savings when it was $${storedFormatted}. At your figure of $${typedFormatted} a year, it’s $${liveFormatted} now, so each working year adds at most $${smallerFormatted} of its left over to your savings, the smaller of the two.`,
  // The clause in the moved line's own three-sentence form since U11 walk 7's R3 (a): one sentence carried four figures
  // ("three reads"), and the Result was the one surface that never said what the couple answered. It stands without the
  // moved line's lead, so its first sentence names the year.
  stalenessLeftOverClauseAt: (typedFormatted: string, storedFormatted: string, liveFormatted: string, smallerFormatted: string): string =>
    `You said all the money left over in a working year goes into your savings, when your first working year had $${storedFormatted} left over. At your figure of $${typedFormatted} a year, it has $${liveFormatted} left over now. So each working year adds at most $${smallerFormatted} of its left over to your savings, the smaller of the two.`,
  // Build 2's left-over question: its figure (a described-by line above the group), then the one line in
  // dollars below it, by shown state (R6). None says which way the answer moves (R16).
  workingLedgerLeftOverFigure: (amountFormatted: string): string =>
    `After everything above, your first working year has $${amountFormatted} left over.`,
  // …and its twin where a fresh TYPED figure sits below today's spending (U11 walk 7's R2, the refuter's words): "After
  // everything above" reached past the "$105,000" question on TM's sheet, so $26,985 could read as the left over at the
  // spending, and the spans below the radios name figures at today's spending beside it. Above the radios, so
  // it reads no answer (R6): keyed on the typed figure alone (`workingYearLeftOverTypedBelow`).
  workingLedgerLeftOverFigureAt: (typedFormatted: string, amountFormatted: string): string =>
    `After everything above, at your figure of $${typedFormatted} a year, your first working year has $${amountFormatted} left over.`,
  // The seat's B face where year 0 at the quote comes up SHORT (U11 walk 7's R5): "has nothing left over" read as
  // breaking even where every year 2026–2032 draws $3,652 to $4,015, and the only word on updating was what it won't
  // do. The run in the one amount rule (`TypedBelowAmount`, as the Result's B arm names it: the walk-9 form council's call
  // (1), flip (iii)), then what updating does do. The exactly-$0 face is one static string (`copy.workingLedgerLeftOverWaitingUpdateNone`).
  // The whole-window rebuild's R10 (V8): the reason is year 0 at that cost, never the run. The run sentence lost its "so
  // nothing is left over to add" (it gave the run as the reason, in a so-chain), and the reason sentence names year 0:
  // the run comes from `quoteLeavesNothing`, whose short run always starts there.
  // U11 walk 8's W8-R10 (b) (the refuter's reorder, the gate's own words): "won’t add any, but" led with the loss, so the
  // seat now runs the waiting words and the run (this slot), the lean (`slots.workingCostStaleSeatShortLean`, outside
  // the left-over prefix: R16 bans "better" here and the lean is W's, never the credit's), then what updating does
  // (`slots.workingLedgerLeftOverWaitingShortUpdate`). `bothAlive`: the run carries the survivor scope on its head noun,
  // and the seat closes on the survivor part (W8-R12 (a); `workingYearLeftOverWaitingSeat`). Year 0 alone needs none: no
  // one can have died by then (`survivalToYear` is 1 at year 0).
  workingLedgerLeftOverWaitingShort: (quoteFormatted: string, firstYear: number, lastYear: number, short: TypedBelowAmount, bothAlive: boolean): string => {
    const run =
      firstYear === lastYear
        ? `your first working year, ${firstYear}, comes up ${shortWords(short)}`
        : `${lowerFirst(shortRunHead(firstYear, lastYear, bothAlive))} comes up ${shortWords(short)}`
    return `Your figure for a working year needs an update, above. No money left over is added to your savings. At $${quoteFormatted} a year, ${run}.`
  },
  /** …then what updating does, the gain first: it puts the shortfalls in, and adds no money left over, year 0 at that cost
   *  the reason (the whole-window rebuild's R10). U11 walk 9's R9 (3a) (the walk-9 form spec's U3): B's two pronouns, "puts
   *  them in. It adds…", each reached back past a sentence ("them" the shortfalls, "It" the act), so the shortfalls are
   *  named, as the lean sentence before names them ("leaves those shortfalls out"), and the second sentence takes the
   *  seat's own opener for its subject ("No money left over is added"): even after an update, none is. */
  workingLedgerLeftOverWaitingShortUpdate: (quoteFormatted: string, firstYear: number, oneYear: boolean): string =>
    oneYear
      ? `Updating to $${quoteFormatted} or more puts that shortfall in. Even then, no money left over is added, because that year comes up short at that cost.`
      : `Updating to $${quoteFormatted} or more puts those shortfalls in. Even then, no money left over is added, because your first working year, ${firstYear}, comes up short at that cost.`,
  // The check sentence, the figure's second described-by line. Pay only (b9-6's Caddie walk, `wf_246ff9ec-64e`: twelve
  // seats on all seven targets, every refuter kept it): "your savings grow by about this much" was passed by market
  // growth alone, so a couple who spends the left over could tap "All of it" and the tool would add money they never
  // saved. It states its dollars (walk 2's hunter: "on top of what you already put in" let "we stay on budget" stand in
  // for checking what landed): the left over, the year-0 "What you put into savings" row it sits on, and the total
  // those imply, all three the picture's own printed figures. Money the household's world adds for free is excluded
  // by name, the employer's share with it: the deposits row holds the household's own money only (the match and the
  // employer's HSA dollar are taken out, `ownDepositsForYear`), so a statement total that counts them would pass a
  // "yes" the pay never earned. A year with no deposits has no row to sit on: its own sentence. Walks 3 and 4
  // (`wf_8a122df2-d64`, `wf_3525036f-1fe`) shaped the rest: one fact per sentence (corpus rule 5); "all of this", never
  // "about", since the credit is all or nothing and "about" let a household saving most of it round up; where to check
  // it, and that only what stays in counts (statements show deposits, and money taken back out was never saved); the
  // reason market growth is excluded, with a named figure for "it". It reads the picture only, never the answer
  // (R6: the text above the group is the same under every answer), so the partial saver's reply lives in the lines
  // below the group: walk 4 found a partial-saver sentence here contradicting the moved line's own way out.
  workingLedgerLeftOverCheck: (leftOverFormatted: string, depositsFormatted: string, totalFormatted: string): string =>
    `Choose “All of it” only if all of this $${leftOverFormatted} goes into your savings or investments each year, on top of the $${depositsFormatted} of your pay you already put in. That’s about $${totalFormatted} of your pay a year in all. Check the $${totalFormatted} against your account statements, not your budget: count what went in over a year, less anything you took back out, even for a car or a roof. Market gains, interest and dividends don’t count toward it: the plan already figures those in, in good years and bad. Neither does anything your employer adds.`,
  workingLedgerLeftOverCheckNoDeposits: (leftOverFormatted: string): string =>
    `Choose “All of it” only if all of this $${leftOverFormatted} of your pay goes into your savings or investments each year. Check the $${leftOverFormatted} against your account statements, not your budget: count what went in over a year, less anything you took back out, even for a car or a roof. Market gains, interest and dividends don’t count toward it: the plan already figures those in, in good years and bad. Neither does anything your employer adds.`,
  // The cap's reason is the household's own answer (walk 3: "the figure you chose “All of it” at" read as choosing a
  // figure, when the reader chose a reply).
  workingLedgerLeftOverSavedLine: (amountFormatted: string): string =>
    `You said all of this $${amountFormatted} goes into your savings, so each working year adds at most $${amountFormatted} of its left over to your savings. A later year above that shows more left over still adds only $${amountFormatted}: that’s the amount you said goes in.`,
  // Its door asks the check's question at today's figure (b9-6's walk 2: "Choose “All of it” again to use $X" read as
  // a refresh, and never asked whether the raise is saved). Split by direction (walk 3): where the left over ROSE, the
  // stored figure is the one credited, so the door says what a re-tap on the checked reply counts (the copy-law seat:
  // a tap on a checked radio said nothing of its effect) and gives the household that still saves the old figure, but
  // not all of the new one, its own way out, since "Some of it" counts nothing (the spouse and copy-law seats: the
  // honest partial answer fell off a cliff). Where it FELL, today's figure is already the one credited, so the door
  // only asks whether it still goes in.
  // Walk 4 (`wf_3525036f-1fe`): every case gets its own instruction, so the household between the two figures is
  // never told two things; each threshold is a share OF the left over ("at least $S" alone was met by the deposits
  // every household already makes); and the re-tap is named as a choice of the reply already checked ("choose", never the phone's "tap": walk 5).
  // U11 walk 9's R9 (5) (council `wf_9bd3c243-4e7`, light, 7/10, executed): "leave this as it is: your answer still counts
  // the $S you said goes in" sat right after "You chose this", under the reply buttons, so "your answer" read as the reply,
  // and on TM's sheet it named the result a second time beside the line's "This answer". The clause now takes the note's
  // own subject and cap ("each working year still adds at most the $S"): no answer noun, and never a flat "$S counts"
  // (the credit is the smaller of $S and that year's left over). A moved line names no answer at all (copyGuard pins it).
  workingLedgerLeftOverRoseLine: (storedFormatted: string, liveFormatted: string): string =>
    leftOverRoseLine(storedFormatted, liveFormatted, null),
  workingLedgerLeftOverFellLine: (storedFormatted: string, liveFormatted: string): string =>
    leftOverFellLine(storedFormatted, liveFormatted, null),
  // …and their twins where a fresh TYPED figure sits below today's spending (U11 walk 7's R2): "At your figure of $84,000
  // a year, it’s $26,985 now" (R9's yearly form), the gate's moved-line words, so today's figure names what it rests on
  // beside the spans' figures at today's spending (`leftOverNow`). The composer picks off the moved core's `typedBelow` (`WorkingYearLeftOverQuestion`'s `LINE`).
  workingLedgerLeftOverRoseLineAt: (typedFormatted: string, storedFormatted: string, liveFormatted: string): string =>
    leftOverRoseLine(storedFormatted, liveFormatted, typedFormatted),
  workingLedgerLeftOverFellLineAt: (typedFormatted: string, storedFormatted: string, liveFormatted: string): string =>
    leftOverFellLine(storedFormatted, liveFormatted, typedFormatted),
  // The partial saver's reply, and its zero, before the pick (walks 3 and 4: the zero showed only after it, so an
  // honest partial saver met it too late, and "All of it" was the only way to count anything).
  workingLedgerLeftOverAbsentLine: (amountFormatted: string): string =>
    `Until you pick one, none of this $${amountFormatted} is added to your savings, and no later year’s left over is either. If only part of it goes in, “Some of it, or not sure” adds none of it for now: the tool doesn’t ask how much yet.`,
  workingLedgerLeftOverSpentLine: (amountFormatted: string): string =>
    `None of this $${amountFormatted} is added to your savings, and no later year’s left over is either.`,
  workingLedgerLeftOverNotSureLine: (amountFormatted: string): string =>
    `The tool doesn’t ask how much yet, so none of this $${amountFormatted} is added to your savings, and no later year’s left over is either.`,
  workingLedgerEventClaim: (who: string): string => `Social Security starts for ${who}.`,
  workingLedgerEventSpousalStart: (who: string): string => `A spousal benefit starts for ${who}.`,
  workingLedgerEventMedicareStarts: (who: string): string => `Medicare starts for ${who}, paid from savings.`,
  workingLedgerEventTurns65: (who: string): string => `A larger tax deduction at 65 starts for ${who}.`,
  workingLedgerEventCatchUpStepDown: (who: string): string =>
    `Savings deposits step down for ${who} as a catch-up limit ends.`,
  workingLedgerEventIncomeStarts: (who: string): string => `A pension or other income starts for ${who}.`,
  workingLedgerEventIncomeEnds: (who: string): string => `A pension or other income ends for ${who}.`,
  /** Gap 4's U12 (R10, KTD12): a loan's end, in the year after its last payment (`lastYear` is that payment's year), and
   *  an early payoff, in its own year (which pays what is still owed at once). Each names the loan by the household's
   *  own name for it, quoted as the one-time items are. */
  workingLedgerEventLoanEnds: (name: string, lastYear: number): string => `“${name}” is paid off. Its last payment is in ${lastYear}.`,
  workingLedgerEventLoanPaidOff: (name: string): string =>
    `“${name}” is paid off early this year: what’s still owed on it is paid all at once.`,
  /** Gap 4's U12 (KTD8, KTD10): the year-0 loan line's detail — which loans it holds, and that it sits beside the figure
   *  for a working year, never inside it, so a payment already in that figure would count twice. */
  workingLedgerLoanOn: (names: readonly string[]): string =>
    `Your payments on ${andList(names.map((n) => `“${n}”`))}, on top of your figure for a working year. Leave them out of that figure, or they count twice.`,
  /** The panel's W row value line (ruling 12: a one-line summary above each face). */
  assumptionWorkingCostConfirmed: (amountFormatted: string): string =>
    `$${amountFormatted} a year — your spending figure, confirmed`,
  // A budget's quote is its first-year lines plus out-of-pocket medical, never the spending figure (the
  // b9-3 review's overflow: the line above named a figure the household's budget had replaced).
  assumptionWorkingCostConfirmedBudget: (amountFormatted: string): string =>
    `$${amountFormatted} a year — from your budget, confirmed`,
  assumptionWorkingCostEntered: (amountFormatted: string): string => `$${amountFormatted} a year — your own figure`,
  // A yes kept through the stale note's door (build 2's KTD10, R13): not "your own figure" — the household
  // never typed it — and not "confirmed", since it no longer follows the spending. PILOT-DRAFTED, flagged.
  assumptionWorkingCostKept: (amountFormatted: string): string => `$${amountFormatted} a year — the figure you kept`,
  assumptionWorkingCostStale: (amountFormatted: string): string =>
    `$${amountFormatted} a year — your earlier answer, from before a later change`,
  // --- U9b budget-builder reconciliation slots (all figures pre-formatted by the caller) --------
  /** The anchor — the figure the current answer reads against. */
  budgetAnchorLead: (totalFormatted: string): string =>
    `Your answer uses about $${totalFormatted} a year.`,
  /** The lines-target NETS the injected OOP medical (build-gate 1): typed lines should sum to
   *  S − M, because the medical floor is carried automatically on top. Council 2026-07-03:
   *  purely functional grammar — this is the role=status live readout (re-announces on every
   *  commit), so it carries no reward copy and no reconcile-to-target audit voice. */
  budgetLinesTarget: (targetFormatted: string): string =>
    `About $${targetFormatted} a year goes into your lines.`,
  /** Gap 4's review: with a line that repeats charged in the first year, the anchor and the lines' share are that year's
   *  figures, never "a year" (the readout's repeat sentence names the line inside them). */
  budgetAnchorLeadFirstYear: (totalFormatted: string): string => `Your answer uses about $${totalFormatted} in your first year.`,
  /** The anchor line of a SAVED budget whose out-of-pocket figure is still owed (`budgetOopOwed`): no answer exists, and
   *  the total is the lines alone, so it never says "Your answer uses". Names the card by its title. */
  budgetAnchorLeadMedicalOwed: (totalFormatted: string, firstYear: boolean): string =>
    `Your lines come to about $${totalFormatted} ${firstYear ? 'in your first year' : 'a year'}. Your answer waits for the medical costs you pay yourself, which the tool adds on top.`,
  budgetLinesTargetFirstYear: (targetFormatted: string): string => `About $${targetFormatted} of your first year goes into your lines.`,
  budgetMedicalCarried: (medicalFormatted: string): string =>
    `About $${medicalFormatted} a year of out-of-pocket medical is carried automatically — it needs no line here.`,
  /** The M>S honesty branch (F10): the OOP-medical figure ALONE exceeds the total the answer
   *  uses, so the lines-target would read "about $0 into the lines below" beside "about $M
   *  carried automatically" — internally contradictory. This line REPLACES the lines-target in
   *  that state and names the contradiction plainly, BOTH dollars quoted in-sentence
   *  (dont-make-users-think). FIRST-DRAFT craftsman's-lead wording — a cold-read subject. */
  budgetMedicalExceedsTotal: (medicalFormatted: string, totalFormatted: string): string =>
    `The out-of-pocket medical alone — about $${medicalFormatted} a year — is already more than the total your answer uses, about $${totalFormatted} a year. One of the two may be worth a second look.`,
  /** The running first-year total of the typed lines (year-0 actives, both tiers). */
  budgetRunningTotal: (totalFormatted: string): string =>
    `Your lines add up to about $${totalFormatted} a year.`,
  /** The essentials/extras split readback (the cold-read 2026-07-03 ask: the tier answer must be
   *  SEEN used, not just collected) — rendered in the sheet readout AND the governed spend step. */
  budgetTierSplit: (essentialsFormatted: string, extrasFormatted: string): string =>
    `Essentials about $${essentialsFormatted} · extras about $${extrasFormatted} a year.`,
  /** Gap 4's U8: with a line that repeats charged in the first year, the year-0 figures are that year's, never "a year"
   *  (the next sentence names the repeat inside them). */
  budgetRunningTotalFirstYear: (totalFormatted: string): string => `Your lines add up to about $${totalFormatted} in your first year.`,
  budgetTierSplitFirstYear: (essentialsFormatted: string, extrasFormatted: string): string =>
    `Essentials about $${essentialsFormatted} · extras about $${extrasFormatted} in your first year.`,
  /** The repeat inside a first year's figure, named with its cost and how often (and how many more repeat there). */
  budgetRepeatInFirstYear: (name: string, amountFormatted: string, everyYears: number, more: number): string =>
    `That includes “${name}” at $${amountFormatted}, which comes back every ${everyYears}\u00a0years.` +
    (more === 0 ? '' : ` ${more} more ${more === 1 ? 'line that repeats is' : 'lines that repeat are'} in it too.`),
  /** Under a line's repeat (gap 4's U8): the years it is charged, in the household's own years, so a typed 50 meant as 5
   *  shows itself (`spendingBounds.ts`). Calendar years on the all-retired route; counts from the stop on the date route. */
  budgetRepeatYears: (years: readonly number[], more: boolean, calendar: boolean): string => {
    const only = years.length === 1 && !more
    const list = more ? `${years.join(', ')} and so on` : only ? String(years[0]) : `${years.slice(0, -1).join(', ')} and ${years[years.length - 1]}`
    return calendar ? `Charged ${only ? 'only ' : ''}in ${list}.` : `Charged ${only ? 'only in year' : 'in years'} ${list}.`
  },
  /** Under a line that doesn't go up with prices (gap 4's U8, R11): its cost in a later calendar year in today's dollars,
   *  worded as a price, and whether that is slower or faster than prices. `oneEach`: a repeating line's amount is one
   *  occurrence's. */
  budgetRateReadBack: (pace: 'slower' | 'faster' | 'same', year: number, amountFormatted: string, oneEach: boolean): string =>
    `That’s ${pace === 'slower' ? 'slower than' : pace === 'faster' ? 'faster than' : 'about as fast as'} prices are expected to rise, so in ${year} ${oneEach ? 'one' : 'a year of it'} would cost about $${amountFormatted} in today’s dollars.`,
  /** Back to one figure from a budget whose lines repeat or change at their own rate: the figure it keeps, every year. */
  budgetBackToSingleKeeps: (totalFormatted: string): string =>
    `Your first year’s $${totalFormatted} becomes the figure for every year, so lines that repeat or change at their own rate no longer count on their own.`,
  /** The remove-line control's accessible name (icon-only button). */
  budgetRemoveLine: (label: string): string => `Remove ${label}`,
  // --- R19 ceiling errors (F10) — the calm error grammar, QUOTING the statutory limit ----------
  // Rendered by FieldError through the SlottedErrorKey channel (params ⇔ slot). The limit is
  // computed AT FIRE TIME from the canonical constants (contributionCeilingFor /
  // annualAdditionsCeilingFor — age-dependent, catch-up bands included) and arrives
  // PRE-formatted by the intake money formatter; the templates stay digit-free (the '§§§'
  // sentinel test). Grammar preserves the pre-slot calm R19 strings.
  /** The C1 contribution ceiling, with the actual age-dependent limit named in-sentence (the
   *  dont-make-users-think law — a reader who knows the limit dollar can ACT on it). */
  errContributionCeiling: (limitFormatted: string): string =>
    `That’s more than this year’s legal contribution limit for this account type at this age — $${limitFormatted}, combined across accounts of the same kind.`,
  /** The §415(c) annual-additions ceiling, limit named (the catch-up band sits ON TOP of the
   *  bare cap — annualAdditionsCeilingFor owns that composition, never this template). */
  errAdditionsCeiling: (limitFormatted: string): string =>
    `Together, the contribution and employer match are above what one plan can legally receive in a year — $${limitFormatted} at this age.`,
  /** U17 §S1 — the Roth start field's past-year refusal (the write side of the calendar-year
   *  ruling). The earliest startable year is QUOTED in-sentence (the dont-make-users-think law);
   *  it arrives as a param from the ONE plan-clock anchor, never a template-typed year (which
   *  would go stale every January). The refusal predicate is `offsetHasPassed` — the same strict
   *  arrived test the ladder and band consume (§S0.1). */
  errRothStartPast: (yearFormatted: string): string =>
    `That year has already passed — this plan can start the conversions in ${yearFormatted} or later.`,
  /** Gap 5's U3: an inheritance or gift's year outside the plan's years, the range named (`buildOneTimeInflow`): the
   *  plan's first year through its last, the engine's own range. Both years arrive as params, never typed here. */
  errOneTimeYearRange: (firstYear: string, lastYear: string): string =>
    `The year it comes in is one from ${firstYear} to ${lastYear}, the years this plan covers.`,
  /** …and while a person's age is still unknown, so the plan's last year is too: the first year alone. */
  errOneTimeYearFrom: (firstYear: string): string => `The year it comes in is ${firstYear} or later, from this plan’s first year on.`,
  /** Gap 5's U10: a home sale's kept money above what it sells for, that figure named (pre-formatted by intake). */
  errOneTimeKeptAboveSoldFor: (soldForFormatted: string): string =>
    `What you’d keep can’t be more than the $${soldForFormatted} the home would sell for.`,
  /** A home sale's year outside the plan's years (gap 5's U10 review): the gift's two refusals, in the sale's own name for
   *  its year, "the year it closes". */
  errOneTimeSaleYearRange: (firstYear: string, lastYear: string): string =>
    `The year it closes is one from ${firstYear} to ${lastYear}, the years this plan covers.`,
  errOneTimeSaleYearFrom: (firstYear: string): string => `The year it closes is ${firstYear} or later, from this plan’s first year on.`,
  /** Gap 5's U4: the year box's help, the range named as the refusal names it (the plan's first year through its last). */
  oneTimeYearHelp: (firstYear: number, lastYear: number | undefined): string =>
    lastYear === undefined ? `A calendar year, ${firstYear} or later.` : `A calendar year from ${firstYear} to ${lastYear}, the years this plan covers.`,
  /** R17: asked only of an item dated in the year the balances were last saved (the plan's first year if never saved). */
  oneTimeArrivedLegend: (saveYear: number): string =>
    `Had this money already come in when you entered your account balances in ${saveYear}?`,
  /** KTD12's second question, for a couple's item that is one person's: does it still come to the other if that person
   *  dies before it comes (the engine counts a person living through the year they die). */
  oneTimeLeftToLegend: (heirMid: string, heirIsYou: boolean, otherMid: string): string =>
    `If ${heirMid} ${heirIsYou ? 'die' : 'dies'} before it comes, would it still come to ${otherMid}?`,
  oneTimeLeftToHelp: (heirMid: string, heirIsYou: boolean): string =>
    `If not, the answer counts it only in futures where ${heirMid} ${heirIsYou ? 'are' : 'is'} living that year.`,
  oneTimeLeftToYes: (other: string): string => `Yes, to ${other}`,
  /** The card's "Comes in" row: the amount, in today's dollars as entered, and its calendar year. */
  oneTimeComesIn: (amount: string, year: number): string => `$${amount} in ${year}`,
  /** R11's read-back, in the household's own numbers: the amount added at the end of its year in today's dollars and,
   *  past the price index's base year, in that year's dollars (`nominal`, null in the base year itself, where the two
   *  are one figure); on the paths where it still comes (R6, KTD12: `heirMid` only for an item left to someone else). */
  oneTimeReadBack: (amount: string, year: number, nominal: string | null, heirMid: string | null, heirIsYou: boolean): string =>
    // R6: a future where both people died first never reaches the year (the plan ends at the last death), so the clause
    // names who must be living, the heir or either of them (the gift half's review, round 1).
    `The answer adds $${amount} to your taxable account at the end of ${year}${nominal === null ? '' : `, about $${nominal} in ${year}’s dollars`}, in every future where your savings last through ${year} and ${heirMid === null ? 'one of you is' : `${heirMid} ${heirIsYou ? 'are' : 'is'}`} living that year. It joins at the end of the year, so none of it pays that year’s costs.`,
  /** R15 on the card and in the drawer: an item dated before the year the balances were last saved (the plan's first
   *  year if never saved) … */
  oneTimeFlagBefore: (saveYear: number): string =>
    `Your account balances are from ${saveYear}, after this money’s year. If it came, those balances already hold it, and it counts twice until this item is deleted.`,
  /** …and one dated in that year. */
  oneTimeFlagInYear: (saveYear: number): string =>
    `Your account balances are from ${saveYear}, this money’s year. If it came in before you entered them, they already hold it, and it counts twice until this item is deleted.`,
  // --- A home sale (gap 5's U11): its card, its drawer's read-back (R11) and its flags (R15). Every figure arrives
  //     pre-formatted: the read-back's from the engine's own `homeSaleTaxableGain`, the exclusion's from its constant. ---
  /** The card of a sale that had closed by the save (R17): it says the sale closed in its year, never "Adds $0". */
  homeSaleClosedIn: (year: number): string => `In ${year}: its money is in your balances`,
  homeSaleTaxCounted: (year: number): string => `Counted in ${year}`,
  /** Blueprint's Goals tile of an open sale: the money kept. */
  homeSaleTileKept: (amount: string): string => `Keeps ${amount}`,
  /** R17 for a sale dated in or before the year the balances were saved (its present-tense form is static). */
  homeSaleClosedLegend: (saveYear: number): string => `Had this sale closed when you entered your account balances in ${saveYear}?`,
  /** R11: the money kept, added at the end of its year (the gift's read-back with the sale's own tax named among the
   *  year's costs it does not pay: U9 found the sale's tax drawn from savings before the money lands). */
  homeSaleReadBackKept: (amount: string, year: number, nominal: string | null): string =>
    `The answer adds $${amount} to your taxable account at the end of ${year}${nominal === null ? '' : `, about $${nominal} in ${year}’s dollars`}, in every future where your savings last through ${year} and one of you is living that year. It joins at the end of the year, so none of it pays that year’s costs, the tax on this sale included: those come out of your other savings that year.`,
  /** R17's closed sale: its money is in the balances; its tax still counts (`now`: the balances were entered this session). */
  homeSaleReadBackClosed: (year: number, now: boolean): string =>
    now
      ? `This sale has already closed, so the answer adds none of its money: it counts only what your account balances hold. The tax on its gain still counts, in ${year}.`
      : `This sale had closed by the time your account balances were entered, so the answer adds none of its money: it counts only what those balances hold. The tax on its gain still counts, in ${year}.`,
  /** R11: what it brings in its year (exact where the year's dollars are today's) and the gain over what was paid; `gain`
   *  null when there is none. A closed sale (R17) speaks in the past tense. */
  homeSaleGainLine: (year: number, soldFor: string, exact: boolean, paid: string, gain: string | null, closed = false): string =>
    `${closed ? `It closed in ${year} for` : `Closing in ${year}, it brings`} ${exact ? `$${soldFor}` : `about $${soldFor} in ${year}’s dollars`}. Less the $${paid} you paid, ${gain === null ? 'there’s no gain, so none of it is taxed.' : `the gain is about $${gain}.`}`,
  /** …a main home's part left out (the statute's amount, exact) and the part taxed; `taxed` null when the amount covers it.
   *  `taxedToday`: the taxed part in today's dollars where the sale year's differ, the figure Cash Flows and Maps show
   *  (U11's Caddie pre-walk: $497,700 in the drawer beside ~$438,785 on Cash Flows read as two different gains). */
  homeSaleLeftOutLine: (excluded: string, taxed: string | null, year: number, taxedToday: string | null = null): string =>
    taxed === null
      ? 'Because it was your main home, all of the gain is left out of tax, so none of it is taxed.'
      : `Because it was your main home, $${excluded} of the gain is left out of tax, and about $${taxed} is taxed as a long-term capital gain in ${year}${taxedToday === null ? '' : `, about $${taxedToday} in today’s dollars`}.`,
  /** …a couple's survivor two or more years on (KTD6's single amount): on their own by the year before the sale (the
   *  first year on one's own takes the couple's amount). Calm survivor words, never the catastrophe lexicon. It says
   *  which way it errs: the law can keep the couple's amount for a sale up to 2 years after a death and resets the late
   *  spouse's half of the home, neither counted (KTD6, the plan's Scope Boundaries). */
  homeSaleSurvivorLine: (aloneByYear: number, excluded: string, taxed: string): string =>
    `In a future where one of you is on your own by ${aloneByYear}, $${excluded} is left out and about $${taxed} is taxed. That can read high: the law can leave out more for a survivor than this tool counts.`,
  /** …a sale that leaves nothing out: not the main home, or another main-home sale on the plan within 2 years before it. */
  homeSaleNotMainLine: (taxed: string, year: number, taxedToday: string | null = null): string =>
    `It wasn’t your main home, so none of the gain is left out of tax: about $${taxed} is taxed as a long-term capital gain in ${year}${taxedToday === null ? '' : `, about $${taxedToday} in today’s dollars`}.`,
  homeSaleTwoYearLine: (taxed: string, year: number, taxedToday: string | null = null): string =>
    `Another main-home sale on this plan closes the same year or within 2 years before it, so none of this gain is left out of tax: about $${taxed} is taxed as a long-term capital gain in ${year}${taxedToday === null ? '' : `, about $${taxedToday} in today’s dollars`}.`,
  /** R11's state line, by the plan's priced state (R9). */
  homeSaleStateSamePart: (state: string): string => `${state}, this plan’s state, taxes the part the federal tax does.`,
  homeSaleStateNoneOfMainHome: (state: string): string => `${state}, this plan’s state, taxes none of a main home’s gain.`,
  homeSaleStateAll: (state: string): string => `${state}, this plan’s state, taxes all of the gain.`,
  homeSaleStateNoIncomeTax: (state: string): string => `${state}, this plan’s state, has no income tax.`,
  /** The kept question's help when the plan holds a loan (b9-56, the loan half's review): a loan entered on Net Worth
   *  keeps charging after a sale, or charges what is still owed as a lump in its early payoff year, so the kept figure
   *  must not take it off as well, or the payoff counts twice. `names` is every loan (never take it off); `payoffNames`
   *  the loans told to set their early payoff year to the sale year: every loan until the drawer has a year (`year`
   *  null), then only those still charging after it (round 2: a loan that ends at or before the sale gets only the
   *  "Don't take off" part). The lump is charged before the sale's year-end credit (the register's Tier 1 sale-paid
   *  loan entry), against the year's income first: in a working year it is the pay check's own loan line, netted against
   *  pay with only a shortfall drawn from savings, and in a retired year savings pay what income does not (the W
   *  withhold's review, 2026-12-09: "paid once, out of your savings" was false wherever income covers it). True of every
   *  plan whose answer can show (b9-56's arm for a date-route run with no working-year cost left when that cost became a
   *  missing fact: council wf_4e81f0de-84e). No loan: `homeSaleKeptHelp`, unchanged. Names via the list joiner.
   *  PILOT-DRAFTED, shipped flagged for Briggsy's read. */
  homeSaleKeptHelpLoans: (names: readonly string[], payoffNames: readonly string[], year: number | null): string => {
    const quoted = (ns: readonly string[]): string => andList(ns.map((n) => `“${n}”`))
    const head = `What’s left after buying the next home, before any income tax on the sale. Don’t take off ${quoted(names)}, entered on Net Worth`
    const tail = 'Take off any other loan on it. $0 if nothing is left.'
    if (payoffNames.length === 0) return `${head}. ${tail}`
    const who =
      payoffNames.length === names.length
        ? names.length > 1 ? 'one of them is' : 'it’s'
        : payoffNames.length > 1 ? `one of ${quoted(payoffNames)} is` : `${quoted(payoffNames)} is`
    return `${head}: if ${who} on this home, set its early payoff year there to ${year === null ? 'the year it closes' : year}, and it’s paid once that year, from that year’s income first and then your savings, before the sale’s money arrives at the year’s end. ${tail}`
  },
  /** The sale drawer's read-back for a loan whose last payment comes after the sale year (b9-56, the loan half's review). */
  homeSaleLoanRunsPast: (name: string, year: number): string =>
    `“${name}” still has payments after ${year}. If it’s on this home, set its early payoff year to ${year} on Net Worth, or they keep coming after the sale.`,
  /** R11's housing sentence, by route (`year` null until the drawer has one); gap 4's `budgetDateRouteEndNote` the pattern. */
  homeSaleHousingLine: (year: number | null, dateRoute: boolean): string =>
    `Selling a home can end some housing costs, such as property tax or home insurance, and start others, such as rent or a retirement community’s monthly fee. The answer doesn’t change your spending when the home sells: change those costs, or add new ones, in Expenses.${
      dateRoute
        ? ` A spending line’s years count from when work stops, so a line can’t yet be set to start or end in ${year === null ? 'the year it closes' : year}, and it may start or end in a different year on each stop the answer tries.`
        : ''
    }`,
  /** R15 on a sale's card (`OneTimeFlagKind` in `src/store/staleness.ts`): never "delete" (U10's review). With money kept,
   *  dated before the save year… */
  homeSaleFlagOpenBefore: (saveYear: number): string =>
    `Your account balances are from ${saveYear}, after this sale’s year. If it had closed by then, open it and say so: its money then counts once, and its tax still counts.`,
  /** …dated in the save year (balances entered then)… */
  homeSaleFlagOpenInYear: (saveYear: number): string =>
    `Your account balances are from ${saveYear}, this sale’s year. If it closed before you entered them, open it and say so: its money then counts once, and its tax still counts.`,
  /** …and counting $0 kept, dated before the save year: only its tax can count twice (no remedy yet: the register's
   *  *A closed home sale whose tax was paid…*). The drawer shows it too. */
  homeSaleFlagTax: (saveYear: number): string =>
    `Your account balances are from ${saveYear}, after this sale’s year. If you entered them after paying the tax on this sale, they already hold that payment, and the plan counts that tax twice.`,
  /** Settings' sale line (R14; the plan's U11 step 5), the exclusion's two amounts from `homeSaleExclusion`. */
  settingsOneTimeSaleLine: (joint: string, single: string): string =>
    `A home sale’s gain is what it sells for less what you paid. For a main home this tool leaves part of it out of tax: $${joint} while you’re both living and in the first year one of you is on your own, and $${single} after that. The rest is taxed in the sale’s year as a long-term capital gain. Those amounts and what you paid are fixed dollars, so as prices rise they leave out less. For a survivor the law can leave out $${joint} for a sale up to 2 years after a death, and it resets the late spouse’s half of the home to its value at that time; this tool does neither, so a survivor’s taxed gain can read high.`,
  /** Settings → Tax Assumptions' surtax row (the surtax build's U5, KTD11): the rate and the two statute lines read from
   *  `niit.value` by the caller, never typed here (the shape gate's inlined-values list leaves these figures out as too
   *  common, so nothing else would catch a drift). A sentence saying when dividends or interest are taxed was withdrawn on
   *  2026-10-20/21, when a cold reader took it as a tax rule while the engine charged no yield (the register's yield
   *  entry); since the yearly yield build's U4 the yield is charged each year, and its U5 names it in the list here, with
   *  the "Interest and dividends" row below saying how it is figured. */
  assumptionInvestmentTaxLine: (rate: string, joint: string, single: string): string =>
    `Federal tax includes the ${rate}% tax on investment income once your income for the year passes $${joint} for the two of you together (one line for the couple, not one each), or $${single} once one of you is on your own. That income is everything taxed in the year, before deductions: pay, pensions, the taxed part of Social Security and of money taken from retirement accounts (conversions to a Roth included), investment income, and any other taxed income. The tax is charged on whichever is smaller: your investment income, or how far your income goes past that line. Those two lines are set by law and don’t rise with prices, so in today’s dollars they fall a little each year. Investment income here means gains on what’s sold from a taxable account, the interest and dividends your brokerage accounts pay each year, the taxed part of a home sale’s gain, rent, the taxed part of an annuity bought with after-tax money, the investment income you enter for a working year, and any income entered as “Other”. The tool doesn’t ask what “Other” income is, so if it isn’t investment income, this tax can read high. Money taken from retirement accounts is never investment income.`,
  /** Settings → Tax Assumptions' "Interest and dividends" row (the yearly yield build's U5, R17), after the surtax row: how
   *  the yield is figured and that its rates and the mix are held. `date` is the yield table's as-of date, read from the
   *  table by the caller, never typed here. PILOT-DRAFTED, shipped flagged. The U6 fix round: `mix`, the blend the estimate
   *  reads in whole percents (null where it does not resolve: the producer then reads all bonds); `rates`, the table's
   *  three yields (M4, M5, M30); which way the estimate and the hold cut (M4, M31); what tax-exempt interest counts toward
   *  (M33). */
  assumptionYieldLine: (date: string, mix: YieldMixWords | null, rates: YieldMixWords): string =>
    `Each year the tool counts the interest and dividends your brokerage accounts pay, taxes them that year, and adds them back to the account as if reinvested. Where you’ve added an account’s 1099 forms, it uses those figures. Otherwise it estimates them from the mix across all your accounts together${mix === null ? ' (until every account’s mix is entered, it reads all of it as bonds)' : `, today about ${mix.stock}% stocks, ${mix.bond}% bonds and ${mix.cash}% cash`}, not each account’s own mix, at what three funds paid in the year to ${date}: about ${rates.stock}% a year for a U.S. stock fund, ${rates.bond}% for a bond fund and ${rates.cash}% for a money-market fund. That estimate can be off either way: low for an account holding foreign-stock funds, funds that pay out gains, or more of your bonds and cash than your other accounts do; high for one holding less of them. It holds those funds’ yields and your mix where they are today for the whole plan; which way yields will go can’t be known. An account’s forms are held too, as a share of its balance, so a one-time payout in their year counts again every year and the income reads high. Money the plan itself moves into a brokerage account, such as required withdrawals you don’t spend, is estimated the same way. Tax-exempt interest isn’t taxed, but it does raise the income that sets the marketplace discount, the Medicare surcharge and how much of Social Security is taxed. The tool sees it only from an account’s forms; without them, the estimate treats all bond interest as taxed.`,
  /** The account drawer's 1099 section (the yearly yield build's U5, R14): its heading and the December balance's label,
   *  each naming the forms' tax year (a choice of the two before the year the balances are entered). */
  yieldFormHeading: (year: number): string => `From your ${year} 1099 forms (optional)`,
  yieldFormBalanceLabel: (year: number): string => `This account’s balance on December 31, ${year}`,
  /** The help under the December balance box (the U6 fix round, M13): where the figure is found and what it is for. */
  yieldFormBalanceHelp: (year: number): string =>
    `From your December ${year} statement; the 1099 forms don’t show it. The tool divides each box above by it to get a yearly rate, then applies that rate to this account’s balance each year.`,
  /** Save's refusal of a December balance under the floor every rate divides by (`YIELD_FORM_MIN_DECEMBER_BALANCE`, the
   *  codec's own), the floor pre-formatted bare of "$". */
  errYieldFormBalanceUnder: (floor: string): string => `Each figure above is read against this balance, so it needs to be at least $${floor}.`,
  /** The drawer's dollar sentence above the form on the estimate (R14; the U6 fix round's M4, M5, M30): today's balance,
   *  the producer's amount (`yieldDollars.ts`) and the blended rate it came from, the mix that rate uses (the blend over
   *  every entered account, `householdYieldMix`, the same one the plan grows them at) in whole percents, whether that
   *  mix is this account's own, the table's date, and which ways the estimate can miss. Every figure pre-formatted by the
   *  caller, bare of "$" and "%". */
  accountYieldEstimate: (p: {
    readonly balance: string
    readonly amount: string
    readonly rate: string
    readonly mix: YieldMixWords
    readonly own: boolean
    readonly date: string
  }): string =>
    `At today’s balance of $${p.balance}, this account would pay about $${p.amount} a year in interest and dividends, about ${p.rate}% of the balance. That’s an estimate from the mix across all your accounts together, about ${p.mix.stock}% stocks, ${p.mix.bond}% bonds and ${p.mix.cash}% cash${p.own ? ', the same as this account’s own mix' : ', not this account’s own mix'}, at what a U.S. stock fund, a bond fund and a money-market fund paid in the year to ${p.date}. It can be off either way: ${p.own ? 'low if this account holds foreign-stock funds or funds that pay out gains, high if its funds pay less than those three' : 'low for an account holding foreign-stock funds, funds that pay out gains, or more of your bonds and cash than your other accounts do; high for one holding less of them'}. Adding this account’s year-end tax forms below would use its own figures instead.`,
  /** The drawer's dollar sentence on a complete form (M11): what the forms show paid, each part above $0 (`parts`, the
   *  `yieldPart*` slots), on the December balance, scaled to today's. `total` is the forms' rates times the December
   *  balance (box 1a holds 1b, so 1b is never added twice); `amount`, the producer's figure at today's balance. */
  accountYieldTyped: (p: {
    readonly year: number
    readonly total: string
    readonly parts: readonly string[]
    readonly december: string
    readonly today: string
    readonly amount: string
  }): string =>
    `Your ${p.year} forms show $${p.total} paid in the year: ${andList(p.parts)}. That was on a balance of $${p.december} on December 31, ${p.year}. At today’s balance of $${p.today}, that’s about $${p.amount} a year.`,
  /** The typed sentence's parts (M11), each pre-formatted bare of "$": dividends with the qualified part box 1a already
   *  holds (null where box 1b is $0), capital-gain distributions, interest, Treasury interest, tax-exempt interest. */
  yieldPartDividends: (amount: string, qualified: string | null): string =>
    qualified === null ? `$${amount} of dividends (box 1a)` : `$${amount} of dividends (box 1a, which already includes the $${qualified} of qualified dividends)`,
  yieldPartCapitalGains: (amount: string): string => `$${amount} of capital gain distributions (box 2a)`,
  yieldPartInterest: (amount: string): string => `$${amount} of interest`,
  yieldPartTreasury: (amount: string): string => `$${amount} of Treasury interest`,
  yieldPartTaxFree: (amount: string): string => `$${amount} of tax-exempt interest`,
  /** The drawer's sentence while the form is partly typed or refused (M12), so a figure stays on screen. A refused Save
   *  writes nothing, so what the plan reads depends on what is saved: no saved form, the estimate (`amount` at today's
   *  balance); a saved form being re-edited, those saved forms (`saved`, their year and amount), with the estimate a
   *  blank form would use beside it (`estimate`, null where the mix does not resolve). */
  accountYieldPartialEstimate: (amount: string): string =>
    `Until every box is filled in and saved, this account stays on the estimate: about $${amount} a year at today’s balance.`,
  accountYieldPartialSaved: (year: number, saved: string, estimate: string | null): string =>
    `Until every box is filled in and saved, the plan keeps your saved ${year} forms: about $${saved} a year at today’s balance.${estimate === null ? '' : ` With every box left blank, it would use the estimate instead: about $${estimate} a year.`}`,
  /** The estimate line (KTD11) on the marketplace fact, the Medicare step card and Tax → Details' Medicare note, beside its
   *  link (`copy.yieldEstimateAdd`): `whose` is the account owner's possessive ("your", "Sam’s"); `holding`, the account's
   *  balance today, pre-formatted bare of "$", where that owner holds more than one brokerage account (null otherwise), so
   *  two lines never read alike; `amount` (M6), the drawer's own figure at today's balance (`yieldDollars.ts`), null where
   *  the mix does not resolve or it rounds to $0. */
  yieldEstimateLine: (whose: string, holding: string | null, amount: string | null): string =>
    amount === null
      ? `This counts an estimate of what ${whose} brokerage account${holding === null ? '' : ` holding $${holding}`} pays in interest and dividends each year. Adding its year-end tax forms would use the account’s own figures instead.`
      : `This counts an estimate that ${whose} brokerage account${holding === null ? '' : ` holding $${holding}`} pays about $${amount} a year in interest and dividends at today’s balance. Adding its year-end tax forms would use the account’s own figures instead.`,
  /** The source line once an account's forms are saved (M10), in the estimate line's place, beside its link
   *  (`copy.yieldTypedChange`): the forms' tax year and the drawer's own figure at today's balance (null where it rounds
   *  to $0); `whose` and `holding` as the estimate line's. */
  yieldTypedLine: (whose: string, holding: string | null, year: number, amount: string | null): string =>
    `This counts the ${year} tax forms of ${whose} brokerage account${holding === null ? '' : ` holding $${holding}`}${amount === null ? '.' : `: about $${amount} a year in interest and dividends at today’s balance.`}`,
  /** Settings' line for one sale: open, with what it keeps; closed (R17), with no amount. */
  settingsHomeSaleValue: (name: string, year: number, kept: string | null): string =>
    kept === null ? `${name}: a home sale that closed in ${year}` : `${name}: a home sale in ${year}, keeping $${kept}`,
  // --- U7 verdict grammar (the confidence statement's magnitude clause) -----------------
  // The second line of the verdict, keyed off the engine's dollar DIRECTION
  // (DollarAdjustment.direction — NEVER re-derived UI-side) + its $/month figures, each pre-formatted
  // by the caller (`verdictSentence.ts`): the entered spend humane-rounded (`formatPerMonth`), the
  // spend solve's F exact, never re-rounded (`formatSolvedSpend`). Voice is
  // permissive/probabilistic (R12) — a possibility, never an imperative ("there looks to be
  // room" / "would …", never "trim" / "you should"). The amount enters through the slot, so the
  // copyGuard's free-numeral scan never sees a hardcoded quantitative claim. First-draft strings
  // — exact wording is the N=1 cold-read's call (the surface that consumes these is U7 item d).
  // THE PLAN'S RULES (council wf_22c66859-ea9, b9-cloud-31; words flagged for Briggsy's read): every room and trim form
  // that claims room or a target takes an optional last `rules` argument, and where a side on screen runs subsidy rules
  // other than the plan's (the rules line's door opens current law beside a plan that assumes the bigger discount), it
  // opens with the plan's rules: "Under the bigger discount your plan assumes, there looks to be room…" (measured on
  // `healthnc`: the plan's edge $6,900, current law's $6,800). Absent, each form is byte-identical (Snapshot, the
  // assumption panel's echo, every frame whose two sides share rules). `verdictRoomSurvivorShort` takes none, as ruled:
  // it only DENIES room. Where the plan assumes the bigger discount, its denial holds under current law too (premiums
  // there are never lower). Where the plan is on current law beside the bigger discount, the denial may not hold under
  // the bigger discount, but it is the plan's own reading under the law as it stands, and a reader who carries it across
  // sees less room, never more (the review wf_ab803c76-19b; the council's "minor open split"). A stopgap: the Tier 0
  // *The room in a frame that changes the subsidy rules is the plan's alone…* is its build.
  /** direction 'room' — even the conservative future leaves a surplus (over-funded / on-track). FIGURE-LESS
   *  since 2026-09-26 (the trim clause's law, council wf_8c2ece49-79a): the engine's room figure is a
   *  heuristic (`confidence.ts` `buildDollar`: 4 % of the bad-decile terminal ÷ 12), never a solve — and
   *  measured through the real pipeline it OVERSOLD: the shipped `surplus` seed (over-funded, $5,000 a
   *  month) was quoted "room for about $7,470 more", and at $12,470 the engine rates it BORDERLINE 8/10
   *  (`retired` at $5,000 / $5,500 the same). So only the entered spend rides, and the sentence names
   *  the size as unworked. Since the spend solve shipped (`spendSolve.ts`, 2026-09-26) this is the
   *  UNSIZED fallback: `verdictSentence.ts` renders it whenever `spendClauseFor` yields no clause (the
   *  lane idle, a held word, a mismatched direction) or an unsized reason that does not deny room
   *  (`budget-governed`, `non-monotone`, `unbracketed`, `below-grid` — the lane sized no figure, not
   *  that there is none); `within-a-step` and `survivor-short` get their own room-denying forms below. */
  verdictRoomClause: (spendFormatted: string, firstYear = '', rules?: VerdictRules, rule?: string): string =>
    underPlanRules(asEnteredHead(`There looks to be room to spend more than $${spendFormatted} a month${firstYear}. This answer doesn’t work out how much more.`, rule), rules),
  /** 'room' while the spend solve is IN FLIGHT — the first sentence alone (council wf_faa1af2d-052:
   *  the shipped "doesn't work out" tail would read falsely final while the figure is coming). */
  verdictRoomLead: (spendFormatted: string, firstYear = '', rules?: VerdictRules, rule?: string): string =>
    underPlanRules(asEnteredHead(`There looks to be room to spend more than $${spendFormatted} a month${firstYear}.`, rule), rules),
  /** 'room', UNSIZED because the headroom is under one $100 step (`spendSolve` `within-a-step`: the
   *  entered spend passes, a run one step above it FAILED — both run). The shipped fallback's "room to
   *  spend more" oversold a sub-$100 margin (the register's Tier 0 room sentence), so this form claims
   *  NO room and quotes no step: the edge is a reading, never a figure. PILOT-DRAFTED, RULED by
   *  Briggsy's cold read of `seed:steer` 2026-09-27 (taste-corpus E19) — they stand. */
  verdictRoomWithinStep: (spendFormatted: string, firstYear = '', rules?: VerdictRules, rule?: string): string =>
    underPlanRules(asEnteredHead(`Spending more than $${spendFormatted} a month${firstYear === '' ? '' : `${firstYear},`} would start to sit close to the line.`, rule), rules),
  /** 'room', UNSIZED because the survivor reading at the entered spend is not on track
   *  (`spendSolve` `survivor-short`): the joint reading has room, the one-of-you reading does not, so
   *  the lane quotes no more — and the shipped fallback invited more spending to exactly the household
   *  the survivor law protects. Claims no room. PILOT DRAFT — the words are Briggsy's. */
  verdictRoomSurvivorShort: (spendFormatted: string, firstYear = '', rule?: string): string =>
    asEnteredHead(`At $${spendFormatted} a month${firstYear}, your plan would not read on track for one of you on your own. So this answer doesn’t suggest spending more.`, rule),
  /** 'room' SIZED by the spend solve (spendSolve.ts): F is the $100-grid EDGE the engine still reads as
   *  on track with room — a run AT F passed and a run a step above FAILED (both run; the highest passing
   *  spend under the pre-scan's monotonicity check, which refuses a non-monotone scan). The edge
   *  is NAMED (the Hawk's veto: never an on-track claim at the edge without it). The council's duration
   *  phrase ("held every year in today's dollars") was CUT on Briggsy's ruling, 2026-09-26 ("too
   *  wordy"; he also declined the two-word "every year") — never re-add it without his read. */
  verdictRoomSized: (spendFormatted: string, solvedFormatted: string, firstYear = '', rules?: VerdictRules, rule?: string): string =>
    underPlanRules(
      asEnteredHead(
        `There looks to be room to spend more than $${spendFormatted} a month${firstYear}. At about $${solvedFormatted} a month, your plan would still read on track. Above that, it starts to sit close to the line.`,
        rule,
      ),
      rules,
    ),
  /** direction 'trim' — off-track. FIGURE-LESS since 2026-09-25 (council wf_8c2ece49-79a, Tier 0): the
   *  engine's trim magnitude is a coarse proxy (`confidence.ts` `buildDollar`: −spend × the gap below
   *  on-track), never a solve — and on the `retired` worsened frame it was WRONG by ~2×: it quoted
   *  "$2,800 instead of $10,000" when the engine's own run rates $2,800 OVER-FUNDED and the on-track
   *  floor sits near $6,500. Briggsy's cold read took the old sentence as "they'd be ok" (cold-read log
   *  2026-09-25; taste-corpus rule 15 + E17: a dollar-precise ask beside an unpriced payoff reads as
   *  sufficiency). So the clause quotes ONLY the spend they entered (a fact of the run, never a reading)
   *  and names what it has NOT worked out. No target, no delta, no odds after, no duration. Since the
   *  spend solve shipped (`spendSolve.ts`, 2026-09-26) this is the UNSIZED fallback; the solved form is
   *  `verdictTrimSized`, the in-flight one `verdictTrimLead`. The already-failing case keeps its own
   *  `verdictRethinkClause` (Council 2026-06-29). */
  verdictTrimClause: (spendFormatted: string, firstYear = '', rules?: VerdictRules, rule?: string): string =>
    underPlanRules(
      asEnteredHead(`Spending less than $${spendFormatted} a month${firstYear === '' ? '' : `${firstYear},`} would let your plan cover more futures. This answer doesn’t work out how much less.`, rule),
      rules,
    ),
  /** 'trim' while the spend solve is IN FLIGHT — the first sentence alone (see verdictRoomLead). */
  verdictTrimLead: (spendFormatted: string, firstYear = '', rules?: VerdictRules, rule?: string): string =>
    underPlanRules(asEnteredHead(`Spending less than $${spendFormatted} a month${firstYear === '' ? '' : `${firstYear},`} would let your plan cover more futures.`, rule), rules),
  /** 'trim' SIZED by the spend solve — the same verified F as verdictRoomSized, but TWO sentences, never
   *  the room sentence's third. Its tail ("Above that, it starts to sit close to the line.") was CUT on
   *  Briggsy's ruling, 2026-10-14 (b9-toronto1), on the register's *The trim sentence ends "Above that…"*
   *  entry: the sized form renders only when the ENTERED spend reads off-track (`trim` ≡ off-track, and
   *  sized needs shown ≡ raw), so "above F" always spans the household's own spend and read softer than
   *  the Off-track heading (measured `wf_cddde314-d13`: on `healthgap` the entered $6,500 is the only
   *  off-track point on the $100 grid over ($5,200, $6,500]). The Hawk's veto is untouched — it governs
   *  the TARGET (F reads `room`, never the bare 0.85 edge; `spendSolve.ts`), and the room sentence keeps
   *  its named edge. Never re-add a tail here without his read. */
  verdictTrimSized: (spendFormatted: string, solvedFormatted: string, firstYear = '', rules?: VerdictRules, rule?: string): string =>
    underPlanRules(
      asEnteredHead(
        `Spending less than $${spendFormatted} a month${firstYear === '' ? '' : `${firstYear},`} would let your plan cover more futures. At about $${solvedFormatted} a month, it would read on track.`,
        rule,
      ),
      rules,
    ),
  /** Gap 4's U15 (R12's repeat half): the quoted monthly spend is the first year's whenever a line that repeats is charged
   *  in it (a year-0 car read as every year's spending is the rosy side), so the clause says so right after "$X a month",
   *  with the repeat inside it ("$9,833 a month in your first year, with “A new car” at $40,000 in it, which comes back
   *  every 5 years"). Each clause slot above takes it as its optional last argument (empty: the clause as it was). Inside
   *  the sentence, never a sentence of its own: a second sentence re-quoting the figure pushed the R13 caveat 2 px out of
   *  his window on the widest names (`e2e/rc-screens.spec.ts`, Gap 4 · U15). */
  verdictFirstYear: (name: string, amountFormatted: string, everyYears: number, more: number): string =>
    ` in your first year, with “${name}” at $${amountFormatted} in it, which comes back every ${everyYears}\u00a0years` +
    (more === 0 ? '' : `, and ${more} more ${more === 1 ? 'line that repeats' : 'lines that repeat'}`),
  /** Gap 4's U13 (R12's loan half): the quoted spend never holds a loan (the spend solve moves the spending alone, and
   *  every loan is charged on its own, KTD8), so the clause says the loan payments come on top of it, through the last
   *  year any of them runs (`loansBesideSpending`). It rides right after the figure and any first-year words, inside the
   *  sentence, as `verdictFirstYear` does (insight 097: a second sentence would re-quote the figure). The plan's own form
   *  ("besides your loan payments until 2055"): naming each loan put the R13 caveat 26 px below his window on
   *  `surpluswidestrelief` with two 20-character names (the U13 fit arm), and "your loan payments" is true of every loan
   *  entered; the leave-out words name each one. `lastYear` null: a payment that never ends (refused by the drawer), so no
   *  year is said. Each clause slot takes it inside its `firstYear` argument. */
  verdictLoans: (lastYear: number | null): string => `, on top of your loan payments${lastYear === null ? '' : ` through ${lastYear}`}`,
  /** direction 'rethink' — already-failing (0 of 10, unfundable from the start). FIGURE-LESS and
   *  LEVER-AGNOSTIC (it also renders for an already-RETIRED household, so it names no accumulation
   *  lever): the shortfall is structural, not a trim away — a single sufficient-sounding figure here
   *  is the calm-but-wrong sin (R25). First-draft string — exact word-pick is the N=1 cold-read's call
   *  (`?seed=failing`). catastrophe-gated via copyGuard `isMortalityKey`. */
  verdictRethinkClause: (): string =>
    `As it stands, your plan runs short from the start — closing that gap takes more than trimming the budget.`,
  /** direction 'on-the-line' — borderline (or on-track with a rough downside); no figure. Every verdict clause names
   *  "your plan", never "it" or "this plan": since Act 6 · RC5 Probability can show two kept what-ifs side by side with
   *  neither half your plan, and the clause (always the plan's own reading) sits beside them (insight 160). `asEntered`
   *  (U10's walk, C-W7): the plan holds a spending style, and the clause reads it with spending as entered, said so (on the
   *  phone it followed "Your plan, with Floor and Ceiling: better than 9 in 10"). */
  verdictHoldClause: (asEntered = false): string =>
    asEntered ? `With spending as entered, your plan sits close to the line — small changes tip it either way.` : `Your plan sits close to the line — small changes tip it either way.`,
  /** The survivor income step-down, told as a plain $ drop (R17/R40) — the PRE-TAX monthly
   *  non-portfolio income that ends at the first death (one Social Security benefit + any of the
   *  deceased's ongoing/earned income). The MFJ→single bracket shift is flagged SEPARATELY (its
   *  after-tax sign is household-dependent, so it is never an ambiguous tax delta folded into $X —
   *  see model.ts §SurvivorConditioned). Consumed by SurvivorReadout (U7 e2); the engine surface
   *  (e1/e1b/e1c) is BUILT + adversarially verified (2026-06-27) and $X enters pre-formatted. NO
   *  "widow's penalty" jargon (copyGuard catastrophe-lexicon, survivor-scoped): the calm framing is
   *  "on your own", one Social Security benefit ends, and the brackets become a single filer's.
   *  COLD-READ RESOLVED (2026-06-27): the tax shift is its OWN sentence (not appositive to $X), so $X
   *  reads cleanly as the pre-tax income drop — the em-dash now binds only to the SS income cause, not
   *  the (excluded) tax effect. The "one Social Security benefit ends" attribution is kept
   *  median-scoped for v1 (the representative retired household; $X also covers any lost
   *  pension/earned income, the minority case). D2 shipped 2026-06-28 and the revisit never ran —
   *  it is an OPEN register entry ("The survivor step-down attribution"); a household whose cliff is
   *  mostly a lost pension reads this sentence wrong until it lands. */
  verdictSurvivorStepDown: (perMonthDropFormatted: string): string =>
    `If one of you is on your own later, the household’s monthly income steps down about ~$${perMonthDropFormatted} — as one Social Security benefit ends. Taxes also move to a single filer’s brackets.`,
  /** The survivor card's SPENDING BASIS — HIS sentence, RULED by Briggsy 2026-10-14 (b9-toronto1, "All three
   *  recs") on the register's Tier 1 *The survivor card's "still covers you" never says what spending it
   *  assumes…* (filed by the 2026-10-09 survivor-medical Caddie walk, wf_c275da70-4d8; measured
   *  wf_cddde314-d13). "Still covers you" was read on the couple's spend; the engine models the survivor's
   *  — so the card names it, beside the couple's, in dollars. Both figures are the ENGINE'S year-0 spend
   *  (`SurvivorReading.spendingBasis`, read off `cashTermsForYear` itself), pre-formatted by
   *  `formatPerMonth` — NEVER a share: "three-quarters" / "75 %" is false on an itemized household (87.7 %
   *  on `budget`). NEITHER figure includes health-insurance premiums (ACA, Medicare, IRMAA are priced on
   *  top — `spendHelp` tells the household to leave them out), so this line must never grow an "all in" /
   *  "everything" / "including" word. "today" scopes the COUPLE'S figure (year 0); the survivor's is the
   *  spend the verdict assumes. Consumed by SurvivorReadout, directly after the coverage reading it
   *  qualifies ("This" binds to it). Never reword without his read. */
  verdictSurvivorSpendBasis: (survivorPerMonthFormatted: string, couplePerMonthFormatted: string): string =>
    `This assumes about $${survivorPerMonthFormatted} a month of spending on your own (today: $${couplePerMonthFormatted} together).`,

  // --- P3·U10 — the two-futures delta readouts (R10/R12: the survivor's number, natural-frequency
  // FIRST, the "~N years" a hedged secondary, N ≤ 0 a calm in-frame state — never suppressed and
  // never a bald deterministic claim). Every template wears its hedge by construction; the odds
  // phrases arrive pre-rendered through slots.xOfTen and DELIBERATELY speak the conservative
  // count — the engine clamps each arm's emitted count to ≤ 9, so the ceiling proportion never
  // renders in a delta line (an over-funded arm reads "9 of 10"; the STATE rider carries the
  // move — council 2026-07-18 Q4b ratified the count). FIRST-DRAFT — the cold-read's call. ---
  /** The sequencing delta line — same grammar, the order as the subject. */
  sequencingDelta: (withOdds: string, withoutOdds: string): string =>
    `With this order, the money could last in about ${withOdds} futures instead of ${withoutOdds}.`,
  /** The user-echoed conversion plan (their own figures back at them — an echo, not a claim).
   *  THE START SPEAKS THE CALENDAR YEAR (U17 §S1, council wf_f4ced3c8-2f6): `startYearOffset` is
   *  sim-year-0-indexed, so the old "starting in about N years" misstated the start by exactly
   *  the plan clock on any aged vault. The calendar year is wall-time-stable — the sentence stays
   *  true no matter what day it is read. `startPassed` picks the tense: a start already behind
   *  the wall clock reads "started in", never a future-tense claim about a passed date (the U17
   *  dead-copy law). Both args arrive from `rothPlanStartFor` — the ONE derivation
   *  (bandAnnotations.ts); render sites never re-type the year arithmetic. */
  /*  SECOND SPEECH ACT SINCE 2026-08-05 — it now also states the RECOMMENDED schedule on the
   *  winning-plan card (`recommendActionConversionLabel`). The sentence is speech-act-NEUTRAL (it
   *  describes a schedule; it neither claims the reader chose it nor tells them to), so one
   *  vocabulary serves both — which is the point: a second phrasing for the same fact would be the
   *  second-vocabulary breach the one-honest-home law forbids. WHAT DIFFERS IS THE DIALECT OF THE
   *  AMOUNT, and it must: the echo sites pass the household's own figure through the intake layer's
   *  exact `formatMoney`, while the card passes the solver's through `formatActionableDollar`, which
   *  ROUNDS DOWN so a re-typed figure can never cross the rail its candidate was anchored under.
   *  Never swap them (money.ts states the provenance split in full). */
  rothPlanEcho: (amountFormatted: string, startYear: number, startPassed: boolean, years: number): string => {
    const start = startPassed ? `started in ${startYear}` : `starting in ${startYear}`
    return `Converting ~$${amountFormatted} a year for ${years} year${years === 1 ? '' : 's'}, ${start}.`
  },

  /** The winning-plan card's conversion row when the crowned plan converts NOTHING and the household
   *  DOES — i.e. the recommendation is to take their standing lever back out. Silence here would be
   *  the calm-but-wrong reading: on `?seed=health`'s leave-more solve the winner and the baseline run
   *  the SAME withdrawal order, so the conversion is the entire recommendation, and a card that showed
   *  only the order row would say nothing at all while looking complete.
   *  THE FIGURE IS THEIRS, SO IT RENDERS EXACTLY (`formatEnteredDollar`) — flooring the reader's own
   *  typed number on a surface that calls it their plan is a misquote (money.ts, the provenance split).
   *  Names the live vocabulary the Roth sheet already uses for this move (`leverRothRemove`, "Take the
   *  conversion back out") rather than minting a second way to say it — but in the THIRD person, since
   *  this card carries no control and must promise only what exists (insight 100).
   *  ⚑ TENSELESS ABOUT THEIR SCHEDULE (corrected 2026-08-05, ultramode P2): it used to say their plan
   *  "converts ~$X a year TODAY", which is false in both directions — their standing lever may start in
   *  a FUTURE year, or may have ELAPSED entirely (`years` past the horizon is inert). This states what
   *  their PLAN CONTAINS, which is true whenever the arm can render at all. The sibling
   *  `leverRothAlreadyApplied` below records the same trap on the same field. */
  rothPlanTakenOut: (theirAmountFormatted: string): string =>
    `None. Your plan has a ~$${theirAmountFormatted} a year conversion in it, and this one takes that back out.`,

  /** The winning-plan card's second conversion line when BOTH plans convert and the schedules differ.
   *  `applyCandidate` strips the base's conversions before installing the candidate's, so the crowned
   *  amount REPLACES theirs — without this line the row reads as an addition, which is the design
   *  panel's problem 2 exactly. Their figure again renders EXACTLY (`formatEnteredDollar`).
   *  Quotes only the AMOUNT, never their window: `years` carries no upper bound in the codec or the
   *  lever and the engine truncates past the horizon, so a household's nominal 40-year plan against a
   *  25-year horizon would quote a length nothing was priced over.
   *  ⚑ TENSELESS, same correction as the sibling above: "your plan converts … today" was false for a
   *  future-start or already-elapsed schedule. And it renders ONLY when the two amounts DISPLAY
   *  differently — see `winnerActionView`, where the floored crowned figure and this exact one can land
   *  on the same string and would otherwise announce a change the reader cannot see. */
  rothPlanReplaces: (theirAmountFormatted: string): string =>
    `That replaces the ~$${theirAmountFormatted} a year already in your plan.`,

  /**
   * THE CROWNED conversion schedule — the winning-plan card's own sentence, and NOT `rothPlanEcho`.
   *
   * ⚠️ THE REUSE WAS THE BUG (ultramode 2026-08-05, seven lenses converged; P1). `rothPlanEcho` echoes
   * a schedule the household OWNS, so its passed arm — "started in 2026" — is TRUE there. The card
   * describes a plan they have NEVER ADOPTED, and every grid conversion anchors at `startYearOffset: 0`
   * (the plan's BUILD year), so `offsetHasPassed(0, yearsSincePlanBuilt)` is true on ANY vault more than
   * a year old — i.e. every ordinary returning household was told a recommendation was already under
   * way. Worse, `RothLever` REFUSES a passed start (`complete()` returns null), so the one control that
   * could enact it rejects the very year the card named. Same words, different speech act, opposite
   * truth value: that is why one honest home splits in two here rather than one vocabulary stretching.
   *
   * BOTH ARMS ARE TRUE. The un-passed arm is the echo's wording verbatim (nothing was wrong with it).
   * The passed arm makes NO commencement claim: it states the window's LENGTH and says what the window
   * is counted from (or, for a ONE-year window, which year it is), which holds whatever the wall clock
   * reads. Two sentences, one fact each — the em-dash apposition that would have fitted it on one line
   * is banned on load-bearing figures.
   *
   * NUMBER AGREEMENT (2026-09-04): the passed arm's second sentence used to hardcode the plural "Those
   * years are counted from…" after a correctly-singular "for 1 year" — live for every at/past-RMD
   * household on an aged vault (`conversionWindowFor` clamps the window to ≥ 1 year), and no test
   * covered `years: 1, passed: true`. The singular keeps the SAME vocabulary ("the first year of this
   * plan") so no second phrasing is minted for one fact.
   */
  rothPlanRanked: (
    amountFormatted: string,
    years: number,
    firstYear: number,
    firstYearPassed: boolean,
  ): string => {
    const window = `Converting ~$${amountFormatted} a year for ${years} year${years === 1 ? '' : 's'}`
    if (!firstYearPassed) return `${window}, starting in ${firstYear}.`
    return years === 1
      ? `${window}. That year is ${firstYear}, the first year of this plan.`
      : `${window}. Those years are counted from ${firstYear}, the first year of this plan.`
  },

  /** Gap 6's LINE plan (KTD11): the line and the years the plan fills to it, never an amount (no amount exists until the
   *  engine sizes each year). Settings' echo, and the Winner card's sentence when the crowned plan is the household's own
   *  line plan (one vocabulary: a line plan's words carry no start tense, so the echo/ranked split does not arise). The
   *  years come from the committed answer's rows through the ONE helper (`rothLinePlan.lineFillYears`): `null` when the
   *  rows are not in hand (no committed reading, or one run under another plan), so no year is named; empty when no year
   *  of the plan has the line (KTD12, the engine converts $0 there). `none` (gap 6's U11): the years that have the line
   *  but convert nothing (`rothLinePlan.lineYears`), named as such, so the words never say the plan converts in a year it
   *  converts $0. `line` is `conversionLineName`'s. Shipped flagged for Briggsy's read. */
  rothPlanEchoLine: (line: string, years: readonly number[] | null, none: readonly number[] = [], absent: readonly LineAbsentRun[] = []): string => {
    if (years === null) return `Converting as much as can fit under ${line} in each year that has that line.`
    const why = absent.length > 0 ? ` ${slots.linePlanWindowWhy(absent)}` : ''
    if (years.length === 0 && none.length > 0) return `Set to convert as much as can fit under ${line}, but in the steady market it converts nothing in any year of this plan.${why}`
    if (years.length === 0) return `Set to convert as much as can fit under ${line}, but no year of this plan has that line, so it converts nothing.${why}`
    // The years it converts nothing and the years with no line, each by its first year, so the tail reads in calendar order.
    const tail: [number, string][] = [
      ...(none.length > 0 ? [[Math.min(...none), `${lineNoneYearsLead(none)} it converts nothing in the steady market.`] as [number, string]] : []),
      ...absent.map((run): [number, string] => [Math.min(...run.years), lineAbsentSentence(run)]),
    ]
    const rest = tail
      .sort((a, b) => a[0] - b[0])
      .map(([, sentence]) => ` ${sentence}`)
      .join('')
    return `Converting as much as can fit under ${line} ${lineYearsPhrase(years)}.${rest}`
  },
  /** Why a line plan's window runs past its line's years (`rothLinePlan.lineAbsentRuns`; the register's Tier 2 *A line
   *  plan the tray holds…*, its applied-window half), one sentence per reason in calendar order: the echo's tail
   *  (`rothPlanEchoLine`), and the tray's Roth row note beside the plan's own "Starting in which year" and "For how many
   *  years". Named off the `roth` prefix on purpose (`leverRothAlreadyApplied`'s note): each sentence states a fact
   *  the run decided (who is on Medicare, the first bill's year), so the control readouts' hedge would manufacture doubt
   *  the tool does not have. Shipped flagged for Briggsy's read. */
  linePlanWindowWhy: (absent: readonly LineAbsentRun[]): string => absent.map(lineAbsentSentence).join(' '),
  /** A line plan the tray holds, not yet applied, whose window runs past its line's years (`rothLinePlan.heldLineWindow`,
   *  the register entry's held half): the years that HAVE the line, then why the rest have none (`linePlanWindowWhy`'s
   *  sentences). Never "fills" or "converts" in those years: with no run yet, a year whose income is already over the
   *  line would be named as converting (the applied echo's U11 law). The tray's Roth row note. Flagged for Briggsy. */
  linePlanHeldWindow: (line: string, years: readonly number[], absent: readonly LineAbsentRun[]): string =>
    `In this what-if there’s ${line} to fill up to ${lineYearsPhrase(years)}. ${absent.map(lineAbsentSentence).join(' ')}`,
  /** `rothPlanReplaces`'s line twin: the crowned plan converts a grid amount and the household's plan fills to a line,
   *  which the amount replaces (`applyCandidate` strips the base's conversions). Always said: a line and an amount are
   *  never the same plan. Years as `rothPlanEchoLine`'s. */
  rothPlanReplacesLine: (line: string, years: readonly number[] | null): string => {
    if (years === null) return `That replaces the conversions already in your plan, as much as can fit under ${line} in each year that has that line.`
    if (years.length === 0) {
      return `That replaces your plan’s setting to convert as much as can fit under ${line}, which converts nothing in any year of this plan.`
    }
    return `That replaces the conversions already in your plan, as much as can fit under ${line} ${lineYearsPhrase(years)}.`
  },
  /** `rothPlanTakenOut`'s line twin: the crowned plan converts nothing and the household's plan fills to a line. Years as
   *  `rothPlanEchoLine`'s. */
  rothPlanTakenOutLine: (line: string, years: readonly number[] | null): string => {
    if (years === null) return `None. Your plan converts as much as can fit under ${line} in each year that has that line, and this one takes that back out.`
    if (years.length === 0) {
      return `None. Your plan is set to convert as much as can fit under ${line}, which converts nothing in any year of this plan, and this one takes that setting back out.`
    }
    return `None. Your plan converts as much as can fit under ${line} ${lineYearsPhrase(years)}, and this one takes that back out.`
  },

  /** U17 §S6 — THE APPLIED CONVERSION'S OWN PASSED START, STATED RATHER THAN REFUSED.
   *  §S1 shipped a past-start refusal that is right for a year the reader TYPED and wrong for the
   *  household's own executed history: re-opening the door on an applied mid-flight plan fired the
   *  R19 alert at them about their own conversion while the Assumption panel stated the same plan
   *  as live fact one door over (the S6 cold read, Card 3 — "calls the household's own executed
   *  conversion a typo"). This slot is what renders in the refusal's place.
   *
   *  WHY IT CANNOT SAY "under way": `startYearPassed` proves only that the START is behind the wall
   *  clock — a 4-year schedule begun in 2024 is FINISHED by 2029, and "already under way" would be
   *  false there. Every clause here is true whether the schedule is running or complete; deciding
   *  what a mid-flight start MEANS to the engine is the re-anchoring fork FILED at RothLever.tsx:45-46,
   *  and this copy deliberately does not pre-empt it.
   *
   *  IT PROMISES ONLY WHAT EXISTS (insight 100). Apply is genuinely unreachable here — `complete()`
   *  returns null on a passed start — so the sentence names the ONE live control, `leverRothRemove`
   *  ("Take the conversion back out"), which is structurally guaranteed to be on screen beside it
   *  (its render gate `applied !== undefined` is implied by this slot's own gate). It does NOT
   *  invite editing the amount or the window: both fields stay editable in the DOM but cannot
   *  commit while the start is past, and inviting an edit that can't land is the promise/affordance
   *  breach this whole fix exists to close.
   *
   *  NAMING IS DELIBERATE, AND THE GATE SET TURNS ON IT (verified 2026-07-30): `isControlKey` is a
   *  LEAD-prefix `startsWith` over CONTROL_KEY_PREFIXES, which carries `'roth'` — so a `roth*` name
   *  would be control-scoped and require-hedge would FIRE. That would be actively wrong here: the
   *  start year is a known fact read from the reader's own saved plan, and hedging it ("about 2025")
   *  would manufacture uncertainty the tool does not have. `leverRoth*` keeps it on the three
   *  universal gates (no false certainty, no advice verb, no survival claim), which is the correct scope for a
   *  statement of the reader's own history. `copyGuard.test.ts` (its `assumptionRothName` arm) pins this same prefix trap for
   *  `assumptionRothName` — the escape is known, and taken on purpose rather than by accident. */
  leverRothAlreadyApplied: (startYear: number): string =>
    `This conversion is already part of your plan and started in ${startYear}. That’s why it can’t be added again from here — taking it back out is still available below.`,

  // --- P3·U11 — the Healthcare sheet's readout slots (every figure pre-formatted by the chrome;
  // each template wears its hedge by construction — the four U11 prefixes are require-hedge-swept).
  // FIRST-DRAFT craftsman's-lead wording (the cold-read's call). ---
  /** The DATED legislative-status note — read from the LIVE constants at render time, never a
   *  persisted stamp (reVerifyEveryBuild); the date names why the note can go stale. */
  acaCostStatus: (checkedOn: string): string =>
    `Figured under this year’s rules: the enhanced subsidies expired, so help fades as income rises and stops at the cliff. Congress could still restore them — last checked ${checkedOn}.`,
  /** The enhanced-regime variant of the status note (an APPLIED what-if is a hypothesis, never
   *  current law — the ColdStart-restore marker rides this same slot). */
  acaCostStatusEnhanced: (checkedOn: string): string =>
    `Figured as if the bigger marketplace discount returns — a what-if, not current law. Congress may yet restore it; as of the last check, ${checkedOn}, it hadn’t.`,
  /** The OVERDUE variants of the two status notes. Past the re-verify window the recommendation
   *  beside this sheet already refuses to rank ("past their re-check date" — `recHoldAcaUnverified`);
   *  before these keys existed this line went on speaking as though the check were current, so the
   *  sheet that EXPLAINS the healthcare model was the one surface that didn't repeat the warning.
   *  The overdue-ness is attributed to US, never to the reader — there is nothing they can do about
   *  it, and an alarm they cannot act on is just noise. The figures themselves are not disowned:
   *  they remain the last CONFIRMED reading of the rules, which is exactly what they are. */
  acaCostStatusOverdue: (checkedOn: string): string =>
    `Figured under this year’s rules: the enhanced subsidies expired, so help fades as income rises and stops at the cliff. Congress could still restore them — and our check is overdue, last done ${checkedOn}, so these figures are our last confirmed reading of the rules rather than a fresh one.`,
  acaCostStatusEnhancedOverdue: (checkedOn: string): string =>
    `Figured as if the bigger marketplace discount returns — a what-if, not current law. Congress may yet restore it; as of ${checkedOn} it hadn’t, and that check is now overdue, so this what-if rests on our last confirmed reading rather than a fresh one.`,
  /** The middle-of-the-road pre-65 net coverage cost (the empirical median, humane-rounded).
   *  Round 7 (cold-read 2026-07-03: "Household? Where is the number coming from?"): the figure's
   *  SOURCE is named — it is the user's own entered marketplace plan (the household-premium
   *  intake question), net of the computed discount — never a national average. One hedge, "could … ~" (Briggsy
   *  2026-12-09: "around ~" hedged twice; the five `subsidyRegimeCost*` forms went the same way at b9-33). */
  acaCostNet: (amountFormatted: string): string =>
    `Before Medicare, the health plan you entered could run your household ~$${amountFormatted} a year after the income-based discount.`,
  /** The coverage line where the middle-of-the-road path is PAST the marketplace line (the yearly yield build's U6 card,
   *  M17): there the median net premium IS the plan's full price (every credit past the line is 0), so "after the
   *  income-based discount" named a discount the household does not get. The figure is the anchor year's full price, and
   *  the engine ages each person's price along the age curve (`health`: $19,200 in 2026, $20,800 by 2029), so the last
   *  sentence says it climbs (the U6 re-walk, b9-7: "~$19,200 a year" read as every year's price). Each PERSON'S price:
   *  the household's falls the year one of them moves to Medicare (its review's F7). One hedge, as `acaCostNet`. */
  acaCostNetFull: (amountFormatted: string): string =>
    `Before Medicare, the health plan you entered could run your household ~$${amountFormatted} a year. That’s its full price, with no income-based discount: on the middle-of-the-road path your income is past the line where the discount stops. Each person’s price climbs a little each year with age until Medicare.`,
  /** The over-cliff frequency (a per-year FRACTION of futures, never a mean — insight 062).
   *  Takes the UNCLAMPED count: at ≥ 10 the frequency renders the valence-neutral
   *  {@link XOFTEN_CEILING_ADVERSE} via {@link adverseOddsPhrase} — the good-news "better than"
   *  is BANNED on this bad-news fact (a deep-over-cliff household must never read its vanishing
   *  discount as reassurance; council 2026-07-18, the hawk's veto discharged by this template
   *  edit + the ceiling fixture). */
  acaCostCliff: (worstOfTen: number): string =>
    `In ${adverseOddsPhrase(worstOfTen)} futures, a year’s income tips past that line and the year’s discount disappears entirely.`,
  /** The over-cliff odds when the anchor has ALREADY crossed the cliff — no headroom sentence
   *  precedes this fact in that branch, so the cutoff dollar rides inline instead of being
   *  borrowed from a sentence that never renders (Sonnet-5 audit 2026-07-03). Same unclamped
   *  count + adverse ceiling as {@link slots.acaCostCliff}. */
  acaCostCliffOverCliff: (worstOfTen: number, cliffFormatted: string): string =>
    `In ${adverseOddsPhrase(worstOfTen)} futures, a year’s income passes about ~$${cliffFormatted} and that year’s discount disappears entirely.`,
  /** The shadow marginal rate on the next converted dollar (tax + the subsidy it burns).
   *  Cold-read 2026-07-03 rounds 1+2: state the POINT and the DIRECTION plainly — conversions
   *  work AGAINST the discount (his round-2 read had inverted it into "conversions help with
   *  premiums"), and the causal chain is spelled out: converted dollar = income → smaller
   *  discount. Vocabulary rides the intro's "income-based discount", never "marketplace". */
  shadowRateLine: (cents: number): string =>
    `Roth conversions work against that discount: every converted dollar counts as income, and more income means a smaller discount. Around those years, a converted dollar could cost about ${cents}¢ all told — the tax on it, plus the discount lost.`,
  /** The conversion tile where the year is PAST the line and the plan converts in no marketplace year (the U6 card's M1;
   *  where it does, the second run's block prices those years, {@link slots.shadowRateBlockNone} among its arms, since the
   *  U8 review's round 2): no discount is left to lose, so the next converted dollar costs the tax on it alone ("plus the
   *  discount lost" there named a loss the dollar cannot make). */
  shadowRateTaxOnly: (cents: number): string =>
    `Roth conversions work against that discount: every converted dollar counts as income, and more income means a smaller discount. Around those years your income is past the line already, so there’s no discount left to lose, and a converted dollar could cost about ${cents}¢: the tax on it alone.`,
  /** The conversion tile where the household's OWN conversion in the anchor year is what takes that year past the line (the
   *  U6 card's M1): priced as a block, from two runs on the same futures (the year's income tax and net premium, with and
   *  without that conversion). No per-dollar rate (an average over this one amount reads as each dollar's price, while a
   *  smaller conversion that keeps the year under the line costs far less a dollar), and no income figure for the year
   *  without it (subtracting that from the line overstates the room: the conversion's own draws add income too, so the
   *  naive room reads rosy; subtracting the conversion from the over-the-line income reads cautious). With `surcharge` (the
   *  U8 review: the conversion also raises Medicare's income surcharge two years on) the cost is "all told", each part
   *  dated ({@link blockCostAllTold}); without it the words are the ones before it, byte for byte. */
  shadowRateBlock: (convertedFormatted: string, calendarYear: number, costFormatted: string, taxFormatted: string, discountFormatted: string, surcharge?: ConversionSurchargeWords): string =>
    surcharge === undefined
      ? `Roth conversions work against that discount: every converted dollar counts as income, and more income means a smaller discount. Your plan’s ~$${convertedFormatted} conversion in ${calendarYear} is what takes that year past the line; without it, the year would stay under. So that conversion could cost about ~$${costFormatted} in ${calendarYear}: about ~$${taxFormatted} more income tax, and the year’s whole discount, about ~$${discountFormatted}.`
      : `Roth conversions work against that discount: every converted dollar counts as income, and more income means a smaller discount. Your plan’s ~$${convertedFormatted} conversion in ${calendarYear} is what takes that year past the line; without it, the year would stay under. ${blockCostAllTold('that conversion', costFormatted, `in ${calendarYear}`, `about ~$${taxFormatted} more income tax and the year’s whole discount, about ~$${discountFormatted}`, surcharge)}`,
  /** The block where the plan converts in MORE than one marketplace year and, year by year in the middle future, each of
   *  those years' conversion is what takes that year past the line (the U6 re-walk, b9-7: `health` converts $20,000 a year
   *  in 2026 to 2029 and the one-year block priced 2026's alone, ~$13,300 under "in those years", against ~$54,900 for the
   *  four, measured through the app's own calls). The same two-run figure, every one of those years' conversions taken out
   *  together, summed over the years they are made; the first year's share kept, so the one-year figure never vanishes.
   *  "Year by year": the sum adds each year's middle future, a path no one future follows (the fix walk's hunter, H5);
   *  where a crossing year's odds are below 9.5 of 10 the odds line ({@link slots.healthConversionCrossOdds}) follows.
   *  `span` is the composer's phrase ("from 2026 to 2029", "in 2026 and 2027"). One fact per sentence for the totals (the
   *  fix walk's copy-law seat, C2 and C3: "each year’s whole discount, about ~$43,700 in all" read as a yearly figure).
   *  `surcharge`: as on {@link slots.shadowRateBlock}. */
  shadowRateBlockYears: (convertedFormatted: string, span: string, costFormatted: string, taxFormatted: string, discountFormatted: string, firstYear: number, firstCostFormatted: string, surcharge?: ConversionSurchargeWords): string =>
    surcharge === undefined
      ? `Roth conversions work against that discount: every converted dollar counts as income, and more income means a smaller discount. Your plan converts ~$${convertedFormatted} ${span}, and year by year, in the middle future, each year’s conversion is what takes that year past the line; without them, those years would stay under. So those conversions could cost about ~$${costFormatted} ${span}: about ~$${taxFormatted} more income tax and about ~$${discountFormatted} of lost discount. In ${firstYear} alone, the conversion could cost about ~$${firstCostFormatted}, tax and lost discount together.`
      : `Roth conversions work against that discount: every converted dollar counts as income, and more income means a smaller discount. Your plan converts ~$${convertedFormatted} ${span}, and year by year, in the middle future, each year’s conversion is what takes that year past the line; without them, those years would stay under. ${blockCostAllTold('those conversions', costFormatted, span, `about ~$${taxFormatted} more income tax and about ~$${discountFormatted} of lost discount`, surcharge)} In ${firstYear} alone, the conversion could cost about ~$${firstCostFormatted}, tax and lost discount together.`,
  /** The block where the plan converts in more than one marketplace year but only SOME of those conversions take their
   *  year past the line in the middle future (`crossingYears` names them: "2027 to 2029", "2026 and 2028"): the same sum,
   *  the discount named as discount lost (in a year that stays under, it is the drag inside the room), never "each year's
   *  whole discount" (the re-walk's review, F1 and F2: a first year past the line on its own, or a plan whose conversions
   *  start a year later, read the per-dollar tile while the later conversions crossed). `surcharge`: as on
   *  {@link slots.shadowRateBlock}. */
  shadowRateBlockYearsSome: (convertedFormatted: string, span: string, crossingYears: string, oneCrossing: boolean, costFormatted: string, taxFormatted: string, discountFormatted: string, surcharge?: ConversionSurchargeWords): string =>
    `Roth conversions work against that discount: every converted dollar counts as income, and more income means a smaller discount. Your plan converts ~$${convertedFormatted} ${span}, and year by year, in the middle future, ${oneCrossing ? `its conversion in ${crossingYears} is what takes that year past the line; without it, that year would stay under` : `its conversions in ${crossingYears} are what take those years past the line; without them, those years would stay under`}. ${
      surcharge === undefined
        ? `So those conversions could cost about ~$${costFormatted} ${span}: about ~$${taxFormatted} more income tax and about ~$${discountFormatted} of lost discount.`
        : blockCostAllTold('those conversions', costFormatted, span, `about ~$${taxFormatted} more income tax and about ~$${discountFormatted} of lost discount`, surcharge)
    }`,
  /** The block where NONE of the plan's marketplace-year conversions takes its year past the line in the middle future (the
   *  yearly yield build's U8 review: a first year past the line on a one-time income, with later conversions under it, read
   *  the tax-alone "no discount left to lose" while each of those years lost about 10¢ a dollar). The same two-run sum,
   *  never a claim that any conversion takes a year past the line ("doesn't take", never "isn't what takes": a year under the
   *  line both ways is not past it). One year or many through `span` and `many`, as {@link slots.shadowRateBlockYears}. A
   *  part that rounds to $0 is `null` and left out (one past the line without its conversion has no discount to lose).
   *  `surcharge`: as on {@link slots.shadowRateBlock}. `pastAnyway` (the round-2 review): every one of those years is past
   *  the line even without its conversion and the run measures no discount lost, so the words say so in place of "none …
   *  takes its year past the line" (that read as years under the line, beside an anchor's "room"); the composer sets it
   *  only with the discount part `null`, so the cost names the tax alone (and the surcharge where it moves), and only where
   *  the run without the conversions has each of those years past the line in 10 of 10 futures, never on the middle
   *  future alone (the round-3 harm gate: past it in 5 to 9 of 10, the other futures lose the year's whole discount to its
   *  conversion, and these words said there was none to lose). */
  shadowRateBlockNone: (
    convertedFormatted: string,
    span: string,
    many: boolean,
    costFormatted: string,
    taxFormatted: string | null,
    discountFormatted: string | null,
    surcharge?: ConversionSurchargeWords,
    pastAnyway = false,
  ): string => {
    const subject = many ? 'those conversions' : 'that conversion'
    const inYear = andList([
      ...(taxFormatted === null ? [] : [`about ~$${taxFormatted} more income tax`]),
      ...(discountFormatted === null ? [] : [`about ~$${discountFormatted} of lost discount`]),
    ])
    const where = pastAnyway
      ? many
        ? 'year by year, in the middle future, those years are past the line even without their conversions, so there’s no discount left to lose'
        : 'in the middle future, that year is past the line even without its conversion, so there’s no discount left to lose'
      : many
        ? 'year by year, in the middle future, none of those conversions takes its year past the line'
        : 'in the middle future, that conversion doesn’t take the year past the line'
    return `Roth conversions work against that discount: every converted dollar counts as income, and more income means a smaller discount. Your plan converts ~$${convertedFormatted} ${span}, and ${where}. ${
      surcharge === undefined ? `So ${subject} could cost about ~$${costFormatted} ${span}: ${inYear}.` : blockCostAllTold(subject, costFormatted, span, inYear, surcharge)
    }`
  },
  /** The second line on the conversion block where a year it prices as crossing does so in fewer than 9.5 of 10 futures
   *  (the fix walk's copy-law seat, C1, and the review's F3: after 2026 `health`'s years cross in 5 to 6 of 10, and a
   *  figure that adds each year's middle future says nothing of the futures where a year stays under). */
  healthConversionCrossOdds: (many: boolean): string =>
    many
      ? `That’s the middle future, year by year. The counts under the chart show how often each year’s income tips past the line; in a future where a year stays under, that year’s conversion costs much less.`
      : `That’s the middle future. The counts under the chart show how often that year’s income tips past the line; in a future where it stays under, the conversion costs much less.`,
  /** The odds line's twin on the no-crossing block ({@link slots.shadowRateBlockNone}; the round-2 review): where any of
   *  those years is past the line in 1 to 9 of 10 futures, with its conversion or without it (the round-3 harm gate added
   *  a year past the line both ways in the middle future but not in every future), the middle future's sum says nothing of
   *  the futures on the line's other side. "Can", never "costs": a year's count mixes futures its conversion tips past the
   *  line with futures it is past even without it, where the conversion costs only the tax. */
  healthConversionNoneOdds: (many: boolean): string =>
    many
      ? `That’s the middle future, year by year. The counts under the chart show how often each year’s income tips past the line; in a future where a year does, its conversion can cost much more.`
      : `That’s the middle future. The counts under the chart show how often that year’s income tips past the line; in a future where it does, the conversion can cost much more.`,
  /** The cliff headroom at the empirical anchor — carries its OWN context (cold-read
   *  2026-07-03: "What is my income, and what is the cliff?"): the income figure IS the plan's
   *  middle-of-the-road counted income at the anchor, and the cutoff IS the all-at-once end of
   *  the discount, both quoted in dollars. Renders BEFORE the odds line (its antecedent). */
  //  Round 5 (cold-read 2026-07-03): the em-dash apposition read ambiguous (is $X the income or
  //  the discount?) and "your household's yearly income" presumed a figure the user never
  //  entered — the plan DERIVES it, so the plan is named as its source. One fact per sentence.
  //  Round 6: the era is NAMED on the figure ("the years before Medicare") — the sheet quotes a
  //  different, honestly-lower income for the later Medicare years, and two same-named figures
  //  with no era on them read as a data bug (cold-read: "test data issue?").
  //  The register's Tier 1 *Health Care quotes one year's line for every year it names…* (b9-cloud-23): the income and the
  //  limit are the anchor year's own, so the year is named on both ("the years before Medicare" quoted 2026's limit for
  //  later years whose limits sit lower in today's dollars). The room is the printed limit less the printed income, so the
  //  reader's own subtraction matches it.
  shadowRateHeadroom: (year: number, magiFormatted: string, cliffFormatted: string, headroomFormatted: string): string =>
    `In ${year}, before Medicare, the plan expects about ~$${magiFormatted} of income for your household. That is the number that year’s discount is judged on. Above about ~$${cliffFormatted} that year, the discount disappears entirely, so there’s roughly ~$${headroomFormatted} of room.`,
  /** The discount fact's PAST-the-line twin of {@link shadowRateHeadroom} (the U6 card's M3): the household's own
   *  marketplace-years income and how far past the line it sits. Before it the over-the-line branch named no income of
   *  theirs, so the page's only income figure, the Medicare years' lower one, read as room under the line. */
  shadowRateOverLine: (year: number, magiFormatted: string, cliffFormatted: string, pastFormatted: string): string =>
    `In ${year}, before Medicare, the plan expects about ~$${magiFormatted} of income for your household. That is the number that year’s discount is judged on. It’s about ~$${pastFormatted} past about ~$${cliffFormatted}, that year’s limit, where the discount disappears entirely.`,
  /** The discount fact's last line where a LATER marketplace year's own limit prints lower than the anchor year's (the
   *  Tier 1 *Health Care quotes one year's line…*, b9-cloud-23): each coverage year reads its own poverty guidelines,
   *  deflated into today's dollars, so the limit the sentence above quotes is never offered for a later year. Names the
   *  lowest, era-tagged; never a room for it (each year's income is its own figure: Calibration prints each year), and no
   *  year (the later limits are usually one figure held flat, so "the lowest, in 2027" would read as if the others sat
   *  higher). */
  shadowRateLaterLimit: (lowFormatted: string): string =>
    `Later years before Medicare each have their own limit, as low as about ~$${lowFormatted} in today’s dollars.`,
  /** THE MIXED YEARS' CARD, its room arm (council wf_cab79ec0-d53, 2026-12-07, 8/10; the register's Tier 0 *The step card's
   *  room covers the one-enrollee years…*): in no year of the stretch are most futures past the marketplace limit, so the
   *  card names the stretch, then the year with the least room in that year's OWN frame (its marketplace income against its
   *  own coverage-year limit: insight 139), never the first year's or the marketplace anchor's. The printed room is the
   *  printed limit less the printed income (b9-cloud-23). `span` is {@link yearSpanWords}' phrase ("in 2030 and 2031",
   *  "from 2030 to 2050"); `many` is false for a one-year stretch, which needs no which-year clause. Shipped flagged for
   *  Briggsy's read. */
  acaCostMixedRoom: (span: string, many: boolean, year: number, magiFormatted: string, cliffFormatted: string, roomFormatted: string): string =>
    `${span.charAt(0).toUpperCase()}${span.slice(1)}, one of you is on Medicare while the other still buys marketplace cover, so ${
      many ? 'each of those years’' : 'that year’s'
    } income is still judged against a limit for the discount. ${many ? `The least room is in ${year}: the plan expects` : 'The plan expects'} about ~$${magiFormatted} of income that year, and above about ~$${cliffFormatted} the discount disappears entirely, so there’s roughly ~$${roomFormatted} of room.`,
  /** The room arm's odds line: the printed year's own share of futures past its limit (a per-year FRACTION, never a mean:
   *  insight 062), on the adverse ceiling at 10 like {@link slots.acaCostCliff}. */
  acaCostMixedOdds: (year: number, ofTen: number): string =>
    `In ${adverseOddsPhrase(ofTen)} futures, ${year}’s income tips past that limit and the year’s discount disappears entirely.`,
  /** THE MIXED YEARS' CARD, its past arm (the same council): in some year of the stretch most futures are already past the
   *  limit, so no room is quoted for any year (a median room over a year most futures have lost would sit on the wrong
   *  population: insight 141). It names the stretch and the limit (one figure, or the range where the coverage years' limits
   *  print apart), then counts the years most futures are past it (`pastCount` 0 drops that sentence). Shipped flagged for
   *  Briggsy's read. */
  acaCostMixedPast: (span: string, many: boolean, cliffLowFormatted: string, cliffHighFormatted: string, pastCount: number, count: number): string =>
    `${span.charAt(0).toUpperCase()}${span.slice(1)}, one of you is on Medicare while the other still buys marketplace cover, so ${
      many ? 'each of those years’' : 'that year’s'
    } income is still judged against a limit for the discount, about ~$${cliffLowFormatted}${
      cliffLowFormatted === cliffHighFormatted ? '' : ` to ~$${cliffHighFormatted}, depending on the year`
    }.${
      pastCount === 0
        ? ''
        : many
        ? ` In ${pastCount} of those ${count} years, the income in more than half of futures is already past it, so in those futures the year’s discount disappears entirely.`
        : ' In more than half of futures, that year’s income is already past it, and its discount disappears entirely.'
    }`,
  /** What Medicare costs BEFORE any next step — the anchor the step line is measured from
   *  (cold-read 2026-07-03: "What are they before the next step?"). The wire's base/surcharge
   *  split (council Q3) earns its render seat here. Base arm: the middle path pays no
   *  surcharge at the anchor. Since 2026-10-15 (b9-toronto3) the ONE-PERSON degenerate card only —
   *  undated, it quotes the era's cheapest year as every year, so two or more speak `irmaaStepEraStart`. */
  irmaaStepNowBase: (totalFormatted: string): string =>
    `In your plan’s Medicare years, premiums could run about ~$${totalFormatted} a year for your household — the base rate, with no income surcharge on the middle-of-the-road path.`,
  /** The surcharged arm — the middle-of-the-road path already sits above at least one line. */
  irmaaStepNowSurcharged: (totalFormatted: string, surchargeFormatted: string): string =>
    `In your plan’s Medicare years, premiums could run about ~$${totalFormatted} a year for your household — about ~$${surchargeFormatted} of that is already income surcharge on the middle-of-the-road path.`,
  // --- The two-figure premium card (council 2026-09-13, 8/10): a household whose first billed
  //     Medicare year has ONE enrollee quoted that year as "your household … in your plan's
  //     Medicare years" (the 2026-09-13 sheets walk's Card 8, BLOCKER). The LOUD figure is now the
  //     first quotable year EVERYONE is enrolled — base + surcharge at THAT year, the enrolled
  //     count read off the wire (`medicareEnrolledP50`, living ∩ enrolled, onset-aware) — never
  //     ×2, never an average, never the extras folded in. The one-enrollee on-ramp years are
  //     quoted SECOND with their own frame and their SPAN; the enrollee is named by COUNT ("only
  //     one of you") — a median count carries no identity, so a name would re-derive the age
  //     proxy the wire replaced. The NOUN: the figure is the base Part B premium PLUS the wire's
  //     `irmaaSurchargeP50`, which is the COMBINED Part B + Part D IRMAA (`irmaaTierSurchargeMonthly`
  //     sums both programs) — so it is "Part B premiums and any income surcharge", never "Part B
  //     premiums" alone (review 2026-09-13 late: the bare noun mis-scoped a surcharged figure while
  //     the next line claimed it counted no drug coverage). The extras' size is SPOKEN
  //     (`irmaaStepExtrasAdd*`) and bound PER QUOTED YEAR like the surcharge — six seats held the
  //     register's negative: extras are provenance-mixed (entered / affirmed-zero / a typical
  //     placeholder "not an actual bill"), so folding them into a modelled headline is a new
  //     calm-but-wrong. An all-65+ household (the era IS the anchor) kept `irmaaStepNowBase` /
  //     `irmaaStepNowSurcharged` byte-identical — until 2026-10-15 (b9-toronto3): that arm's one figure
  //     is the era's first year too, so it now speaks `irmaaStepEraStart` for two or more (the register's
  //     Tier 0 *The one-figure Medicare card quotes the cheapest Medicare year as every year…*); the two
  //     "now" slots serve only the one-person form. "Start at" carries the sourced real trend: the era
  //     year is the era's CHEAPEST — on an unsurcharged era year; a look-back surcharge (a big conversion
  //     two years before) can make it the DEAREST, where "start at" overstates (review wf_0f6a7da2-fb1). ---
  //     DATED (the Caddie read of both cards, 2026-09-14 — five seats across both panels on the
  //     wide-gap seed, one at BLOCKER, every refuter survived it): neither era named WHEN it starts,
  //     so "the first 21 years" read from TODAY put the ~$2,700 on-ramp figure over the household's
  //     first four years — the years the ACA card prices at ~$9,000 — rosier by ~$6,300 a year.
  //     Each line now opens with its distance ("From about 26 years out" / "from about five years
  //     out"), the wire's own `yearsFromNow` — never an age (the no-age-proxy law). The on-ramp
  //     line says "Before that" because the loud era figure is quoted FIRST and the on-ramp comes
  //     earlier in time; "the premiums" replaces a "they" whose antecedent sat a sentence away. ---
  //     RE-DATED 2026-09-24 (Briggsy's eye on the healthnc card: "seven years out — from WHAT?"; his
  //     ruled form, the combo: "about N years from now, around YYYY"): each distance now pairs with the
  //     CALENDAR year those premiums are paid. The composer feeds both from the wire's row under the C4
  //     single-producer clock (row k = the END of sim-year k−1 ⇒ calendar start + k − 1, distance
  //     k − 1 − yearsSincePlanBuilt) — the healthnc era row 7 reads "About six years from now, around
  //     2032", the year the step card on the same sheet already dates that row to (2026 + 7 lands at
  //     the END of 2032 — "about"/"around" carry the half-year). A distance ≤ 0 (an aged vault whose
  //     era has arrived) keeps the year alone.
  irmaaStepEraStart: (totalFormatted: string, yearsFromNow: number, calendarYear: number): string =>
    `${yearsFromNow <= 0 ? `Around ${calendarYear}` : `About ${yearsFromNowPhrase(yearsFromNow)}, around ${calendarYear}`}, while you’re both on Medicare, Part B premiums and any income surcharge start at about ~$${totalFormatted} a year for your household.`,
  /** The on-ramp years with their ORIGIN and their SPAN. The span is the on-ramp's LENGTH (the era
   *  year minus the anchor year); the origin is the anchor year's own distance (`medicareAnchor`'s
   *  `yearsFromNow` — "starting now" when someone is already enrolled today). Neither bounds the
   *  loud figure, which is the era year's own total and grows with the era year's distance — a
   *  61/40 household reads "for about 21 years" under an era figure near ~$8,100 (measured
   *  2026-09-13 late; the wide-gap shape's rule is a council question, see the register's
   *  Medicare-era entry). A one-year on-ramp reads "run", not "start at". The unit "a year" rides
   *  every figure (a 2026-09-14 seat read the bare "~$2,700." as a two-year total). */
  irmaaStepOnRampSpan: (spanYears: number, totalFormatted: string, anchorYearsFromNow: number, anchorCalendarYear: number): string => {
    // The origin pairs its distance with the calendar year too (2026-09-24); "starting now" at ≤ 0.
    const origin = anchorYearsFromNow <= 0 ? 'starting now' : `starting about ${yearsFromNowPhrase(anchorYearsFromNow)}, around ${anchorCalendarYear},`
    return spanYears === 1
      ? `Before that, ${origin} and for about a year, only one of you is on Medicare and the premiums run about ~$${totalFormatted} a year.`
      : `Before that, ${origin} and for about ${countWord(spanYears)} years, only one of you is on Medicare and the premiums start at about ~$${totalFormatted} a year.`
  },
  /** The no-era arm's on-ramp figure: the frame stated, the era NOT invented
   *  (`copy.irmaaStepNoEraYear` follows it). */
  irmaaStepOnRampOpen: (totalFormatted: string): string =>
    `While only one of you is on Medicare, Part B premiums and any income surcharge start at about ~$${totalFormatted} a year for your household.`,
  /** Per-QUOTED-year surcharge binding — each line binds by FRAME ("while only one of you is on
   *  Medicare" / "while you're both on it") AND re-quotes its own figure: two frames can round to
   *  ONE figure (one enrollee + a look-back surcharge against two at base — review 2026-09-13
   *  late, the blocker), so a figure alone cannot carry the binding. Three figure-carrying arms;
   *  the neither case is `copy.irmaaStepBothBase`. */
  irmaaStepSurchargeOnRampOnly: (onRampTotal: string, onRampSurcharge: string, eraTotal: string): string =>
    `While only one of you is on Medicare, about ~$${onRampSurcharge} of the ~$${onRampTotal} is already income surcharge on the middle-of-the-road path; while you’re both on it, the ~$${eraTotal} is the base rate.`,
  irmaaStepSurchargeEraOnly: (eraTotal: string, eraSurcharge: string, onRampTotal: string): string =>
    `While you’re both on Medicare, about ~$${eraSurcharge} of the ~$${eraTotal} is already income surcharge on the middle-of-the-road path; while only one of you is on it, the ~$${onRampTotal} is the base rate.`,
  irmaaStepSurchargeBoth: (onRampTotal: string, onRampSurcharge: string, eraTotal: string, eraSurcharge: string): string =>
    `Income surcharge is already in both on the middle-of-the-road path — about ~$${onRampSurcharge} of the ~$${onRampTotal} while only one of you is on Medicare, and about ~$${eraSurcharge} of the ~$${eraTotal} while you’re both on it.`,
  /** The single-year surcharge line (the no-era arm's on-ramp figure; the degenerate arm's dated
   *  first-year figure for two or more, since 2026-10-15). */
  irmaaStepSurchargeOf: (totalFormatted: string, surchargeFormatted: string): string =>
    `Of the ~$${totalFormatted}, about ~$${surchargeFormatted} is already income surcharge on the middle-of-the-road path.`,
  /** The extras carve-out, SPOKEN not folded and bound PER QUOTED YEAR (the engine charges extras
   *  per enrolled person, so the one-enrollee on-ramp carries about half the era's — review
   *  2026-09-13 late): one figure when the two years agree at the $100 grain, two when they
   *  differ, the "nothing while only one of you is" arm when the on-ramp prices none. The
   *  per-person lines they point at are the sheet's own extras block (F5). The noun is the
   *  PLANS themselves — what you'd pay for them — never "coverage beyond Part B" (the figures
   *  carry the Part D income surcharge). */
  irmaaStepExtrasAdd: (extrasFormatted: string): string =>
    `Neither figure counts what you’d pay for drug and supplement plans, which the lines below add at about ~$${extrasFormatted} a year.`,
  irmaaStepExtrasAddBoth: (eraExtrasFormatted: string, onRampExtrasFormatted: string): string =>
    `Neither figure counts what you’d pay for drug and supplement plans — the lines below add about ~$${eraExtrasFormatted} a year while you’re both on Medicare, and about ~$${onRampExtrasFormatted} a year while only one of you is.`,
  irmaaStepExtrasAddEraOnly: (eraExtrasFormatted: string): string =>
    `Neither figure counts what you’d pay for drug and supplement plans — the lines below add about ~$${eraExtrasFormatted} a year while you’re both on Medicare, and nothing while only one of you is.`,
  /** The singular twin for every ONE-figure card — the no-era arm, and the degenerate arm since 2026-10-15. */
  irmaaStepExtrasAddOne: (extrasFormatted: string): string =>
    `That figure doesn’t count what you’d pay for drug and supplement plans, which the lines below add at about ~$${extrasFormatted} a year.`,
  /** The next IRMAA line NAMED in dollars (cold-read 2026-07-03: "What is the line?") with the
   *  anchor income QUOTED in the same breath and the step cost spoken as the household's own
   *  number ("don't force the user to think — just tell them", Briggsy's law, same day):
   *  `bothEnrolled` picks the two-of-you total vs the each-of-you arm (the engine's real enrolled
   *  count at the anchor — never a flat ×2). The each-of-you arm carries BOTH counts (the Caddie
   *  read of both Medicare cards, 2026-09-14 — six seats across both panels and both seeds, the
   *  hunter surviving on each): the premium card one card up has just established the era "while
   *  you're both on it", and a reader who binds the step to that era under-reads it by 2× when
   *  the anchor year has one enrollee. The ×2 is exact at one tier (the per-person delta × 2,
   *  formatted ONCE from the unrounded product — never 2 × the rounded figure, which lands $100
   *  low). The first sentence names the income year whose line it quotes and calls it the surcharge line itself (Calibration
   *  counts its room from the line already published, a year's price rise lower), the second scopes the income to that year,
   *  and the room is the printed line less the printed income (the Tier 1 *Health Care quotes one year's line…*,
   *  b9-cloud-23: "By those Medicare years" named no year, and its room disagreed with its own two figures by $100).
   *  `billYear` (council wf_5bb94d33-81d, 2026-12-07, 8/10): where the printed year comes before Medicare's first bill (the
   *  income that bill looks back to), one dated sentence opens the card and names the bill, before any room (insight 140);
   *  null where the printed year is the first Medicare year itself (every all-65+ household), so that card reads as before.
   *  Shipped flagged for Briggsy's read. */
  irmaaStepNext: (
    incomeYear: number,
    thresholdFormatted: string,
    magiFormatted: string,
    headroomFormatted: string,
    addEachFormatted: string,
    addBothFormatted: string,
    bothEnrolled: boolean,
    billYear: number | null = null,
  ): string =>
    (billYear === null ? '' : `${irmaaStepBillLooksBack(billYear, incomeYear)} `) +
    `The next step, the surcharge line ${incomeYear}’s income is judged against, sits at about ~$${thresholdFormatted}. That year the plan expects about ~$${magiFormatted} of income, roughly ~$${headroomFormatted} under it. ` +
    // The room is income, not an amount to convert (the step-card Caddie card, b9-cloud-28, ⚑ HOLDS, measured): `retired`
    // converting the printed ~$141,900 in 2026 lands that year's income at $248,177, past the $232,000 line, and its 2028
    // bill carries $2,392, the step this card prices. The guard Calibration and the mixed card carry, in the room's own
    // sentence pair (insight 162's seventh shape).
    `${copy.calibrationGapGuard} ` +
    (bothEnrolled
      ? `Crossing it could add about ~$${addBothFormatted} a year for the two of you.`
      : `Crossing it could add about ~$${addEachFormatted} a year for each of you on Medicare. While you’re both on it, that’s about ~$${addBothFormatted} a year.`),
  /** {@link slots.irmaaStepNext}'s twin where the year of the printed income is a marketplace year (council wf_cab79ec0-d53,
   *  2026-12-07, 8/10, the Honesty Hawk's veto honored): most futures still buy marketplace cover that year, so its income
   *  meets the discount's limit long before the surcharge line, and a room under the surcharge line would read as room to
   *  convert (healthnc 2030: ~$165,700 printed against ~$16,900 the limit leaves). The income-and-room clause is withheld;
   *  the limit leads, in dollars, with that year's odds where most futures are already past it (`pastOfTen` null otherwise),
   *  and the pointer to the mixed years' card only where that card prints this very year. The dated surcharge line, its
   *  price and the two-of-you fork are {@link slots.irmaaStepNext}'s, unchanged. Shipped flagged for Briggsy's read.
   *  `billYear` is {@link slots.irmaaStepNext}'s: the bill's sentence comes after the limit (which stays the card's first
   *  word, wf_cab79ec0-d53) and just before the Medicare step it dates. */
  irmaaStepNextLimitFirst: (
    incomeYear: number,
    limitFormatted: string,
    pastOfTen: number | null,
    pointsToMixed: boolean,
    thresholdFormatted: string,
    addEachFormatted: string,
    addBothFormatted: string,
    bothEnrolled: boolean,
    billYear: number | null = null,
  ): string =>
    `In ${incomeYear} your household still buys marketplace cover in most futures, so that year’s income meets the discount’s limit first, at about ~$${limitFormatted}: past it, that year’s discount disappears entirely.` +
    (pastOfTen === null ? '' : ` In ${adverseOddsPhrase(pastOfTen)} futures, ${incomeYear}’s income is already past it.`) +
    (pointsToMixed ? ` That year’s room is under “${copy.healthFactMixed}”.` : '') +
    (billYear === null ? '' : ` ${irmaaStepBillLooksBack(billYear, incomeYear)}`) +
    ` The next Medicare step, the surcharge line ${incomeYear}’s income is judged against, sits higher, at about ~$${thresholdFormatted}. ` +
    (bothEnrolled
      ? `Crossing it could add about ~$${addBothFormatted} a year for the two of you.`
      : `Crossing it could add about ~$${addEachFormatted} a year for each of you on Medicare. While you’re both on it, that’s about ~$${addBothFormatted} a year.`),
  /** {@link slots.irmaaStepNext}'s twin for a marketplace year under subsidy rules with no limit (the bigger discount's, a
   *  what-if the household applied): the step-card Caddie card (b9-cloud-28, ⚑ HOLDS, the council wf_5bb94d33-81d dissent's
   *  watched reading) found five of six seats taking `healthnc`'s 2028 "roughly ~$146,100 under it" as room to convert, and
   *  the engine showed converting it on top of the plan lands 2028's income at $245,232 (past ~$232,900; the 2030 bill
   *  carries $1,629) and loses the year's whole ~$10,500 discount. So, as {@link slots.irmaaStepNextLimitFirst} does under a
   *  limit, the income-and-room clause is withheld and the marketplace leads: more income that year means a smaller discount
   *  (the conversion tile's own words), and enough can end it (the fix seat's F3: "costs some of the discount" read as a
   *  sliver, while `healthnc`'s 2028 discount is gone by about $210,000), under rules the card names as a what-if (the page's
   *  own mark sits below the fold). The dated line, its price and the two-of-you fork are {@link slots.irmaaStepNext}'s.
   *  `billYear` as there. Shipped flagged for Briggsy's read. */
  irmaaStepNextDiscountShrinks: (
    incomeYear: number,
    thresholdFormatted: string,
    addEachFormatted: string,
    addBothFormatted: string,
    bothEnrolled: boolean,
    billYear: number | null = null,
  ): string =>
    `In ${incomeYear} your household still buys marketplace cover in most futures, and under the bigger discount’s rules, a what-if and not current law, more income that year means a smaller discount: income added that year shrinks it, and enough can end it altogether.` +
    (billYear === null ? '' : ` ${irmaaStepBillLooksBack(billYear, incomeYear)}`) +
    ` The next Medicare step, the surcharge line ${incomeYear}’s income is judged against, sits at about ~$${thresholdFormatted}. ` +
    (bothEnrolled
      ? `Crossing it could add about ~$${addBothFormatted} a year for the two of you.`
      : `Crossing it could add about ~$${addEachFormatted} a year for each of you on Medicare. While you’re both on it, that’s about ~$${addBothFormatted} a year.`),
  /** The step card's room is the printed year's; where a bill after the first Medicare year's already pays a surcharge on the
   *  middle path (a home sale's gain, a large withdrawal), the card names that bill, the income year it looks back to, and
   *  the later years that pay one too (U11's Caddie pre-walk, 2026-11-28). The income is credited to whoever set it
   *  (council wf_5bb94d33-81d, 2026-12-07): the plan's middle path for a year inside the plan (`expected`), the household for
   *  a year before it, the income they entered for Medicare's look-back (`entered`: their own figure, so no "about"); a row
   *  the readout does not carry names the year alone (null). */
  irmaaStepCrossedLater: (
    incomeYear: number,
    income: { readonly formatted: string; readonly entered: boolean } | null,
    billYear: number,
    surchargeFormatted: string,
    moreYears: number,
  ): string =>
    (income === null
      ? `Medicare looks back to ${incomeYear}’s income`
      : income.entered
        ? `You entered $${income.formatted} of income for ${incomeYear}. Medicare looks back to it`
        : `On the middle-of-the-road path, the plan expects about ~$${income.formatted} of income in ${incomeYear}. Medicare looks back to it`) +
    `, so the bills in ${billYear} carry a surcharge of about ~$${surchargeFormatted} that year${
      moreYears === 0 ? '.' : moreYears === 1 ? ', and 1 later year carries one too.' : `, and ${moreYears} later years carry one too.`
    }`,
  // --- The fact-readout figure ANCHORS (aria-hidden in render — every figure also lives in a
  //     hedged body sentence, so AT hears it once; the ~ carries the humane-precision hedge). ---
  healthFigPerYear: (amountFormatted: string): string => `~$${amountFormatted} a year`,
  healthFigRoom: (amountFormatted: string): string => `~$${amountFormatted} of room`,
  /** The mixed years' card's hero (council wf_cab79ec0-d53): the room wears its year, so the figure never reads as the
   *  whole stretch's (insight 132, rule 6). */
  healthFigRoomIn: (amountFormatted: string, year: number): string => `~$${amountFormatted} of room in ${year}`,
  /** The discount fact's past-the-line figure ({@link slots.shadowRateOverLine}'s distance). */
  healthFigPast: (amountFormatted: string): string => `~$${amountFormatted} of income past the line`,
  /** The conversion tile's block figure ({@link slots.shadowRateBlock}): what the plan's own conversion costs that year, on
   *  the amount it converts — never a per-dollar rate (the slot's note says why). */
  healthFigBlock: (costFormatted: string, convertedFormatted: string): string => `~$${costFormatted} on ~$${convertedFormatted} converted`,
  /** The conversion tile while the run without that year's conversion is working (a figure-free placeholder: the marginal
   *  figure would be the very reading the block replaces). */
  healthConversionWorking: (calendarYear: number): string => `Working out what your plan’s conversion costs in ${calendarYear}…`,
  /** The conversion tile where that run could not be had (the lane's calm error, or none came): words, never the marginal
   *  figure (fail closed). */
  healthConversionUnworked: (calendarYear: number): string => `What your plan’s conversion costs in ${calendarYear} couldn’t be worked out here.`,
  /** {@link slots.healthConversionWorking} where the plan converts in more than one marketplace year. */
  healthConversionWorkingYears: (span: string): string => `Working out what your plan’s conversions cost ${span}…`,
  /** {@link slots.healthConversionUnworked} where the plan converts in more than one marketplace year. */
  healthConversionUnworkedYears: (span: string): string => `What your plan’s conversions cost ${span} couldn’t be worked out here.`,
  /** Gap 6's KTD13 (AE6): the conversion tile on a plan that fills to the marketplace limit prints no per-dollar figure. In
   *  the years it fills to the limit (`years`, "2026 to 2031"), one more dollar of income costs the year's whole discount:
   *  the middle future's, from its lowest year to its highest (one figure where they round alike). */
  healthConversionLineDiscount: (years: string, many: boolean, low: string, high: string): string =>
    `In ${many ? 'each of ' : ''}${years}, one more dollar of income would cost that year’s whole marketplace discount: about ~$${low}${low === high ? '' : ` to ~$${high}, depending on the year`}, in the middle future.`,
  // --- The ask-for-Medicare-extras figures (templates carry NO digit — the slot law; the
  //     dollar is the single-sourced constant, medicareExtrasTypicalMonthly(), pre-formatted). ---
  /** The intake fork's typical-arm label. */
  medicareExtrasForkTypical: (monthlyFormatted: string): string =>
    `Not sure — use a typical figure (about $${monthlyFormatted} a month)`,
  /** The assumptions panel's UNANSWERED-fork standing line (the extras pre-walk's confirmed
   *  finding, 2026-07-12): the details home must let the reader CONFIRM the dollar the
   *  verdict quotes (rule 38) without pre-checking an arm the user never chose (rule 14).
   *  One fact + the refine invitation — the bi-directional caveat lives in the residual. */
  medicareExtrasPanelStanding: (monthlyFormatted: string): string =>
    `No answer yet — the plan prices a typical figure meanwhile, about $${monthlyFormatted} a month. Pick a choice to make it your own.`,
  /** The hero's on-typical disclosure, ONE person (bi-directional + mechanism-named, corpus
   *  rule 37; `who` = the person's name or the You/Your-spouse fallback). Appended inside the
   *  residual paragraph — no new block on the tallest frame. */
  medicareExtrasTypicalOne: (who: string, monthlyFormatted: string): string =>
    `${who} — extra coverage here is a typical figure, about $${monthlyFormatted} a month, not an actual bill; real costs run higher or lower, including next to nothing on many Medicare Advantage plans.`,
  /** BOTH on-typical, collapsed to one sentence (the triple-note anaphora lesson). */
  medicareExtrasTypicalBoth: (monthlyFormatted: string): string =>
    `Extra coverage here is a typical figure — about $${monthlyFormatted} a month each, not your bills; real costs run higher or lower, including next to nothing on many Medicare Advantage plans.`,
  // --- The door sheet's extras fact lines (per person — the F5 door home; provenance is the
  //     load-bearing content: whose number, entered vs affirmed vs typical). ---
  medicareExtrasFactEntered: (who: string, monthlyFormatted: string): string =>
    `${who} — about $${monthlyFormatted} a month, the figure you entered.`,
  medicareExtrasFactNone: (who: string): string =>
    `${who} — about nothing beyond Part B, as you answered.`,
  medicareExtrasFactTypical: (who: string, monthlyFormatted: string): string =>
    `${who} — a typical figure of about $${monthlyFormatted} a month, not an actual bill; real costs sit higher or lower, including next to nothing on Medicare Advantage.`,
  healthFigCents: (cents: number): string => `${cents}¢ on each dollar converted`,
  healthFigStepAdd: (amountFormatted: string): string => `+~$${amountFormatted} a year`,
  /** The step card's hero on the EACH-OF-YOU arm wears its unit (the Caddie read of both
   *  Medicare cards, 2026-09-14): every other hero on the sheet is a household figure and none
   *  carries a scope word — the sheet's own convention is that the one non-household hero declares
   *  its unit IN the hero ("22¢ on each dollar converted"). A bare "+~$1,100 a year" under a
   *  household ~$5,800 was read as the household's step by four seats; "each" closes the hero
   *  scan, and the body's second sentence quotes the two-of-you figure. */
  healthFigStepAddEach: (amountFormatted: string): string => `+~$${amountFormatted} a year each`,
  // --- P3·U12 — the AssumptionPanel's market disclosure figures. The values are READ from
  //     `productionMarket.value` at render (never re-typed — the constants-discipline rule)
  //     and arrive pre-formatted WITH their % glyph; the templates carry no numeral. ---
  assumptionMarketStocks: (meanPct: string, swingPct: string): string =>
    `Stocks — about ${meanPct} a year after inflation, with swings around ${swingPct} in a typical year.`,
  assumptionMarketBonds: (meanPct: string, swingPct: string): string =>
    `Bonds — about ${meanPct} a year after inflation, with swings around ${swingPct}.`,
  assumptionMarketInflation: (meanPct: string): string => `Inflation — about ${meanPct} a year.`,
  // --- P3·U13 — the re-entry gate + the date answer's wall-time framing ------------------
  /** The SS fold-in row's figure ("are these still your benefit amounts?" — read back in the
   *  monthly frame the statement and the intake asked in; amount pre-formatted). */
  reentryBenefitMonthly: (amountFormatted: string): string => `$${amountFormatted} a month`,
  /** The "~N years since your save" line — renders ONLY off a real `savedAt` anchor
   *  (absent = suppressed, never fabricated from the plan's start year). */
  reentryElapsedYears: (n: number): string =>
    n === 1 ? 'You saved this about a year ago.' : `You saved this about ${n} years ago.`,
  /** One expired budget window's calm re-confirm (quotes the line's own calendar boundary —
   *  the user's frame, never a bare offset). */
  stalenessBudgetLine: (endCalendarYear: number): string =>
    `Part of your budget was set to end in ${endCalendarYear} — worth a look if that’s changed.`,
  /** Gap 5's U4, R15 at the re-entry gate: one inheritance or gift dated in or before the year the balances were saved
   *  (`report.oneTimeMoney.atOrBeforeSave`), named with its amount and year so two items never read alike. */
  stalenessOneTimeLine: (name: string, amount: string, year: number, saveYear: number, inSaveYear: boolean): string =>
    inSaveYear
      ? `“${name}”, $${amount} in ${year}, is dated the year your balances were saved. If that money came in before the save, those balances already hold it, and it counts twice until the item is deleted on the Income page.`
      : `“${name}”, $${amount} in ${year}, is dated before your balances were saved in ${saveYear}. If that money came, those balances already hold it, and it counts twice until the item is deleted on the Income page.`,
  /** Gap 5's U10 (and its review, wf_efe2d165-3c0), R15 of a home sale counting $0 kept (saved closed, or open with $0
   *  kept) and dated before the year the balances were saved: only its tax can count twice, and only if those balances
   *  were entered after it was paid (the tax on a year's gain is paid after that year ends). No delete advice: deleting
   *  the sale would drop a tax that may still be owed. */
  stalenessOneTimeClosedLine: (name: string, year: number, saveYear: number): string =>
    `“${name}”, a home sale that closed in ${year}, is dated before your balances were saved in ${saveYear}. If you entered those balances after paying the tax on that sale, they already hold that payment, and the plan counts that tax twice.`,
  /** …the same for a sale saved open with $0 kept: nobody said it closed, so the line never says it did (the home-sale
   *  half's whole-file review). */
  stalenessSaleKeptNoneLine: (name: string, year: number, saveYear: number): string =>
    `“${name}”, a home sale in ${year} keeping nothing to invest, is dated before your balances were saved in ${saveYear}. If you entered those balances after paying the tax on that sale, they already hold that payment, and the plan counts that tax twice.`,
  /** …a home sale with money kept, dated the year the balances were saved: it may have closed before the save. Saying so
   *  on the item (R17) counts its money once and keeps its tax. Never "delete". */
  stalenessSaleOpenInYearLine: (name: string, kept: string, year: number): string =>
    `“${name}”, a home sale in ${year} keeping $${kept} to invest, is dated the year your balances were saved. If it had closed by then, open it on the Income page and say so: its money then counts once, and its tax still counts.`,
  /** …and the same dated before that year. */
  stalenessSaleOpenBeforeLine: (name: string, kept: string, year: number, saveYear: number): string =>
    `“${name}”, a home sale in ${year} keeping $${kept} to invest, is dated before your balances were saved in ${saveYear}. If it had closed by then, open it on the Income page and say so: its money then counts once, and its tax still counts.`,
  /** The engine-method line (see `copy.stalenessPricing*`): ONE sentence naming only the families
   *  the household's run priced, Medicare last (its phrase carries its own trailing clause). */
  stalenessPricing: (families: string): string =>
    `Since your save, we’ve changed how this tool works out ${families}. This reading uses the current method.`,
  /** The date hero's ANCHORED framing (U13): the relative years re-derived against wall
   *  time + the wall-time-stable calendar label — the calendar year never decays, the "~N
   *  years" is always from TODAY (a re-opened old plan must not replay the count it carried on
   *  the day it was BUILT — U17 §S0.2; the anchor's clock measures the build, not the save). */
  dateInYearsAnchored: (n: number, calendarYear: number): string =>
    n === 1
      ? `Your fuck-off date is about a year out — around ${calendarYear}`
      : `Your fuck-off date is about ${n} years out — around ${calendarYear}`,
  /** The ARRIVED-THIS-YEAR arm (U17 §S2.5 — the strict three-way split): wall time has caught
   *  up to the saved date EXACTLY (offset == plan clock). "That's about now" is true here and
   *  agrees with the ladder's "stopping today" crown — one idiom, each surface naming its date. */
  dateInYearsNow: (calendarYear: number): string =>
    `Your plan penciled the fuck-off date around ${calendarYear} — by the calendar, that’s about now`,
  /** The STRICTLY-PAST arm (U17 §S2.5): the penciled year is genuinely behind the wall clock —
   *  "about now" would be false (the old non-strict arm collapsed "this year" and "three years
   *  gone" into one sentence). A statement of the plan's own calendar, never a fresh "stop now"
   *  verdict, and never a future-tense claim about a passed date (the dead-copy law); the aged
   *  band's premise line + re-confirm control carry the "what now". */
  dateInYearsPast: (calendarYear: number): string =>
    `Your plan penciled the fuck-off date around ${calendarYear} — that year has already come and gone`,
  /** The floor line's ANCHORED arm (ultramode 2026-07-09 — the hero and the floor share one
   *  screen, so they must share one time base): count re-derived from TODAY, calendar label
   *  wall-time-stable, the same odds + window-edge hedge as the un-anchored line. */
  dateFloorCoveredAnchored: (n: number, calendarYear: number, oddsText: string, unconfirmed: boolean): string => {
    const when =
      n === 1
        ? `The essentials alone are covered about a year out — around ${calendarYear}`
        : `The essentials alone are covered about ${n} years out — around ${calendarYear}`
    const edge = unconfirmed ? ' That sits at the edge of what this window can confirm.' : ''
    return `${when} — ${oddsText}.${edge}`
  },
  /** The floor's ARRIVED-THIS-YEAR arm (mirrors dateInYearsNow — U17 §S2.5): the essentials
   *  date is exactly this year by the calendar — state the plan's own year, never a fresh verdict. */
  dateFloorCoveredNow: (calendarYear: number, oddsText: string, unconfirmed: boolean): string => {
    const edge = unconfirmed ? ' That sits at the edge of what this window can confirm.' : ''
    return `The essentials alone were penciled as covered around ${calendarYear} — by the calendar, that’s about now — ${oddsText}.${edge}`
  },
  /** The floor's STRICTLY-PAST arm (mirrors dateInYearsPast — U17 §S2.5): the essentials year
   *  is genuinely behind the wall clock; the odds quoted are the plan's own read, never a fresh
   *  verdict about today. */
  dateFloorCoveredPast: (calendarYear: number, oddsText: string, unconfirmed: boolean): string => {
    const edge = unconfirmed ? ' That sits at the edge of what this window can confirm.' : ''
    return `The essentials alone were penciled as covered around ${calendarYear} — a year already behind you — ${oddsText}.${edge}`
  },

  // --- Act-4 · U16 §S3 — the delta-as-hero + skew + state-cert SLOTS (the numeric channel; every
  //     figure arrives PRE-FORMATTED by money.ts, so the template carries no hardcoded numeral). All
  //     control-scoped by their recDelta*/recSkew*/recHold* prefixes ⇒ require-hedge-swept (the sample
  //     renders in copyGuard.test.ts's SLOT_RENDER must WEAR a modal — each does). ---
  /** The delta-as-hero for `leave-more`: the goal-dollar DELTA as a comparative, the WORD ("more")
   *  carrying direction so the magnitude reads sign-free. "about" is the require-hedge modal.
   *  ⚠️ "today's plan" names the READER'S OWN order — true only while `solve.ts` displays
   *  `search.userBaseline`. See the coupling warning on `recommendBaselineNameplate`. */
  recDeltaLeaveMore: (deltaFormatted: string): string =>
    `Leaves about $${deltaFormatted} more to your heirs than today’s plan, after taxes.`,
  /** The delta-as-hero for `pay-less-tax`, PRICED arm (the run's BUILT overlay priced healthcare) — HIS
   *  words, RULED 2026-10-05: the objective is lifetime ALL-IN cost (income tax + the ACA premium after
   *  the credit + Medicare base/IRMAA/extras), so the hero names both halves of what the figure counts.
   *  "Health-insurance premiums" literally covers the after-credit marketplace premium, Part B, the
   *  Part D / Medigap extras and IRMAA (a premium surcharge); the cost-sharing residual rides
   *  `recDiscAllInScope`. Keeps "$X more", so the `recDeltaTypical*` quotes stay valid. "about" is the
   *  require-hedge modal. ⚠️ "today's plan" — see the coupling warning on `recommendBaselineNameplate`. */
  recDeltaPayLessTax: (deltaFormatted: string): string =>
    `Keeps about $${deltaFormatted} more out of your lifetime tax and health-insurance premiums than today’s plan.`,
  /** The delta-as-hero for `pay-less-tax`, UNPRICED arm (build spec D7 — HIS words: today's string,
   *  unchanged). A run whose built overlay did NOT price healthcare ranks on income tax alone (all-in ≡
   *  income tax there, byte for byte), so a hero naming premiums would claim a count that never ran.
   *  UNREACHABLE from intake today (`missingRequiredFacts` requires the quote pair for any pre-65
   *  member) — kept as defence-in-depth so a future intake change can never make the hero overclaim.
   *  "about" is the require-hedge modal. */
  recDeltaPayLessTaxUnpriced: (deltaFormatted: string): string =>
    `Keeps about $${deltaFormatted} more out of your lifetime tax than today’s plan.`,
  /** The §S2 skew disclosure (leave-more): the MEAN ranks + displays, but a few lucky futures pull it
   *  up, so the disclosure QUOTES THE MEDIAN as the typical bequest. "about" is the require-hedge modal;
   *  the median arrives pre-formatted (single-sourced against the band's percentile convention).
   *  REWORDED by the A/B walk's chair (wf_91a3fa9a-b2e survivor, Sonnet calm seat + four convergent
   *  formulations): the old "the more typical outcome" named no referent — and the average it corrected
   *  never renders as a visible figure, so the sentence qualified a number the reader never saw. "What
   *  you'd more typically leave behind" names the outcome (this slot renders for leave-more only), and
   *  the average clause becomes the explanation rather than the subject. */
  recSkewMedian: (medianFormatted: string): string =>
    `What you’d more typically leave behind is closer to about $${medianFormatted} — a few very good futures pull the average above it.`,
  /** The DELTA hero's median qualification (the median-advantage increment, 2026-07-23): the hero's
   *  "$X more" is a MEAN of the per-future advantage, and when its skew is upside the TYPICAL future
   *  gains less — say so, quoting BOTH endpoints in-sentence (the don't-make-users-think law: the
   *  referent by its own verbatim figure, the typical by its own dollar). TWO sentences, one fact
   *  each (no em-dash apposition on a load-bearing figure). Deliberately a DIFFERENT construction
   *  from `recSkewMedian` (the level's line) so the two stacked disclosures never read as one
   *  repeated sentence (the anaphora-density class). "about" is the require-hedge modal. Both figures
   *  arrive pre-formatted in the DELTA dialect (formatDeltaDollar — the hero's own ruler). */
  recDeltaTypical: (deltaFormatted: string, medianFormatted: string): string =>
    `The ~$${deltaFormatted} above is an average across the futures we tested. In the typical future the edge is closer to about $${medianFormatted}.`,
  /** The qualification's NO-DOLLAR arm: the typical per-future advantage sits at zero (or under
   *  the display step in EITHER direction), so quoting a median dollar would fabricate a figure —
   *  the honest sentence is that at least half the tested futures gain little or nothing from the
   *  change. "likely" is the require-hedge modal (a 16k-path median is an estimate). The average
   *  still displays as the hero; this names what carries it. A MATERIALLY negative typical takes
   *  {@link slots.recDeltaTypicalBehind} instead (review wf_6f89fe6f-35a P2 — "little or nothing"
   *  floors a real loss at zero, the optimistic direction). */
  recDeltaTypicalNone: (deltaFormatted: string): string =>
    `The ~$${deltaFormatted} above is an average across the futures we tested. In at least half of them, this change likely gains little or nothing.`,
  /** The qualification's BEHIND arm (review wf_6f89fe6f-35a P2, refuters 4-0 across two lenses):
   *  when the typical per-future advantage is MATERIALLY negative — the median future actively
   *  loses vs doing nothing while a few strong futures prop the average up — "gains little or
   *  nothing" would floor the loss at zero, the calm-but-wrong-OPTIMISTIC direction inside the very
   *  channel built to prevent it. Quote the typical setback in the delta's own dialect (half the
   *  futures sit at-or-beyond the median, so "about $Y or more behind" is exact). "likely" + "about"
   *  carry require-hedge. */
  recDeltaTypicalBehind: (deltaFormatted: string, behindFormatted: string): string =>
    `The ~$${deltaFormatted} above is an average across the futures we tested. In about half of them, this change likely comes out about $${behindFormatted} or more behind.`,
  /** The withheld reason for `state-certification-pending` (Q5): the STATE by name, the TRUE reason
   *  (rates not officially set), the DIRECTION honestly, framed as REFUSING to guess. "could" carries
   *  require-hedge on its own. `stateName` arrives from the existing stateOption* copy (no re-typed
   *  state name).
   *
   *  ⚠️ NO LONGER LIVE FOR NC (2026-08-02) — S.L. 2026-41 § 44.1(a) enacted NC's rate schedule, so
   *  that household mints. The reason kind stays because the machinery is generic and any future
   *  directional state re-arms it; the mint leg is seam-proven (oracleToken `_pinningOverride`).
   *  THE "around August" CLAUSE WAS DROPPED WITH THE PIN: it promised a specific month tied to NC's
   *  FY2025-26 certification, which no longer gates anything — and a withhold that names a date it
   *  cannot keep is exactly the promise this product must not make. A future state's pin event may
   *  have any timing, so this sentence commits to none. */
  recHoldStateCert: (stateName: string): string =>
    `${stateName} hasn’t officially set its upcoming income-tax rates yet, so we’re holding off rather than guess — converting could help or hurt depending on the final rate, and we won’t call it until those rates are settled.`,

  // --- Act-4 · U16 §S3b — the heir-bracket disclosure (leave-more) + the viz aria sentence (AT parity:
  //     every disclosed figure reachable inside the role="img" name). Figures PRE-FORMATTED (money.ts). ---
  /** One rung of the statutory ordinary-bracket ladder, as a radio label. The ladder itself is
   *  DERIVED from `ordinaryBracketsMFJ` — never re-typed — so this slot only dresses the figure. */
  assumptionHeirBracketOption: (percentFormatted: string): string => `${percentFormatted}%`,
  /** The leave-more heir-bracket note — the assumed IRD bracket the after-tax bequest is computed at
   *  (recDisc* ⇒ require-hedge-swept; "Assumes" + "roughly" carry it). The percent arrives pre-formatted.
   *
   *  ✅ THE "adjust it in your assumptions if that's off" CLAUSE IS RESTORED (2026-08-14), in the same
   *  change that shipped the seat — which is the ONLY condition under which it may exist. It was
   *  dropped 2026-08-02 because it was a DEAD END: no heir-bracket seat existed in
   *  `assumptionRegistry.ts` or `AssumptionPanel.tsx`, so the sentence sent the reader hunting for a
   *  control we had never built, and someone looking for something that isn't there concludes they
   *  missed it. The seat now exists (`heir-bracket`, `AssumptionPanel.tsx`, gated on
   *  `chosenGoal === 'leave-more'` — the only goal whose objective reads the bracket).
   *  ⚠️ THE COUPLING IS PERMANENT AND RUNS BOTH WAYS: if the seat is ever removed or its gate is
   *  narrowed so this note can render without a reachable row, DROP THIS CLAUSE IN THE SAME CHANGE.
   *  The note and the row ship together or not at all. */
  recDiscHeirBracket: (percentFormatted: string): string =>
    `Assumes your heirs are in roughly the ${percentFormatted}% tax bracket when they inherit — adjust it in your assumptions if that’s off.`,
  // --- Act-4 · U17 §S5 — the saved record's AGE on the card. ---
  /** The mint year, spoken as a calendar year rather than a day count. It rides a SLOT because the
   *  free-numeral gate (/\d/) reds any digit written into a static `recommend*` line — and because
   *  the year is derived from `record.mintedAt` through the one local-calendar chain, never from a
   *  second clock read. R3 keeps the card to existence + age + standing, so this is the only figure
   *  it ever speaks. */
  recommendRecordSavedIn: (year: number): string => `Saved in ${year}.`,
  // --- The year-by-year table (Act 5, U7): the heading's dated words, the savings key and a row's sentences. The
  // pilot's drafts, shipped flagged. A person rides as their mid-sentence name (`you` / `your spouse` when none was
  // entered) with `you` set for the first person's fallback, so a verb agrees ("you live", "Sam lives"); a possessive
  // rides whole ("Sam’s", "your", "your spouse’s"). Every figure is pre-formatted on the table's one grain. ---
  /** The rough view's market, bound by the decision record's §5.2 and §5.4: history's worst start for a retiree with
   *  half in stocks, at the plan's own market level, never "the worst" and never a floor, and steady after its run. Its
   *  lifespans are the steady future's middle ones (`roughSequence.ts`: "the rough market and the steady future's
   *  lifespans"), said so a step at a first death reads as one (U10's B-W1). */
  workbenchRoughWhat: (startYear: number, endYear: number, years: number): string =>
    `One future, in a rough market, with middle lifespans: the market runs as history did from ${startYear} to ${endYear}, the worst ${years}-year start for a retiree with half in stocks, scaled to your plan’s own market. Markets can do worse. After those ${years} years it is steady.`,
  workbenchLivesOne: (mid: string, you: boolean, possessive: string, age: number): string =>
    `In both markets, ${mid} ${you ? 'live' : 'lives'} to ${age}, the age about half of people of ${possessive} age and sex reach.`,
  workbenchLivesTwo: (
    firstMid: string,
    firstYou: boolean,
    firstPossessive: string,
    firstAge: number,
    survivorMid: string,
    survivorAge: number,
  ): string =>
    `In both markets, ${firstMid} ${firstYou ? 'live' : 'lives'} to ${firstAge}, the age about half of people of ${firstPossessive} age and sex reach, and ${survivorMid} to ${survivorAge}, the age by which the chance that either of you is still alive falls to about a half.`,
  workbenchStopsIn: (year: number): string => `In this table, work stops in ${year}, the year your answer’s date gives.`,
  // Only once work stops: a working year's Spending is the household's figure for a working year, on either track
  // (the U7 review's W5).
  workbenchFloorTrack: (): string => 'Once work stops, this table shows essentials-only spending: your answer’s date is figured on that level.',
  workbenchNoDate: (year: number): string =>
    `Your answer found no date in its window, so this table has work stopping in ${year}, the window’s last year.`,
  // Row one's year claims nothing about when the balances were entered (a re-saver entered them later: the build year
  // survives every save, U17 §S0.3's law, `bandAgedPremiseFresh`'s words); the StaleBanner's aged line says that cause,
  // from the save's own year (round 3 of the milestone-1 review).
  workbenchAged: (year: number): string => `Row one is ${year}, the year this plan was built; the years since are modeled, not records.`,
  workbenchSourcePretaxOf: (mid: string): string => `Pre-tax, ${mid}`,
  workbenchAccountOf: (possessive: string, kind: string): string => `${possessive} ${kind}`,
  // An inherited IRA named by the year its owner died (the Act 5 plan's U13): two of one heir's read apart, and each says
  // when its ten-year clock started (`enteredAccountName`, `tableRun.ts`).
  inheritedIraOf: (possessive: string, deathYear: number): string => `${possessive} IRA inherited in ${deathYear}`,
  // Two of one heir's from deaths in the same year: their place in the entered order.
  inheritedIraOfNth: (possessive: string, deathYear: number, n: number, of: number): string => `${possessive} IRA inherited in ${deathYear} (${n} of ${of})`,
  // The inherited IRA's drawer questions that name the heir or a year (U13; the static words sit beside
  // `inheritedSectionHeading`). `mid` is the heir as named mid-sentence ("Alex", or "you" before names are entered), so
  // the verb follows `you`.
  inheritedNeedsHeirBirthYear: (possessive: string): string => `These questions turn on ${possessive} birth year. Enter it on Family first.`,
  inheritedFromSpouseLegend: (mid: string): string => `Did ${mid} inherit it from a husband or wife?`,
  inheritedDisabledLegend: (mid: string, you: boolean): string => `When they died, ${you ? 'were you' : `was ${mid}`} disabled or chronically ill?`,
  inheritedChildLegend: (mid: string, you: boolean): string => `When they died, ${you ? 'were you' : `was ${mid}`} their child and under 21?`,
  // Asked only when the two birth years are exactly ten apart: the years are named, never "ten years" stated as the gap,
  // so a heir 10 years 9 months younger never reads the answer as settled No (gap 3's review, round 2).
  inheritedTenYearsLegend: (mid: string, you: boolean, ownerBorn: number, heirBorn: number): string =>
    `The person who left it was born in ${ownerBorn} and ${you ? 'you were' : `${mid} was`} born in ${heirBorn}. By the two exact birthdays, ${you ? 'are you' : `is ${mid}`} more than ten years younger?`,
  inheritedBirthHalfLegend: (year: number): string => `Were they born in the first half of ${year} or the second?`,
  inheritedBeforeApril1Legend: (year: number): string => `Did they die before April 1, ${year}?`,
  inheritedDecemberLabel: (year: number): string => `Its balance on December 31, ${year}`,
  // F1: the question before it, and its label when money moved in.
  inheritedMovedInLegend: (year: number): string => `Has any money moved into this account since December 31, ${year}?`,
  inheritedDecemberAllLabel: (year: number): string => `The balance on December 31, ${year} of all the money in it now`,
  // F3: an owner who died in their required beginning year, on or after April 1, owed their first required withdrawal
  // (for the year before) by that April 1 too.
  inheritedFirstYearTooHelp: (firstYear: number): string =>
    `Count their ${firstYear} required withdrawal too, if any of it was not taken by April 1, ${firstYear + 1}.`,
  // An inherited IRA takes no new money, so $0 then beside money today is the wrong balance (`december-zero`).
  inheritedDecemberZero: (year: number): string =>
    `It can’t have held $0 on December 31, ${year} and hold money today. Use the balance it had then wherever it was held, even if that was still in the name of the person who left it.`,
  inheritedHasFigureLegend: (year: number): string => `Do you have the custodian’s figure for its required withdrawal in ${year}?`,
  inheritedCustodianFigureLabel: (year: number): string => `The custodian’s required withdrawal for ${year}`,
  // The split's deadline (December 31 of the year after the death) can still be ahead in the asked year: then the
  // question asks how it stands now, never about a date not yet come.
  inheritedSharedLegend: (by: number, asked: number): string =>
    by < asked
      ? `Was it shared with another heir and not split into separate accounts by December 31, ${by}?`
      : 'Is it shared with another heir and not yet split into separate accounts?',
  // The owner's own death-year amount (KTD25). A death this year: the custodian's live figure, what is still to come
  // out now. A death last year: the amount left on December 31 of the death year, a fixed figure, since a withdrawal
  // this year counts against it and this year's own minimum together (`inheritedLedgerParams`, the engine's open row).
  inheritedHasDeathYearLegend: (year: number, atYearEnd: boolean): string =>
    atYearEnd
      ? `Do you have the custodian’s figure for how much of their ${year} required withdrawal had not come out by December 31, ${year}?`
      : `Do you have the custodian’s figure for how much of their ${year} required withdrawal is still to come out?`,
  // A death last year: the figure as it stood at that year's end. A make-up taken this year is never taken off it here (it
  // goes in the taken-so-far box, which the engine counts against the two together), or it would count twice, rosy.
  inheritedHasDeathYearHelp: (year: number, atYearEnd: boolean, firstYear?: number): string =>
    (atYearEnd
      ? `The custodian is the firm that holds the account. Use what was left on December 31, ${year}: anything taken out in ${year + 1} goes under “Taken out so far in ${year + 1}”, not here. If all of it had come out by then, answer Yes and enter $0.`
      : 'The custodian is the firm that holds the account. If all of it has already come out, answer Yes and enter $0.') +
    (firstYear !== undefined ? ` Count their ${firstYear} required withdrawal too, if any of it was not taken by April 1, ${firstYear + 1}.` : ''),
  inheritedDeathYearLabel: (year: number, atYearEnd: boolean): string =>
    atYearEnd ? `Not taken out of their ${year} required withdrawal by December 31, ${year}` : `Still to come out of their ${year} required withdrawal`,
  // The "No" on the death-year figure question, naming the figure that question asked.
  inheritedRefuseDeathYearUnknown: (year: number, atYearEnd: boolean): string =>
    `Only the custodian knows how much of their ${year} required withdrawal ${atYearEnd ? `was left on December 31, ${year}` : 'is still to come out'}, and this version can’t plan it without that figure, so it can’t be added here.`,
  inheritedTakenLabel: (year: number): string => `Taken out so far in ${year}`,
  inheritedMinimumsLegend: (from: number, to: number): string =>
    from === to
      ? `Was the required withdrawal for ${from} taken out by December 31, ${from}?`
      : `Was each year’s required withdrawal, ${from} through ${to}, taken out by December 31 of its year?`,
  inheritedNamedLegend: (mid: string, you: boolean): string =>
    `${you ? 'Were you' : `Was ${mid}`} named on the account as its beneficiary, or did it come through a will, an estate or a trust?`,
  inheritedDeathYearInTimeLegend: (deathYear: number): string =>
    `If they owed a required withdrawal for ${deathYear}, was all of it taken out by December 31, ${deathYear + 1}?`,
  inheritedEarlierYearLabel: (year: number): string => `Taken out in ${year}`,
  inheritedLeftToLegend: (mid: string, you: boolean): string => `If ${mid} ${you ? 'die' : 'dies'} first, who gets it?`,
  inheritedSplitLabel: (other: string): string => `Split between ${other} and someone else`,
  inheritedRefusePastEnd: (last: number): string =>
    `The law says it had to be empty by the end of ${last}. This version can’t plan an inherited IRA past that year, so it can’t be added here.`,
  // The custodian's figure off the heir's own divisor (KTD25's cross-check): the figure the heir's age gives, quoted, and
  // every cause the predicate covers (a typed figure, the birth year on Family, another person's life).
  inheritedRefuseFigureMismatch: (computed: string, possessive: string): string =>
    `That figure doesn’t match the $${computed} that ${possessive} age gives for that balance. If both figures and the birth year on Family are right, the custodian may be using another person’s life, which this version can’t plan, so it can’t be added here.`,
  // A shared account (KTD25): past its split deadline it stays figured on the other heir's age; before it, splitting in
  // time still lifts that, so the words say when.
  inheritedRefuseShared: (by: number, asked: number): string =>
    by < asked
      ? 'An IRA shared with another heir and not split in time may be figured on the other heir’s age, which this version can’t plan yet, so it can’t be added here.'
      : `An IRA shared with another heir may be figured on the other heir’s age unless it is split into separate accounts by December 31, ${by}. This version can’t plan that yet, so it can’t be added here until it is split.`,
  inheritedRefuseSplit: (other: string): string =>
    `An account split between ${other} and someone else is something this version can’t plan yet, so it can’t be added here.`,
  inheritedBirthYearRange: (from: number, to: number): string => `That year has to be from ${from} to ${to}.`,
  inheritedDiedAfterAsked: (year: number): string => `The year they died can’t be later than ${year}.`,
  inheritedPaceYearOutside: (paceYear: number, from: number, to: number): string =>
    `The withdrawal pace set for it ends in ${paceYear}, outside ${from} to ${to}, the years the law allows. Change its pace first: Action Items → Strategies → Inherited IRA pace.`,
  workbenchRolledIn: (year: number, accounts: string): string => `from ${year}, also ${accounts}, rolled in`,
  // An inherited IRA's year sentences (the Act 5 plan's U13; `inheritedYearNotes`, `cashFlowsView.ts`).
  cashFlowsInheritedLastNote: (name: string): string => `The law’s last year for ${name}: everything left in it comes out.`,
  // The year an inherited IRA is emptied before the law's last year (gap 3's review): by a chosen last year, or as the
  // year's last source of cash. Shipped flagged for Briggsy's read.
  cashFlowsInheritedEmptiedNote: (name: string): string => `Everything left in ${name} comes out.`,
  // Tax Strategies' Details table, the same event by its year (`detailsView`).
  taxStratDetailsInheritedLeft: (name: string, year: number): string =>
    `${upperFirst(name)} goes to someone outside this plan, so its balance left the plan in ${year}.`,
  cashFlowsInheritedLeftNote: (name: string): string =>
    `${upperFirst(name)} goes to someone outside this plan, so its balance leaves the plan this year.`,
  cashFlowsInheritedMovedNote: (amount: string, name: string): string =>
    `~$${amount} taken from ${name} was more than this year needed, so it moved to taxable.`,
  cashFlowsInheritedAlreadyOut: (label: string): string => `${label}, already out`,
  mapsInheritedBooked: (amount: string, name: string): string =>
    `~$${amount} came out of ${name} before the balance you entered. It counts as this year’s income, so its tax is on the map, but the money isn’t.`,
  cashFlowsInheritedMoved: (label: string): string => `${label}, moved to taxable`,
  /** A home sale's own column in the Other inflows drill, and its leaf on Maps (gap 5's U11): the money kept, by the
   *  household's own name for the sale. */
  cashFlowsOneTimeSaleItem: (name: string): string => `${name}, kept from the sale`,
  /** Maps in a year with a home sale's taxed slice (KTD9; `mapsInheritedBooked`'s shape): income with no money moved. */
  mapsHomeSaleTaxed: (amount: string): string =>
    `~$${amount} of a home sale’s gain counts as this year’s income, so its tax is on the map, but the gain itself isn’t money coming in.`,
  workbenchRowRmdMoved: (amount: string): string =>
    `~$${amount} of the required withdrawal was more than this year needed, so it moved to taxable.`,
  workbenchRowNotKeptRetired: (amount: string): string =>
    `~$${amount} more came in than this year’s spending. The tool doesn’t keep it: it isn’t saved or grown here.`,
  // A working year's left over the tool doesn't keep, said by why (the U7 review's W3, W4): the household's answer
  // (spent, or not sure), no answer yet or a first year with none to ask about, a figure for a working year gone out
  // of date, or the cap that binds (the figure they said, or their first working year's left over when it is smaller).
  workbenchRowNotKeptNoCredit: (amount: string): string =>
    `~$${amount} was left over from pay. Your answer on the left over doesn’t count it as saved, so the tool doesn’t keep it.`,
  workbenchRowNotKeptUnsaid: (amount: string): string =>
    `~$${amount} was left over from pay. The tool keeps a left over only when your first working year has one and you say it’s saved, so it doesn’t keep this.`,
  workbenchRowNotKeptWaiting: (amount: string): string =>
    `~$${amount} was left over from pay. The tool doesn’t keep any left over while your figure for a working year is out of date.`,
  workbenchRowNotKeptAboveCap: (amount: string): string =>
    `~$${amount} of the left over is above what you said goes into savings each year, so the tool doesn’t keep it.`,
  workbenchRowNotKeptAboveFirstYear: (amount: string): string =>
    `~$${amount} of the left over is above what your first working year has left over, the most the tool keeps in a year, so it doesn’t keep it.`,
  workbenchRowNotKeptAfterDeath: (amount: string): string =>
    `~$${amount} was left over from pay. After a death the tool counts none of the left over as saved, so it doesn’t keep it.`,
  // A saved answer's year the money runs out: the engine composed a credit and then forfeited it (`taxOverlay.ts`'s
  // run-out breaks write a zero credit), so the first working year's cap is not the reason (build 2's whole-file
  // review, round 1, correctness #1). The row's own `workbenchRowRanOut` line follows it.
  workbenchRowNotKeptRanOut: (amount: string): string =>
    `~$${amount} was left over from pay. In a year the money runs out, the tool keeps none of the left over.`,
  // A what-if's row, where the plan carries no left over though "All of it" is stored, and the what-if's own draft reads
  // another state than the plan's (`TableMeta.leftOverPlanKeepsNone`): a what-if carries the PLAN's credit (U14), so the
  // plan is the cause. The plan's own reason ("your first working year has none", "your figure is out of date") would
  // sit beside rows that show the opposite (build 2's whole-file review, round 2).
  workbenchRowNotKeptPlanKeepsNone: (amount: string): string =>
    `~$${amount} was left over from pay. A what-if keeps a left over only where your plan keeps one, and your plan keeps none right now, so the tool doesn’t keep this.`,
  workbenchRowSurvivor: (mid: string, you: boolean): string =>
    you ? 'From this year, you are on your own.' : `From this year, ${mid} is on their own.`,
  workbenchRowRolledOver: (fromPossessive: string, toPronoun: string): string =>
    `${upperFirst(fromPossessive)} pre-tax savings are ${toPronoun} from this year.`,
  workbenchRoughSteadyFrom: (endYear: number): string => `From here the market is steady: history’s run ends with ${endYear}.`,
  /** A sentence that holds the same in a run of years is said once, on the run's first year. */
  workbenchNoteThrough: (note: string, lastYear: number): string => `${note} The same each year through ${lastYear}.`,
  // --- Retirement → Cash Flows (Act 6 · RC6) ---
  cashFlowsOther: (label: string): string => `Other income, ${label}`,
  cashFlowsPayTaxed: (label: string): string => `Pay counted for tax, ${label}`,
  cashFlowsOtherTaxed: (label: string): string => `Other income counted for tax, ${label}`,
  cashFlowsAgesKey: (labels: readonly string[]): string => `Age shows ${labels.join(' / ')}.`,
  cashFlowsYearNote: (year: number, note: string): string => `${year}: ${note}`,
  /** Whose stop year a table's rows run at, by run, where it isn't the one line over the whole table: a what-if's
   *  stop-year lever (its own year, never the answer's date), and, in the paired view, each run's when they differ. */
  cashFlowsRunStopsDated: (run: string, year: number): string => `${run}: work stops in ${year}, the year your answer’s date gives.`,
  cashFlowsRunStopsNoDate: (run: string, year: number): string =>
    `${run}: your answer found no date in its window, so work stops in ${year}, the window’s last year.`,
  cashFlowsRunStopsLever: (run: string, year: number): string => `${run}: work stops in ${year}, the year this what-if sets.`,
  // --- Retirement → Cash Flows → Maps (Act 6 · RC20) ---
  /** The chosen year and both ages ("2031, age 65/63"), with what kind of year it is where the run has working years. */
  mapsYear: (year: number, ages: string, kind: 'working' | 'retired' | 'plain'): string =>
    `${year}, age ${ages}${kind === 'working' ? ': a working year' : kind === 'retired' ? ': work has stopped' : ''}`,
  /** The year's one-path sentence: the future named (plan 4.0), each total with its own mark ("~$118,402"). */
  mapsKey: (year: number, inText: string, outText: string, steady: boolean): string =>
    `In ${year}, in the ${steady ? 'steady' : 'rough'} market, ${inText} comes in and ${outText} goes out.`,
  mapsRanOut: (year: number): string =>
    `The money runs out in ${year} in this future. That year’s figures hold what the year asked for, not what was paid, so it has no map.`,
  /** The slider's spoken value: the year, each person named with their age (one on their own after a death, in the
   *  catalog's calm frame, `workbenchRowSurvivor`), and what kind of year it is where the run has working years. */
  mapsYearSpoken: (
    year: number,
    people: readonly { readonly mid: string; readonly you: boolean; readonly age: number | null }[],
    kind: 'working' | 'retired' | 'plain',
  ): string => {
    const alive = people.filter((p): p is { mid: string; you: boolean; age: number } => p.age !== null)
    const is = (p: { mid: string; you: boolean; age: number }) => `${p.mid} ${p.you ? 'are' : 'is'} ${p.age}`
    const who =
      alive.length === people.length
        ? alive.map(is).join(' and ')
        : alive.map((p) => `${is(p)}, ${p.you ? 'on your own' : 'on their own'}`).join(' and ')
    return `${year}: ${who}${kind === 'working' ? '; a working year.' : kind === 'retired' ? '; work has stopped.' : '.'}`
  },
  /** The first year's entered figures, named by year (on a later year's map "this year" would read as the year shown). */
  mapsApproxNote: (startYear: number): string =>
    `A figure marked ~ is worked out by the tool. ${startYear}’s pay and spending show as you entered them.`,
  mapsStopsIn: (year: number): string => `In these figures, work stops in ${year}, the year your answer’s date gives.`,
  mapsNoDate: (year: number): string =>
    `Your answer found no date in its window, so these figures have work stopping in ${year}, the window’s last year.`,
  mapsAged: (year: number): string => `The first year shown is ${year}, the year this plan was built; the years since are modeled, not records.`,
  mapsFloorTrack: (): string => 'Once work stops, these figures show essentials-only spending: your answer’s date is figured on that level.',
  mapsRunsOut: (year: number): string => `In this future the money runs out in ${year}.`,
  mapsConversion: (amount: string): string =>
    `~$${amount} moved from pre-tax to Roth this year. That move stays inside your savings, so it isn’t on the map; the income tax it adds is.`,
  mapsIrmaa: (medicare: string, surcharge: string): string => `Medicare’s ~$${medicare} includes ~$${surcharge} of Medicare’s income surcharge.`,
  mapsChartTitle: (year: number, run: string): string => `Where the money goes in ${year}: ${run}`,
  mapsNodeWords: (name: string, amount: string): string => `${name}: ${amount}`,
  mapsLinkWords: (from: string, to: string, amount: string): string => `${from} to ${to}: ${amount}`,
  mapsTotalWords: (name: string, amount: string): string => `${name} ${amount}`,
  // --- A fact as the Profile cards and Health Care's tray print it (Act 5, U8's facts page, retired by RC13b): it reads
  // exactly, as given (R11): every figure here is the household's own, pre-formatted whole dollars, never "~" or "about". ---
  /** A fact's one door, named for what it opens (its visible text is "Edit"): "Edit Social Security", "Edit medicare".
   *  A title that opens on a proper noun keeps its capital. */
  workbenchFactsEditName: (title: string): string =>
    `Edit ${/^(Social Security|Medicare|Roth)\b/.test(title) ? title : `${title.charAt(0).toLowerCase()}${title.slice(1)}`}`,
  workbenchFactDollars: (amount: string): string => `$${amount}`,
  workbenchFactPerYear: (amount: string): string => `$${amount} a year`,
  workbenchFactPerMonth: (amount: string): string => `$${amount} a month`,
  workbenchFactPerMonthAndYear: (month: string, year: string): string => `$${month} a month ($${year} a year)`,
  /** The Living card's figure under the row label `profileRowBudget` ("Set by your budget"), its one host: the label
   *  says where the figure comes from, so the value never repeats it (the line half's review, round 2's eye). */
  workbenchFactSpendBudget: (total: string): string => `$${total} a year`,
  /** The same with a line that repeats charged in the first year (gap 4's U8): the figure is that year's. */
  workbenchFactSpendBudgetFirstYear: (total: string): string => `$${total} in your first year`,
  /** The budget's figure with the out-of-pocket medical it holds named (U10's walk, A-W2, fork a): under a budget the
   *  medical is added on top of the lines (`budgetYearZeroFullTotal`), so the card's figure is the lines plus it, and the
   *  rule never moves that part (`cashTermsForYear` leaves the held medical out of the living spending). */
  workbenchFactSpendWithMedical: (value: string, medical: string): string => `${value}, with $${medical} of medical`,
  workbenchFactPercent: (pct: string): string => `${pct}%`,
  /** An account or a stream, by whose it is: "Sam’s 401(k)", "Your pension". */
  workbenchFactOwned: (possessive: string, noun: string): string => upperFirst(`${possessive} ${noun}`),
  workbenchFactLeftOverSaved: (amount: string): string =>
    `All of it goes into savings or investments (you answered against $${amount} a year left over)`,
  /** A custom withdrawal order, first to last: "Brokerage, then Pre-tax, then Roth". */
  workbenchFactOrder: (buckets: readonly string[]): string => buckets.join(', then '),
  workbenchFactRoth: (amount: string, startYear: number, startPassed: boolean, years: number): string =>
    `$${amount} a year for ${years} year${years === 1 ? '' : 's'}, ${startPassed ? 'started in' : 'starting in'} ${startYear}`,
  /** A line plan as the tray's compared value and the rail's recommendation words (gap 6's KTD11): the line and the years
   *  it fills to it, never an amount. Years as `rothPlanEchoLine`'s. */
  workbenchFactRothLine: (line: string, years: readonly number[] | null, none: readonly number[] = []): string => {
    if (years === null) return `Up to ${line}, in each year that has it`
    if (years.length === 0 && none.length > 0) return `Up to ${line}, which converts nothing in any year of this plan in the steady market`
    if (years.length === 0) return `Up to ${line}, which no year of this plan has`
    return `Up to ${line}, ${lineYearsPhrase(years)}`
  },
  /** A line as the tray's picker offers it and its box shows it (gap 6's U7): its name, opening a choice ("The top of the
   *  22% tax bracket"). Where it sits and what crossing it costs ride under it in the list (the `trayRothLineDetail*`
   *  slots, the fill-to-a-line plan's U9 card, (f)). */
  trayRothLineChoice: (line: string): string => upperFirst(line),
  /** Under a bracket top in the picker: its place, in the first year a plan can fill to it. */
  trayRothLineDetailBracket: (value: string, year: number): string => `In today’s dollars: $${value} of taxable income in ${year}.`,
  /** Under a Medicare surcharge line (gap 6's U7, step 2: named by its effect): its place in the first income year a fill
   *  can reach, and the surcharge each person on Medicare pays a month above it on the bill that year sets. `who`: the one
   *  person on Medicare for that bill, by name (the U9 card's (f): "each" read as both of them when one was enrolled);
   *  null with `both`: two are. */
  trayRothLineDetailMedicare: (value: string, year: number, monthly: string, billYear: number, who: string | null, both: boolean): string =>
    `In today’s dollars: $${value} of income for Medicare in ${year}; above it, a surcharge of about $${monthly} a month ${
      who !== null ? `for ${who}` : both ? 'for each of you' : 'for each of you on Medicare'
    } on the ${billYear} bill.`,
  /** Under the marketplace limit (the U9 card's (f): the one choice with no price): its place, and the year's discount that
   *  one dollar over it ends, rounded up (a cost). */
  trayRothLineDetailMarketplace: (value: string, year: number, discount: string): string =>
    `In today’s dollars: $${value} of income for the marketplace in ${year}; one dollar over it ends that year’s whole discount, about $${discount}.`,
  /** The Medicare extras the run prices with the tool's own figure (no figure of the household's own). */
  workbenchFactExtrasToolFigure: (monthly: string): string => `$${monthly} a month, the tool’s own figure, not one you gave`,
  /** The budget line's window help on the all-retired route, where year 0 is the plan's first year. */
  budgetWindowHelpRetired: (year: number): string =>
    `Counted from this plan’s first year, ${year} — year 0. Leave “through” blank for always.`,
  /** Under a budget line's From or Through box on the all-retired route: the calendar year its count lands on, so "3"
   *  is never left for the household to add up (the register pass of milestone 3's review). */
  budgetWindowYearIs: (year: number): string => `That’s ${year}.`,
  /** The heirs' bracket never chosen: the shown rate is the tool's (Tax Strategies' picker, RC13b; the facts page said it). */
  taxStratHeirDefault: (pct: string): string => `${pct}% is the tool’s starting figure until you choose one.`,
  /** The tray's compared value for a figure the household entered (exact, a fact). */
  trayDollars: (amount: string): string => `$${amount}`,
  /** A repeating line's figure in the tray (gap 4's U9): the cost each time and how often, never "a year"; "every N years" held on one line (no-break spaces: free, the phone split "5" from "years"). */
  trayLineEvery: (amount: string, everyYears: number): string => `$${amount} every\u00a0${everyYears}\u00a0years`,
  /** The tray's compared value for a claim age. */
  trayAge: (age: number): string => `Age ${age}`,
  /** The tray's compared value for the plan's stock share. */
  trayMixPlan: (pct: string): string => `About ${pct}% stocks`,
  /** An inherited IRA's pace in words (the tray's compared value, Settings' value): even amounts through a year. */
  trayPaceEven: (lastYear: number): string => `Even amounts through ${lastYear}`,
  trayPaceEvenTo: (lastYear: number): string => `Even amounts, ending in ${lastYear}`,
  /** The year box's accessible name: the account's name rides with it (two accounts' boxes read apart). */
  trayPaceYearOf: (account: string): string => `${account}: last year`,
  trayPaceNeedsYear: (first: number, last: number): string => `Even amounts wait for a last year, ${first} to ${last}.`,
  // An aged plan: a last year already gone would empty the account in a year the household did not (the Roth row's
  // `workbenchRailRothStartPast`, for the pace's year).
  trayPaceYearPast: (year: number): string => `The last year can’t be before ${year}.`,
  trayPaceYearRange: (first: number, last: number): string =>
    `The last year can be ${first} to ${last}: the law says this account is empty by ${last}.`,
  // One-time money's row (the one-time what-if plan's U4, KTD7). The pilot's drafts, shipped flagged for Briggsy's read: a
  // name in quotes after its noun; the balances "are as of" a year (true whether that year is the last save's or this
  // year's, `balancesYearFor`); the page is "the Income page".
  /** The row's own choice: the plan's year. */
  trayOneTimePlanned: (year: number): string => `In ${year}, as planned`,
  /** The year box's accessible name: the item's name rides with it (two items' boxes read apart). */
  trayOneTimeYearOf: (name: string): string => `${name}: year`,
  /** A blank year, or one outside a gift's years (R10). */
  trayOneTimePickYear: (first: number, last: number | undefined): string => oneTimePickYear(first, last),
  /** A home sale's year outside its years: from the year after its own (R14). */
  trayOneTimeSaleYearRange: (first: number, last: number | undefined, saleYear: number): string =>
    `${oneTimePickYear(first, last)} ${oneTimeSaleLater(saleYear)}`,
  /** A gift's year R15's rule flags (R8): the open years first, as a sale's refused year leads with them, so the words
   *  say the year isn't taken before they say why (U5's card: read alone, the why read as a caution on a year used). */
  trayOneTimeGiftYearInBalances: (first: number, last: number | undefined, year: number, balancesYear: number): string =>
    `${oneTimePickYear(first, last)} ${oneTimeInBalances(year, balancesYear)}`,
  /** A gift R15's rule flags at its own year (R9): leave-out only. */
  trayOneTimeFlaggedGiftNote: (name: string, year: number, balancesYear: number): string =>
    `The inheritance or gift “${name}” is dated ${year}, and your balances are as of ${balancesYear}, so its money may be in them already: it can be left out here, but not moved.`,
  /** A home sale R17 would ask about (R9): no change. */
  trayOneTimeUnsettledSaleNote: (name: string, year: number, balancesYear: number): string =>
    `The home sale “${name}” is dated ${year}, and your balances are as of ${balancesYear}, so it may have closed already and can’t be changed here. Say on the Income page whether it has closed; if not, give it the year you now expect there.`,
  /** A main-home sale beside another (R13): no change. */
  trayOneTimeMainHomesNote: (name: string, other: string): string =>
    `Another main-home sale, “${other}”, is on your plan, and each one’s tax depends on the other’s year, so “${name}” can’t be changed here. Change either on the Income page.`,
  /** A home sale's row, left out (R3), with what it keeps in dollars (`kept`: formatted, the household's own figure). */
  trayOneTimeSaleLeftOut: (kept: string): string => `Leaving the sale out leaves out its tax as well as the ${kept} you keep.`,
  /** A home sale's row, moved (R3). Only a sale answered as the main home assumes the household lives there until then. */
  trayOneTimeSaleMoved: (newYear: number, year: number, mainHome: boolean, kept: string): string =>
    mainHome
      ? `This assumes you live there as your main home until ${newYear}. If you move out years before the sale, more of its gain can be taxed than shown. Its tax is worked out for ${newYear}, and the ${kept} you keep stays the figure you gave for ${year}, in today’s dollars, likely low for a later sale.`
      : `Its tax is worked out for ${newYear}, and the ${kept} you keep stays the figure you gave for ${year}, in today’s dollars, likely low for a later sale.`,
  /** A home sale's row, left out or moved, on a plan with spending lines (R3): a line timed to the sale's year stays
   *  there, and the way it leans (U5's card: the old words asked the couple to recall their own setup and named no
   *  direction; a one-figure plan has no line to time, so it gets none). */
  trayOneTimeSaleHousing: (year: number): string =>
    `Your spending lines on Expenses don’t follow it: a line you set to end or start in ${year} still does, so if a cost of the house ends then, this what-if can read better than it should.`,
  /** An inheritance or gift's row, left out (U5's card: the row quoted no dollars). */
  trayOneTimeGiftLeftOut: (amount: string): string => `This what-if runs without its ${amount}.`,
  /** …moved: its amount is asked in today's dollars, so a set sum moved later is worth less than it says, by the tool's own
   *  price path (U5's card and its re-read). `worth`: formatted, to the nearest $1,000 from $100,000 and the nearest $100
   *  below; undefined, which drops the set-sum sentence, when that figure is not below the face amount (the whole-file
   *  review, round 1: "a set $10,000 … about $10,000" contradicted its own lean). */
  trayOneTimeGiftMoved: (amount: string, newYear: number, worth: string | undefined): string =>
    `Its ${amount} stays the same in today’s dollars in ${newYear}.${worth === undefined ? '' : ` If it’s a set ${amount}, by then it would equal about ${worth} in today’s dollars, so this can read better than it should.`}`,
  /** Beside Apply while the what-if leaves an item out (R7): Apply deletes it, as the Income page's Delete does. */
  trayOneTimeApplyDeletes: (names: readonly string[]): string => {
    const quoted = names.map((n) => `“${n}”`)
    const list = quoted.length === 1 ? quoted[0]! : `${quoted.slice(0, -1).join(', ')} and ${quoted.at(-1)}`
    return `Applying deletes ${list} from your plan, with what you told us about ${quoted.length === 1 ? 'it' : 'them'}.`
  },
  /** Beside Apply while the what-if moves an item (U5's card: a move's Apply said nothing of what it writes). */
  trayOneTimeApplyMoves: (moves: readonly { readonly name: string; readonly year: number }[]): string => {
    const each = moves.map((m) => `“${m.name}” to ${m.year}`)
    const list = each.length === 1 ? each[0]! : `${each.slice(0, -1).join(', ')} and ${each.at(-1)}`
    return `Applying moves ${list} in your plan.`
  },
  // --- The lever rail (Act 5, U15). The pilot's drafts, shipped flagged. Each count rides whole from its one producer
  // (`verdictReadingText`, `dateOddsText`); a run's name rides whole ("Your plan", "This what-if"). ---
  /** Equal counts: the even line (R20). `asEntered` (U10's walk, D-W4): either side holds a spending style, so the line
   *  says the counts are with spending as entered (on the phone it follows a rule's facts, the rings far above). */
  workbenchRailEven: (reading: string, asEntered = false): string => `Both read ${reading}${asEntered ? ' with spending as entered' : ''}.`,
  /** OQ6: the odds name the stop year they read. The plan reads its answer's date… */
  workbenchRailStopsPlan: (year: number): string => `If work stops in ${year}, your answer’s date`,
  /** …or, with no date in the window, the window's last year, said as the table's heading says it. */
  workbenchRailStopsPlanNoDate: (year: number): string =>
    `If work stops in ${year}: your answer found no date in its window, so this reads its last year`,
  workbenchRailStopsWhatIf: (year: number): string => `If work stops in ${year}`,
  /** The stop-year lever's sentence (KTD15): two earners stop together, flagged for Briggsy's read. */
  workbenchRailStopBoth: (year: number): string => `In this what-if, both of you stop work in ${year}.`,
  workbenchRailStopOne: (mid: string, you: boolean, year: number): string =>
    `In this what-if, ${mid} ${you ? 'stop' : 'stops'} work in ${year}.`,
  workbenchRailStopOption: (year: number, plan: boolean): string => (plan ? `${year}, your plan` : String(year)),
  /** A lever's plan value, exact (R11). */
  workbenchRailPlanValue: (value: string): string => `Your plan: ${value}`,
  workbenchRailPerYear: (amount: string): string => `$${amount} a year`,
  /** A tray row's own way back (`trayBack`'s full name): its visible words first, so a voice command that says them
   *  finds it, then what it puts back. */
  workbenchRailBackName: (what: string): string => `${copy.trayBack}: your plan’s ${what}`,
  workbenchRailLineAmount: (name: string): string => `${name}, dollars a year`,
  /** The same box on a line that repeats (gap 4's U9): its amount is one occurrence's cost. */
  workbenchRailLineAmountEvery: (name: string, everyYears: number): string => `${name}, dollars each time, every ${everyYears} years`,
  workbenchRailLineTier: (name: string): string => `${name}: essential or extra`,
  workbenchRailDepositLabel: (account: string): string => `Into ${account}, dollars a year`,
  workbenchRailEmployerPlan: (amount: string): string => `In your plan the employer puts in $${amount} a year.`,
  workbenchRailMixPlan: (pct: string): string => `Your plan’s accounts together hold about ${pct}% stocks.`,
  workbenchRailMixSum: (total: string): string => `The three add to ${total}%; they need to add to 100%.`,
  workbenchRailRothStartPast: (year: number): string => `The first year can’t be before ${year}.`,
  workbenchRailClaimLabel: (possessive: string): string => `${possessive.charAt(0).toUpperCase()}${possessive.slice(1)} age when it starts`,
  workbenchRailClaimRange: (from: number): string => `An age from ${from} to 70.`,
  /** The recommendation's own action, in words (R22). */
  workbenchRailRecAction: (order: string, roth: string): string => `Withdrawal order: ${order}. Roth conversions: ${roth}.`,
  workbenchRailRefusedStopWindow: (first: number, last: number): string =>
    `That stop year is outside the years your answer looks across, ${first} to ${last}.`,
  // The one-time lever's worded refusals (the one-time what-if plan's KTD6; U4 drafted them; shipped flagged for Briggsy's
  // read). A name in quotes after its noun; the balances "are as of" a year (true whether that year is the last save's or
  // this year's, `balancesYearFor`); never when the balances were entered or saved; each says the what-if isn't run.
  /** A home sale saved as closed (R9). */
  workbenchRailRefusedOneTimeClosed: (name: string): string =>
    `The home sale “${name}” has closed, so a what-if can’t leave it out or move it, and this one isn’t run.`,
  /** A move of a gift whose own year R15's rule flags (R9): its money may already be in the balances. */
  workbenchRailRefusedOneTimeUnsettledGift: (name: string, year: number, balancesYear: number): string =>
    `The inheritance or gift “${name}” is dated ${year}, and your balances are as of ${balancesYear}, so its money may be in them already and this what-if isn’t run. If it has come in, delete it on the Income page; if not, give it the year you now expect there.`,
  /** Any change to a home sale R17 would ask about, dated in or before the balances' year (R9). */
  workbenchRailRefusedOneTimeUnsettledSale: (name: string, year: number, balancesYear: number): string =>
    `The home sale “${name}” is dated ${year}, and your balances are as of ${balancesYear}, so this what-if can’t change it and isn’t run. Say on the Income page whether it has closed; if not, give it the year you now expect there.`,
  /** A home sale moved to a year before its own (R14). */
  workbenchRailRefusedOneTimeSaleEarlier: (name: string, saleYear: number): string =>
    `The home sale “${name}” moves only to a year after ${saleYear} here, so this what-if isn’t run.`,
  /** Any change to a main-home sale while another main-home sale is on the plan (R13), naming both. */
  workbenchRailRefusedOneTimeMainHomes: (name: string, other: string): string =>
    `The home sale “${name}” can’t be changed here while another main-home sale, “${other}”, is on your plan, because each one’s tax depends on the other’s year, so this what-if isn’t run. Change either on the Income page.`,
  /** A gift moved outside the plan's years (R10): the item in quotes ahead of the tray's range words. `last` is undefined
   *  while an age is unknown; a first year past the last means no year is open to it. */
  workbenchRailRefusedOneTimeYearOutsideGift: (name: string, year: number, first: number, last: number | undefined): string =>
    `The inheritance or gift “${name}” can’t move to ${year}. ${oneTimePickYear(first, last)} This what-if isn’t run.`,
  /** …a home sale's, with the tray's words for why a sale moves only later. */
  workbenchRailRefusedOneTimeYearOutsideSale: (name: string, year: number, first: number, last: number | undefined, saleYear: number): string =>
    `The home sale “${name}” can’t move to ${year}. ${oneTimePickYear(first, last)} ${oneTimeSaleLater(saleYear)} This what-if isn’t run.`,
  /** A gift moved into a year R15's rule flags, in or before the balances' year (R8): the item in quotes ahead of the
   *  tray's flagged-year words. The Income page asks whether the money came only for the balances' own year, so only
   *  that year's words say it does. */
  workbenchRailRefusedOneTimeInBalances: (name: string, year: number, balancesYear: number): string =>
    `The inheritance or gift “${name}” can’t move to ${year} here. ${oneTimeInBalances(year, balancesYear)} This what-if isn’t run.`,
  /** Gap 6's KTD12: a Roth plan that fills to a line no year of its window has in the what-if's own run (the subsidy rules
   *  with no marketplace limit, years with nobody on marketplace cover, years whose income no Medicare bill reads): it
   *  would convert nothing, so it is not run. The Roth row's wait words. `line` is `conversionLineName`'s. */
  workbenchRailRefusedRothLine: (line: string, firstYear: number, lastYear: number): string =>
    `${firstYear === lastYear ? `${firstYear} doesn’t have` : `No year from ${firstYear} to ${lastYear} has`} ${line} in this what-if, so filling up to it would convert nothing. This what-if isn’t run; choose another line or other years.`,
  // The paired form.
  workbenchPairPay: (label: string): string => `Pay, ${label}`,
  workbenchPairPutIn: (source: string): string => `${source}, put in`,
  workbenchPairTakenFrom: (source: string): string => `${source}, taken out`,
  workbenchPairRequiredOf: (source: string): string => `${source}, required`,
  workbenchPairRanOut: (run: string, year: number): string => `${run}: the money runs out in ${year} in this future.`,
  // --- Act 6 · RC3, Snapshot (`snapshotView.ts`, `ringReading.ts`) ---
  /** The ring's caption on the date route: the stop year the reading is taken at. */
  snapshotRingStopIn: (year: number): string => `if you stop in ${year}`,
  /** The two dials' labels with no date in the window: their rows stop work at the window's top year, the one the ring
   *  names (round 3 of the milestone-1 review, the no-date dials). */
  snapshotStatRateNoDateLabel: (year: number): string => `Withdrawal rate in your first retired year if you stop in ${year}, in the steady future`,
  snapshotStatTaxNoDateLabel: (year: number): string => `Income tax after you stop working, if you stop in ${year}, in the steady future`,
  /** Snapshot's tax dial where the steady run's money runs out: the total stops the year before, and the label says so
   *  (round 3 of milestone 4's review; insight 175). `stop` is the route's lead: an already-retired couple's, a working
   *  household's, or the no-date window's top year. */
  snapshotStatTaxThroughLabel: (stop: 'retired' | 'working' | number, ranOutYear: number): string =>
    `${stop === 'retired' ? 'Income tax' : stop === 'working' ? 'Income tax after you stop working' : `Income tax after you stop working, if you stop in ${stop}`} through ${ranOutYear - 1}, when the money runs out in ${ranOutYear}, in the steady future`,
  /** An aged plan whose stop year has passed (`offsetHasPassed`, the odds chart's own test): the count is the plan's own
   *  reading for that year, kept, and the caption speaks of it in the past rather than offering it as a choice. */
  snapshotRingStoppedIn: (year: number): string => `if you’d stopped in ${year}`,
  /** The Invested accounts card's premise on a plan saved in an earlier year (`agedBalancesYearFor`). */
  snapshotInvestedAsEnteredIn: (year: number): string => `Balances as you entered them in ${year}; what you hold now may differ.`,
  /** Balance Sheet's headline (RC16): the entered balances' total, a fact (no "~"); the premise line rides beside it. */
  balanceSheetTotal: (total: string): string => `Your invested accounts total ${total}`,
  /** A projected figure on a card or in a chart's tooltip: the `~` hedge on a pre-formatted figure. */
  snapshotApprox: (figure: string): string => `~${figure}`,
  /** The withdrawal rate, one decimal, hedged. */
  snapshotRate: (percent: number): string => `~${percent.toFixed(1)}%`,
  /** The fan's x axis: whose age the ticks name. */
  snapshotFanAgeAxis: (name: string): string => `${name}’s age`,
  /** The fan's tooltip lines (both ages, the eight-in-ten range, the middle of the futures). */
  snapshotFanTipRange: (low: string, high: string): string => `Eight in ten futures: ~${low} to ~${high}`,
  snapshotFanTipInner: (low: string, high: string): string => `The middle half of futures: ~${low} to ~${high}`,
  snapshotFanTipMedian: (median: string): string => `The middle of your futures: ~${median}`,
  /** The screen reader's sentences for one year of the fan, each series its own (b9-34's Caddie card: the line once
   *  repeated the outer band's sentence, so every year was heard twice). A range whose two ends print alike reads as one
   *  figure (today, every future starts at one balance: "between ~$1.95mm and ~$1.95mm"). The eight-in-ten band: */
  snapshotFanPoint: (ages: string, low: string, high: string): string =>
    low === high ? `${ages}: eight in ten futures at ~${low}.` : `${ages}: eight in ten futures between ~${low} and ~${high}.`,
  /** The middle-half band: its own range (the 25th to the 75th). */
  snapshotFanPointInner: (ages: string, low: string, high: string): string =>
    low === high ? `${ages}: the middle half of futures at ~${low}.` : `${ages}: the middle half of futures between ~${low} and ~${high}.`,
  /** The middle line: its figure alone. */
  snapshotFanPointMedian: (ages: string, median: string): string => `${ages}: the middle of your futures at ~${median}.`,
  // --- Act 6 · RC4, Probability (`probabilityView.ts`) and the Odds by stop year chart ---
  /** The survivor row under a ring: the count through the X-of-10 slots. `rule`: the side's run holds a spending style,
   *  and the engine reads the survivor count on spending as entered (`buildSurvivorReading`), so the row says it is
   *  without the rule (pass 4, the Caddie's re-read: it sat under "With Guardrails: 9 of 10" and read as the rule's).
   *  "Without it", never the rule's name again (pass 5): the rule's own row sits above it in the same half, and with the
   *  name a count at the ceiling wrapped to two lines at 1440 (385 px, and 432 px with the longer name, in a 363 px half),
   *  so the row's reserve held an empty line under every count. */
  probabilitySurvivorRow: (count: string, rule?: string): string => (rule === undefined ? `As the survivor: ${count}` : `As the survivor, without it: ${count}`),
  /** The essentials row under a ring. */
  probabilityEssentialsRow: (count: string): string => `Essentials only: ${count}`,
  /** The difference line: the two printed counts and nothing else. */
  probabilityDifference: (plan: string, alternative: string, alternativeName: string): string =>
    `Your plan reads ${plan}; ${alternativeName} reads ${alternative}.`,
  /** The difference line when the right side is not your plan: each side named, the two printed counts and nothing else. */
  probabilityDifferenceBetween: (comparedName: string, compared: string, alternativeName: string, alternative: string): string =>
    `${comparedName} reads ${compared}; ${alternativeName} reads ${alternative}.`,
  /** Measured ruling 6 (b9-100, U10's C-H3): on a pair whose sides differ in their spending style AND in another lever,
   *  the counts' basis comes first (measured on `budgetguardrails`' two-change what-if: as entered the what-if lasts in
   *  more futures, 80.3% against 70.1%; with each side's own rule in slightly fewer, 90.05% against 91.30%, so a line
   *  that paired the first basis's odds with the second's spending read rosier than true). Each side named in the
   *  sentence (`comparedName` and `alternativeName` already set for the middle of a sentence), the right side first, as
   *  the difference line names them. No word says which side is better. */
  probabilityDifferenceAsEntered: (comparedName: string, compared: string, alternativeName: string, alternative: string): string =>
    `With spending as entered, ${comparedName} reads ${compared} and ${alternativeName} reads ${alternative}.`,
  /** That pair's counts sentence with the pointer to the rule rows folded in (the chair's round 2 amendment of ruling 6:
   *  the rows under the rings print each side's own-style count in the frame, so the cell points at them, never restates
   *  them). `sentence` ends on its period; `pointer` is a {@link probabilityRuleRowsWhere} form. */
  probabilityDifferencePointed: (sentence: string, pointer: string): string => `${sentence.replace(/\.$/, '')}; ${lowerFirst(pointer)}`,
  /** The subsidy-rules what-if's health line, under the difference line (council 2026-07-03: the rules move health costs
   *  far more than the odds; ported from the health sheet's preview, which RC10 deleted). Each side's own median, never a
   *  difference of two medians. "Premiums", never "costs" (RC10's As-built): the figure holds the net marketplace premium
   *  and Medicare's cost, never the out-of-pocket spending, which sits inside the budget. One hedge: "could" and the "~"
   *  ("around ~" doubled it: the register's *The rules line's door lands on the comparison…* (i)). */
  subsidyRegimeCostDelta: (withFormatted: string, withoutFormatted: string): string =>
    `Lifetime health premiums could run ~$${withFormatted} this way, versus ~$${withoutFormatted} as figured now.`,
  /** The same line where the what-if that tries the rules sits on the RIGHT (a kept what-if) and your plan on the left:
   *  "this way" would point at no half, so the what-if is named. */
  subsidyRegimeCostDeltaWith: (name: string, withFormatted: string, withoutFormatted: string): string =>
    `Lifetime health premiums could run ~$${withFormatted} with ${name}, versus ~$${withoutFormatted} as figured now.`,
  /** The same line where the what-if changes the subsidy rules alone (the rules line's door opens one on current law):
   *  each side's rules named, since "this way" named no rules and the reader could not tell which side cost more (the
   *  door's Caddie walk, b9-cloud-30). */
  subsidyRegimeCostDeltaCurrentLaw: (withFormatted: string, withoutFormatted: string): string =>
    `Lifetime health premiums could run ~$${withFormatted} under current law, versus ~$${withoutFormatted} under the bigger discount your plan assumes.`,
  subsidyRegimeCostDeltaBigger: (withFormatted: string, withoutFormatted: string): string =>
    `Lifetime health premiums could run ~$${withFormatted} if the bigger discount returns, versus ~$${withoutFormatted} under current law, as your plan figures them.`,
  /** The even arm (Caddie 2026-07-10): both medians can ROUND to one figure, and "~$99,800 … versus ~$99,800" reads as a
   *  twin-number glitch — say "about the same" and quote the shared figure once. The compose gates on the FORMATTED
   *  strings being equal. */
  subsidyRegimeCostEven: (costFormatted: string): string =>
    `Lifetime health premiums could run about the same either way: ~$${costFormatted}.`,
  /** A reopened kept what-if after an edit: its name, marked as not kept (the half's title and the picker's choice). */
  probabilityKeptChanged: (name: string): string => `${name} (changed, not kept)`,
  // --- Gap 9's U7, the spending rule's row and facts (the flat forms and their laws sit beside `probabilityRuleReacts`).
  // `self` is the side's own run as entered: `copy.probabilityRuleSelfPlan` or `copy.probabilityRuleSelfWhatIf`. ---
  /** The rule's row: its name from the reading's own style, its count through the X-of-10 slots (R11). */
  probabilityRuleRow: (rule: string, count: string): string => `With ${rule}: ${count}`,
  /** The row while its run is in flight with no reading to keep (its seat held, R11). */
  probabilityRuleRowPending: (rule: string): string => `With ${rule}: Loading…`,
  /** The row unread (R16): no count, never a figure. */
  probabilityRuleRowUnread: (rule: string): string => `With ${rule}: not worked out`,
  /** Fact 1's age, named and whose (R13): the first person's, or "you" on a plan with no name. */
  probabilityRuleWhen: (name: string, age: number): string => (name === '' ? `when you are ${age}` : `when ${name} is ${age}`),
  /** Whose ages a fact names, in the possessive. */
  probabilityRuleWhose: (name: string): string => (name === '' ? 'your' : `${name}’s`),
  /** The ONE price figure, fact 1's form (the veto's figure, Guardrails only, where the drift prints below 100%). Each
   *  caption's first sentence names the rule, so it reads alone under both halves. "At most" (pass 5, the second panel): a
   *  future that has run out counts at what it last spent, so the share is an upper bound, and fact 1's hedge sits under
   *  the fold; the caption says which way it can be off. */
  probabilityRuleDrift: (rule: string, share: string, self: string, when: string): string => `With ${rule}, the typical future spends at most ${share} of what ${self} spends ${when}.`,
  /** The ONE price figure, the 1-in-10 low year, where that year sits on NO limit (the caption council, 2026-12-12: there
   *  "1 in 10 … or less" is a true percentile). Both dollar figures on a $100 grain; the pair is that future's own lowest
   *  year. `base`: on a couple, whose the DOLLARS are, the two of you's or one of you's (that year had one person living,
   *  the engine's flag), said beside the dollars, never beside the share (pass 4, the Caddie's re-read: "67% of what this
   *  what-if spends for one of you" read as a cut only the survivor takes; the share is true of the year whatever its
   *  base, the dollars are one base's: the tie form's own shape); null for a household of one. `medical`: the plan holds
   *  out-of-pocket medical above $0, which the rule's base leaves out of both figures, so the base is named. Also fact 2's
   *  tail. `runOuts` (the run-out population council, wf_a4311f41-1e3, 2026-12-13): the side's rule pass has futures that
   *  run out; the engine ranks each below every funded level (`reduceRuleFacts`), so the 1 in 10 counts them, and the
   *  words name them ("run out of money or have"). The pinned form never says it: its count is of funded years. */
  probabilityRuleDeepest: (rule: string, share: string, self: string, ruleDollars: string, planDollars: string, base: 'couple' | 'alone' | null = null, medical = false, runOuts = false): string =>
    `With ${rule}, 1 in 10 futures ${runOuts ? 'run out of money or have' : 'have'} a year’s spending${medical ? ', not counting medical,' : ''} at ${share} of what ${self} spends, or less: about $${ruleDollars} a year instead of about $${planDollars}${base === 'couple' ? ' for the two of you' : base === 'alone' ? ' for one of you' : ''}.`,
  /** The 1-in-10 low year OFF a limit where its level is a tie (pass 3, the review's blocker 4): the futures at or below
   *  that level (`futures`, Confidence's share words) are not about 1 in 10, so the measured count stands in place of
   *  "1 in 10". The share is true of every tied future, whatever its base; the dollar pair is one representative's (the
   *  engine's, by content), so for a couple it says beside the DOLLARS whose they are, the two of you's or one of you's
   *  (pass 3b, the six-lens review's sentences S4); `base` null for a household of one. `rule` null: the pair law's second
   *  sentence, after its count, which never opens with "With <rule>," again. `runOuts`: as {@link probabilityRuleDeepest}'s
   *  (the count of futures at or below the level holds every future that ran out). */
  probabilityRuleDeepestTie: (
    rule: string | null,
    futures: string,
    plural: boolean,
    share: string,
    self: string,
    ruleDollars: string,
    planDollars: string,
    base: 'couple' | 'alone' | null,
    medical = false,
    runOuts = false,
  ): string =>
    `${rule === null ? `${futures.charAt(0).toUpperCase()}${futures.slice(1)}` : `With ${rule}, ${futures}`} ${runOuts ? (plural ? 'run out of money or have' : 'runs out of money or has') : plural ? 'have' : 'has'} a year’s spending${medical ? ', not counting medical,' : ''} at ${share} of what ${self} spends, or less: about $${ruleDollars} a year instead of about $${planDollars}${base === 'couple' ? ' for the two of you' : base === 'alone' ? ' for one of you' : ''}.`,
  /** The price figure where the 1-in-10 low year sits ON a limit (the caption council's item 2, which AMENDS the seat
   *  council's item 2, "never a count of futures"; pass 3): never "1 in 10", never "or less" and never "or further" (no
   *  year is cut below a limit). `futures` is the engine's count of futures with ANY year on a limit (Confidence's share
   *  words), the population "have at least one year cut to" names, in either base ("at least one", pass 4: "have a year"
   *  read as one lean year, where a limit met near the age its cuts and raises stop can last for life). `form`
   *  ({@link RulePinnedForm}) says which limit and each base's dollars, never withheld because something moves (pass 3b).
   *  `rule` null: the pair law's second sentence, after the count of its cuts (never "With <rule>," again). `medical`: the
   *  plan holds out-of-pocket medical above $0, which every figure here leaves out, so the base is named where a figure
   *  prints. */
  probabilityRulePinned: (rule: string | null, futures: string, plural: boolean, form: RulePinnedForm, medical: boolean): string => {
    const has = plural ? 'have' : 'has'
    const subject = rule === null ? `${futures.charAt(0).toUpperCase()}${futures.slice(1)} ${has} at least one year` : `With ${rule}, ${futures} ${has} at least one year`
    const med = medical ? ', not counting medical' : ''
    // Each base present, labelled for a couple; two bases with the same figures print once.
    const same = (a: RuleLimitFigures, b: RuleLimitFigures) => a.limitLow === b.limitLow && a.limitHigh === b.limitHigh && a.planLow === b.planLow && a.planHigh === b.planHigh
    const entries: { readonly f: RuleLimitFigures; readonly who: string }[] =
      form.couple !== null && form.alone !== null && same(form.couple, form.alone)
        ? [{ f: form.couple, who: 'for the two of you or one of you' }]
        : [
            ...(form.couple !== null ? [{ f: form.couple, who: form.twoPeople ? 'for the two of you' : '' }] : []),
            ...(form.alone !== null ? [{ f: form.alone, who: form.twoPeople ? 'for one of you' : '' }] : []),
          ]
    const ranged = entries.some((e) => e.f.limitLow !== e.f.limitHigh)
    const planMoves = entries.some((e) => e.f.planLow !== e.f.planHigh)
    const label = (who: string) => (who === '' ? '' : ` ${who}`)
    const limitOf = (f: RuleLimitFigures) => (f.limitLow === f.limitHigh ? `$${f.limitLow}` : `$${f.limitLow} to $${f.limitHigh}`)
    const dollars = (): string => {
      if (!ranged && !planMoves) {
        // One figure each, limit and plan: "instead of".
        if (entries.length === 1 && entries[0]!.who === '') return `$${entries[0]!.f.limitLow} a year instead of $${entries[0]!.f.planLow}`
        return entries.map((e) => `$${e.f.limitLow} instead of $${e.f.planLow}${label(e.who)}`).join(', ')
      }
      // The limit alone where only the plan moves; its range where it moves.
      const parts = entries.map((e, i) => `${limitOf(e.f)}${i === 0 ? ' a year' : ''}${label(e.who)}`).join(', ')
      return ranged ? `${parts}, depending on the year` : parts
    }
    const bases = entries.length > 0 ? `${med}: ${dollars()}` : ''
    const lead = form.lead
    switch (lead.kind) {
      case 'lower':
        return `${subject} cut to its lower limit, ${lead.share} of what ${lead.self} spends${lead.thatYear ? ' that year' : ''}${bases}.`
      case 'essentials':
        return `${subject} ${lead.cut ? 'cut to' : 'at'} ${lead.essentials}${bases}.`
      case 'either':
        return `${subject} cut as far as it can cut: to its lower limit${lead.share !== null ? `, ${lead.share} of what ${lead.self} spends${lead.thatYear ? ' that year' : ''},` : ''} or to ${lead.essentials}, whichever is higher${bases}.`
    }
  },
  /** Fact 2 after a pinned sentence whose limit's dollars move with the year (pass 3b): its range, said once more as the
   *  reason, naming only a limit whose dollars moved among the years the count includes (pass 3c, the 3b verification's
   *  sentences N3). `which`: the essentials (Guardrails' or Floor and Ceiling's), Floor and Ceiling's lower limit, both of
   *  its limits, or neither (`switch`: each limit held one figure, and the range is which of the two was higher);
   *  `essentials`: the plan's own word for them (`plural`: its verb agrees). Never printed where only the plan's spending
   *  moves: the limit is then one figure, and the sentence would be false. */
  probabilityRuleLimitMoves: (which: 'essentials' | 'lower' | 'both' | 'switch', essentials: string, plural: boolean): string =>
    which === 'lower'
      ? 'In dollars its lower limit changes from year to year, so it shows as a range.'
      : which === 'both'
        ? 'In dollars these limits change from year to year, so they show as a range.'
        : which === 'switch'
          ? 'Which of the two is higher changes from year to year, so it shows as a range.'
          : `In dollars ${essentials} ${plural ? 'change' : 'changes'} from year to year, so ${plural ? 'they show' : 'it shows'} as a range.`,
  /** The pair law (the caption council's item 7): where the two halves hold two DIFFERENT rules, each caption leads with a
   *  MEASURED count of its own rule's cuts (Guardrails: futures with one of its cuts, every cut counted, the after-death
   *  window included, pass 3; Floor and Ceiling off a limit: futures with at least one year at its lowest), never a rank
   *  written as a count. `skip` (Guardrails, pass 4): the household's Guardrails skips the raise for inflation, which the
   *  count leaves out, said here, since beside Floor and Ceiling's count the caption read as "Guardrails cuts fewer
   *  futures". */
  probabilityRulePairCuts: (rule: string, futures: string, plural: boolean, style: 'guardrails' | 'floor-and-ceiling', skip = false): string =>
    `With ${rule}, ${futures} ${plural ? 'have' : 'has'} ${style === 'guardrails' ? `at least one of its cuts${skip ? ', not counting the years it skips the raise for inflation' : ''}` : 'at least one year at its lowest spending'}.`,
  /** The pair's depth, after its count: the worst 1 in 10 futures' low year in percentile words (off a limit only; on a
   *  limit the pinned form is the count and the depth at once). `base`: whose the dollars are, beside them
   *  ({@link probabilityRuleDeepest}'s law). `runOuts`: as {@link probabilityRuleDeepest}'s (the run-out population
   *  council: "the money runs out or"). */
  probabilityRulePairWorst: (share: string, self: string, ruleDollars: string, planDollars: string, base: 'couple' | 'alone' | null = null, medical = false, runOuts = false): string =>
    `In the worst 1 in 10 futures, ${runOuts ? 'the money runs out or ' : ''}a year’s spending${medical ? ', not counting medical,' : ''} is ${share} of what ${self} spends, or less: about $${ruleDollars} a year instead of about $${planDollars}${base === 'couple' ? ' for the two of you' : base === 'alone' ? ' for one of you' : ''}.`,
  /** The pair law's difference-cell sentence (item 7): both rules' typical spending at fact 1's age, in one sentence where
   *  subtracting the two is correct (each a share of its own side's spending), then its direction (pass 3, the review's
   *  M3): a run-out future counts at what it last spent (fact 1's own caveat), so each share can only sit above the true
   *  one; the two sides run out at different rates, so neither share is a floor to read the other against. */
  probabilityRuleDriftPair: (when: string, ruleA: string, shareA: string, ruleB: string, shareB: string): string =>
    `${when.charAt(0).toUpperCase()}${when.slice(1)}, the typical future spends ${shareA} of what its side spends with ${ruleA}, and ${shareB} with ${ruleB}. A future that has run out counts at what it last spent, so each true share can only be lower.`,
  /** Guardrails' stop (the second rails council, "what the row must carry"): its cuts and raises stop at the ages the
   *  household set, read on the first person's age until that person is gone, then on the one left (`ruleRailAge`); the
   *  skipped raise for inflation goes on at any age. `second` null for a household of one; `skip` false where the
   *  household turned the skip off. */
  probabilityRuleStops: (cutAge: number, raiseAge: number, first: string, second: string | null, skip: boolean): string => {
    const ages = cutAge === raiseAge ? `Its cuts and raises stop at ${cutAge}` : `Its cuts stop at ${cutAge} and its raises at ${raiseAge}`
    const firstAge = first === '' ? 'your age' : `${first}’s age`
    const whose =
      second === null ? `, by ${firstAge}` : `, by ${firstAge} (by ${second === '' ? 'the other’s' : `${second}’s`}, once ${second === '' ? 'the other is' : `${second} is`} the one left on their own)`
    return `${ages}${whose}.${skip ? ' It keeps skipping the raise for inflation after a losing year, at any age.' : ''}`
  },
  /** Fact 3 for Guardrails (the second rails council): the run-outs, led by their total (pass 4, the Caddie's re-read:
   *  eight seats stopped at the first part's "fewer than 1 in 100" and had to add the two), then the parts before its cuts
   *  stop and after, each in its own share words without "futures" again ({@link probabilityRuleRunOutsPart}). `total`:
   *  Confidence's share words for every run-out; `plural`: its verb. A total of none keeps fact 3's own words. `last` (U10's
   *  walk, C-W10 fork b: "About 14 in 100 still run out" sat under a heading reading "about 9 of 10" and read as two
   *  figures that disagree): the share that lasts, the total's complement in its own share words, and the facts heading's
   *  count as it prints there, so the two are tied as one statistic; null where the heading prints no count. */
  probabilityRuleFactRunOutsSplit: (total: string, plural: boolean, before: string, after: string, rule: string, last: { readonly share: string; readonly heading: string } | null = null): string =>
    `${total.charAt(0).toUpperCase()}${total.slice(1)} still ${plural ? 'run' : 'runs'} out of money with ${rule}: ${before} before its cuts stop, ${after} after${last === null ? '' : `, so ${last.share} last: the heading’s ${last.heading}`}.`,
  /** One part of fact 3's split, in Confidence's share kinds, "futures" left to the total before it. */
  probabilityRuleRunOutsPart: (kind: 'fewer' | 'about' | 'more' | 'every', n: number | undefined): string =>
    kind === 'fewer' ? 'fewer than 1 in 100' : kind === 'more' ? 'more than 99 in 100' : kind === 'every' ? 'all of them' : `about ${n ?? 0} in 100`,
  /** Fact 2's medical, where R9's line in the same group did not already name it (its figure form names it): the figures
   *  leave the out-of-pocket medical out, and the rule never cuts it. Said once per group. */
  probabilityRuleMedicalApart: (rule: string, dollars: string): string => `These figures leave out your out-of-pocket medical ($${dollars} a year), which ${rule} never cuts.`,
  /** The not-lower caption where neither fact 1's drift nor the 1-in-10 low year sits below the side's own spending (the
   *  ruling's "say plainly", never an invented figure): the 1-in-10 future never went below it, so at least 9 in 10 did not.
   *  The run-out population council (wf_a4311f41-1e3, 2026-12-13) dropped pass 3b's "while their money lasts": every
   *  future that runs out now ranks below every funded level (`reduceRuleFacts`), so a funded 1-in-10 pick leaves at
   *  least 9 in 10 futures that never run out; `runOuts` (the side's rule pass has any) says so outright, in the page's
   *  own word for it, "last" (fact 3's tie, C-W10): the council's "never run out of money" is the internal-negation
   *  certainty copyGuard never lets pass (`FALSE_CERTAINTY_INTERNAL`), whatever count leads it. */
  probabilityRuleNeverBelow: (rule: string, self: string, runOuts = false): string =>
    runOuts
      ? `With ${rule}, at least 9 in 10 futures last and never spend below what ${self} spends.`
      : `With ${rule}, at least 9 in 10 futures never spend below what ${self} spends.`,
  /** Measured ruling 4 (b9-100, U10's C-H1): right after each "at least one year" count of futures on a limit, the
   *  typical number of years such a future spends there (the engine's median over exactly the futures that count names,
   *  `SpendingRuleFacts.yearsOnLimitMedian`, rounded to whole years), so "at least one year" never reads as one lean
   *  year (measured: 12 years on `dateguardrails`, 9 on `budgetguardrails`, 7 on `floorceiling`). */
  probabilityRuleYearsOnLimit: (years: number): string => (years === 1 ? 'In those futures it is typically one year.' : `In those futures it is typically ${years} years, not one.`),
  /** U10's walk, C-W3: after Guardrails' count of futures at the essentials, where its skipped raise for inflation is on
   *  (a skip lowers the multiplier with no cut, R5j, and a year it brings to the essentials counts here), so a count
   *  above fact 2's count of cuts never reads as a data bug. `essentials`: the plan's own words for them. */
  probabilityRuleSkipToEssentials: (essentials: string): string =>
    `A skipped raise for inflation can bring a year to ${essentials} with no cut, so this count can be above the count of its cuts.`,
  /** R14, the lower count naming no cause (this run's lost futures never spent above the side's own spending). */
  probabilityRuleLowerNoCause: (rule: string, self: string): string => `With ${rule}, the count is lower than ${self} reads without it.`,
  /** R14, the lower count where this run's own lost futures spent above it (a Guardrails raise, a Floor and Ceiling year
   *  above it): the raises cost odds, said as what happened, never as "the raises cost odds". */
  probabilityRuleLowerRaises: (rule: string, self: string): string =>
    `With ${rule}, the count is lower than ${self} reads without it: some futures that last without it run out after it raised spending above what ${self} spends.`,
  /** A share of the plan as a whole percent. */
  probabilityRulePercent: (n: number): string => `${n}%`,
  /** R16, a failure inside the rule's pass (its engine reason is never printed): the first sentence. */
  probabilityRuleUnreadFailed: (rule: string): string => `${rule} isn’t worked out in this run.`,
  /** R16, a style the run could not build, no budget and a blank hold figure: the first sentence. */
  probabilityRuleUnreadHold: (rule: string): string =>
    `${rule} isn’t worked out: with no budget, it needs to know how much of your spending has to hold, and that isn’t answered yet.`,
  /** R16, a style the run could not build, no savings (no tax overlay): the first sentence. */
  probabilityRuleUnreadNoSavings: (rule: string): string => `${rule} isn’t worked out: this plan has no savings for it to work on.`,
  /** R16's last sentence, every cause: the ring stands as entered. */
  probabilityRuleUnreadRing: (self: string): string => `The ring shows ${self} as entered, without it.`,
  /** The shared lead (R11, R23), where the plan holds a style: its count is your plan with spending as entered, without
   *  the rule. It says WHAT is as entered, in the page's own lexicon ("spending as entered", the rings' and the bars'
   *  words): "your plan as entered" fought "without" for five cold readers, since the rule is itself part of the plan as
   *  entered. */
  probabilityLeadAsEntered: (word: string, reading: string, rule: string): string => `${word}: ${reading} futures your plan covers with spending as entered, without ${rule}.`,
  /** The same, where the headline's own run reads the rule's count lower (R23's one exception). */
  probabilityLeadAsEnteredLower: (word: string, reading: string, rule: string): string =>
    `${word}: ${reading} futures your plan covers with spending as entered, without ${rule}; with it, the count is lower.`,
  /** R23's "where the rule's own reading is" clause, on the values-note row beside the folder tabs (measured: the merged
   *  lead wrapped to two lines, the ruling's first fallback). "Reading", one form for read and unread. On Probability
   *  itself it points at the row ({@link probabilityRuleWhereHere}). */
  probabilityRuleWhere: (rule: string): string => `Your plan’s reading with ${rule} is on the Probability tab.`,
  probabilityRuleWhereHere: (rule: string): string => `Your plan’s reading with ${rule} is the first row under your plan’s ring.`,
  /** One side's facts group's heading: the side, the rule, the count. */
  probabilityRuleFactsHeading: (side: string, rule: string, count: string): string => `${side}, with ${rule}: ${count}`,
  probabilityRuleFactsHeadingUnread: (side: string, rule: string): string => `${side}, with ${rule}: not worked out`,
  /** R9, opening each facts group, where the floor has no one figure to quote (a ramped budget, a hold figure not
   *  answered: {@link probabilityRuleNeverAsksFigure} has the rest). */
  probabilityRuleNeverAsks: (rule: string, essentials: string): string => `${rule} never asks you to spend less than ${essentials}, but a future can still run out of money.`,
  /** R9 with the household's own floor in today's dollars, on the four facts' own basis: LIVING spending, the out-of-pocket
   *  medical in neither side (the rule's base leaves it out, `simulate.ts`'s `ruleLiving`). The floor is a budget's
   *  essential lines in the first year (the Living expenses drawer's own essentials total, `essentialLinesAtYearZero`), or
   *  the hold figure less any out-of-pocket medical, exact to the dollar. `medical`: where the plan has out-of-pocket
   *  medical above $0, its yearly figure, said apart as on top of the floor and never cut (the rule holds it whole), so a
   *  low year two lines later never reads as a broken promise. `alone`: a couple whose floor steps down once one of them is
   *  on their own (the engine steps the hold by the survivor share, the medical held whole; a budget's essential lines that
   *  are not held whole step down the same way). `aloneDollars` (pass 4, the Caddie's re-read: readers met "$39,200 … for
   *  one of you" under a $46,800 "never" and could not check it): the one-person floor in today's dollars, the engine's own
   *  (`SpendingRuleFacts.survivorEssentials`, the year loop's essentials for one person), where it holds one figure over
   *  the rule's years; null where it moves, and the step-down is said in words. */
  probabilityRuleNeverAsksFigure: (rule: string, essentials: string, dollars: string, alone: boolean, medical: string | null, aloneDollars: string | null = null, above: string | null = null): string =>
    `${rule} never asks you to spend less than ${essentials}: $${dollars} a year in today’s dollars${alone ? (aloneDollars !== null ? ` while you are both living, and $${aloneDollars} once one of you is on your own` : ' while you are both living, and less once one of you is on your own, as the rest of your spending is') : ''}.${above !== null ? ` ${above}` : ''}${medical !== null ? ` Your out-of-pocket medical ($${medical} a year) is on top of that, and ${rule} never cuts it.` : ''} A future can still run out of money.`,
  /** Floor and Ceiling's lower limit placed above R9's floor, right after it (U10's walk, C-W2 merged into table A): where
   *  every counted year met the lower limit, each base's limit is one figure and sits above that base's floor, its own
   *  figures from the reading's pinned form (`deepest.limit`, never the by-year arrays: 5007's NEGATIVE). Living spending,
   *  the medical apart, as the floor beside it. `alone` null for a household of one or a base not printed. */
  probabilityRuleLowerAbove: (share: string, self: string, couple: string, alone: string | null, twoPeople: boolean): string =>
    `Its lower limit sits above that: ${share} of what ${self} spends, $${couple} a year${twoPeople ? ' for the two of you' : ''}${alone !== null ? ` and $${alone} for one of you` : ''}.`,
  /** Floor and Ceiling's ceiling, at the end of fact 2 (U10's walk, C-W2): `openRuleYear` holds the multiplier at or under
   *  `1 + upper`, so living spending never goes above that share of the side's own. Then whose figures the two shares are:
   *  B9's starting figures where the side's copy holds the defaults, else the side's own; `door` (your plan only) where
   *  they are changed. */
  probabilityRuleCeiling: (high: string, self: string, low: string, isDefault: boolean, door: boolean): string =>
    `It never raises living spending above ${high}% of what ${self} spends. ${low}% and ${high}% are ${isDefault ? 'B9’s starting figures' : `the figures ${self} holds`}${door ? '; you can change them in Living expenses, under Profile → Expenses' : ''}.`,
  /** Fact 1 (R13): the median over the futures with someone living at the named age; a run-out future counts at what it
   *  last spent (the reduction's own rule), which is more than it spends once its money is gone, so the share it prints
   *  can only sit above the true one (said, so no reader takes it for a floor). */
  probabilityRuleFactDrift: (when: string, share: string, self: string, futures: string, couple: boolean): string =>
    `${when.charAt(0).toUpperCase()}${when.slice(1)}, the typical future spends ${share} of what ${self} spends that year. That reads the futures with ${couple ? 'at least one of you' : 'you'} still living then (${futures}), and a future that has run out counts at what it last spent. Once its money is gone it spends less than that, so the true share can only be lower.`,
  probabilityRuleFactDriftNone: (whose: string, couple: boolean): string =>
    `Not read: this run has no year at ${whose} 80, 85 or 90 in which at least half the futures still have ${couple ? 'one of you' : 'you'} living.`,
  /** Fact 2, Guardrails: futures with one of the rule's own cuts, outside fact 4's window (a couple only has that window);
   *  a skipped inflation raise is not one of its cuts (it shows in fact 1's drift), said only where the side's Guardrails
   *  skips the raise (`skip`, pass 5: with the skip off the sentence described something that never happens). */
  probabilityRuleFactCuts: (futures: string, plural: boolean, couple: boolean, skip: boolean): string =>
    `${futures.charAt(0).toUpperCase()}${futures.slice(1)} ${plural ? 'have' : 'has'} at least one of its cuts${couple ? ', not counting cuts in the year one of you is left on your own or the three years after (below)' : ''}.${skip ? ' Years it skips the raise for inflation are not counted here; they show in the typical spending above.' : ''}`,
  /** Fact 2, Floor and Ceiling off a limit (pass 3b, the six-lens review's engine-facts S2): futures with a year that SPENT
   *  at one of its limits, read at the cent (`yearOnLimitFutures`), never its bound events, which fire where nothing is
   *  cuttable and the year spends at the plan. `met` (pass 3c, the 3b verification's sentences N4): the limits those years
   *  met (`SpendingRuleFacts.limitsMet`), so the row says which it was; both named together, as the pinned form does, where
   *  both were met or none was (a count of none). "At least one year" (pass 4), as the pinned form says it. */
  probabilityRuleFactLimitAny: (futures: string, plural: boolean, essentials: string, met: 'lower' | 'essentials' | 'both' | undefined): string => {
    const subject = `${futures.charAt(0).toUpperCase()}${futures.slice(1)} ${plural ? 'have' : 'has'} at least one year cut`
    return met === 'lower'
      ? `${subject} to its lower limit.`
      : met === 'essentials'
        ? `${subject} to ${essentials}.`
        : `${subject} as far as it can cut: to its lower limit or to ${essentials}, whichever is higher.`
  },
  /** Fact 3. */
  probabilityRuleFactRunOuts: (futures: string, plural: boolean, rule: string): string =>
    `${futures.charAt(0).toUpperCase()}${futures.slice(1)} still ${plural ? 'run' : 'runs'} out of money with ${rule}.`,
  /** Fact 4, Guardrails: cuts landing in the year one of you is left on your own or the three after (the council,
   *  2026-12-11), counted apart. The survivor lexicon: never a word for the death itself. Its last clause (pass 4, the
   *  Caddie's re-read): readers added fact 2's count to this one and read the caption's every-cut count as a bug, so it
   *  says a future can sit in both. */
  probabilityRuleFactSurvivorCuts: (futures: string, plural: boolean): string =>
    `${futures.charAt(0).toUpperCase()}${futures.slice(1)} ${plural ? 'have' : 'has'} a cut in the year one of you is left on your own or in the three years after. Those cuts are counted here, not in the cuts above; a future can have both kinds.`,
  /** Fact 4, Guardrails, a couple (the plan's U7 step 8): after a first death with spending above the plan, the rule can
   *  cut in a year the markets did not fall, so "it reacts to the markets" never reads as every cut being the markets'.
   *  "In a year the markets did not fall", never "on a steady market" (U10's walk, C-W4: that named the steady FUTURE
   *  too, where the rule never acts with a worked-out start). The restart (`settleRuleYear`, R5f) sets the scale to the
   *  multiplier as it stands and the steady savings to the year's opening; the steady path then steps on the entered
   *  pass's dollars, so spending above the plan draws savings below it with no fall in the markets. */
  probabilityRuleFactSurvivorSteady: (self: string): string =>
    `After one of you is left on your own, it can also cut in a year the markets did not fall, where spending had risen above what ${self} spends.`,
  /** Fact 4, Floor and Ceiling: the survivor years' typical spending against the side's own, with how many futures. */
  probabilityRuleFactSurvivorDrift: (when: string, share: string, self: string, futures: string): string =>
    `${when.charAt(0).toUpperCase()}${when.slice(1)}, the typical future with one of you on your own spends ${share} of what ${self} has for one person that year. That reads the futures with one of you on your own then (${futures}).`,
  probabilityRuleFactSurvivorNone: (when: string): string => `Not read: no future in this run has one of you on your own ${when}.`,
  /** Fact 4's three dollar figures (the Honesty Hawk's condition on R5e's bounds): plan figures, exact to the dollar (a
   *  rounded limit could print above itself, the calm direction), never a fixed share of the couple's spending. */
  probabilityRuleFactSurvivorLimit: (lowest: string, alone: string, both: string, self: string): string =>
    `The lowest it can take living spending then, for one of you on your own, is $${lowest} a year, where ${self} has $${alone} for one of you and $${both} for the two of you.`,
  /** The survivor share named as B9's default for the costs that step down, and only as that (never the survivor's share
   *  of the couple's spending, which a budget moves). `isDefault`: the plan holds B9's figure. */
  probabilityRuleFactSurvivorShare: (share: string, defaultShare: string, isDefault: boolean, self: string): string =>
    isDefault
      ? `When one of you is on your own, ${self} has the costs that step down fall to ${share} of what the two of you spend on them. ${share} is B9’s starting figure; you can change it in Living expenses, under Profile → Expenses.`
      : `When one of you is on your own, ${self} has the costs that step down fall to ${share} of what the two of you spend on them. B9 starts it at ${defaultShare}; you can change it in Living expenses, under Profile → Expenses.`,
  /** KTD16 with one side's rule read: where its reading is. */
  probabilityRuleStyleOnlyOne: (rule: string, side: string): string =>
    `These differ only in how spending reacts to the markets. The reading with ${rule} is the first row under ${side}.`,
  /** KTD16 with no side's rule read: it says so and points at the row. */
  probabilityRuleStyleOnlyNone: (rule: string, side: string): string =>
    `These differ only in how spending reacts to the markets. The reading with ${rule} under ${side} is not worked out; its row says why.`,
  /** Measured ruling 6 (b9-100, U10's C-H3): a pair whose two sides differ in their spending style AND in another lever
   *  gets the style-only pair's pointer to the rule rows, folded into its counts sentence
   *  ({@link probabilityDifferencePointed}; KTD16's three forms, their second sentence): each side's rule read, one side's,
   *  or none. */
  probabilityRuleRowsWhere: (where: { readonly kind: 'both' } | { readonly kind: 'one' | 'unread'; readonly rule: string; readonly side: string }): string =>
    where.kind === 'both'
      ? 'Each side’s reading with its rule is the first row under its ring.'
      : where.kind === 'one'
        ? `The reading with ${where.rule} is the first row under ${where.side}.`
        : `The reading with ${where.rule} under ${where.side} is not worked out; its row says why.`,
  /** The one polite announcement when a side's rule reading lands (the Shell's status region): the side, the row, then
   *  its caption's first sentence (the price figure, R14's lower clause or the unread reason). */
  probabilityRuleSpoken: (side: string, row: string, first: string): string => `${side}: ${row}. ${first}`,
  // --- Gap 9's U7, the date route's templated forms (the flat forms and their laws sit beside `probabilityRuleDateToday`). ---
  /** A date named inside a sentence (`datePhrase`): the calendar year alone, and with how far off it is. */
  probabilityRuleDateAround: (year: number): string => `around ${year}`,
  probabilityRuleDateFull: (year: number, yearsOut: number): string => `around ${year} (${yearsOut === 1 ? 'about a year out' : `about ${yearsOut} years out`})`,
  probabilityRuleDateNow: (year: number): string => `around ${year} (about now)`,
  probabilityRuleDatePast: (year: number): string => `around ${year} (already come and gone)`,
  /** With no plan clock: the plan's own count. */
  probabilityRuleDateYearsOut: (n: number): string => (n === 1 ? 'about a year out' : `about ${n} years out`),
  /** R12's states, each naming both dates (the rule's in full, the entered one as the lead names it). */
  /** `years` 0: no count (an aged plan with a date at today, where the offsets' gap is not the gap from today). */
  probabilityRuleDateSooner: (rule: string, ruleDate: string, entered: string, years: number): string =>
    `With ${rule}, your plan’s date is ${ruleDate}: ${years === 0 ? '' : years === 1 ? 'a year ' : `${years} years `}sooner than ${entered} without it.`,
  probabilityRuleDateSame: (rule: string, ruleDate: string): string => `With ${rule}, your plan’s date is the same as without it: ${ruleDate}.`,
  /** The caption's price figure where the rule's date is SOONER (U10's walk, C-L1 fork a with D-W11; the prefix the
   *  plan's date-route as-built left to the Caddie pre-walk): tied to the earlier date, so the date's gain never reads as
   *  free (`settingsSpendRuleNotFree`'s own fact: an earlier date comes from spending less in some futures). `price` is
   *  the caption's figure sentence, set mid-sentence. */
  probabilityRuleDateSoonerPrice: (price: string): string => `That earlier date comes with less spending: ${lowerFirst(price)}`,
  probabilityRuleDateLater: (rule: string, ruleDate: string, entered: string, years: number): string =>
    `With ${rule}, your plan’s date is ${ruleDate}: ${years === 0 ? '' : years === 1 ? 'a year ' : `${years} years `}later than ${entered} without it.`,
  probabilityRuleDateNoneWith: (rule: string, windowYears: number, entered: string): string =>
    `With ${rule}, your plan has no date within the next ${windowYears} years; without it, its date is ${entered}.`,
  probabilityRuleDateOnlyWith: (rule: string, ruleDate: string, windowYears: number): string =>
    `With ${rule}, your plan’s date is ${ruleDate}; without it, your plan has no date within the next ${windowYears} years.`,
  probabilityRuleDateNeither: (rule: string, windowYears: number): string => `With ${rule}, your plan has no date within the next ${windowYears} years, and none without it either.`,
  /** R16 on the date route: the line; the caption carries the retired route's per-cause words. */
  probabilityRuleDateUnread: (rule: string): string => `With ${rule}, your plan’s date: not worked out.`,
  /** R14's manner where the rule's date is later or not found: no figure, and the raises named only where this run's own
   *  lost futures (at the date without the rule) spent above the plan. "Don't clear as soon" holds for both states. */
  probabilityRuleDateLaterRaises: (rule: string): string =>
    `With ${rule}, your plan’s odds take longer to get as good: some futures that last without it run out after it raised spending above what your plan spends.`,
  probabilityRuleDateLaterNoCause: (rule: string): string => `With ${rule}, your plan’s odds take longer to get as good.`,
  /** The same where the rule's date is not found within the window (read at the window's last candidate). */
  probabilityRuleDateNoneRaises: (rule: string, windowYears: number): string =>
    `With ${rule}, your plan’s odds don’t get as good within those ${windowYears} years: some futures that last without it run out after it raised spending above what your plan spends.`,
  probabilityRuleDateNoneNoCause: (rule: string, windowYears: number): string => `With ${rule}, your plan’s odds don’t get as good within those ${windowYears} years.`,
  /** Where the rule's date is not found: its four facts have no candidate to be read at (the caption's tail and the facts
   *  block's sentence). */
  probabilityRuleDateNoFacts: (rule: string): string => `The four facts for ${rule} need a stop year, and with it your plan has none.`,
  /** The block's name for assistive tech (a group, described by the R13 caveat). */
  probabilityRuleDateGroup: (rule: string): string => `Your plan’s date with ${rule}`,
  /** The facts block's heading: the rule and its date, and (pass 4, the Caddie's re-read: every seat asked whether the
   *  rule's date had odds of its own, and several guessed lower than the app's grade) the rule track's own odds at that
   *  date, through the entered line's own words (`dateOddsText`); `odds` absent where the rule's track grades no date. */
  probabilityRuleDateFactsHeading: (rule: string, year: number, odds?: string): string =>
    odds === undefined ? `Stopping at your plan’s date with ${rule}: ${year}` : `Stopping at your plan’s date with ${rule}, ${year}: ${odds}`,
  probabilityRuleDateFactsHeadingNone: (rule: string, windowYears: number): string => `Your plan, with ${rule}: no date within the next ${windowYears} years`,
  /** Where the rule's date sits under the entered date's odds line: its opening words quoted, the entered date's calendar
   *  year ({@link probabilityDateOddsWithout}). Four digits keep the longest "where" form at 83 characters. */
  probabilityRuleDateAtStopping: (year: number): string => `under “Stopping in ${year}”`,
  /** R23's "where" clause on the values-note row (no longer than the retired route's own, 83 characters at the longer rule
   *  name: a longer clause wraps the folder tabs). `later` and `none` disclose the direction: the date as entered is the
   *  sooner one. `at`: one of the `probabilityRuleDateAt*` places. */
  probabilityRuleDateWhere: (rule: string, kind: 'date' | 'later' | 'none' | 'neither' | 'unread', at: string): string =>
    kind === 'date'
      ? `Your plan’s date with ${rule} is ${at}.`
      : kind === 'later'
        ? `With ${rule}, your plan’s date is later (${at}).`
        : kind === 'none'
          ? `With ${rule}, your plan has no date this soon (${at}).`
          : kind === 'neither'
            ? `With ${rule}, your plan has no date either (${at}).`
            : `Your plan’s date with ${rule} isn’t worked out (${at}).`,
  /** KTD16 on the date route where your plan holds a style: both rings read spending as entered; where a what-if side
   *  holds a rule (`whatIfRule`), that no what-if is read with one while you are still working (R12), and never where no
   *  what-if holds one (the sentence would be about nothing); then R23's own clause for this tab (`where`, which says
   *  whether your plan's date with the rule is found, later, missing or not worked out, and where it sits), so the cell
   *  never says a rule "is read" where the block under it says its date is later, missing or not worked out. */
  probabilityRuleDateStyleOnlyPlan: (whatIfRule: boolean, where: string): string =>
    `Both rings read spending as entered.${whatIfRule ? ' While you’re still working, no what-if is read with a spending rule.' : ''} ${where}`,
  /** The date route's key-metric odds line where your plan holds a style (gap 9's U7): the entered date's odds, read
   *  without the rule, said so, since the rule's date block sits under it and a reader binds the line to the block's date.
   *  It names its year (pass 4, the Caddie's re-read: on the phone "Stopping then" follows the block headed with the
   *  rule's date and read as that year): the entered date's calendar year, the ring's own "if you stop in". The "where"
   *  clause quotes its opening words (`probabilityRuleDateAtStopping`). */
  probabilityDateOddsWithout: (odds: string, rule: string, year: number): string => `Stopping in ${year}, without ${rule}: ${odds}.`,
  /** The tradeoff line beside it (R28) on a styled plan: the date it counts from named the way the block names it
   *  (`datePhrase`'s short form), and that it is without the rule. */
  dateTradeoffWithout: (rule: string, yearsSooner: number, entered: string, oddsText: string): string =>
    yearsSooner === 1
      ? `Without ${rule}, about a year sooner than ${entered}, the odds are nearer ${oddsText}.`
      : `Without ${rule}, about ${yearsSooner} years sooner than ${entered}, the odds are nearer ${oddsText}.`,
  /** The bars' scope where any side shown holds a spending style (gap 9's U7): both bars read each side's run with
   *  spending as entered, never a rule's pass. `rule` null where the two sides hold different rules. */
  probabilityBarAsEntered: (rule: string | null): string =>
    rule === null ? 'The bars are drawn with spending as entered, without either side’s spending rule.' : `The bars are drawn with spending as entered, without ${rule}.`,
  /** The date lead that heads all five tabs, where the plan holds a style (R11, R23): the date lead, then that it reads
   *  spending as entered, without the rule (the retired lead's lexicon). A lead that closes on a period keeps it at the
   *  end. */
  probabilityDateLeadAsEntered: (lead: string, rule: string): string => {
    // A lead that already says "with what you’ve entered so far" takes only "without <rule>" (never "entered" twice).
    if (lead.endsWith(ENTERED_SO_FAR_TAIL)) return `${lead.slice(0, -1)}, without ${rule}.`
    const closed = lead.endsWith('.')
    return `${closed ? lead.slice(0, -1) : lead}, with spending as entered, without ${rule}${closed ? '.' : ''}`
  },

  // --- Gap 9's U9: R23's line on every screen that stays on spending as entered (the lexicon is U7's above) ---
  /** R23's "where" for a page that draws your plan's own run: Probability's row (or, still working, its date block) and
   *  Retirement Details' rule chart. `details` false where the plan's style builds no rule (no hold figure answered, no
   *  savings): Retirement Details then has no rule chart, so the pointer names Probability alone, whose row says why.
   *  "Reading", one word for read and unread. */
  ruleScopePlanWhere: (rule: string, details: boolean): string =>
    details ? `Your plan’s reading with ${rule} is on Retirement → Analysis, under Probability and Retirement Details.` : `Your plan’s reading with ${rule} is on Retirement → Analysis, under Probability.`,
  /** R23's line on a page that draws your plan's own run (Snapshot, Cash Flows on your plan, Social Security, Stress Test,
   *  Health Care, Tax → Calibration, Blueprint → Goals): every figure on the page uses spending as entered, without the
   *  rule, then where your plan's reading is (`where`: {@link ruleScopePlanWhere}, or on the date route the Analysis tabs'
   *  own {@link probabilityRuleDateWhere} at Probability, so a later, missing or unread date is said as there). No
   *  direction. Measured (b9-98, the builder's step 2): "uses" in place of the brief's "is your plan with" keeps a line on
   *  Snapshot and Stress Test at the longer rule name at his window (3 lines to 2, 4 to 3), and is truer on the pages
   *  whose figures are other runs of your plan (Social Security's claim strategies, Stress Test's stresses, Calibration's
   *  run without conversions). */
  ruleScopePlan: (rule: string, where: string): string => `Every figure on this page uses spending as entered, without ${rule}. ${where}`,
  /** R23's one exception off the Analysis tabs, Snapshot's ring card alone: where the headline's own run reads the rule's
   *  count lower than your plan's, the shared lead's own clause, the ring named (the page has three other figures). */
  ruleScopePlanLower: (rule: string, where: string): string =>
    `Every figure on this page uses spending as entered, without ${rule}; with it, the ring’s count is lower. ${where}`,
  /** The solver's pages (Tax Strategies' Strategies and Summary, its Comparison and Details on the winner and baseline
   *  runs, Snapshot's Recommendations card): every strategy is ranked and drawn on your plan with spending as entered,
   *  never under a rule (KTD10: ranked under a rule, the strategy that forces more cuts would win by them). */
  ruleScopeStrategies: (rule: string, where: string): string =>
    `Every figure on this page is read on your plan with spending as entered, without ${rule}: B9 never ranks strategies with a spending rule. ${where}`,
  /** Cash Flows with a what-if picked (the working one or a kept one): the run drawn is the what-if, the rule its copy
   *  holds; its own reading is under its ring on Probability, once it is open there (all retired), or, still working, no
   *  what-if is read with a rule (R12; `probabilityRuleDateWhatIfStyleOnly`'s lexicon). The answer pinned over Cash Flows
   *  reads your plan, so "every figure" excepts it (U10's walk, C-W1). */
  ruleScopeWhatIf: (rule: string, retired: boolean): string =>
    retired
      ? `Apart from the answer pinned at the top, which reads your plan, every figure on this page is this what-if with spending as entered, without ${rule}. Its reading with ${rule} is under its ring on Retirement → Analysis → Probability, once it is open there.`
      : `Apart from the answer pinned at the top, which reads your plan, every figure on this page is this what-if with spending as entered, without ${rule}. While you’re still working, a spending rule is read only on your plan, not on a what-if.`,
  /** Cash Flows with Recommended picked: the solver's own pick, run with the rule stripped (KTD10). `where`: your plan's
   *  ({@link ruleScopePlanWhere}). */
  ruleScopeRecommended: (rule: string, where: string): string =>
    `Every figure on this page is the Recommended strategy with spending as entered, without ${rule}: B9 never ranks strategies with a spending rule. ${where}`,
  /** Cash Flows' "Your plan beside the what-if" where either side holds a style: both tables are drawn with spending as
   *  entered. `styleOnly`: the two differ only in their spending style, so the two tables are identical by construction,
   *  said so (KTD16's family, {@link analysisStyleOnly}). `rule` null where the two hold different rules. `where`: where
   *  the readings are (the Probability tab under each ring, all retired; still working, only your plan's). The page draws
   *  ONE table, its rows paired by side, so "both sides of this table" (U10's walk, C-W1: "both tables" named a second). */
  ruleScopePaired: (whatIf: string, rule: string | null, styleOnly: boolean, where: string): string =>
    `${styleOnly ? `Your plan and ${whatIf} differ only in how spending reacts to the markets. Both sides of this table are drawn with spending as entered, so no difference shows here.` : `Both sides of this table are drawn with spending as entered, ${rule === null ? 'without either side’s spending rule' : `without ${rule}`}.`} ${where}`,
  /** The paired form's "where", all retired: each side that holds a rule shows it under its ring on Probability. */
  ruleScopePairedWhere: (rule: string | null): string =>
    rule === null
      ? 'Each side’s reading with its rule is under its ring on Retirement → Analysis → Probability.'
      : `The reading with ${rule} is under its ring on Retirement → Analysis → Probability.`,
  /** Probability's Recommended half (KTD10's seat, in place of a rule row): its ring is read with spending as entered,
   *  and why there is no rule reading beside it. */
  probabilityRuleRecommendedRow: (rule: string): string => `Read with spending as entered, without ${rule}: B9 never ranks strategies with a spending rule.`,
  /** Probability, still working: a what-if half whose copy holds a style, in a pair that is not style-only (its ring and
   *  figures are read as entered: `copyRunFor` strips the rule on this route, R12). It names the plan's ring's basis too
   *  (U10's walk, C-W6: "read only on your plan" read as the plan's ring being read with the rule). `planStyled`: your
   *  plan holds a style, whose reading sits under the rings; on a plan with none no rule is read at all, so the sentence
   *  says no what-if is (`analysisStyleSide`'s working lexicon), never "only your plan is read with" one. */
  probabilityRuleDateWhatIfRow: (rule: string, planStyled: boolean): string =>
    planStyled
      ? `Read with spending as entered, without ${rule}, like your plan’s ring: while you’re still working, only your plan is read with a spending rule, under the rings.`
      : `Read with spending as entered, without ${rule}, like your plan’s ring: while you’re still working, no what-if is read with a spending rule.`,
  /** U10's walk, C-W9 fork (a), with measured ruling 2 (b9-100): a side whose Guardrails settings are not the usual ones
   *  (a typed starting share, the skip off, other triggers, sizes or ages) says its reading uses them, in its rule block,
   *  since they move the count (the walk's state 05 on `budgetguardrails`: a typed 5% with the skip off read 7 of 10 where
   *  the usual settings read 9, and no word on the page named a setting). */
  probabilityRuleOwnSettings: (rule: string): string => `This reading uses your own ${rule} settings, not the usual ones; they are on Settings → Methodology.`,
  /** Odds by stop year's notes and spoken description, where your plan holds a style: each bar is the entered odds (the
   *  chart draws the rule's own date year at those odds too). */
  probabilityRuleOddsNote: (rule: string): string => `Each bar is that stop year’s odds with spending as entered, without ${rule}.`,
  /** The comparing tabs (Comparisons, Savings, Retirement Details): a what-if or Recommended side that holds a style says
   *  its charts are drawn with spending as entered. `where`: the what-if's reading under its ring (all retired), that no
   *  what-if is read with a rule (still working), or, for Recommended, that B9 never ranks strategies with one. */
  analysisStyleSide: (side: string, rule: string, where: 'ring' | 'working' | 'recommended'): string =>
    `${side}’s charts are drawn with spending as entered, without ${rule}.${where === 'ring' ? ` Its reading with ${rule} is the first row under its ring on the Probability tab.` : where === 'working' ? ' While you’re still working, no what-if is read with a spending rule.' : ' B9 never ranks strategies with a spending rule.'}`,
  /** The comparing tabs: a pair that differs in its spending style AND another lever. The change of style shows no
   *  difference on these charts (both drawn with spending as entered); `where` as {@link analysisStyleSide}'s, for the
   *  pair: each side's reading under its ring, the one rule's, or that no what-if is read with a rule. */
  analysisStylePair: (a: string, b: string, where: { readonly kind: 'each' } | { readonly kind: 'one'; readonly rule: string; readonly side: string } | { readonly kind: 'working' } | { readonly kind: 'none' }): string => {
    const head = `${a} and ${b} also differ in how spending reacts to the markets. These charts draw both with spending as entered, so that change shows no difference here.`
    switch (where.kind) {
      case 'each':
        return `${head} Each side’s reading with its rule is the first row under its ring on the Probability tab.`
      case 'one':
        return `${head} The reading with ${where.rule} is the first row under ${where.side} on the Probability tab.`
      case 'working':
        return `${head} While you’re still working, no what-if is read with a spending rule.`
      case 'none':
        return head
    }
  },

  // --- Gap 9's U9, part B: the methodology seat (R24), Settings → Methodology's three spending-style rows (the lead's
  // words, `seat-words-v3.md`; the flat paragraphs sit beside `settingsSpendRuleName`). A slot's flags are the brief's
  // branch tags: `oneFigure` is [one figure] (no budget governs), `couple` [couple], `working` [working], `skip` [skip on]. ---
  /** Row 1's value on a one-figure plan: the hold figure in the period the drawer asks it in. */
  settingsSpendRuleHoldValue: (dollars: string, period: 'month' | 'year'): string => `Has to hold: $${dollars} a ${period}`,
  /** 1.1 (R23): where the rule is shown, and that every other figure is without it. */
  settingsSpendRuleShown: (rule: string): string =>
    `${rule} is shown in two places: on Retirement → Analysis → Probability, where your plan with ${rule} sits beside your plan without it, and in its charts on Retirement Details. Every other figure in B9, including those on Stress Test, is your plan with spending as entered, without ${rule}.`,
  /** 1.1b: against reading a higher count or an earlier date as free. */
  settingsSpendRuleNotFree: (rule: string, working: boolean): string =>
    `${working ? `An earlier date with ${rule} than without it` : `A higher count with ${rule} than without it`} is not free: it comes from spending less in some futures (and, now and then, from the tax and any income-based health premium moving with what the rule draws). The facts listed with ${rule} on Probability say how often and how deep.`,
  /** 1.2, Guardrails (row 1 on a plan that holds it; row 2's first line on a Floor and Ceiling plan, `pointer` 'below'
   *  there since that row IS the Guardrails row). The essentials take the household's own name. */
  settingsSpendRuleGuardrailsDoes: (oneFigure: boolean, couple: boolean, pointer: 'row' | 'below'): string =>
    `What it does: each year Guardrails compares two shares. The spending share is where Guardrails’ own cuts, raises and skipped raises have set your living spending, as a share of what you entered for that year; it starts at 100%. ${oneFigure ? 'The amount that has to hold can keep what you actually spend above it.' : 'Your essentials can hold what you actually spend above it.'}${couple ? ` After one of you is left on your own, it is counted from where it stood then (${pointer === 'row' ? 'the Guardrails row' : 'below'}).` : ''} The savings share is your savings, as a share of where a steady market would have left them. When the spending share runs far enough above the savings share, Guardrails cuts your living spending. When it runs far enough below, it raises it. A cut or a raise decided from one year’s check takes effect in the next year’s spending.`,
  /** 1.3, the plan's cut: `who` the first person ("you turn" for a one-person plan's blank name), `times` 1 plus the
   *  trigger share as a plain number. */
  settingsSpendRuleCut: (who: string, you: boolean, age: number, size: string, trigger: string, times: string): string =>
    `Your cut: before ${you ? 'you turn' : `${who} turns`} ${age}, a cut of ${size}% each year the spending share is ${trigger}% higher than the savings share (more than ${times} times it).`,
  /** The raise's two tests, each with its multiple (U10's walk, A-W1): the share test and RightCapital's level test, both
   *  strict in the engine (`guardrailsDue`: `x < 1 − trigger` and `rate < (1 − trigger) × start`), so both say "less
   *  than". */
  settingsSpendRuleRaise: (who: string, you: boolean, age: number, size: string, trigger: string, times: string): string =>
    `Your raise: before ${you ? 'you turn' : `${who} turns`} ${age}, a raise of ${size}% each year the spending share is ${trigger}% lower than the savings share (less than ${times} times it), and the share of your savings you draw that year is also ${trigger}% below where it started (less than ${times} times it).`,
  /** 1.3, a couple: whose ages they are (`first` the first person's possessive pronoun, "Alex’s" or "yours"). */
  settingsSpendRuleAgesPass: (first: string, second: string, secondPossessive: string): string =>
    `Those ages are ${first}. If ${second} is later the one on their own, they are ${secondPossessive} from then on: if ${second} is already past an age then, no new cut or raise of that kind is made, and if ${second} is not yet at it, they can come again.`,
  /** 1.3: moves repeat and stack (R5m), and every stop on them (U10's walk, A-H4): the ages, and the year the plan as
   *  entered would have run out (`guardrailsDue`: from `ranOutAsEnteredYear` on, the year reads no rails), in 1.8's own
   *  engine-checked words. */
  settingsSpendRuleRepeat: (couple: boolean): string =>
    `A cut or a raise is made again each year the gap stays that wide, each one taken from your living spending as the rule then has it, so cuts can stack. Once the cut’s age is reached no new cut is made, and once the raise’s age is reached no new raise${couple ? ', unless the ages pass to the younger of you (above)' : ''}; cuts and raises already made stay in place. And from the year your plan as entered would have run out in a future, Guardrails makes no more cuts or raises there (below).`,
  /** 1.3, the skip on (R5c). */
  settingsSpendRuleSkipOn: (oneFigure: boolean): string =>
    `After a year your investments earn nothing or lose money, the next year’s raise for inflation is skipped, at any age (the Guardrails row says when it is held back). A skipped raise is never made up, so it keeps your spending lower in every later year ${oneFigure ? 'the amount that has to hold doesn’t hold it up' : 'your essentials don’t hold it up'}.`,
  /** 1.3, a typed starting share (R5q; measured ruling 2, b9-100): the share typed, the plan's own first-year share
   *  beside it (`planNow`, the Living drawer's own figure, `steadyStats`; null on a plan still working, where each future
   *  starts in its own year and no one figure exists), which way a share above or below it pushes, and the first-year
   *  move. Engine: `spendingRule.ts`' anchor sets the scale to typed ÷ own, so the first check reads own ÷ typed. */
  settingsSpendRuleStartTyped: (rate: string, planNow: string | null): string =>
    `The rule starts from a share of your savings you chose: ${rate}%.${planNow === null ? '' : ` This year your plan draws about ${planNow}%.`} A share above what your plan draws means fewer cuts and earlier raises, and fewer futures that last; a share below it means cuts sooner, in any market. A share far from it can make a cut or a raise from the first year. The Guardrails row says how.`,
  /** 1.3, Floor and Ceiling's limits; on a one-figure plan (U10's walk, A-W5) in dollars too, from the draft
   *  (`floorCeilingDollars`: the limits on the living spending, the out-of-pocket medical held whole), in the period the
   *  spending is typed in, while both of a couple are living; `hold` where the amount that has to hold sits above the
   *  lower one and so stops a cut first (`cashTermsForYear`'s cuttable dollars). Null: no dollars (a budget). */
  settingsSpendRuleLimits: (
    lower: string,
    upper: string,
    dollars: { readonly low: string; readonly high: string; readonly period: 'month' | 'year'; readonly couple: boolean; readonly hold: string | null } | null,
  ): string =>
    `Your limits: spending can go ${lower}% below and ${upper}% above what your plan sets for that year${
      dollars === null
        ? '.'
        : `: about $${dollars.low} to $${dollars.high} a ${dollars.period}${dollars.couple ? ' while you are both living' : ''}.${
            dollars.hold === null ? '' : ` The amount that has to hold, $${dollars.hold} a ${dollars.period}, is more than the lower one, so the rule never asks you to spend less than that.`
          }`
    }`,
  /** 1.4 (R6): living spending only. `lead` names the rule: "It" on Settings, after the rule's own row name; the Living
   *  drawer's budget path says "The rule" (U10's walk, A-W2). */
  settingsSpendRuleLivingOnly: (oneFigure: boolean, lead = 'It'): string =>
    `${lead} cuts and raises your living spending only. Loan payments, out-of-pocket medical, health premiums${oneFigure ? ' and tax that you entered on their own' : ' and tax'} are never what it cuts or raises. Tax, and any health premium that depends on your income, still follow what you draw.`,
  /** 1.6 (R7, R9) with a budget. */
  settingsSpendRuleNeverAsksBudget: (rule: string, couple: boolean): string =>
    `${rule} never asks you to spend less than the lines you marked essential, as your plan sets them for each year.${couple ? ' Once one of you is on your own, the essential lines that step down are lower, and so is that limit.' : ''} A future can still run out of money.`,
  /** 1.6 with one figure, the hold answered: `ratio` the plan's survivor share (a couple), null for a household of one. */
  settingsSpendRuleNeverAsksHold: (rule: string, ratio: string | null): string =>
    `${rule} never asks you to spend less than the amount you said has to hold.${ratio !== null ? ` Once one of you is on your own, that amount steps down the way the rest of your spending does: to ${ratio}% of it, with any out-of-pocket medical you entered kept whole.` : ''} A future can still run out of money.`,
  /** 1.6 with one figure, the hold not answered. */
  settingsSpendRuleNeverAsksUnanswered: (rule: string): string =>
    `${rule} will never ask you to spend less than the amount you say has to hold. That isn’t answered yet, so the rule isn’t worked out; Living expenses asks it. A future can still run out of money.`,
  /** 1.7 (R5a): when the rule starts. */
  settingsSpendRuleStarts: (working: boolean): string =>
    working
      ? 'The rule starts in each future’s first year with no one working, and does nothing before it. RightCapital’s pages don’t say when a rule starts; this is B9’s reading.'
      : 'With no one working, the rule starts in your plan’s first year. RightCapital’s pages don’t say when a rule starts; this is B9’s reading.',
  /** 1.8 (R5o): what ends its cuts and raises. `skip`: the plan's Guardrails skips a raise for inflation. */
  settingsSpendRuleEnds: (style: 'guardrails' | 'floor-and-ceiling', skip: boolean, oneFigure: boolean): string =>
    `Two things end its cuts and raises in a future. Once that future’s savings are gone the rule stops, and the future counts as run out. And from the year your plan as entered would have run out in that future, the steady market’s path has no plan dollars left to follow, so even if spending less has left you money,${style === 'guardrails' ? ` Guardrails makes no more cuts or raises there: the spending share stays where its last move left it${skip ? ', though a raise for inflation can still be skipped' : ''}.` : ' from the year after, Floor and Ceiling holds the share of your plan it had last reached.'}${oneFigure ? ' The amount that has to hold can still keep what you spend above that share in a later year.' : ' Your essentials can still hold what you spend above that share in a later year.'}`,
  /** Rows 2 and 3's names: the other rule's row says it is the spending style the plan does not use. */
  settingsSpendRuleGuardrailsName: (other: boolean): string => (other ? 'Guardrails, the other spending style: how B9 reads it' : 'Guardrails: how B9 reads it'),
  settingsSpendRuleFloorCeilingName: (other: boolean): string => (other ? 'Floor and Ceiling, the other spending style: how B9 reads it' : 'Floor and Ceiling: how B9 reads it'),
  /** The other rule's row, drawn closed: the one sentence always shown beside it, saying what is inside (round 2). */
  settingsSpendRuleOtherNote: (rule: string): string =>
    `How B9 reads ${rule}, the spending style your plan doesn’t use, and what B9 measured: open this if you try it as a what-if.`,
  /** 2.1's second half (a Floor and Ceiling plan): Guardrails at its starting settings, every figure from the defaults. */
  settingsSpendRuleGuardrailsDefaults: (cutAge: number, cutSize: string, cutTrigger: string, raiseAge: number, raiseSize: string, raiseTrigger: string, skip: boolean): string =>
    `At its starting settings: before age ${cutAge} a cut of ${cutSize}% when the spending share is ${cutTrigger}% higher than the savings share, before age ${raiseAge} a raise of ${raiseSize}% when it is ${raiseTrigger}% lower${skip ? ', and the next year’s raise for inflation is skipped after a year your investments earn nothing or lose money' : ''}.`,
  /** 2.4 (R5p, the departure, with every part that reads the year). `trigger`: the raise's share (the plan's, else the
   *  default). */
  settingsSpendRuleCheck: (couple: boolean, oneFigure: boolean, trigger: string): string =>
    `B9 checks Guardrails against your own plan on a steady market. RightCapital checks it against the first year’s withdrawal rate (the share of your savings you draw in a year). This is B9’s reading, not RightCapital’s formula. Because of it, none of these makes a cut or a raise come due in the year it happens: a Social Security claim starting, Medicare at 65, a required withdrawal, a budget line ending, a loan’s last payment${couple ? ', or one of you being left on your own after the rule has started' : ''}. The check compares shares and holds no dollar of that year. Other parts of the rule do read that year’s dollars. A raise must also pass RightCapital’s own test: the share of your savings you draw that year has to be ${trigger}% below where it started. A cut or a skipped raise is held back around a year your income already covers, and a raise landing in one stops at your plan (below). ${oneFigure ? 'And the amount that has to hold can stop a cut.' : 'And your essentials for the year a cut lands in can stop it.'} So in its own year a planned step in your spending or income can let a raise through or hold one back, and can decide whether a cut that is due is taken.`,
  /** 2.8 (R5q, R5r): the typed share, as a warning. */
  settingsSpendRuleTypedShare: (couple: boolean): string =>
    `A starting share you type: read this before typing one. It stays as typed when you edit your plan. The check then starts from how far it sits from each future’s own first-year share, so a share typed far enough from what your plan really draws can make a cut or a raise from the first year, in any market.${couple ? ' It also sets the line a raise has to pass, until one of you is on your own after the rule has started, when that year’s own share takes its place.' : ' It also sets the line a raise has to pass.'} In a future whose first year draws nothing from savings, it only sets that line.`,
  /** 2.15 (R5l): the essentials' bound. */
  settingsSpendRuleEssentialsBound: (oneFigure: boolean): string =>
    `A cut or a skipped raise never asks for less than ${oneFigure ? 'the amount that has to hold in the year it lands in' : 'your essentials for the year it lands in'}. One that would lower nothing is held back and shown as held, never as a cut. And a year with nothing to cut leaves earlier cuts as they were, so they still count once there is something to cut again.`,
  /** 2.16 (R5g), a couple: `first` the first person (`you` for a blank name), `firstPossessive` theirs ("Alex’s",
   *  "your"), `second` and `secondPossessive` the other. */
  settingsSpendRuleAgesCouple: (first: string, you: boolean, firstPossessive: string, second: string, secondPossessive: string): string =>
    `The cut’s age and the raise’s age are ${you ? 'yours while you are living' : `${firstPossessive} while ${first} is living`}; if ${second} is later the one on their own, they are ${secondPossessive}, so a cut or a raise that ${firstPossessive} age had closed can come again if ${second} is younger. RightCapital’s form reads the first person’s age, and has no rule for a year one of you is on your own.`,
  /** 2.16m, a couple. Measured: R5g the first person's age −7.10 to +0.05 (`m` 11424 to 11463); the second person's
   *  −2.20 to +3.65 (`m` 11724 to 11785). */
  settingsSpendRuleAgesCoupleM: (firstPossessive: string, secondPossessive: string): string =>
    `The other way, measured: ${firstPossessive} age throughout: from 7.10 points lower to 0.05 higher, almost all of the fall on one test plan, where 2 counts fell. ${secondPossessive.charAt(0).toUpperCase()}${secondPossessive.slice(1)} age throughout: mixed, from 2.20 points lower to 3.65 higher; no count moved.`,
  /** 2.17 (R5f), a couple: the restart. `skip` the Guardrails settings the row speaks for. */
  settingsSpendRuleRestart: (skip: boolean): string =>
    `When one of you is left on your own after the rule has started, Guardrails starts again from that year: on the savings then, from that year’s own share. It sets the earlier market gap aside, a shortfall and a cushion alike, and takes spending as it then stands, after earlier cuts and raises, as the new starting level. That year makes no cut and no raise${skip ? ', though a raise for inflation can still be skipped' : ''}. (If it happens before the rule starts, the rule simply starts on the one of you left.) Where spending then stands above your plan, the rule can later cut even on a steady market. RightCapital has no rule for this.`,
  /** 3.2 (R5e): the limits each year (the chair's words). `atStart`: a Guardrails plan reads Floor and Ceiling at its
   *  starting settings. `oneFigure`: the added sentence for a one-figure plan, by household (null with a budget). */
  settingsSpendRuleLimitsEach: (low: number, high: number, atStart: boolean, oneFigure: 'one' | 'couple' | null): string =>
    `${atStart ? 'At its starting settings, Floor and Ceiling keeps living spending each year between' : 'Each year, Floor and Ceiling keeps living spending between'} ${low}% and ${high}% of what your plan sets for that year. RightCapital sets both limits once, from your first retirement year, and keeps them level in today’s dollars for life. This is B9’s reading, not RightCapital’s formula. When your living spending is level, the limits are the same.${
      oneFigure === 'one'
        ? ' Your plan has one spending figure, so its living spending is level; the example and the measurements below are about plans whose spending changes by year.'
        : oneFigure === 'couple'
          ? ' Your plan has one spending figure, so its living spending is level except in a year one of you is on your own (below). That step is where the measurements below reach a plan like yours; the example is about plans whose spending changes every year.'
          : ''
    }`,
  /** 3.3: the worked example, its dollars computed from the limits; `above` false where the level lower limit is at or
   *  under the later year's plan (a lower share of 50% or more), so the clause would be false. */
  settingsSpendRuleExample: (lowLater: string, highLater: string, lowLevel: string, highLevel: string, above: boolean): string =>
    `Say your plan sets $80,000 for your first year and $40,000 for a later year. In that later year, B9’s limits are $${lowLater} and $${highLater}. Limits held level from the first year would be $${lowLevel} and $${highLevel}${above ? ', which is above your plan even on a steady market' : ''}. A year planned higher than your first gets higher limits than RightCapital’s.`,
  /** 3.6, a one-figure couple: the least the rule spends for one of you, against the couple's spending. `isDefault`: the
   *  plan holds B9's starting survivor share. */
  settingsSpendRuleAloneLeastHold: (low: number, ratio: string, isDefault: boolean, together: string): string =>
    `In a year one of you is on your own, the least the rule spends is ${low}% of the survivor’s plan. At ${ratio}%, ${isDefault ? 'B9’s starting figure' : 'your plan’s figure'} for what one of you spends on the costs that step down (you can change it in Living expenses), that is about ${together}% of your living spending together, unless the amount that has to hold stops the cut first.`,
  /** 3.6, a couple with a budget; `own` (a Floor and Ceiling plan) points at the rule's facts on Probability. */
  settingsSpendRuleAloneLeastBudget: (low: number, own: boolean): string =>
    `In a year one of you is on your own, the least the rule spends is ${low}% of the survivor’s plan, unless the essentials stop the cut first. With a budget, how that compares with what you spend together depends on which lines step down.${own ? ' The rule’s facts on Probability print your own figures.' : ''}`,

  /** The plan list (RC5): a copy's name, numbered past the first copy. */
  planListCopyName: (name: string, n: number): string => (n <= 1 ? `Copy of ${name}` : `Copy of ${name} (${n})`),
  planListNameLong: (max: number): string => `That name is too long: up to ${max} letters.`,
  planListKeepAlready: (name: string): string => `This what-if is kept as ${name}.`,
  planListKept: (name: string): string => `Kept as ${name}.`,
  planListDeleteAsk: (name: string): string => `Delete ${name}? It leaves your saved list; your plan itself stays as it is.`,
  /** A row's drag handle: its name, and the keys that move it. */
  planListMove: (name: string): string => `Move ${name}: up or down arrow`,
  planListMoved: (name: string, place: number): string => `${name} moved to place ${place}.`,
  planListOpenRow: (name: string): string => `Open ${name} on the left`,
  planListRowActions: (name: string): string => `${name}: copy, rename or delete`,
  /** The balance bar's printed figure (a projected figure: `~`). */
  probabilityBarFigure: (figure: string): string => `~${figure}`,
  /** The screen reader's sentence for one side's bar. */
  probabilityBarPoint: (side: string, figure: string): string => `${side}: about ${figure}.`,
  /** The Odds by stop year chart's x-axis tick: the calendar year. */
  oddsYearTick: (year: number): string => `${year}`,
  /** A bar's printed words on one line (a wide chart): the crown's word, the count, the dip's word. */
  oddsInline: (parts: readonly string[]): string => parts.join(' · '),
  /** The ceiling's words over a column, over two lines: the same words as `xOfTenAtCeiling`, broken before the count. */
  oddsCeilingLines: (): readonly string[] => {
    const at = XOFTEN_CEILING.lastIndexOf(' 9 ')
    return at < 0 ? [XOFTEN_CEILING] : [XOFTEN_CEILING.slice(0, at), XOFTEN_CEILING.slice(at + 1)]
  },
  /** The key-metric column's line for the date's own odds (the odds clause, `dateOddsText`, given its subject). */
  probabilityDateOdds: (odds: string): string => `Stopping then: ${odds}.`,
  /** The StaleBanner's aged-balances line (`agedBalancesYearFor`): the save's own year, never the build year. */
  staleAgedBalances: (savedCalendarYear: number): string =>
    `These answers read your account balances as you entered them in ${savedCalendarYear}; what you hold now may differ.`,
  /** A column's screen-reader sentence and tooltip: the year, the series, the count and its state. */
  oddsPoint: (year: number, series: string, count: string, state: 'crown' | 'dip' | 'clears' | 'below', atCeiling: boolean): string => {
    const odds = atCeiling ? count : `about ${count}`
    const tail =
      state === 'crown'
        ? ' — your date, the first year the odds clear the line and stay above it for every later year'
        : state === 'dip'
          ? ' at first — but the odds slip below the line in the years after, so it doesn’t last'
          : state === 'clears'
            ? ' — clears the line'
            : ' — below the line'
    return `Stopping in ${year}, ${series.toLowerCase()}: ${odds}${tail}.`
  },
  // --- Retirement → Analysis → Confidence (Act 6 · RC7; `confidenceView.ts`). `n` is a whole count from 1 to 99 (the
  // kinds outside it have their own words: fewer than 1 (none reads so too), more than 99, every). `plural` follows the
  // share's own noun ("about 6 in 100 futures have", "every future has"). ---
  confidenceShareAbout: (n: number): string => `about ${n} in 100 futures`,
  // --- Tax → Tax Strategies (Act 6 · RC8). The Winner card's hero follows the goal and the run's built health pricing
  // (`recommendationView.ts`'s two pay-less-tax arms); the figure arrives in the delta dialect (`formatDeltaDollar`). ---
  taxStratHeroLeaveMore: (fig: string): string => `~$${fig} more left to your heirs`,
  taxStratHeroPayLessTax: (fig: string): string => `~$${fig} less in tax and health premiums`,
  taxStratHeroPayLessTaxUnpriced: (fig: string): string => `~$${fig} less in income tax`,
  taxStratCompared: (n: number): string => `${n} strategies compared`,
  /** The ranked list's closing line: every ranked candidate the list does not show, counted, never drawn (a pruned
   *  candidate carries no seed-B figure to show, only its id and a never-rendered seed-A score, so the list names none
   *  of them). One unshown plan IS named elsewhere since 2026-12-03: the plan that converts nothing which the conversion
   *  demotion read, by its order in the grade's hinge line (`payload.noConversionComparator`, `recommendationView`'s
   *  `hingeNote`), never with a figure. */
  taxStratOthers: (n: number): string =>
    n === 1
      ? '1 other strategy was compared and ranked below these; its figure isn’t shown.'
      : `${n} other strategies were compared and ranked below these; their figures aren’t shown.`,
  /** The closing line when some unshown candidates rank ABOVE your plan today (`rankedIds` is best-first; the runner-up
   *  is always second, so they sit between it and your plan): both counts, never "all ranked below these". */
  taxStratOthersAbove: (above: number, below: number): string => {
    const head = above === 1 ? '1 other strategy that ranked' : `${above} other strategies that ranked`
    const tail = below === 0 ? '' : `, and ${below} that ranked below your plan today`
    return `Also compared: ${head} between the runner-up and your plan today${tail}. ${above + below === 1 ? 'Its figure isn’t' : 'Their figures aren’t'} shown.`
  },
  /** Under the runner-up's row when its figure beats the recommended one's in the goal's direction. The reason holds on
   *  every crown (`select.ts`): the ranking reads its own set of futures (seed A; the printed figures are seed B's), odds
   *  first, then the goal's figure with a lead inside the noise counted as none, a near-tie going to the usual order. So
   *  a hair's difference in those odds, or the figure as it reads there, can put the recommended one first; never "ahead
   *  more often", a frequency nothing counts and the tie-break crown contradicts. The odds are NAMED as the first key
   *  (milestone 2's review, round 3): on `borderline`'s leave-more crown the winner leads by 9 futures in 16,000 while
   *  the runner-up leaves about $10,000 more on both sets, and "came out ahead" alone read as the figure, so a steady
   *  lead read as a quirk of one set. It states the RULE, never a survival win or tie for the crown (`SURVIVAL_CLAIMS`,
   *  council `wf_6e72eca9-c20`: a tolerance-0 crown's edge on the odds can be noise). "Can" carries the hedge sweep. */
  recRunnerUpAheadHere: (higher: boolean): string =>
    `Its average prints ${higher ? 'higher' : 'lower'} here, yet the recommended strategy ranks first: the ranking reads a separate set of futures and puts the odds the money lasts ahead of this figure, so a hair’s difference in those odds, or this figure as it reads there, can put it first.`,
  taxStratValue: (fig: string): string => `~$${fig}`,
  taxStratRothRow: (amount: string, years: number): string =>
    `Roth: ~$${amount} a year for ${years === 1 ? '1 year' : `${years} years`}`,
  /** Your plan today's own conversion: its amount alone, as the Winner card quotes it (`rothPlanReplaces`). Its window
   *  is never quoted: the household's own years ride unscreened, with no upper bound, so a length could name years
   *  nothing was priced over (`recommendationView.ts`'s provenance rule (2)). */
  taxStratRothRowOwn: (amount: string): string => `Roth: ~$${amount} a year`,
  /** Your plan today's conversion when it fills to a line (gap 6's KTD11): the line, never an amount (none exists until
   *  the engine runs each year); its years are on Settings and the Winner card, never in a row. */
  taxStratRothRowLine: (line: string): string => `Roth: up to ${line}`,
  /** The conversion demotion's hinge when the plan it read is in ANOTHER order than the recommended one (council
   *  wf_be96737b-9a7; the whole lines and the reasons live at `copy.recGradeNoteHingeNoConversionPlanToday`). `order` is
   *  that plan's order label and `winnerOrder` the recommended plan's, each `copy[WINNER_STRATEGY_KEY[policy]]` (the
   *  list's own order names), quoted. The second sentence names the action a reader imagines ("keep this order and skip
   *  the conversion") by the recommended order's own name, so its antecedent is never the plan read, and says it is a
   *  different plan. `Ranked` adds its comparand: it was scored and ranked below the plan read ("that one", or "the
   *  runner-up"), never against the plan today (the council's ban: on `health` it trails the plan today only on the odds,
   *  which nothing grades). `Unscored` drops the rank clause (no scored candidate is that plan). No figure, no odds, no
   *  direction between the recommended plan and the plan read. Review wf F1 (2026-12-03). ⚑ The words are Briggsy's to
   *  close. */
  recGradeNoteHingeNoConversionOtherOrderRanked: (order: string, winnerOrder: string): string =>
    `Our projections can overstate what converting gains, and that could explain the gap to a plan that uses the “${order}” order and converts nothing, so whether to convert at all could go either way. Keeping “${winnerOrder}” but dropping its conversion is a different plan, and it ranked below the “${order}” plan.`,
  recGradeNoteHingeNoConversionOtherOrderUnscored: (order: string, winnerOrder: string): string =>
    `Our projections can overstate what converting gains, and that could explain the gap to a plan that uses the “${order}” order and converts nothing, so whether to convert at all could go either way. Keeping “${winnerOrder}” but dropping its conversion is a different plan.`,
  recGradeNoteHingeNoConversionRunnerUpOtherOrderRanked: (order: string, winnerOrder: string): string =>
    `Our projections can overstate what converting gains, and that could explain the gap to the runner-up below, which uses the “${order}” order and converts nothing, so whether to convert at all could go either way. Keeping “${winnerOrder}” but dropping its conversion is a different plan, and it ranked below the runner-up.`,
  recGradeNoteHingeNoConversionRunnerUpOtherOrderUnscored: (order: string, winnerOrder: string): string =>
    `Our projections can overstate what converting gains, and that could explain the gap to the runner-up below, which uses the “${order}” order and converts nothing, so whether to convert at all could go either way. Keeping “${winnerOrder}” but dropping its conversion is a different plan.`,
  /** A one-future chart or table, named for its market (plan 4.0: a one-path picture is never read as the odds). */
  taxStratInMarket: (title: string, steady: boolean): string => `${title}, in the ${steady ? 'steady' : 'rough'} market`,
  // --- Calibration (gap 6's U8, `calibrationView.ts`). Figures arrive formatted: an overage in the ceiling dialect, a gap
  // under a line and a year's conversion floored (KTD11), a line's value and the year's income (rounded up) to the
  // dollar, so the two endpoints a gap sits between never disagree with it. Shipped flagged for Briggsy's read. ---
  /** A bracket top's label at its line's right end (R13): its rate, "22% top". */
  calibrationBracketEnd: (percent: number): string => `${percent}% top`,
  /** A Medicare surcharge line's label at its right end (R13), under the chart's title that names the lines. */
  calibrationMedicareEnd: (n: number): string => `Line ${n}`,
  /** The one sentence that names this year's amount (KTD11): a line year floored, named by its line. */
  calibrationConvertsToLine: (year: number, fig: string, line: string): string => `In ${year} your plan converts about $${fig}, up to ${line}.`,
  calibrationConverts: (year: number, fig: string): string => `In ${year} your plan converts about $${fig}.`,
  /** A line year whose search stopped at the pre-tax money it may convert (the year's pre-tax balance less its required
   *  withdrawal, `taxOverlay.ts`'s `cMax`), short of its line (U11: "up to the 22% top" beside "About $211,000 under" it
   *  on `health` 2030). `rmd`: the year has a required withdrawal. */
  calibrationConvertsAllLeft: (year: number, fig: string, line: string, rmd: boolean): string =>
    `In ${year} your plan converts about $${fig}, all that is left in your pre-tax accounts${rmd ? ' after the year’s required withdrawal' : ''}, so it stops short of ${line}.`,
  calibrationConvertsNothing: (year: number): string => `In ${year} your plan converts nothing.`,
  /** The year's income on the shown chart, and each over and gap beside it, print to the dollar with no "about" or "~"
   *  (the fill-to-a-line plan's U9 card, (d)): every over and gap is the printed income less the printed line, so a reader
   *  who adds them lands on this figure. "About $25,000 over… ($24,800)" and "About $51,000 under… ($100,800)" both
   *  implied $49,800 beside "~$48,943". Rounded to a step they cannot add up; the chart's own title names the market. */
  calibrationIncomeBrackets: (year: number, fig: string): string => `Taxable income in ${year}: $${fig}.`,
  /** A Medicare income year names the bill it sets (R12: a Medicare room names the year its bill lands). */
  calibrationIncomeMedicare: (year: number, fig: string, billYear: number): string => `Income for Medicare in ${year}: $${fig}. It sets the ${billYear} bill.`,
  calibrationIncomeMarketplace: (year: number, fig: string): string => `Income for the marketplace in ${year}: $${fig}.`,
  /** A gap under a line, in that line's income (R12): never an amount to add or convert. Both endpoints ride with it. */
  calibrationUnder: (fig: string, line: string, value: string): string => `$${fig} under ${line} ($${value}).`,
  calibrationAt: (line: string, value: string): string => `At ${line} ($${value}).`,
  /** At the marketplace limit (council `wf_02dc59f7-de3`, step 2): the year's income counts an estimate of the brokerage
   *  account's payouts that every simulated future knows to the dollar and a household does not, so the year's own
   *  estimated payout (the run's `taxableYield`, the one producer's figure, insight 139) is named with where it comes
   *  from, and what more would cost. `source`: the estimate at the household's whole mix (the table's sleeves pay no
   *  capital-gain distributions), the typed year-end forms, or both. KTD11's floor is never called a margin. Shipped
   *  flagged for Briggsy's read. */
  calibrationAtMarketplace: (line: string, value: string, year: number, payout: string, source: 'estimate' | 'forms' | 'mixed'): string =>
    `At ${line} ($${value}). That counts about $${payout} of interest and dividends from your brokerage savings in ${year}, ${
      source === 'estimate'
        ? 'estimated from the mix of stocks, bonds and cash across all your savings, with no capital-gain payouts'
        : source === 'forms'
          ? 'at the rates on the year-end tax forms you entered'
          : 'at the rates on the tax forms you entered and an estimate for your other brokerage accounts'
    }. More than that, or a sale the plan doesn’t make, puts the year over and costs its whole discount.`,
  /** Under the marketplace limit (U11, insight 162's extension): the gap is income, and a conversion's own tax draws can
   *  add income too, so the figure is never an amount to convert (`health` with no plan read "About $19,000 under" in
   *  2026, where converting $19,000 lands at $89,868 and loses the whole $10,301 discount). */
  calibrationUnderMarketplace: (fig: string, line: string, value: string): string => `$${fig} under ${line} ($${value}).`,
  /** The marketplace limit on the brackets and Medicare charts, in a year priced on the marketplace under rules with a
   *  limit whose income is at or under it (U11: `healthline` 2026 opened on "About $57,000 under the top of the 12% tax
   *  bracket" with its marketplace income $0.49 under the limit). Its income is named (a different figure from the
   *  chart's). Under it, the gap is given (the register's Tier 1 *Calibration's readout across its charts…*, (2): a bare
   *  "under" read the same at $561 as at $50,000, beside a bracket room of $65,000 on `healthss` 2026), and the readout
   *  carries {@link copy.calibrationGapGuard} once after its last such gap. `gap` null: at the limit. Flagged for
   *  Briggsy's read. */
  calibrationMarketplaceOffChart: (value: string, gap: string | null): string =>
    `Income for the marketplace is ${gap === null ? 'at' : `about $${gap} under`} its discount limit ($${value}) this year, where one dollar over loses the year’s whole discount.`,
  /** The next Medicare surcharge line on the brackets and marketplace charts, in an income year whose bill the run prices
   *  (the register's Tier 1 *Calibration's readout across its charts…*, (1): `surplus` 2026 read "About $26,000 under the
   *  top of the 22% tax bracket" with its Medicare income $676 under the first line's aim, where converting $26,000 more
   *  adds $2,392 to the 2028 bill). Read as the Medicare chart reads it: the gap counts from the aim, a year's price rise
   *  below the line (U5's ruling), and the line's own value comes last; then what crossing the line does to the bill. The
   *  first line adds a surcharge; a later one raises it. `gap` null with `past` null: at the aim. `past`: the year's
   *  income for Medicare, rounded up, where it is past the aim but under the line (these charts print another income, so
   *  "past" alone hid a year $207 under the line: U11 round 3, `healthss` on pre-tax-first converting $130,000, 2030).
   *  Flagged for Briggsy's read. */
  calibrationMedicareOffChart: (gap: string | null, past: string | null, line: string, aim: string, value: string, billYear: number, first: boolean): string =>
    `${past !== null ? `Income for Medicare, $${past}, is past` : `Income for Medicare is ${gap === null ? 'at' : `about $${gap} under`}`} $${aim} this year, a year’s price rise below ${line}${
      past !== null ? `, but under the line itself ($${value})` : ` ($${value})`
    }; over that line, the ${billYear} bill ${first ? 'carries a surcharge' : 'carries a higher surcharge'}.`,
  calibrationOver: (fig: string, line: string, value: string): string => `$${fig} over ${line} ($${value}).`,
  /** Over a Medicare line: the bill it lands on. */
  calibrationOverMedicare: (fig: string, line: string, value: string, billYear: number): string =>
    `$${fig} over ${line} ($${value}), so a surcharge on the ${billYear} bill.`,
  /** Under a Medicare line, the gap counts from a year's price rise below it (KTD10 under U5's ruling: the line already
   *  published when the year's money moves, the words of the Medicare note under the chart), named with the line itself.
   *  Never "where a fill stops": an amount plan fills nothing. The gap sits beside the figure it is measured to, and the
   *  line's own value comes last (the fill-to-a-line plan's U9 card: "under a year's rise below … ($aim; the line is
   *  $value)" was read twice by every seat, and none could tell which figure the gap counted to). */
  calibrationUnderMedicare: (fig: string, line: string, aim: string, value: string): string =>
    `$${fig} under $${aim}, a year’s price rise below ${line} ($${value}).`,
  calibrationAtMedicare: (line: string, aim: string, value: string): string => `At $${aim}, a year’s price rise below ${line} ($${value}).`,
  /** Past that point, under the line itself: no gap left, and no surcharge unless prices fall. */
  calibrationPastAimMedicare: (line: string, aim: string, value: string): string =>
    `Past $${aim}, a year’s price rise below ${line}, but under the line itself ($${value}).`,
  /** The year the plan's conversions take past the marketplace limit while the run without them stays under it (the Tier 0
   *  *Calibration names a year past the marketplace limit…*, b9-cloud-19): the cause, then the year's cost from the two
   *  runs (its tax and net premium, with against without), rounded up. On the marketplace chart it follows the over line,
   *  so "that limit"; on the other charts the limit is named with its value (`limit`) and the income it judges is named
   *  ("income for the marketplace", never bare "income" under "Taxable income in 2031: ~$107,263", a different figure), so
   *  "under the 12% top" never reads as room to convert more in a year whose conversion has already cost its whole
   *  discount. No income figure for the year
   *  without them (a reader subtracts it from the limit, and the conversions' own draws add income too: on `dip` 2031 a
   *  $34,000 conversion moves the year's income about $71,800) and no per-dollar rate (insight 162's ban, as
   *  {@link slots.shadowRateBlock}'s). `cost` and `discount` are null together where a part rounds to nothing. `earlier`:
   *  the year converts nothing itself, and the plan's earlier conversions are the cause (the register's Tier 1
   *  *Calibration's readout across its charts…*, (3): on `healthgap` filling to the limit on taxable-first, their tax
   *  drained the brokerage, so 2039 draws pre-tax and crosses; flagged for Briggsy's read). */
  calibrationMarketplaceCrossing: (year: number, limit: string | null, cost: string | null, discount: string | null, earlier = false): string =>
    `${
      limit === null
        ? `Your plan’s ${earlier ? 'earlier ' : ''}conversions are what take ${year}’s income past that limit`
        : `Your plan’s ${earlier ? 'earlier ' : ''}conversions take ${year}’s income for the marketplace past its discount limit ($${limit})`
    }; without them, it would stay under.${
      cost === null || discount === null ? '' : ` So in ${year} they cost about $${cost}: the year’s whole discount, about $${discount}, plus more income tax.`
    }`,
  /** The copay gate's D7 depth (the register's *The 2026-10-06 pre-land read's other pre-existing findings…*, its open D7
   *  bullet; b9-40, flagged for Briggsy's read): after `rothCopayHelpTooHigh`, how often that dip happens, counted over the
   *  plan's own futures run without its conversion (the health readout's `copayHelpFraction`: a future counts where any
   *  year it is on the marketplace sits within reach of the help). `share` is the share-of-futures words
   *  (`runOutShare`: "about 1 in 100 futures", "fewer than 1 in 100 futures" for a count of none, never "no future": a
   *  sample's zero is a bound). "That dip" names the sentence before it, so the count is of the dip, never of the cost. */
  rothCopayHelpShare: (share: string): string => `That dip happens in ${share}.`,
  /** The Action Items tray's Roth row where the plan's own conversions end the marketplace discount (the register's Tier 2
   *  *The Roth row says a conversion "can shrink or end" the marketplace discount…*, b9-38). It follows the omissions
   *  note, whose last sentence says a conversion's income "can shrink or end" the discount, and says whether THIS plan's
   *  do: the years, judged by the one home Calibration's readout shares (`marketplaceCrossing.ts`) in the steady market and
   *  the rough one (the copay gate's two runs: the plan's rows, and the plan with its Roth plan taken out). It names the
   *  discount as the one on the premium (the copay card's panel read the discount and the copay help as one). Each market
   *  is named, since they can differ (`healthnc`: 2026 to 2029 in the steady market, 2026 alone in the rough one;
   *  `healthss`: 2027 and 2028 in the steady market, none in the rough one); a market with none says so where the other
   *  has some. Spans are Health Care's phrase ("in 2026", "from 2026 to 2029", "in 2027 and 2028"); `one`, a single year.
   *  THE CARD'S SHAPE (the b9-38 Caddie card, five seats, every fix below a finding of two or more): the lead separates
   *  the discount from the copay help above it (its own, higher limit; "too high for copay help" beside "would stay under"
   *  read as a clash); one fact a sentence, each market's sentence led by its market; a market's other marketplace years
   *  where the conversions still shrink the discount say so (`shrinks`; "none of them takes a year past it" read as
   *  "converting is free in a bad market"), and a market with neither says nothing (its years may sit past the limit
   *  without the conversions, so "no year past it" would read as a discount kept); the figures cover every marketplace
   *  year the plan converts in, never the crossing years alone ("about $32,800 in 2027 and 2028" read as the whole cost
   *  while 2026's conversion cost more), as two facts, never one summed "cost" (the fix read: $58,000 beside $80,000
   *  converted read as 72¢ lost a dollar), the tax framed as tax the converted money won't owe again (four seats read
   *  it as money lost) and named federal where the state is unpriced (`federalOnly`), the tax only where it rounds to a
   *  dollar (the discount always); a conversion off the marketplace is named as outside the figures (`outside`); the
   *  limit in dollars, its first crossing year's (`limit`: the ban is on a year's income without the conversions and on
   *  a room, never the limit itself); then what is already counted, by name ("All of this" read as the copay help too),
   *  and the row's own two controls as the comparator: None where the what-if doesn't hold it (`showNone`), and the fill
   *  up to the limit where the row offers it and neither column already fills to it (`fill`), with the app's own
   *  one-dollar guard (a fill sits on the limit to the dollar), for "how much could we convert and keep it?", never a
   *  room figure. No income figure for a year without the conversions (insight 162's 2026-12-03 extension: a reader
   *  subtracts it from the limit and reads a room the conversions' own draws do not leave) and no per-dollar rate (the
   *  same extension). Flagged for Briggsy's read.
   *  THE SHRINK YEARS' DISTANCE (the register's Tier 2 *The Roth row's discount line calls a year a few hundred dollars
   *  under the limit "shrink" only…*, b9-41, flagged for his read): every measured shrink year sits within $2,706 of the
   *  limit (b9-40), so "shrink" alone read as a comfortable year where a fund payout ends the whole discount. After the
   *  markets, ONE sentence names the shrink year closest to the limit and its gap (`closest`: rounded down, as Calibration
   *  prints the same year's gap; its market unless both print the same; `gap` null: at the limit), to THAT year's limit by
   *  value (`limit`: the lead names its first crossing year's, another frame, so "under it" read against the wrong line on
   *  `healthss`, 2027's $83,876 beside 2026's gap to $84,600; insight 139), then Calibration's
   *  guard ({@link copy.calibrationGapGuard}'s words, one shape one guard: insight 162's seventh shape) with the payout
   *  the entry was filed for, keyed right after the figure it guards. Never a room ("you could convert up to"), and never
   *  the fill lever's one-dollar guard a second time: the lead already says the discount stops entirely past the limit.
   *  The fresh read (b9-41, a cold reader and a hunter): "comes closest" alone read as reassurance, so the year "comes
   *  closest to losing it"; the market is named, "in both markets" where they agree (a market-less year left the reader
   *  asking which); two limits in one paragraph with no reason read as a clash and once as the income itself, so "the
   *  limit changes each year"; a sale joins the payout (Calibration's "a sale the plan doesn’t make"); the figures'
   *  "they" lost its subject behind the guard, so "your plan’s conversions"; and the fill lever's guard says a fill
   *  leaves no room for a payout or a sale (both seats: after the payout warning, a fill to the dollar read as the cure,
   *  and it takes `healthss` 2026 from $561 under to $0). The year's whole discount is not named: the row carries only
   *  the net premium. */
  rothDiscountEnds: (
    steady: { ends: string | null; one: boolean; shrinks: string | null },
    rough: { ends: string | null; one: boolean; shrinks: string | null },
    closest: { year: number; gap: string | null; limit: string; market: 'steady' | 'rough' | null } | null,
    figures: {
      market: 'steady' | 'rough'
      limit: { value: string; year: number }
      span: string
      one: boolean
      discount: string
      tax: string | null
      federalOnly: boolean
      outside: { years: string; one: boolean } | null
    },
    controls: { fill: boolean; showNone: boolean },
  ): string => {
    const lead = `The discount on your marketplace premium stops entirely past its own income limit ($${figures.limit.value} in ${figures.limit.year}), which is higher than where help with copays and deductibles ends.`
    const crosses = (ends: string, one: boolean) => `your plan’s conversions take your income past that limit ${ends}; without them, ${one ? 'that year' : 'those years'} would stay under`
    const alsoShrinks = (shrinks: string | null) => (shrinks === null ? '' : ` They also shrink the discount ${shrinks}.`)
    const other = (name: string, m: typeof steady) =>
      m.ends !== null
        ? ` In the ${name} market, they take your income past it ${m.ends} only${m.shrinks === null ? '' : `, and shrink the discount ${m.shrinks}`}.`
        : m.shrinks !== null
          ? ` In the ${name} market, they take no year’s income past it, but they shrink the discount ${m.shrinks}.`
          : ''
    const markets =
      steady.ends !== null && rough.ends !== null && steady.ends === rough.ends
        ? `In the steady market and the rough market, ${crosses(steady.ends, steady.one)}.${steady.shrinks === null ? '' : ` In the steady market, they also shrink the discount ${steady.shrinks}.`}${rough.shrinks === null ? '' : ` In the rough market, they also shrink the discount ${rough.shrinks}.`}`
        : steady.ends !== null
          ? `In the steady market, ${crosses(steady.ends, steady.one)}.${alsoShrinks(steady.shrinks)}${other('rough', rough)}`
          : rough.ends !== null
            ? `In the rough market, ${crosses(rough.ends, rough.one)}.${alsoShrinks(rough.shrinks)}${other('steady', steady)}`
            : ''
    const near =
      closest === null
        ? ''
        : ` In the years they only shrink it, ${closest.year} comes closest to losing it, ${closest.market === null ? 'in both markets' : `in the ${closest.market} market`}: your income sits ${
            closest.gap === null ? 'right at' : `about $${closest.gap} under`
          } that year’s limit ($${closest.limit}; the limit changes each year). ${
            closest.gap === null
              ? 'One dollar more, such as a fund payout or a sale your plan doesn’t count, would end its whole discount.'
              : 'That gap is income, not an amount to convert: the tax on a conversion is paid from savings that can count as income too, so converting even part of it can put the year over and end its whole discount. So can a fund payout or a sale your plan doesn’t count.'
          }`
    const f = figures
    const taxName = f.federalOnly ? 'federal income tax' : 'income tax'
    const lost = ` In the ${f.market} market, ${f.span}, your plan’s conversions would lose about $${f.discount} of discount${f.one ? '' : ' in all'}.`
    const tax = f.tax === null ? '' : ` They would also add about $${f.tax} of ${taxName}, though the converted money won’t be taxed again when it comes out.`
    const outside =
      f.outside === null
        ? ''
        : ` Your ${f.outside.one ? 'conversion' : 'conversions'} ${f.outside.years} ${f.outside.one ? 'isn’t' : 'aren’t'} in these figures: you’re not on the marketplace then.`
    const counted = f.tax === null ? ' The lost discount is already counted in your plan’s answer.' : ` The lost discount and the ${taxName} are already counted in your plan’s answer.`
    const none = 'To see your plan without them, choose None here'
    const fill = 'to convert only up to that limit in each year it applies, and nothing in other years, choose Fill up to a line, then the income limit for the marketplace discount under Up to which line'
    const guard = ' A year at the limit keeps its discount, but it leaves no room for a fund payout or a sale your plan doesn’t count: one dollar over loses the whole year’s discount.'
    const levers =
      controls.showNone && controls.fill
        ? ` ${none}. Or, ${fill}. Press Refresh to see either.${guard}`
        : controls.showNone
          ? ` ${none}, then press Refresh.`
          : controls.fill
            ? ` To convert only up to that limit in each year it applies, and nothing in other years, choose Fill up to a line, then the income limit for the marketplace discount under Up to which line, and press Refresh.${guard}`
            : ''
    return `${lead} ${markets}${near}${lost}${tax}${outside}${counted}${levers}`
  },
  /** Where every Calibration line steps down (the register's Tier 2 *Calibration's and the tray line row's 2026-12-07
   *  Caddie leftovers…*, (a)): the first year one person is living falls inside the charted years, so each line is one
   *  person's from then (the engine files single exactly when one is living: a single filer's bracket tops, Medicare's
   *  single schedule, a household of one's marketplace limit). The rows are the steady future's, so its lifespans are
   *  named, in the outlived lines' own words, and the death in the copy's calm idiom ("lives through", "on their own").
   *  `gone` and `left`: each person's mid-sentence form and whether the verb agrees with "you"; `lastAge`, the age the
   *  chart's age axis shows for that last year. b9-34's fix read: the lines are named per chart (a bare "the lines" read as
   *  the income areas too), and the sentence says what lower lines cost (two seats read "lower" as lower taxes). Flagged
   *  for his read. */
  calibrationOnTheirOwn: (
    gone: { mid: string; you: boolean },
    left: { mid: string; you: boolean },
    lastYear: number,
    lastAge: number,
    chart: 'brackets' | 'medicare' | 'marketplace',
  ): string =>
    `In the steady market, with its middle lifespans, ${gone.mid} ${gone.you ? 'live' : 'lives'} through ${lastYear}, at ${lastAge}. From ${lastYear + 1} ${left.mid} ${left.you ? 'are on your own' : 'is on their own'}, and ${
      chart === 'brackets' ? 'the bracket tops here are' : chart === 'medicare' ? 'the surcharge lines here are' : 'the limit here is'
    } one person’s: lower than a couple’s, so it takes less income to reach ${chart === 'marketplace' ? 'it' : 'them'}.`,
  /** After {@link slots.calibrationOnTheirOwn}, where the many futures' halfway year for the first death
   *  ({@link TableMeta.firstDeathHalfway}) falls before the steady future's first year alone: the first-dying person's
   *  year here is the middle of their own lifespan, and the first of two deaths comes sooner, named with its year and
   *  that person's age. Health Care's own idiom ("in more than half of the futures, one of you has died by then"), so the
   *  two pages read as two true claims, never one death on two dates (the register's Tier 2 *Three "middle" end
   *  balances…*, its death-year half; b9-41, flagged for Briggsy's read). b9-41's cold read: a first form named the
   *  first year alone here as the "by" year (true by mechanism, but later than Health Care's, so it read as fewer years
   *  alone: the rosy side for a couple weighing conversions while they file jointly) and said "each of your own middle
   *  lifespans", false for the survivor (the steady future gives them the couple's last-survivor middle year). */
  calibrationOnTheirOwnMiddle: (gone: { possessive: string; mid: string; you: boolean }, halfwayYear: number, age: number): string => {
    const whose = gone.possessive.charAt(0).toUpperCase() + gone.possessive.slice(1)
    return `${whose} year here is the middle of ${gone.possessive} own lifespan. The first of two deaths comes sooner: in more than half of the many futures, one of you has died by ${halfwayYear}, when ${gone.mid} ${gone.you ? 'are' : 'is'} ${age}.`
  },
  taxStratCompareAssets: (fig: string, dir: 'more' | 'less' | 'same', year: number, steady: boolean): string =>
    dir === 'same'
      ? `At the end of ${year}, both strategies hold about the same in savings, in the ${steady ? 'steady' : 'rough'} market.`
      : `At the end of ${year}, the recommended strategy holds ~$${fig} ${dir} in savings than your plan today, in the ${steady ? 'steady' : 'rough'} market.`,
  // `through`: a run ran out early, so the totals stop at the last year both runs reach (said beside it by taxStratRanOut).
  taxStratCompareTax: (fig: string, dir: 'more' | 'less' | 'same', steady: boolean, through?: number): string =>
    dir === 'same'
      ? `${through === undefined ? 'Over the years shown' : `Through ${through}`}, both strategies pay about the same income tax, in the ${steady ? 'steady' : 'rough'} market.`
      : `${through === undefined ? 'Over the years shown' : `Through ${through}`}, the recommended strategy pays ~$${fig} ${dir} income tax than your plan today, in the ${steady ? 'steady' : 'rough'} market.`,
  taxStratCompareRmd: (fig: string, dir: 'more' | 'less' | 'same', steady: boolean, through?: number): string =>
    dir === 'same'
      ? `${through === undefined ? 'Over the years shown' : `Through ${through}`}, both strategies take about the same in required withdrawals, in the ${steady ? 'steady' : 'rough'} market.`
      : `${through === undefined ? 'Over the years shown' : `Through ${through}`}, the recommended strategy takes ~$${fig} ${dir} in required withdrawals than your plan today, in the ${steady ? 'steady' : 'rough'} market.`,
  taxStratCompareConversions: (ours: string, theirs: string, steady: boolean, through?: number): string =>
    `${through === undefined ? 'Over the years shown' : `Through ${through}`}, the recommended strategy moves ~$${ours} to Roth and your plan today moves ~$${theirs}, in the ${steady ? 'steady' : 'rough'} market.`,
  /** A run whose money ran out (its rows stop at the ran-out year, `ranOut`): each run that ran out is named with its
   *  own year, the earlier first, so a later run-out is never left unsaid. `counted`: the chart prints a figure cut at
   *  the last year both reach (tax, required withdrawals, conversions, the closing balance), so the line says so; the
   *  withdrawal stacks draw every year of each run and count nothing, so there it is left off. */
  taxStratRanOut: (recommended: number | null, plan: number | null, steady: boolean, counted: boolean): string => {
    const market = `In the ${steady ? 'steady' : 'rough'} market`
    if (recommended !== null && plan !== null && recommended === plan)
      return `${market} the money runs out in ${recommended} on both strategies, and their year-by-year figures stop there.`
    const runs = [
      ...(recommended !== null ? [{ year: recommended, name: 'the recommended strategy' }] : []),
      ...(plan !== null ? [{ year: plan, name: 'your plan today' }] : []),
    ].sort((a, b) => a.year - b.year)
    const through = runs[0]!.year
    const head =
      runs.length === 2
        ? `${market} the money runs out in ${runs[0]!.year} on ${runs[0]!.name} and in ${runs[1]!.year} on ${runs[1]!.name}, and each one’s year-by-year figures stop there`
        : `${market} the money runs out in ${through} on ${runs[0]!.name}, and its year-by-year figures stop there`
    return counted ? `${head}, so the comparison here counts only the years through ${through}, which both strategies reach.` : `${head}.`
  },
  taxStratDetailsRanOut: (year: number, steady: boolean): string =>
    `In the ${steady ? 'steady' : 'rough'} market the money runs out in ${year} on this strategy, and its rows stop there.`,
  taxStratBarPoint: (name: string, fig: string): string => `${name}: ~$${fig}`,
  /** `hedged` false: a figure printed to the dollar from the engine's own sums (Calibration's lines and incomes). */
  taxStratChartPoint: (year: number, name: string, fig: string, hedged = true): string => `${year}, ${name}: ${hedged ? '~' : ''}$${fig}`,
  taxStratDetailsOf: (who: string, steady: boolean): string => `${who}, in the ${steady ? 'steady' : 'rough'} market`,
  /** Under the Medicare table: why the surcharge line beside each year's income sits above the pinned year's own (the
   *  bill two years on is indexed to prices through the August before it; `healthOverlay.irmaaScheduleAsCompared`), that
   *  every such line is a forecast on the Trustees' price path, and what a fill does about it: since gap 6's U5 step (4)
   *  (solver 22) every Medicare rail aims at bill Y + 1's line, the one published when year Y's money moves
   *  (`ComparedIrmaaSchedule.publishedLines`, `magiLandscape.medicareTierAim`), so a filled year sits about a year's line
   *  growth under the bill Y + 2 line printed here, clear unless prices fall. From income year 2027 that aim is itself
   *  projected, and at flat prices it can sit up to about $1,700 over the line later printed (ledger v18's residual), so
   *  the words never promise "no surcharge". Scoped to "a strategy that fills a year up to the surcharge line": the note
   *  prints on every run's table, "Your plan today" and the bracket fills included. Replaced the stopgap that described a
   *  fill AT the line (council `wf_db3f07a5-428`; the register's *The solver fills Roth conversions to the exact forecast
   *  Medicare surcharge line…*, closed by this). */
  taxStratIrmaaLineNote: (pinnedYear: number, couple: string, single: string): string =>
    `The surcharge line rises with prices each year: ${pinnedYear}’s is $${couple} for a couple and $${single} for one person. Each year’s income is weighed against the line of the bill it sets two years later, shown here in today’s dollars. That later line is a forecast, set only once prices are known, so a strategy that fills a year up to the surcharge line stops at the line already published when that year’s money moves, about a year’s rise below the one shown here: the year stays under it unless prices fall. For years further out even that published line is still a forecast here, so if prices barely rise, a filled year could land a little over its line.`,
  // --- Retirement → Social Security (Act 6 · RC9). `mid` is the person as the table speaks of them, capitalized by the
  // composer where it opens a sentence; `you` makes the verb agree with "You". Figures arrive in the delta dialect. ---
  claimsCoincideOne: (mid: string, phrases: string, age: number, n: number): string =>
    `For ${mid}, ${phrases} ${n === 2 ? 'are both' : 'all come to'} ${age}, so they show once.`,
  claimsCoincideMany: (phrases: string, who: string): string => `${phrases} come to the same ages, ${who}, so they show once.`,
  claimsPersonAt: (mid: string, age: number): string => `${mid} at ${age}`,
  claimsFixed: (mid: string, you: boolean, possessive: string, fig: string): string =>
    `${mid} already ${you ? 'receive' : 'receives'} Social Security, about ~$${fig} a year, so ${possessive} age stays as it is in every strategy.`,
  // An already-filed person whose own benefit is $0 and whose spouse has not filed: nothing is paid yet, so no figure.
  claimsFixedSpousalPending: (mid: string, you: boolean, possessive: string, otherMid: string, otherYou: boolean): string =>
    `${mid} ${you ? 'have' : 'has'} already filed for Social Security, and ${possessive} spousal benefit starts once ${otherMid} ${otherYou ? 'file' : 'files'}, so ${possessive} age stays as it is in every strategy.`,
  claimsNoBenefit: (mid: string, you: boolean): string => `${mid} ${you ? 'have' : 'has'} no Social Security benefit in this plan.`,
  claimsReceives: (mid: string, you: boolean, fig: string): string => `${mid} already ${you ? 'receive' : 'receives'} about ~$${fig} a year.`,
  claimsLifetimeTotal: (fig: string): string => `Over your lifetimes that comes to ~$${fig} in all, in the steady market.`,
  claimsInSteady: (title: string): string => `${title}, in the steady market`,
  claimsAgeAxis: (possessive: string): string => `${possessive} age`,
  claimsWorkStops: (year: number): string => `Each strategy here has work stopping in ${year}, the year your answer’s date gives.`,
  claimsWorkStopsNoDate: (year: number): string =>
    `Your answer found no date in its window, so each strategy here has work stopping in ${year}, the window’s last year.`,
  claimsMoreHero: (fig: string, dir: 'more' | 'less'): string => `~$${fig} ${dir}`,
  claimsMoreLine: (a: string, b: string): string => `from ${a} than from ${b}, over your lifetimes in the steady market`,
  claimsSameLine: (a: string, b: string): string => `from ${a} and from ${b}, over your lifetimes in the steady market`,
  claimsSamePaid: (a: string, b: string): string => `${a} and ${b} pay the same each year in the steady market`,
  claimsBreakEvenAge: (age: number): string => `Age ${age}`,
  claimsBreakEvenLine: (possessive: string, year: number, leader: string, other: string): string =>
    `${possessive} age in ${year}: from then on, the total paid from ${leader} stays ahead of the total from ${other}, in the steady market`,
  claimsNoBreakEvenLine: (year: number, possessive: string, age: number, leader: string, other: string): string =>
    `Through ${year}, ${possessive} age ${age} and the steady market’s last year, the total paid from ${leader} stays ahead of the total from ${other}`,
  /** No break-even, and the two running totals print the same in the last year read: no side leads there (a tie at the
   *  printed grain is no lead), as the yearly view's "About the same" says of the same two totals. */
  claimsLevelByLine: (year: number, possessive: string, age: number, a: string, b: string): string =>
    `By ${year}, ${possessive} age ${age} and the steady market’s last year, the totals paid from ${a} and from ${b} come out about the same`,
  claimsRanOut: (label: string, year: number): string =>
    `With ${label.toLowerCase()}, the money runs out in ${year} in the steady market and its year-by-year rows stop there, so its lifetime Social Security isn’t totalled here.`,
  claimsFigure: (fig: string): string => `~$${fig}`,
  claimsBarPoint: (name: string, figure: string, odds: string): string => `${name}: ${figure} of lifetime Social Security; your plan’s odds with those ages, ${odds}`,
  claimsYearPoint: (axis: string, age: number, name: string, fig: string, hedged = true): string => `${axis} ${age}, ${name}: ${hedged ? '~' : ''}$${fig}`,
  /** `partial`: a strategy's money ran out first and it has no lifetime total, so the claim narrows to the strategies
   *  with one (its total, had its rows reached the second death, could be the largest). */
  claimsSummaryLine: (phrases: string, n: number, partial = false): string => {
    const of = partial ? 'the strategies with a lifetime total here' : 'these strategies'
    return `of lifetime Social Security from ${phrases}, ${n === 1 ? `the most of ${of}` : `tied for the most of ${of}`}, in the steady market`
  },
  claimsSummaryOdds: (topOdds: string, planOdds: string): string => `Your plan’s odds with those ages: ${topOdds}. With its own ages: ${planOdds}.`,
  claimsSummaryOddsPlan: (planOdds: string): string => `Your plan’s odds with its own ages: ${planOdds}.`,
  claimsStepsHeading: (label: string): string => `Filing steps: ${label}`,
  claimsStepFiles: (mid: string, you: boolean, age: number, year: number): string =>
    `${mid} ${you ? 'file' : 'files'} for Social Security at ${age}, in ${year}.`,
  claimsStepClaimed: (mid: string, you: boolean): string => `${mid} already ${you ? 'receive' : 'receives'} Social Security; nothing changes.`,
  // Filed, but paid nothing yet: no benefit of their own, the spousal part waiting on the other's filing (`claimsFixedSpousalPending`).
  claimsStepSpousalPending: (mid: string, you: boolean, possessive: string, otherMid: string, otherYou: boolean): string =>
    `${mid} ${you ? 'have' : 'has'} already filed for Social Security; ${possessive} spousal benefit starts when ${otherMid} ${otherYou ? 'file' : 'files'}.`,
  claimsAsOfBuild: (year: number): string => `The ages and filing years on this page are as of ${year}, the year this plan was built.`,
  // --- Retirement → Health Care (Act 6 · RC10). Figures arrive in the delta dialect; the cliff count rides the sheet's
  // own adverse phrase (`acaCostCliff`'s: "about 2 of 10", the "more than 9 in 10" ceiling, never "10 of 10"). ---
  healthInSteady: (title: string): string => `${title}, in the steady market`,
  healthAxisNote: (axis: string): string => `${axis} along the bottom of each chart`,
  healthFigure: (fig: string): string => `~$${fig}`,
  /** One bar's hover and spoken sentence, read without its legend: so it carries the legend's qualifier itself. */
  healthYearPoint: (axis: string, age: number, year: number, part: string, fig: string, steady: boolean): string =>
    `${axis} ${age}, in ${year}. ${part}: ${steady ? `~$${fig} in the steady market` : `a middle cost of ~$${fig}`}`,
  healthLifetimeAca: (fig: string): string => `Marketplace cover: ~$${fig}`,
  healthLifetimeMedicare: (fig: string): string => `Medicare, its surcharge and the coverage beyond it: ~$${fig}`,
  /** One cliff stretch's bare count in the marketplace chart's caption (the caption carries the "about"), the adverse
   *  ceiling at 10. */
  healthCliffLabel: (ofTen: number): string => (ofTen >= 10 ? XOFTEN_CEILING_ADVERSE : slots.xOfTen(ofTen)),
  /** The marketplace chart's caption, in its own box whenever a bracket draws (the full key stays in the notes). The
   *  counts print here, never over the brackets: at a year's ~9 px a run of short stretches could not keep its words
   *  apart (four inside six years on `health` once the yield was charged, 2026-12-02), and words a chart cannot print
   *  move to a view that can (back-nine-design). `by` is the axis in the sentence's own case ("Alex’s age", "year");
   *  each stretch is its range on that axis and its bare count, in order. */
  healthCliffCaption: (by: string, runs: readonly { readonly from: number; readonly to: number; readonly label: string }[]): string =>
    `About how many of 10 futures that buy marketplace cover lose the whole discount, by ${by}: ${runs
      .map((r) => `${r.from === r.to ? r.from : `${r.from} to ${r.to}`}, ${r.label}`)
      .join('; ')}. A bracket over the bars marks each stretch.`,
  healthCliffPoint: (fromAge: number, toAge: number, axis: string, ofTen: number): string =>
    `${axis} ${fromAge === toAge ? fromAge : `${fromAge} to ${toAge}`}: in ${adverseOddsPhrase(ofTen)} of the futures that buy marketplace cover that year, the year’s income passes the line and its discount disappears entirely.`,
  healthRanOut: (year: number): string => `In the steady market the money runs out in ${year}, and its year-by-year rows stop there.`,
  /** The retired route's funded cut (`chartableYears`): from the first year fewer than half the futures still have money,
   *  the charts draw nothing, so the shorter axis is never read as premiums stopping or the plan ending there. */
  healthChartsStop: (axis: string, age: number): string => `From ${axis} ${age}, most futures have run out of money, so the charts stop there.`,
  /** Where the Medicare bars halve: the median count on Medicare falls to one (`medicareOneLeftYear`), so the drop is named
   *  with its cause, in the bar's own "age, in year" words. All three charts halve (Part B, its surcharge and the
   *  coverage beyond it are each billed per person enrolled), so the line names them together (b9-34's Caddie card: "the
   *  Part B bars" left the coverage-beyond bars' same step unexplained). Its second sentence answers the fix read's two
   *  seats, who took the halving for the tool's rule ("it stops charging the second of us at 83"): the bars are the middle
   *  of the futures, and a future where both live on still counts both. */
  healthMedicareOneLeft: (axis: string, age: number, year: number): string =>
    `From ${axis} ${age}, in ${year}, the Medicare bars count one of you, not both: in more than half of the futures, one of you has died by then. In the futures where you both live on, both of you are still counted.`,
  /** When work stops in the steady rows the page charts (Cash Flows' `workbenchStopsIn` / `workbenchNoDate`, worded for a
   *  page of charts). */
  healthStopsIn: (year: number): string => `On this page, work stops in ${year}, the year your answer’s date gives.`,
  healthNoDate: (year: number): string => `Your answer found no date in its window, so this page has work stopping in ${year}, the window’s last year.`,
  // --- Retirement → Stress Test (Act 6 · RC11). Each stress's size is a percent of an input (never odds: the counts ride
  // the X-of-10 slots); the stop year rides the ring's own caption ("if you stop in 2031"). ---
  stressPctLess: (pct: number): string => `${pct}% less`,
  stressPctHigher: (pct: number): string => `${pct}% higher`,
  /** Lower returns' size: percentage points off each average yearly return (the engine-stresses plan's R3). */
  stressPointsLess: (points: number): string => `${points} point${points === 1 ? '' : 's'} less`,
  /** Higher inflation's size: percentage points on every year's price rise (the engine-stresses plan's R4). */
  stressPointsHigher: (points: number): string => `${points} point${points === 1 ? '' : 's'} higher`,
  /** A market drop's size: a percent of the stocks held (the engine-stresses plan's R1, R2). */
  // Stocks alone fall (RightCapital's "the equity portion"), so the size says so: a bare "20% drop" read as the whole
  // savings falling 20%, a bigger crash than the one run (U7's Caddie walk; a 60/40 mix loses about 12%).
  stressPctDrop: (pct: number): string => `${pct}% stock drop`,
  /** A longer life's size: whole years past each drawn lifespan (the engine-stresses plan's R6). */
  stressYearsLonger: (years: number): string => `${years} year${years === 1 ? '' : 's'} longer`,
  // The tray's line under each sized stress's sentence: what the size is a share of and its dollars, in the plan's own
  // figures at the size the slider holds (D7; the register's *Stress Test's 2026-12-09 Caddie leftovers…* (b): every seat
  // of the 2026-12-09 walk asked "20% of what?"). Each figure is the one its writer runs (`src/intake/stress.ts`' shared
  // arithmetic). Amounts arrive formatted without their "$"; percents without their "%".
  /** A market drop now: the stocks are a share of the savings (both endpoints; the total under the Dashboard's own name
   *  for it, "Invested accounts"), then the dollars the drop takes; and the
   *  drop is the year's whole stock return (the review: the fall alone left out a year of growth the run also takes), in
   *  that year's dollars, so it does not keep up with prices either (the 2026-12-10 Caddie walk: beside rows that quote
   *  returns "after inflation", a bare "earn nothing more" read as the milder shock the engine rejected). */
  stressBaseDropNow: (stocks: string, savings: string, pct: number, falls: string): string =>
    `About $${stocks} of the $${savings} in your invested accounts is in stocks. A ${pct}% drop in stocks takes about $${falls}, and stocks earn nothing more that year, not even enough to keep up with prices.`,
  /** A drop in the stop year, on the plan's own middle-future savings for that year (the answer's fan; the review: sized
   *  on today's stocks it read low on a plan still adding to its savings, and matched Market drop now's dollars). */
  stressBaseDropAtRetirementMiddle: (stocks: string, pct: number, falls: string): string =>
    `In the middle future your stocks are worth about $${stocks} that year, in today’s dollars. A ${pct}% drop takes about $${falls}, and stocks earn nothing more that year, not even enough to keep up with prices.`,
  /** The same where the answer drew no middle future for the stop year: what the stocks are worth then depends on the
   *  markets until then (D7's "nobody can know"), so the dollars are the plan's opening ones, said as that (never "you
   *  hold now": a plan reopened in a later year opens on the balances as entered). */
  stressBaseDropAtRetirement: (stocks: string, pct: number, falls: string): string =>
    `Nobody can know what your stocks will be worth that year. On the stocks your plan starts with, about $${stocks}, a ${pct}% drop would take about $${falls}, and stocks would earn nothing more that year, not even enough to keep up with prices.`,
  /** Higher taxes: RightCapital's own worked example, at the slider's size. The stopgap while the plan's yearly rows are
   *  still on their way, and for a plan whose first year charges no tax. */
  stressBaseTaxes: (pct: number, after: string): string => `${pct}% higher turns each $1,000 of tax into $${after}.`,
  /** Higher taxes in the household's own dollars (the 2026-12-09 Caddie leftovers, (b2): three seats read the example as
   *  the one sized line with none of their money in it). The plan's first-year tax, the one year whose tax no market has
   *  moved yet (`firstYearTaxOf`), so it names no future; `payroll` where the figure holds the pay check's payroll tax
   *  (no screen prints that sum, so the line says what is in it); `leavesOut` names the state income tax the run never
   *  charges, so the figure never reads as the household's whole tax ("federal tax" in a state the tool doesn't price).
   *  The after-figure is the same income at the higher rates. A retired year's real bill usually runs a little past it,
   *  since the extra is paid from savings (0% to 4.3% over at 20% on the retired seeds; a plan filling to an income line
   *  comes in 0.1% under, hence "usually"); a working year's is paid from pay and carries no tail. Never a second figure. */
  stressBaseTaxesOwn: (year: number, tax: string, pct: number, after: string, payroll: boolean, leavesOut: 'state-unpriced' | 'pennsylvania-pay' | null): string =>
    `Your plan’s ${leavesOut === 'state-unpriced' ? 'federal tax' : 'tax'} for ${year} comes to about $${tax}${payroll ? ', payroll tax included' : ''}${leavesOut === 'pennsylvania-pay' ? ', without Pennsylvania’s tax on your pay' : ''}. ${pct}% higher makes that about $${after}${payroll ? '' : ', usually a little more once the extra is paid from savings'}.`,
  /** Social Security: each statement figure before and after, in the monthly frame the intake asked in (`approx` where a
   *  cut figure carries cents). One figure, two alike, or two that differ. It names WHICH figure (the one at full
   *  retirement age, the re-entry gate's own gloss: someone who claimed early or late draws a different check), then says
   *  every check falls by the same share (each is figured from that figure, `src/intake/stress.ts`' header). */
  stressBaseSs: (before: readonly string[], after: readonly string[], approx: boolean, pct: number): string => {
    const about = approx ? 'about ' : ''
    const checks = `Every check figured from ${before.length === 1 ? 'it' : 'them'} is ${pct}% smaller.`
    if (before.length === 1) return `Your statement figure at full retirement age, $${before[0]} a month, becomes ${about}$${after[0]}. ${checks}`
    if (before.every((b) => b === before[0]) && after.every((a) => a === after[0])) return `Each statement figure at full retirement age, $${before[0]} a month, becomes ${about}$${after[0]}. ${checks}`
    return `Your statement figures at full retirement age, ${andList(before.map((b) => `$${b}`))} a month, become ${about}${andList(after.map((a) => `$${a}`))}. ${checks}`
  },
  /** An average yearly return after inflation in words: "about 4%", or below zero "a loss of about 0.9%". */
  stressMeanAbout: (pct: string, loss: boolean): string => (loss ? `a loss of about ${pct}%` : `about ${pct}%`),
  /** Higher inflation: the plan's own inflation figure and the stressed one, then what that leaves each return after
   *  inflation (the return in dollars stays put, so the return after inflation falls: the half that carries the bar's
   *  size, insight 173). Every return is `stressMeanAbout`'s words. The price rise has its own sentence, so its "about 4%"
   *  never sits in one sentence with a return's (the review). Its last sentence names the stress's other half (every
   *  figure fixed in dollars), so the line never reads as Lower returns a second time (the 2026-12-10 Caddie walk). */
  stressBaseInflation: (was: string, now: string, stockWas: string, stockNow: string, bondWas: string, bondNow: string): string =>
    `Your plan has prices rising about ${was}% a year. Here they rise about ${now}%. After inflation, that leaves stocks averaging ${stockNow} a year, down from ${stockWas}, and bonds ${bondNow}, down from ${bondWas}. Anything fixed in dollars, like a pension with no yearly raise, loses value faster too.`,
  /** Out-of-pocket medical: the figure before and after, and the spending that rises with it (the figure sits inside the
   *  spending, insight 173; a working plan's figure for a working year rises by the same dollars). */
  stressBaseOop: (was: string, now: string, rise: string, working: boolean, approx: boolean): string => {
    const about = approx ? 'about ' : ''
    return `Your figure of $${was} a year becomes ${about}$${now}, so your yearly spending rises by ${about}$${rise}${working ? ', and so does your figure for a working year' : ''}.`
  },
  /** Lower returns: the plan's own average returns after inflation (Settings' return assumptions) and the stressed ones. */
  stressBaseReturns: (stockWas: string, stockNow: string, bondWas: string, bondNow: string): string =>
    `Your plan has stocks averaging ${stockWas} a year after inflation, and bonds ${bondWas}. Here stocks average ${stockNow} and bonds ${bondNow}.`,
  /** R9's line for a longer life (`src/intake/stress.ts`' docblock: only a couple's can rise, so "both of you" holds for every
   *  plan that reaches it). A fixed sentence, never a reason read off this plan. */
  stressAboveCoupleYears: (names: readonly string[]): string =>
    `${andList(names)} ${names.length === 1 ? 'reads' : 'read'} above your plan: when both of you live longer, more of the years are lived as a couple, with two Social Security checks and joint tax brackets, which can cost your savings less than years alone.`,
  /** The engine-stresses plan's R9: why the Social Security bar can stand above Baseline (`src/intake/stress.ts`' docblock).
   *  A fixed sentence, never a reason read off this plan; `names` is only ever Social Security. */
  stressAboveSocialSecurity: (names: readonly string[]): string =>
    `${andList(names)} ${names.length === 1 ? 'reads' : 'read'} above your plan: less income can drop under the marketplace discount’s limit or a step of Medicare’s income surcharge, saving more than the benefit lost.`,
  /** R9's one line for every stress that shrinks the savings (lower returns, the market drops, higher taxes; `src/intake/stress.ts`'
   *  docblock: smaller savings pay smaller required withdrawals and less investment income), naming each bar above
   *  Baseline for that reason. A fixed sentence, never a reason read off this plan. */
  stressAboveSmallerSavings: (names: readonly string[]): string =>
    `${andList(names)} ${names.length === 1 ? 'reads' : 'read'} above your plan: smaller savings mean smaller required withdrawals and investment income, and less income can drop under the marketplace discount’s limit or a step of Medicare’s income surcharge.`,
  /** R9's line for higher inflation (`src/intake/stress.ts`' docblock: a cost fixed in dollars shrinks in today's dollars, and
   *  smaller savings and a pension losing value faster mean less income). A fixed sentence, never a reason read off this
   *  plan; `names` is only ever Higher inflation. */
  stressAboveFixedDollars: (names: readonly string[]): string =>
    `${andList(names)} ${names.length === 1 ? 'reads' : 'read'} above your plan: a cost fixed in dollars, like a payment that stays the same amount, costs less in today’s dollars when prices rise faster, and less income can drop under the marketplace discount’s limit or a step of Medicare’s income surcharge.`,
  /** A market drop on a run holding no stocks: no entered savings, a $0 total, or every account in bonds and cash (the
   *  run's stock share is 0 in each), so the drop has nothing to act on. */
  stressRefusedNoStocks: (name: string): string => `${name}: your plan holds no stocks, so there is nothing to drop.`,
  /** "At retirement" where nobody's work status is working (the plan has no stop year). */
  stressRefusedNoWorkYears: (atRetirement: string, now: string): string =>
    `${atRetirement}: nobody in your plan is still working, so there is no stop year for it to fall in. ${now} falls at the start of your plan.`,
  /** "At retirement" where the stop year the answer uses is the plan's first, the year Market drop now falls in. */
  stressRefusedStopsFirstYear: (atRetirement: string, now: string): string =>
    `${atRetirement}: the stop year your plan’s answer uses is your plan’s first year, where ${now} already falls.`,
  stressBarPoint: (name: string, detail: string, odds: string): string => `${name}, ${detail}: ${odds}`,
  stressReadsAt: (caption: string): string => `Every bar reads your odds ${caption}, the stop year your plan’s answer uses.`,
  stressReadsAtNoDate: (caption: string): string => `Your answer found no date in its window, so every bar reads your odds ${caption}, the window’s last year.`,
  /** A run that failed or that the engine refused (the engine-stresses plan's R11): every such failure repeats for the same
   *  request (the engine is pure), so these words never offer Refresh or waiting. A failed run's words name no cause: the
   *  same arm holds an engine failure, a reading with no number and a stopped engine worker, which fails every bar at once
   *  (the whole-file review leftovers' (e): "on your plan's futures" blamed the plan for it). */
  stressBarError: (name: string): string => `${name}: ${copy.stressBarErrorWhy}.`,
  stressBarWithheld: (name: string): string => `${name}: ${copy.stressBarWithheldWhy}.`,
  stressBarNotRun: (name: string): string => `${name}: ${copy.stressBarNotRunWhy}.`,
  /** R9's grouped line: the bars that print Baseline's count, by name (never a bar with no number), and that each can still
   *  lower the odds inside it, with no size (round 2 of the whole-file review: "don't move your plan's count by a whole
   *  step" read as "by less than a step", and the spine's "9 of 10" runs 85% to 97%, so `homesale`'s Social Security at 30%
   *  fell 97.25% → 85.75% under it; and U7's walk read a bare same-count line as "costs nothing").
   *  `ordered` (the whole-file review leftovers' (i), 2026-12-10): the caller named the bars from the one whose own run
   *  lowers the odds most (`stressView.ts`' `countNotes`), and the line says so, since the reader picks a few to run
   *  together from it. "Roughly": measured across plan seeds, bars within about 1.5 points of each other can change
   *  places and bars further apart never did (`oddsOf`'s header). No size, as before (insight 174).
   *  THE WORDS LEAD THE LIST, AND SAY "WORST" (three fresh reads and a false-pass hunter, 2026-12-10). The first draft
   *  closed the sentence with ", listed roughly from most to least": it names no measure, so one reader first took it
   *  for most to least LIKELY, and the hunter held it for the backwards reading (the nearest noun is "odds": most odds
   *  first, so the mildest pair gets tested and reads 9 of 10, the calm direction). "Worst first" cannot be turned
   *  round. Then ", named roughly worst first" at the end sent a reader to the chart, whose bars keep the table's
   *  order; in front of the names the words can only mean the names that follow. All three readers then picked the
   *  first two or three, and guessed right that the last two together still read "9 of 10". */
  stressSameCount: (names: readonly string[], count: string, ordered: boolean): string =>
    `${ordered ? 'Roughly worst first: ' : ''}${andList(names)} ${names.length === 1 ? 'keeps' : 'keep'} your plan at ${count}, though ${names.length === 1 ? 'it' : 'each'} can still lower your odds.`,
  /** R9's grouped line where Baseline already prints "0 of 10": no stress can read lower, never "your plan held". */
  stressSameCountAtFloor: (names: readonly string[]): string =>
    `Your plan already reads ${slots.xOfTen(0)}, so no stress can read lower: ${andList(names)} ${names.length === 1 ? 'reads' : 'read'} ${slots.xOfTen(0)} too.`,
  /** Under the chart, every stress this plan can't run, by name in one line (the engine-stresses plan's U9: each one's
   *  own reason is in the tray, so eleven bars and their notes hold one frame at his window). */
  stressNotRun: (names: readonly string[]): string => `Not run on your plan: ${andList(names)}. Action items says why${names.length === 1 ? '' : ' for each'}.`,
  /** R9's line where Combined holds a stress whose own bar reads above Baseline. */
  stressCombinedHolds: (names: readonly string[]): string => `Combined includes ${andList(names)}, whose own bar${names.length === 1 ? ' reads' : 's read'} above your plan.`,
  /** Where Combined reads below every stress on its own (U7's Caddie walk): the stresses compound, so the ones that don't
   *  move the count alone still count together. Rides the same note as the same-count line where there is one. */
  stressCombinedLower: (count: string): string => `Combined reads ${count}, lower than any stress on its own: each stress lands on a plan the others have already made weaker.`,
  /** The same, after the same-count line, which already says each stress can still lower the odds (U7's fix read, moved
   *  into that line by round 2 of the whole-file review). U7's first words, "less than one future in 10", were false at the
   *  top of a count: the spine's "9 of 10" runs from 85% to 97% (`xOfTenClamp` under the ceiling's 98%). */
  stressCombinedLowerAfterSame: (count: string): string => `Together the stresses make each other worse: Combined reads ${count}.`,
  /** How likely "all at once" is (the 2026-12-09 Caddie leftovers, (d)), for the `n` stresses Combined holds. No run holds
   *  the odds of the stresses arriving together, so the line says the one thing true by logic alone (all of them together
   *  can be no likelier than any one of them) and names no size (insight 174). The fresh read's words (2026-12-10): the
   *  spouse seat first took "less likely" for lower odds of success and had to look back for "these", and the hunter
   *  held the first draft ("All at once is less likely than any one of these alone."): "alone", read as "this one and
   *  none of the others", turns logic into a guess, and with nothing after it the line read as "9 of 10 unless the
   *  near-impossible happens". So: "rarer" (never the page's odds), the stresses counted, no "alone", and what the page
   *  draws no bar for, a few of them together.
   *  THEN WHERE TO RUN A FEW (the whole-file review leftovers' (i), 2026-12-10): the page draws one stress or all of
   *  them, so "a few can pile up" left the reader to guess a straight line from the single bars to Combined (the rosy
   *  guess). Edit picks which stresses run, and Refresh then runs Combined on the ones left on (the tray's own line
   *  names Refresh once Edit is saved), so the second sentence names that place and what is done there (insight 206: a
   *  place and an act, never a result the press doesn't run), and no size (insight 174). "Leave … on", the drawer's own
   *  words: its list opens with every stress ticked, and the first draft's "Choose a few" sent a fresh reader looking
   *  for boxes to tick. With two stresses there is nothing to point at (the pair IS Combined), so the line ends on the
   *  half the first draft was held for lacking: it can happen.
   *  TWO LINES at his window's 405 px note column, a sentence each (measured 2026-12-10 in the live page): a third
   *  puts `dip`'s ACTION ITEMS handle past the frame (712.1 of 731 with two, about 20 px a line). */
  stressCombinedHowLikely: (n: number): string => {
    if (n <= 2) return 'Both together is rarer than either one, but it can happen.'
    const few = n === 3 ? 'two' : 'a few'
    return `All ${countWord(n)} together is rarer than any one, but ${few} can pile up. Action items → Edit: leave ${few} on to test them together.`
  },
  /** Where the bars ran with some of the plan's stresses turned off in Edit (`off` of them): the page says so, and where
   *  Combined drew (`combined`), that another few can read lower. The how-likely note's pointer sends the reader to test a
   *  few, and one mild pick (two bars and Combined all at Baseline's count) read as "a few don't pile up for us", one
   *  mix standing in for every other (the false-pass hunter, 2026-12-10). No size and no promise: "can". */
  stressSomeOff: (off: number, combined: boolean): string =>
    `${upperFirst(countWord(off))} ${off === 1 ? 'stress is' : 'stresses are'} turned off under Action items → Edit.${combined ? ' A different few can read lower.' : ''}`,
  // --- Investment (Act 6 · RC12). A percent here is a share of the savings, printed by `investmentView.ts`'s one rounding
  // rule; the dollar figures are entered balances (facts, so no "~"). ---
  assetPct: (pct: number): string => `${pct}%`,
  assetCentre: (stockPct: number, restPct: number): string => `${stockPct}% / ${restPct}%`,
  assetSlicePoint: (part: string, pct: number): string => `${part}: ${pct}%`,
  /** What-if less current, in whole points: "+12%", "−5%" (a true minus), "0%". */
  assetShift: (points: number): string => (points > 0 ? `+${points}%` : points < 0 ? `−${-points}%` : '0%'),
  assetShiftPoint: (part: string, shift: string): string => `${part}: ${shift}`,
  assetScopeOwner: (possessive: string): string => `${possessive.charAt(0).toUpperCase()}${possessive.slice(1)} accounts`,
  assetScopeBucket: (bucket: string): string => `${bucket} accounts`,
  assetWhatIfFrom: (name: string): string => `The what-if open on Analysis: ${name}`,
  assetUnresolved: (accounts: readonly string[], many: boolean): string =>
    `Your plan needs a mix for every account before it can run, and ${accounts.join(', ')} ${many ? 'have' : 'has'} none yet, so there is no mix to draw.`,
  /** Under a picker narrower than all accounts: the run grows every account at the household's one blend (one shared
   *  market draw; asset location is foreclosed), so the narrower mix is never what those accounts grow at. */
  assetOneMixLine: (stockPct: number): string =>
    `Your plan grows all your savings at one mix, about ${stockPct}% stocks, whichever account holds the money.`,
  taxAllocPoint: (bucket: string, figure: string): string => `${bucket}: ${figure}`,
  taxAllocListTitle: (bucket: string, n: number): string => `${bucket}: ${n === 1 ? 'one account' : `${n} accounts`}`,
  confidenceShareFewer: (): string => 'fewer than 1 in 100 futures',
  confidenceShareMore: (): string => 'more than 99 in 100 futures',
  /** `unit`: the run-out chart's time axis (the Display drawer, `displaySettings.ts`): the first person's age or the year. */
  confidenceRunOutTitle: (unit: 'age' | 'year' = 'age'): string => `Futures that have run out of money by this ${unit}, out of every 100`,
  confidenceRunOutDescription: (unit: 'age' | 'year' = 'age'): string =>
    `How many futures in every 100 have used up their savings by each ${unit}, out of every future the plan ran.`,
  confidenceRunOutTip: (share: string): string => `Run out by then: ${share}`,
  confidenceRunOutPoint: (ages: string, share: string): string => `${ages}. Run out by then: ${share}.`,
  confidenceRunOutBy: (ageA: number, ageB: number, share: string, plural: boolean): string =>
    `By ages ${ageA} and ${ageB}, ${share} ${plural ? 'have' : 'has'} run out of money.`,
  confidenceRunOutWhole: (share: string, plural: boolean): string =>
    `Over the whole plan, ${share} ${plural ? 'run' : 'runs'} out of money while one of you is still living.`,
  /** The whole plan's share where the charts stop before the plan does: why they stop, then the longer span named, so
   *  it never reads as a second answer to the chart's question. */
  // --- Profile (Act 6 · RC13a). The figures are the household's own entries (facts), so no "~". ---
  profileBornIn: (year: number, age: number | undefined): string => (age === undefined ? `${year}` : `${year} (age ${age})`),
  // The first-run stepper (Act 6 · RC14): a step page's title, its number and its head ("Step 2 – Pay and other income").
  setupStepTitle: (n: number, head: string): string => `Step ${n} – ${head}`,
  profileStoppedAt: (age: number): string => `Stopped at ${age}`,
  profileStartsAt: (age: number, year: number): string => `At ${age}, in ${year}`,
  // When an other-income stream pays (milestone 3's review, X8: the deleted facts page's start and end words): `start`
  // null is paying now; `end` absent is for life.
  profilePaysSpan: (start: number | null, end: number | undefined): string =>
    start === null ? (end === undefined ? 'Now, for life' : `Now, through age ${end}`) : end === undefined ? `From age ${start}, for life` : `From age ${start} through age ${end}`,
  profileEndedAt: (age: number): string => `Ended at ${age}`,
  profileRises: (pct: string): string => `Rises ${pct}% a year`,
  // A year read as an age needs the person's birth year (milestone 3's review, X6, X7): a claim year, or "paying now".
  profileBirthYearFirst: (possessive: string, payingNow: boolean): string =>
    payingNow
      ? `Still need ${possessive} birth year, on Family: “paying now” starts at ${possessive} age today.`
      : `Still need ${possessive} birth year, on Family: the year it starts is read as an age from it.`,
  // What a birth year moved would shift, named in the person drawer before Save (milestone 3's review, round 2): the
  // typed ages stay, so their calendar years move. `thing` is the card's own name ("Sam’s pension").
  profileMoveClaimYear: (thing: string, year: number, was: number, age: number): string =>
    `${thing} would start in ${year} instead of ${was}, still at age ${age}. If ${was} is what you meant, change the year on Income.`,
  profileMoveStartsLater: (thing: string, year: number): string => `${thing} would start in ${year} instead of paying now.`,
  profileMovePaysNow: (thing: string, was: number): string => `${thing} would be paying now instead of starting in ${was}.`,
  profileMoveEnded: (thing: string, endAge: number): string => `${thing} would have ended at age ${endAge} instead of paying now.`,
  profileMovePaysAgain: (thing: string, endAge: number): string => `${thing} would be paying now, through age ${endAge}, instead of having ended.`,
  // An unanswered work status, where deposits would be (milestone 3's review, round 2): never read as "stopped".
  profileWorkUnanswered: (possessive: string): string =>
    upperFirst(`${possessive} work status isn’t answered yet, and deposits go in only while working. Answer it on Family.`),
  profileSalaryOf: (possessive: string): string => upperFirst(`${possessive} salary`),
  profileSocialSecurityOf: (possessive: string): string => upperFirst(`${possessive} Social Security`),
  profileWorkInvestOf: (possessive: string): string => upperFirst(`${possessive} other investment income while working`),
  profileNewAccountTitle: (kind: string): string => `New account: ${kind}`,
  profileNewIncomeTitle: (type: string): string => `New income: ${type}`,
  profileMixLine: (stock: number, bond: number, cash: number): string => `Mix: ${stock}% stocks, ${bond}% bonds, ${cash}% cash`,
  profileMixFund: (ticker: string, name: string): string => `Mix: the fund ${ticker} (${name})`,
  profileMixFundYours: (ticker: string): string => `Mix: the fund ${ticker}, its mix as you entered it`,
  profileFundKnown: (name: string, stock: number, bond: number, cash: number): string =>
    `${name}: about ${stock}% stocks, ${bond}% bonds and ${cash}% cash, from its fund company’s own figures.`,
  profileAccountMeta: (treatment: string, owner: string): string => `${treatment} · ${owner}`,
  profileInvestmentTotal: (category: string, total: string): string => `${category}: ${total}`,
  /** Gap 4's U7 (R9): a debt prints in parentheses, as RightCapital prints one ("$300,000" → "($300,000)"). */
  netWorthDebt: (dollars: string): string => `(${dollars})`,
  /** A loan's row on Net Worth: whose it is and the month its balance was read (the balance shown is that month's). */
  loanRowMeta: (owner: string, monthYear: string): string => `${owner} · owed as of ${monthYear}`,
  loanRowLastPayment: (year: number): string => `Last payment in ${year}`,
  loanRowPaidOffEarly: (year: number): string => `Paid off early in ${year}`,
  /** The balance box's help when the balance was read in an earlier month (KTD7: a new figure re-stamps it). */
  loanBalanceReadIn: (monthYear: string): string => `What you owed in ${monthYear}. Type what you owe now to update it.`,
  errLoanRate: (min: string, max: string): string => `Type the yearly rate, from ${min}% to ${max}%.`,
  errLoanNeverPaidOff: (interest: string): string =>
    `At this payment the balance never goes down: the first month’s interest alone is $${interest}. Check the payment, the balance and the rate.`,
  /** A payment above the first month's interest that the walk still finds unpaid after its century (`loanProblems`'
   *  `outlives-walk`; b9-56): the interest words would be false there, so its own sentence. */
  errLoanOutlivesWalk: (years: number): string => `At this payment the loan isn’t paid off within ${years} years. Check the payment against your statement.`,
  errLoanPayoffPast: (year: number): string => `Type ${year} or later: an early payoff year can’t be in the past.`,
  errLoanPayoffAfterNatural: (monthYear: string): string =>
    `At this payment it’s paid off in ${monthYear}, before that year. Leave this blank, or type an earlier year.`,
  /** KTD10's read-back: a payment typed with tax and insurance in it pays off years early, so the month names the check. */
  loanPayoffReadBack: (payment: string, monthYear: string): string =>
    `At $${payment} a month, this is paid off in ${monthYear}. Does that match your statement? If your statement ends later, your payment may include property tax or insurance: enter principal and interest only.`,
  // The lump is charged against the year's income first, savings paying what income does not (`homeSaleKeptHelpLoans`).
  loanLumpReadBack: (year: number, lump: string): string => `In ${year} the $${lump} still owed is paid at once, from that year’s income first and then your savings.`,
  /** KTD10: a working-year cost typed before the loan was entered never goes stale on its own, so both figures are named. */
  loanLeaveOutW: (w: string, payment: string, yearly: string): string =>
    `Your working-year cost is $${w} a year. If it includes this $${payment} a month payment, lower it by $${yearly} a year.`,
  /** The legal limit a deposit drawer prints (computed, never typed: `contributionCeilingFor`). `family` names whose
   *  accounts share it. */
  profileLimitShared: (owner: string, limit: string, family: string): string =>
    `This year’s legal limit for ${owner}: ${limit} across ${family}.`,
  profileLimitAdditions: (limit: string): string => `Deposits and the employer’s match into this plan together: up to ${limit}.`,
  profileLimitFamilyPlan: (): string => 'every 401(k), 403(b) and Roth 401(k)',
  profileLimitFamilyIra: (): string => 'every traditional and Roth IRA',
  profileLimitFamilyHsa: (): string => 'every HSA, the employer’s money included',
  profileLimitNone: (): string => 'A taxable account has no legal limit on deposits.',
  /** A Save refused for a fact on another card: the edit would make it impossible there (insight 158: a drawer has no
   *  later Continue). */
  profileRefusedElsewhere: (place: string, message: string): string => `Not saved: this change would leave a problem with ${place}. ${message}`,
  /** A refusal on a field the drawer's facet doesn't show (the account's deposits, from its Net Worth drawer). */
  profileRefusedHidden: (field: string, message: string): string => `${field}: ${message}`,
  // Act 6 · RC13b, Expenses and Goals.
  profileRetirementOf: (possessive: string): string => upperFirst(`${possessive} retirement`),
  profileExtrasOf: (possessive: string): string => upperFirst(`${possessive} Medicare beyond Part B`),
  profileLeftOverIn: (year: number): string => `Left over in ${year}`,
  profileShortIn: (year: number): string => `Short in ${year}`,
  profileBudgetLineOf: (n: number): string => `Budget line ${n}`,
  // The Living expenses drawer's spending style (the reacting-spending plan's U6): the figures and names its words carry.
  /** An age clause names the person whose age the rule reads (R5g: the first person's). `you`: the first person has no
   *  name entered, so the clause speaks to "you". */
  spendStyleCutAgeLabel: (name: string, you: boolean): string => (you ? 'A cut can come only before you turn' : `A cut can come only before ${name} turns`),
  spendStyleRaiseAgeLabel: (name: string, you: boolean): string => (you ? 'A raise can come only before you turn' : `A raise can come only before ${name} turns`),
  /** What a cut never goes below (R5l), in the drawer. A household of one reads the catalog's sentence as it stands. For a
   *  couple the bare sentence promised more than the rule keeps: in a year one of them is on their own the engine steps
   *  the essential lines that are not held whole, or the hold figure, down the way it steps the spending
   *  (`cashTermsForYear` in `src/engine/simulate.ts`), and a cut is bounded by that lower figure (b9-98's fact-check of
   *  the methodology seat found it). The second sentence is the seat's own, which that fact-check cleared
   *  (`settingsSpendRuleNeverAsksBudget`'s and `settingsSpendRuleNeverAsksHold`'s), less the survivor share, which the
   *  drawer leaves to its own field below. Every branch ends on R9's sentence, as the seat's twins and Probability's do:
   *  "never asks" bounds what a cut asks for, never whether the money lasts (U10's walk, A-H3: on `budgetguardrails` 174
   *  of 2,000 futures still run out with Guardrails). */
  spendStyleEssentials: (budget: boolean, couple: boolean): string => {
    const runOut = ' A future can still run out of money.'
    if (!couple) return `${budget ? copy.spendStyleEssentialsBudget : copy.spendStyleEssentialsHold}${runOut}`
    return budget
      ? `${copy.spendStyleEssentialsBudget} Once one of you is on your own, the essential lines that step down are lower, and so is that limit.${runOut}`
      : `${copy.spendStyleEssentialsHold} Once one of you is on your own, that amount steps down the way the rest of your spending does.${runOut}`
  },
  /** Whose ages the two boxes read (R5g): the first person's, or the second's once the second is on their own. */
  spendStyleAgesWhose: (pronoun: string, otherMid: string, otherPossessive: string): string =>
    `The ages are ${pronoun}, or ${otherPossessive} if ${otherMid} is later on their own.`,
  /** The age clause read back where the first person is already at the age or past it ("only before … turns" can no
   *  longer happen): that half never comes while they are alive, and the second person's age is read if they are later
   *  on their own (R5g). */
  spendStyleAgePast: (name: string, you: boolean, age: number, otherMid: string, otherPossessive: string): string =>
    you
      ? `You are already ${age}, so this never comes while you are alive. If ${otherMid} is later on their own, ${otherPossessive} age is the one read.`
      : `${name} is already ${age}, so this never comes while ${name} is alive. If ${otherMid} is later on their own, ${otherPossessive} age is the one read.`,
  /** The starting rate's first choice for a household already retired: this year's own share, from the plan's own run
   *  (the Snapshot ring's figure, `steadyStats`), or no figure while that run has not landed. */
  spendStyleStartThisYear: (percent: string | null): string =>
    percent === null ? 'Worked out from this year’s own figures' : `Worked out from this year’s own figures: about ${percent}% of your savings`,
  /** The raise's second test, with both its ends (U10's walk, A-W1): the raise's trigger from its box (null while the box
   *  is blank: the box's own words stand in), and where a start is known, the start and the line under it (`guardrailsDue`'s
   *  level line, `(1 − trigger) × start`, read strictly: a raise needs the share UNDER it). `about` where the start is
   *  this year's own worked-out figure; a typed start is exact. A plan still working starts in each future's own year,
   *  so no figure exists there (null). */
  spendStyleRaiseTriggerHelp: (trigger: string | null, start: { readonly percent: string; readonly line: string; readonly about: boolean } | null): string =>
    trigger === null
      ? 'A raise also waits until the share of your savings you draw in a year is that same percent below where it started.'
      : `A raise also waits until the share of your savings you draw in a year is ${trigger}% below where it started${
          start === null ? '.' : `: under ${start.about ? 'about ' : ''}${start.line}%, when it starts at ${start.about ? 'about ' : ''}${start.percent}%.`
        }`,
  /** Under each trigger box, its multiple (U10's walk, A-W1, Settings' own words): the cut needs the spending share MORE
   *  than `1 + trigger` times the savings share, the raise LESS than `1 − trigger` times it (`guardrailsDue`, strict). */
  spendStyleTriggerTimes: (kind: 'cut' | 'raise', times: string): string => (kind === 'cut' ? `That’s more than ${times} times it.` : `That’s less than ${times} times it.`),
  /** Floor and Ceiling's lower limit in dollars under its box, on a plan with one spending figure (U10's walk, A-W4), from
   *  the drawer's own staged figures (`floorCeilingDollars`), in the spending's own period, while both of a couple are
   *  living; `hold` where the amount that has to hold sits above it and so stops a cut first. */
  spendStyleLowerReadBack: (low: string, period: 'month' | 'year', couple: boolean, hold: string | null): string =>
    `That’s about $${low} a ${period}${couple ? ' while you are both living' : ''}.${hold === null ? '' : ` The amount that has to hold, $${hold} a ${period}, is more, so the rule never asks you to spend less than that.`}`,
  /** The hold question's label, in the period the spending figure is typed in (KTD13). */
  spendStyleHoldLabel: (period: 'month' | 'year'): string => `How much of your spending has to hold, each ${period}`,
  /** What the hold figure must cover (R8, as the U10 chair ruled it, b9-100: the hold is what a cut may not take, so it
   *  names what a household cannot go without, housing and food first, then the medical and any premium or tax the
   *  figure holds), with the entered out-of-pocket medical quoted (yearly, as entered; by the month too where the
   *  spending is typed by the month), and what a raise does to a premium or tax inside the figure (R6's one exception,
   *  said plainly). The engine keeps a cut above it: `cashTermsForYear`'s cuttable dollars are the spending less the
   *  larger of the hold and the medical (`src/engine/simulate.ts`), and `ruleDelta` takes no more than those. */
  spendStyleHoldHelp: (medicalYear: string | null, medicalMonth: string | null): string => {
    const medical = medicalYear === null ? 'any out-of-pocket medical' : `your out-of-pocket medical, $${medicalYear} a year${medicalMonth === null ? '' : ` ($${medicalMonth} a month)`}`
    return `This is the part of your spending that isn’t yours to cut: what you could not go without (housing, food and other bills you can’t skip), ${medical}, and any health premium or tax your spending figure already holds. A raise lifts a premium or tax inside your figure too. A blank isn’t $0: a style isn’t saved without this figure.`
  },
  errSpendStyleHoldAbove: (spending: string, period: 'month' | 'year'): string =>
    `That’s more than your spending, $${spending} a ${period}. What has to hold can be all of it, but no more.`,
  errSpendStyleHoldBelow: (medicalYear: string, medicalMonth: string | null): string =>
    `That’s less than your out-of-pocket medical, $${medicalYear} a year${medicalMonth === null ? '' : ` ($${medicalMonth} a month)`}, which is part of what has to hold.`,
  errSpendStyleAge: (min: number, max: number): string => `Type a whole age from ${min} to ${max}.`,
  errSpendStyleShare: (min: string, max: string): string => `Type a share from ${min}% to ${max}%.`,
  errSpendStyleStartRate: (above: string, max: string): string =>
    `Type a share above ${above}% and up to ${max}%. At ${above}% the rule would have nothing to start from.`,
  // Act 6 · RC15, Profile → Blueprint.
  bpAge: (age: number): string => `Age ${age}`,
  bpAgeOf: (label: string, age: number): string => `${label} ${age}`,
  bpAges: (parts: readonly string[]): string => parts.join(' · '),
  bpRowValue: (label: string, value: string): string => `${label}: ${value}`,
  bpNoAccounts: (possessive: string): string => upperFirst(`no accounts are in ${possessive} name.`),
  /** Gap 4's U13: a loan tile's note on Blueprint's Net Worth tab: the month its balance was read, then its end in Net
   *  Worth's own row words ("Last payment in 2055"). */
  bpLoanNote: (monthYear: string, end: string): string => `Owed as of ${monthYear} · ${end}`,
  /** A working person's empty Savings cell; the door words name Blueprint's own Add menu, only where it is drawn. */
  bpNoDepositAccount: (possessive: string, door: { readonly menu: string; readonly item: string } | null): string =>
    upperFirst(`no account in ${possessive} name takes deposits yet.`) + (door === null ? '' : ` Add one with ${door.menu}, then ${door.item}.`),
  bpMedicareOf: (possessive: string): string => upperFirst(`${possessive} Medicare`),
  bpClaimAt: (age: number): string => `Claiming at ${age}`,
  /** A budget line placed on the calendar: lifelong ("from 2026 on") or with its count of years and its last year. */
  bpLineFrom: (amount: string, fromYear: number): string => `$${amount} a year, from ${fromYear} on`,
  bpLineSpan: (amount: string, years: number, throughYear: number): string =>
    `$${amount} a year for ${years === 1 ? 'one year' : `${years} years`}, through ${throughYear}`,
  /** A budget line placed by years after work stops (no calendar year: the stop year is the answer's). */
  bpLineOnward: (amount: string): string => `$${amount} a year from then on`,
  bpLineFor: (amount: string, years: number): string => `$${amount} a year for ${years === 1 ? 'one year' : `${years} years`}`,
  /** A line that repeats (gap 4's U8): its cost each time and how often, never "a year" or "for N years"; with an end, how
   *  many times and the last (placed on the calendar), or how many times (counted from the stop). */
  bpLineEveryFrom: (amount: string, everyYears: number, fromYear: number): string => `$${amount} every ${everyYears}\u00a0years, from ${fromYear} on`,
  bpLineEveryTimes: (amount: string, everyYears: number, times: number, lastYear: number): string =>
    `$${amount} every ${everyYears}\u00a0years, ${times} times, the last in ${lastYear}`,
  bpLineOnceIn: (amount: string, year: number): string => `$${amount} once, in ${year}`,
  bpLineEveryOnward: (amount: string, everyYears: number): string => `$${amount} every ${everyYears}\u00a0years from then on`,
  bpLineEveryTimesAfter: (amount: string, everyYears: number, times: number): string => `$${amount} every ${everyYears}\u00a0years, ${times} times`,
  bpLineOnce: (amount: string): string => `$${amount} once`,
  /** A line that doesn't go up with prices (gap 4's review): the tile names how its cost changes, so "$6,000 a year" is
   *  never read as the same cost in today's dollars every year. A rising line's amount is its price in the plan's first
   *  year (`buildYear`), the year its rate runs from. */
  bpLineSameDollars: (value: string, eachTime: boolean): string => `${value}, the same dollar amount each ${eachTime ? 'time' : 'year'}`,
  /** The same for a repeat whose window holds one charge ("once"): no "each time" (the line half's review, round 2). */
  bpLineSameDollarsOnce: (value: string): string => `${value}, not going up with prices`,
  bpLineRising: (value: string, buildYear: number, percent: string): string => `${value}, at its ${buildYear} price, going up ${percent}% a year`,
  /** A group of the timeline counted from the year work stops (year 0, the first retirement year: the budget's own frame). */
  bpAfterStop: (years: number): string =>
    years === 0 ? 'The first retirement year' : `${years === 1 ? 'One year' : `${years} years`} after the first retirement year`,
  bpHidden: (labels: readonly string[]): string => `Hidden: ${labels.join(', ')}. Edit shows them again.`,
  confidenceRunOutWholePast: (ageA: number, ageB: number, share: string, plural: boolean): string =>
    `The charts stop at ages ${ageA} and ${ageB}: past them, fewer than half of the futures still have one of you living. Over the whole plan, ${share} ${plural ? 'run' : 'runs'} out of money.`,
  // --- Act 6 · RC17, Analysis's Comparisons, Savings and Retirement Details tabs. A side's `title` opens a sentence as
  // its picker shows it; `mid` is its name inside one (a built-in name in lower case, a kept what-if's as typed). Every
  // figure arrives in the delta dialect, every share as a whole percent; each window is named in the sentence (insight
  // 175: which years a total covers is a decision, never a silent one). ---
  analysisAges: (ages: readonly number[]): string =>
    ages.length === 1 ? `age ${ages[0]}` : `ages ${ages.slice(0, -1).join(', ')} and ${ages[ages.length - 1]}`,
  /** A survivor's age, named, where the age axis counts the other person's ("Sam’s age 91"). */
  analysisAgeOf: (possessive: string, age: number): string => `${possessive} age ${age}`,
  analysisPercent: (pct: string): string => `${pct}%`,
  analysisPercentPoint: (axis: string, n: number, name: string, pct: string): string => `${axis} ${n}, ${name}: ${pct}%`,
  analysisEndWord: (year: number): string => `Money ran out in ${year}`,
  /** The same words on two lines, as a line's end label prints them beside its last point (`pairAreasOptions`). */
  analysisEndWordLines: (year: number): readonly string[] => ['Money ran out', `in ${year}`],
  /** Every run whose money ran out, each with its own year (the earlier first), and, where a figure counts only the
   *  years both runs reach, the clause saying so. `years` is whether the chart it sits under draws years: the bars of
   *  what each side holds on one day draw none, so there the note stops at the run-out and never says "the years shown". */
  analysisRanOut: (runs: readonly { readonly name: string; readonly year: number }[], steady: boolean, through: number | null, years = true): string => {
    const sorted = [...runs].sort((a, b) => a.year - b.year)
    const stop = years ? ', and the years shown stop there' : ''
    const head =
      sorted.length === 2 && sorted[0]!.year === sorted[1]!.year
        ? `In the ${steady ? 'steady' : 'rough'} market the money runs out in ${sorted[0]!.year} on both ${sorted[0]!.name} and ${sorted[1]!.name}${stop}`
        : `In the ${steady ? 'steady' : 'rough'} market the money runs out ${sorted.map((r) => `in ${r.year} on ${r.name}`).join(' and ')}${stop}`
    return through === null ? `${head}.` : `${head}, so the figures here count the years through ${through}, which both reach.`
  },
  /** The brackets after the assets sentence's ages: the year, and where the ages are a survivor's on an age axis that
   *  counts the first person's, where that year sits on the chart (`onChart`), so the reader never works out one age from
   *  the other (the register's *The rules line's door lands on the comparison…* (e)). */
  cmpWhen: (year: number, onChart: { readonly kind: 'end' } | { readonly kind: 'axis'; readonly age: string } | null): string =>
    onChart === null ? `${year}` : onChart.kind === 'end' ? `${year}, the chart’s last year` : `${year}, ${onChart.age} on the chart`,
  cmpMoreAt: (a: string, fig: string, dir: 'more' | 'less' | 'same', ages: string, when: string, b: string, steady: boolean): string =>
    dir === 'same'
      ? `${a} and ${b} hold about the same invested at ${ages} (${when}), in the ${steady ? 'steady' : 'rough'} market.`
      : `${a} has ~$${fig} ${dir} invested at ${ages} (${when}) than ${b}, in the ${steady ? 'steady' : 'rough'} market.`,
  cmpOneAt: (a: string, fig: string, ages: string, when: string, steady: boolean): string =>
    `${a} holds ~$${fig} invested at ${ages} (${when}), in the ${steady ? 'steady' : 'rough'} market.`,
  cmpBothRanOut: (a: string, b: string, ages: string, when: string, steady: boolean): string =>
    `${a} and ${b} both run out of money at ${ages} (${when}), in the ${steady ? 'steady' : 'rough'} market.`,
  cmpOneRanOut: (a: string, ages: string, when: string, steady: boolean): string =>
    `${a} runs out of money at ${ages} (${when}), in the ${steady ? 'steady' : 'rough'} market.`,
  /** KTD16 on the tabs that compare the two sides from table lanes (Comparisons, Retirement Details; gap 9's U7): the two
   *  differ only in their spending style (`StyleOnlyPair`, Probability's own pair test). No table lane carries a spending
   *  rule, so the two sides are one run drawn twice, and "hold about the same", "pay about the same", "spend about the
   *  same" would each report a finding no chart ran (R18: a style-only change never reads as the two sides being the
   *  same). This line stands in their place: the pair named, why nothing differs HERE (insight 174: an equal chart reads
   *  as broken), then where the rule is read.
   *  WHY (`why`): on a chart of years (`charts`) the reason is the charts' own, they draw both with spending as entered.
   *  On the chart of what each side holds as retirement begins that reason would be FALSE (the review's F1): a spending
   *  rule does nothing before the first year no one works (R5a), so those bars match with the rule too, and the line
   *  says so with the figure (`begin`; `today` on the all-retired route, where the bar is the balance as entered; `gone`
   *  where both run out before retirement begins).
   *  WHERE (`where`), in Probability's own words for the place (insight 206: a pointer names where it lands, and only
   *  what is there): each side's row, the one row, the row that says why none is worked out, or that it is still being
   *  worked out (these tabs can draw before a rule's reading lands: a reading in flight is never called "not worked
   *  out"); nothing at all where no side shows a rule row (`unshown`). On the date route no what-if is read with a rule
   *  (R12), said as that scope and never as a reading your plan has, and only where a what-if side holds a rule
   *  (`whatIfRule`; with none it would be about nothing): then R23's own clause for the other tabs (`where`, which says
   *  whether your plan's date with the rule is found, later, missing or not worked out), or, where your plan holds no
   *  style, that only a rule your plan itself holds is read.
   *  `a` opens the sentence as its picker shows it; `b` is the other side's name inside one. */
  analysisStyleOnly: (
    a: string,
    b: string,
    where:
      | { readonly kind: 'both' }
      | { readonly kind: 'one'; readonly rule: string; readonly side: string }
      | { readonly kind: 'unread'; readonly rule: string; readonly side: string }
      | { readonly kind: 'pending' }
      | { readonly kind: 'unshown' }
      | { readonly kind: 'date-plan'; readonly where: string; readonly whatIfRule: boolean }
      | { readonly kind: 'date-what-if' },
    why:
      | { readonly kind: 'charts' }
      | { readonly kind: 'today'; readonly fig: string }
      | { readonly kind: 'begin'; readonly fig: string; readonly steady: boolean }
      | { readonly kind: 'gone'; readonly year: number; readonly steady: boolean } = { kind: 'charts' },
  ): string => {
    const market = (steady: boolean): string => `in the ${steady ? 'steady' : 'rough'} market`
    const reason =
      why.kind === 'charts'
        ? 'These charts draw both with spending as entered, so no difference shows here.'
        : why.kind === 'today'
          ? `That changes nothing you hold today: both begin with $${why.fig} invested.`
          : why.kind === 'begin'
            ? `A spending rule changes nothing until work stops, so both begin retirement with ~$${why.fig} invested, ${market(why.steady)}.`
            : `A spending rule changes nothing until work stops, and both run out of money in ${why.year}, before their first year with no pay, ${market(why.steady)}.`
    const head = `${a} and ${b} differ only in how spending reacts to the markets. ${reason}`
    switch (where.kind) {
      case 'both':
        return `${head} Each side’s reading with its rule is on the Probability tab, the first row under its ring.`
      case 'one':
        return `${head} The reading with ${where.rule} is on the Probability tab, the first row under ${where.side}.`
      case 'unread':
        return `${head} On the Probability tab, the reading with ${where.rule} under ${where.side} is not worked out; its row says why.`
      case 'pending':
        return `${head} The reading with the spending rule is still being worked out, on the Probability tab.`
      case 'unshown':
        return head
      case 'date-plan':
        return where.whatIfRule ? `${head} While you’re still working, no what-if is read with a spending rule. ${where.where}` : `${head} ${where.where}`
      case 'date-what-if':
        return `${head} While you’re still working, no what-if is read with a spending rule: only a rule your plan itself holds is.`
    }
  },
  /** The steady path beside the many futures (the register's *Three "middle" end balances for one plan…*), on Comparisons'
   *  assets chart, the one chart that prints the steady path's end figure: `more` joins `analysisSteadyWhat`'s paragraph
   *  (the cautious direction: the one path runs low), `less` joins the metric itself (the rosy direction: the one path's
   *  figure leads in bold, so its correction rides at the same level, b9-37's Caddie card). `more` says the step its
   *  readers kept missing: a middle return already counts what its swings cost (a lognormal's median carries its own
   *  volatility drag), and the parts together lose less to swings than each alone (the mix's variance is below the
   *  weighted parts'). Its earlier wordings each failed a fresh read: "as stocks' and bonds' swings partly offset" (the
   *  steady path has no swings, so it explained nothing), "mixed, their swings partly offset, so together they grow
   *  faster" ("mixed" as "the results were mixed", "their" as the futures'), "soften each other's swings, so the mix
   *  outgrows this path" ("the mix" read two ways; swings read as making us richer). The caption's stocks and bonds, each at its own middle return, is the step the why stands on. A
   *  COMPUTED claim (`steadyBesideMiddle`, `comparisonsView.ts`): your plan's fan median in the year its steady line ends,
   *  against that line's own end; never printed where the two print alike. Each why was measured (b9-37), splitting the
   *  many futures into the market alone (each future's own market, middle lifespans) and the lifespans alone (each
   *  future's own lifespans, the steady market), each through the table's own one-path runs: on `healthnc` (61% stocks)
   *  and `date` (98%) the lifespans alone sit within 0.5% of the steady path and the market alone lands on the fan, so the
   *  market's swings make the gap both ways. `more`: in a mix they partly offset, so the mix grows faster (each part at
   *  its middle return grows 2.44% a year at 61% stocks, the mix's middle future 2.86%; all stocks or all bonds closes the
   *  gap, 3.49% and 3.50%, 0.82% and 0.83%). `less` (`date`, `dip`: nearly all stocks, nothing to offset): spending after
   *  a drop takes a bigger bite (the same dollars are a bigger share of a fallen balance; first drafted as "takes a
   *  bigger share of what’s left", which ran a fourth line on `dip` with two words alone on it). Never "misses the
   *  rebound": the engine draws each year's return on its own, with no rebound in it. "(half above it, half below)" says
   *  what "middle" means (b9-37's re-readers: never said, so it could read as an average); "half hold more" would put a
   *  second "more" beside the arm's own, against another figure. The `0` arm says none: at the metric's $10,000 grain a
   *  "0" middle can be a few thousand dollars, so "at least half have no money left" could be false. */
  cmpSteadyMiddle: (year: number, fig: string, dir: 'more' | 'less'): string =>
    dir === 'more'
      ? `The middle of your plan’s many futures holds more in ${year}, ~$${fig} (half above it, half below): each middle return already counts what its swings cost, and stocks and bonds together lose less to swings than each alone.`
      : fig === '0'
        ? `In ${year}, the middle of your plan’s many futures has no money left, as spending after a market drop takes a bigger bite.`
        : `The middle of your plan’s many futures holds less in ${year}, ~$${fig} (half above it, half below), as spending after a market drop takes a bigger bite.`,
  /** The steady path's low end, beside its bold figure where that figure runs under the middle (the `more` arm) and the
   *  fan's low end that year sits under it (b9-42's cold read: the lower "steady" figure read as the cautious case, a
   *  floor, and on `healthnc` 1 in 10 futures end 2058 under ~$190,000 against the steady ~$1,190,000). At the figure's
   *  own level, insight 208's rule. `fig` null: the tenth is $0, so AT LEAST 1 in 10 have nothing left (more can: "1 in
   *  10" alone would understate it, `retired`'s case). Its population is the middle line's (the fan's futures with
   *  someone living that year). "Nothing left invested", never "no money left": the chart is invested assets, and Social
   *  Security still pays (b9-42's second fresh read took "no money left" for ruin).
   *  `whole`, computed (the share of the run's futures that run out over the WHOLE plan, in the Confidence tab's own
   *  words, `runOutShare`; null where none does): the sentence after the tenth, the same one Confidence prints. The
   *  header's "9 of 10 futures your plan covers" is lifetime coverage rounded to tenths (`healthnc` 93.85%), so a reader
   *  takes 1 in 10 for the futures that run out and asked why that tenth "still has $190k" (b9-42's second fresh read).
   *  Never "down to nothing" on the tenth (a $0 among the futures still living that year, which the page cannot see).
   *  ITS HISTORY (b9-43, then b9-63): the tenth first closed "; some have run out" (87 of `healthnc`'s 2,000 by 2058),
   *  and a fresh reader asked "what are our actual odds of running out? 'Some' never tells us". The count by that year,
   *  "; about 4 in 100 have run out by then", was built and failed its own fresh read on the rosy side: the reader took
   *  4 in 100 for the household's odds over the header's 9 of 10 ("only a 4 in 100 chance we run dry"), when about 6 in
   *  100 run out over the whole plan, half of them after 2055. So the count is the whole plan's, the number the header
   *  rounds, and never a by-year count beside the bold figure.
   *  ITS ROOM: a fourth metric line (24 px) put the handle at 734.9 of his 731 on `healthnc`; the key-metric column's
   *  paragraph gaps went 8 px to 6 px at his window (`AnalysisRunsFrame`), measured in the live page first: 726.9 on the
   *  tightest seeds. */
  cmpSteadyLow: (year: number, fig: string | null, whole: { readonly words: string; readonly plural: boolean } | null): string =>
    fig === null
      ? `At least 1 in 10 of your plan’s many futures have nothing left invested in ${year}.`
      : `1 in 10 of your plan’s many futures hold less than ~$${fig} in ${year}.${whole === null ? '' : ` Over the whole plan, ${whole.words} ${whole.plural ? 'run' : 'runs'} out of money.`}`,
  /** The steady caption with the `more` middle line inside it: the forecast disclaimer closes both, since after "Never a
   *  forecast." the many futures' figure read as the forecast (b9-37's re-readers). The `less` line rides the metric, so
   *  the caption there stays `copy.analysisSteadyWhat`. `notFloor`, computed (the fan's low end that year sits under the
   *  steady path's end): a lower "steady" figure beside a higher middle read as a range with the steady path its floor
   *  (b9-42's cold read on `healthnc`, where 1 in 10 futures end under ~$193,000 against the steady ~$1,190,000). A
   *  sentence with that figure ran a sixth line past his window; "or a floor" fits the paragraph's last line. */
  analysisSteadyBesideMiddle: (middleLine: string, notFloor: boolean): string =>
    `${STEADY_ONE} ${middleLine} ${notFloor ? 'Neither is a forecast or a floor.' : 'Neither is a forecast.'}`,
  /** A list of years, each unbroken run as one span: "2028", "2028 and 2029", "2026 through 2029", several joined. */
  analysisYears: (years: readonly number[]): string => {
    const sorted = [...new Set(years)].sort((a, b) => a - b)
    const runs: number[][] = []
    for (const y of sorted) {
      const run = runs.at(-1)
      if (run !== undefined && run.at(-1)! + 1 === y) run.push(y)
      else runs.push([y])
    }
    const span = (r: readonly number[]): string =>
      r.length === 1 ? `${r[0]}` : r.length === 2 && runs.length === 1 ? `${r[0]} and ${r[1]}` : `${r[0]} through ${r.at(-1)}`
    const parts = runs.map(span)
    return parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
  },
  /** The years Comparisons' income tax leaves out (milestone 4's review, X1; round 2, R2F3): work has stopped in one
   *  run but not yet in the other. Each group names the runs by their in-sentence names, never "them" (the two people);
   *  `years` arrives as `analysisYears` prints it. */
  cmpTaxLeftOut: (groups: readonly { readonly years: string; readonly stopped: string; readonly working: string }[]): string =>
    groups.map((g) => `${g.years}, when work has stopped in ${g.stopped} but not yet in ${g.working}`).join(', and '),
  /** The income tax totals count the years both sides' tax compares, one unbroken window named here (a retired year
   *  beside a retired year, or a working year beside a working year, `comparisonsView`'s `taxYears`); `a` and `b` are the
   *  sides' in-sentence names. */
  cmpTaxMore: (a: string, fig: string, dir: 'more' | 'less' | 'same', from: number, through: number, b: string, steady: boolean): string =>
    dir === 'same'
      ? `${fromThrough(from, through)}, ${a} and ${b} pay about the same income tax, in the ${steady ? 'steady' : 'rough'} market.`
      : `${fromThrough(from, through)}, ${a} pays ~$${fig} ${dir} income tax than ${b}, in the ${steady ? 'steady' : 'rough'} market.`,
  cmpTaxOne: (a: string, fig: string, from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, ${a} pays ~$${fig} in income tax, in the ${steady ? 'steady' : 'rough'} market.`,
  /** No window to total. `leftOut` (as `cmpTaxLeftOut` prints it) names the years that can't be compared; `from`, where
   *  years before them do compare, is the first year from which the two never compare again (round 2, R2F4: "no year
   *  compares" was false there). */
  cmpTaxNoShared: (steady: boolean, leftOut?: string, from?: number): string =>
    leftOut === undefined
      ? `In the ${steady ? 'steady' : 'rough'} market the two share no year in which their income tax compares, so it isn’t totalled side by side.`
      : from === undefined
        ? `In the ${steady ? 'steady' : 'rough'} market the two share no year in which their income tax compares (${leftOut}), so it isn’t totalled side by side.`
        : `In the ${steady ? 'steady' : 'rough'} market, from ${from} on the two never compare on income tax (${leftOut}), so no total is shown.`,
  /** Why the window starts where it does: the years before it that can't be compared, with their reasons. */
  cmpTaxStartsAfter: (from: number, leftOut: string): string => `The total starts in ${from}, after ${leftOut}.`,
  /** A Roth conversion before the window: a total over the window alone would leave its tax out, so none is printed. */
  cmpTaxConversionBefore: (from: number, leftOut: string, steady: boolean): string =>
    `In the ${steady ? 'steady' : 'rough'} market the two compare on income tax only from ${from}, after ${leftOut}, and a Roth conversion falls before then. So no total is shown: it would leave out that conversion’s tax.`,
  /** Working years counted beside each other: what their lines hold (round 2, R2F1): a year's figure is the pay check's
   *  income tax (`workingYear.taxOnOutsideIncome`) plus what savings add (`taxPaid`). Every date answer's run carries W
   *  (council wf_4e81f0de-84e retired the arm for a run without it, `taxPaid` alone on the same pay check, and the words for
   *  pay checks that differed). `stateOnPay` (the run's state reading as Cash Flows' pay-check notes read it,
   *  `comparisonsView`'s `STATE_ON_PAY`): `counted` where the pay check's income tax holds the state's tax on pay (NC) or
   *  there is none; `in-w` for PA, whose tax on pay the household puts in W, so the pay check's line leaves it out
   *  (`taxOverlay.ts`'s `stateTaxOnOutsideIncome`); `maybe-in-w` where the tool doesn't price the state (milestone 4's
   *  review, round 3's P3). `years` arrives as `analysisYears` prints it. */
  cmpTaxWorkingCounted: (years: string, stateOnPay: 'counted' | 'in-w' | 'maybe-in-w'): string =>
    `In ${years}, before work stops in either plan, each line shows the pay check’s income tax plus the income tax savings add. ${
      {
        counted: 'Payroll tax is never in it.',
        'in-w': 'Payroll tax is never in it, and neither is your state’s tax on pay: that belongs in your figure for a working year.',
        'maybe-in-w': 'Payroll tax is never in it, nor any state tax on pay: if your state taxes pay, that belongs in your figure for a working year.',
      }[stateOnPay]
    }`,
  /** Your plan alone: the income tax its savings add in its working years, which its total (the years after work) leaves
   *  out. */
  cmpTaxOneWorkingSavings: (a: string, fig: string, years: string, steady: boolean): string =>
    `In the ${steady ? 'steady' : 'rough'} market ${a} also pays ~$${fig} in income tax on its savings while still working, in ${years}. Cash Flows’ “Income tax” column shows it; this total leaves it out.`,
  cmpAtRetirement: (a: string, fig: string, dir: 'more' | 'less', b: string, steady: boolean): string =>
    `${a} has ~$${fig} ${dir} invested as retirement begins than ${b}, in the ${steady ? 'steady' : 'rough'} market.`,
  /** Both bars the same (insight 174: bars that all read equal look broken, so the line says nothing moved). */
  cmpAtRetirementSame: (fig: string, steady: boolean): string =>
    `Both begin retirement with about ~$${fig} invested, in the ${steady ? 'steady' : 'rough'} market: nothing that differs between them moves money before then.`,
  cmpAtRetirementOne: (a: string, fig: string, steady: boolean): string =>
    `${a} begins retirement with ~$${fig} invested, in the ${steady ? 'steady' : 'rough'} market.`,
  cmpAtRetirementGone: (a: string, year: number, steady: boolean): string =>
    `${a} runs out of money in ${year}, before its first year with no pay, in the ${steady ? 'steady' : 'rough'} market.`,
  /** The all-retired route (milestone 4's review, X4): row one's opening is the balance the household entered, a fact in
   *  every market, so it carries no "~" and names no market. `fig` arrives as `formatEnteredDollar` prints it. */
  cmpTodayOne: (a: string, fig: string): string => `${a} begins with $${fig} invested today.`,
  cmpTodaySame: (fig: string): string => `Both begin with $${fig} invested today: nothing that differs between them changes what you hold now.`,
  cmpTodayMore: (a: string, fig: string, dir: 'more' | 'less', b: string): string => `${a} begins with $${fig} ${dir} invested today than ${b}.`,
  cmpEnteredFigure: (fig: string): string => `$${fig}`,
  cmpEnteredPoint: (name: string, fig: string): string => `${name}: $${fig}`,
  /** A bar whose side has no figure to show (its money ran out first): the bar's own words, never "~$0". */
  cmpBarWordPoint: (name: string, words: string): string => `${name}: ${words}`,
  cmpBarName: (name: string, year: number, ages: string): string => `${name}, ${year} (${ages})`,
  rdIncomeSourcesOf: (title: string): string => `Income sources of ${title}`,
  rdRateOf: (title: string): string => `Withdrawal rate of ${title}`,
  rdSpendingOf: (title: string): string => `Retirement spending of ${title}`,
  rdShare: (share: string, from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, about ${share}% of what the retired years live on comes from Social Security and other income rather than withdrawals, in the ${steady ? 'steady' : 'rough'} market.`,
  rdShareNone: (steady: boolean): string => `There are no retired years to show here in the ${steady ? 'steady' : 'rough'} market.`,
  /** Each side has retired years, but none in common (mirrors `cmpTaxNoShared`). */
  rdShareNoneShared: (steady: boolean): string => `In the ${steady ? 'steady' : 'rough'} market the two share no retired year, so they aren’t totalled side by side.`,
  /** Beside the spending comparison, wherever either side has a paid year before the shared retired window: both sides'
   *  earlier years are left out, said of both alike (round 2, R2F2: naming one side's working-year tax left the other's
   *  unnamed). `paired`: Cash Flows' "Your plan beside the what-if" shows exactly these two runs, so the line points there
   *  (its Income tax column always shows, on both rows). */
  rdBeforeWindow: (from: number, paired: boolean): string =>
    `Each side’s years before ${from} are left out here: spending, premiums and income tax, any Roth conversion included.${paired ? ' Cash Flows, with your plan beside the what-if, shows both sides’ income tax year by year.' : ''}`,
  rdShortNone: (steady: boolean): string => `No year runs out of money in the ${steady ? 'steady' : 'rough'} market.`,
  rdShortRanOut: (year: number, ages: string, steady: boolean): string =>
    `In the ${steady ? 'steady' : 'rough'} market the money runs out in ${year}, at ${ages}: that year is drawn hatched, with no figure, and the chart ends there.`,
  rdRate: (first: string, from: number, high: string, highYear: number, steady: boolean): string =>
    highYear === from
      ? `In ${from}, its highest year, the withdrawal rate is about ${first}%, in the ${steady ? 'steady' : 'rough'} market.`
      : `In ${from} the withdrawal rate is about ${first}%; at its highest it is about ${high}%, in ${highYear}, in the ${steady ? 'steady' : 'rough'} market.`,
  rdSpending: (fig: string, from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, the retired years spend ~$${fig} in all, tax and premiums included, in the ${steady ? 'steady' : 'rough'} market.`,
  rdIncomeComparison: (a: string, aShare: string, b: string, bShare: string, from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, the share of retired income that isn’t a withdrawal is about ${aShare}% on ${a} and about ${bShare}% on ${b}, in the ${steady ? 'steady' : 'rough'} market.`,
  rdSpendingComparison: (a: string, fig: string, dir: 'more' | 'less' | 'same', b: string, from: number, through: number, steady: boolean): string =>
    dir === 'same'
      ? `${fromThrough(from, through)}, ${a} and ${b} spend about the same in all, tax and premiums included, in the ${steady ? 'steady' : 'rough'} market.`
      : `${fromThrough(from, through)}, ${a} spends ~$${fig} ${dir} in all than ${b}, tax and premiums included, in the ${steady ? 'steady' : 'rough'} market.`,
  rdWindowNote: (from: number, through: number): string =>
    from === through ? `Both are counted over the same retired year, ${from}.` : `Both are counted over the same retired years, ${from} through ${through}.`,
  rdSlicePoint: (name: string, pct: string): string => `${name}: about ${pct}%`,
  // --- Gap 9's U8, the two rule charts (the plan's U8, "Step 3 as ruled"; the lead's drafts, grammar only). Every figure
  // arrives printed: a percent as its digits ("120"), a dollar figure as `formatDeltaDollar` prints it. A year list reads
  // the rows' own years; no cause is inferred. ---
  /** The chart menu's item, after the side's Spending item (the side's in-sentence name, as the other items take it). */
  rdGuardrailsOf: (title: string): string => `Guardrails on ${title}`,
  rdFloorCeilingOf: (title: string): string => `Floor and Ceiling on ${title}`,
  /** The check chart's two lines, each its legend item (its dash beside it) and its spoken name; N from the row's own
   *  `cutLine` and `raiseLine`. */
  rdRuleCutLine: (pct: string): string => `Cut line: a cut is due above ${pct}%`,
  rdRuleRaiseLine: (pct: string): string => `Raise line: a raise can come below ${pct}%`,
  /** A line that ends before the last drawn year: the year from the rows' own records, the age from the side's settings
   *  ("these settings": a what-if picked with the usual ones holds no settings of the household's, U10's C-W5). */
  rdRuleLineEnds: (line: 'cut' | 'raise', lastYear: number, age: number): string =>
    `The ${line} line ends after ${lastYear}: with these settings the rule makes no ${line} from age\u00a0${age}.`,
  /** A line open in no drawn year (the age already past when the rule starts). */
  rdRuleLineNone: (line: 'cut' | 'raise', age: number): string => `With these settings the rule makes no ${line} from age\u00a0${age}, so this chart draws no ${line} line.`,
  /** A typed starting rate, in the explainer's middle sentence's place: the share typed, the share the side drew in the
   *  rule's START year (that row's watched rate, the very rate the engine scales the check by: `settleRuleYear`'s
   *  `centreScale = typed ÷ own`) and the level the bars rest at while spending and savings move together (own ÷ typed,
   *  a whole percent, worked out once from the start-year row: never the first tested bar; the council of 2026-12-13,
   *  wf_94381d87-c55). Under 100 (a typed share above the plan's own) a cut needs savings further behind: the clause says
   *  so only there. `drew` null: the start year drew nothing, so the engine keeps the scale at 1 and the typed share sets
   *  only the raise's second test (its level line). */
  rdRuleTypedStart: (typed: string, startYear: number, self: string, drew: string | null, level: string): string =>
    drew === null
      ? `You typed the rule’s starting share, ${typed}%. In ${startYear} ${self} drew nothing from savings, so the share you typed sets only when a raise can come, and 100% means the two match.`
      : `You typed the rule’s starting share, ${typed}%. In ${startYear} ${self} drew ${drew}% of savings, so the bars start at ${level}%${level === '100' ? '' : ', not at 100%'}${Number(level) < 100 ? ', and savings must fall further behind before a bar reaches the cut line' : ''}.`,
  /** Always after the explainer, in the same lead paragraph (the red team's first attack: a bar near 100% while both have
   *  fallen; the council of 2026-12-13, wf_94381d87-c55, in place of "100% is not on plan."). `level` is the resting level
   *  worked out once from the rule's start-year row ('100' for a calculated start, or a start year that drew nothing).
   *  `restartYear`: a typed start whose level is not 100 with a tested year after the first-death restart in that year
   *  (the bars then rest at 100%: `centreScale = m` at the restart). It names the other chart, never "the chart beside
   *  it": on the phone the two stack. */
  rdRuleBarDoesntShow: (level: string, restartYear: number | null): string =>
    `A bar near ${level}%${restartYear === null ? '' : ` before ${restartYear}, or near 100% from ${restartYear + 1},`} doesn’t show whether both fell: when they fall together the bar barely moves. The living spending chart shows your spending.`,
  /** A still-working plan's rule chart (U10's B-H5): it is drawn at the plan's date with spending as entered, never the
   *  rule's own date (the build spec's U8 as built). `pair`: Guardrails' two charts, else Floor and Ceiling's one. Its
   *  second sentence points at the tab without saying a date exists there (with the rule the plan can have none this
   *  soon, `probabilityRuleDateWhere`'s other kinds). */
  rdRuleStillWorking: (year: number, rule: string, pair: boolean): string =>
    pair
      ? `Both charts start in ${year}, your date with spending as entered. The Probability tab reads your date with ${rule}; these charts do not move to it.`
      : `This chart starts in ${year}, your date with spending as entered. The Probability tab reads your date with ${rule}; this chart does not move to it.`,
  /** The first death's year (a row with the reset flag). `checksAfter`: a tested year follows it in this future; where
   *  none does (the rule makes no more checks), the last sentence would promise a reading the chart never draws. */
  rdRuleRestart: (year: number, checksAfter: boolean): string =>
    `In ${year} one of you is on your own and the rule starts over. It makes no check that year.${checksAfter ? ` From ${year + 1}, 100% means your spending and your savings have moved together since ${year}.` : ''}`,
  /** A steady market with a calculated starting rate, nothing fired and every bar printing 100% (the red team's fifth
   *  attack: a fact about every plan, never relief). Scoped to this future and the worked-out share (U10's C-W4: a typed
   *  share can act on a steady market). */
  rdRuleSteadyNeverActs: (self: string): string =>
    `On this steady market this rule never acts when its starting share is worked out for you, so every bar reads 100%. Probability shows whether ${self} lasts.`,
  /** Floor and Ceiling's steady future that moved no year (U10's B-H4): `openRuleYear` reads savings against the steady
   *  path itself, so on a steady market its multiplier is 1 for every plan. Never relief. */
  rdRuleFloorCeilingSteady: (self: string): string =>
    `On a steady market Floor and Ceiling never moves spending, for any plan, so spending stays as entered in every year. Probability shows whether ${self} lasts.`,
  /** The pointer to the side's odds (U10's B-O3), on a chart where no other line already gives it. */
  rdRuleOddsPointer: (self: string): string => `Probability shows whether ${self} lasts.`,
  /** What fired, from the RULE_FIRED bits on present rows: the first sentence names the rule, the next ones say "It". */
  rdRuleFired: (kind: 'cut' | 'raise' | 'skip', first: boolean, years: readonly number[]): string => {
    const who = first ? 'The rule' : 'It'
    const after = eachYearWords(years)
    return kind === 'cut'
      ? `${who} cut spending after ${after}. Each cut shows in the next year’s spending.`
      : kind === 'raise'
        ? `${who} raised spending after ${after}. Each raise shows in the next year’s spending.`
        : `${who} skipped the raise for inflation after ${after}, so the next year’s spending stays the same in dollars, a little less in today’s dollars.`
  },
  /** The raise trigger's share of the starting share, in words, for `rdRuleBlocked` (`pct` is 100 less the trigger, a
   *  whole percent): the usual 80 reads "four fifths", any other its percent. */
  rdRuleTriggerPart: (pct: string): string => (pct === '80' ? 'four fifths' : `${pct}%`),
  /** Years whose recorded spending stood at the essentials (the flag's own fact, no cause), with the dollars those rows
   *  record (the year's living spending taken, which in such a year is its essentials to the cent; U10's overruled kill):
   *  one figure, or the lowest and the highest where the years differ. Printed whole, as Probability prints them. */
  rdRuleAtEssentials: (years: readonly number[], essentials: string, low: string, high: string): string =>
    `${yearsLead(years)} spending stood at ${essentials}: ${low === high ? `$${low} a year` : `$${low} to $${high} a year, depending on the year`}.`,
  /** A raise that was due and moved no spending: the flag's own fact (a raise's held causes are filed, not recorded). */
  rdRuleHeld: (kind: 'cut' | 'raise' | 'skip', years: readonly number[]): string =>
    `${yearsLead(years)} ${kind === 'cut' ? 'a cut' : kind === 'raise' ? 'a raise' : 'a skipped raise'} was due and moved no spending.`,
  /** A cut or a skipped raise that was due and moved no spending, with why: the causes the rule's own settle recorded on
   *  the row (`LedgerRuleYear.heldCut` / `heldSkip`, each alone enough), in the record's order, or its one residual (the
   *  council of 2026-12-13, wf_d239fe29-a5a, its words). Two or more causes: "each of these alone held it back". `drew`:
   *  the year drew from savings and income paid its spending (a covered cause), so its taxes and premiums still came
   *  from savings (R5d: the only watched dollars outside the covered test). Never "only", "saved nothing" or "could not
   *  lower". `essentials` is the plan's essentials words. */
  rdRuleHeldWhy: (
    kind: 'cut' | 'skip',
    years: readonly number[],
    causes: readonly ('cut-size-zero' | 'no-price-rise' | 'watched-covered' | 'landing-covered' | 'last-year' | 'no-living-next-year' | 'essentials')[],
    residual: 'skip-instead' | 'cut-instead' | 'under-a-cent' | undefined,
    drew: boolean,
    essentials: string,
  ): string => {
    const move = kind === 'cut' ? 'a cut' : 'a skipped raise'
    const watched = causes.includes('watched-covered')
    const landing = causes.includes('landing-covered')
    const covered = watched || landing
    const whose = watched && landing ? 'that year’s and the next year’s' : watched ? 'that year’s' : 'the next year’s'
    const clauses: string[] = []
    if (causes.includes('cut-size-zero')) clauses.push('your settings make each cut 0%, which turns cuts off')
    if (causes.includes('no-price-rise')) clauses.push('prices did not rise that year, so there was no raise to skip')
    if (covered) clauses.push(`your income already paid ${whose} spending with Guardrails, so B9’s rule ${kind === 'cut' ? 'held the cut back' : 'kept the raise for inflation'}`)
    if (causes.includes('last-year')) clauses.push(`it came in this future’s last year, so there is no next year for ${move} to show in`)
    if (causes.includes('no-living-next-year')) clauses.push(`the next year has no living spending for ${move} to lower`)
    if (causes.includes('essentials')) clauses.push(`the next year had nothing left above ${essentials} for ${move} to take`)
    if (clauses.length === 0)
      clauses.push(
        residual === 'skip-instead'
          ? 'skipping the raise for inflation was enough on its own for your income to pay the next year’s spending with Guardrails'
          : residual === 'cut-instead'
            ? 'a cut was enough on its own for your income to pay the next year’s spending with Guardrails'
            : 'it would have lowered the next year’s spending by less than a cent',
      )
    const head = `${yearsLead(years)} ${move} was due and moved no spending`
    const why =
      clauses.length === 1
        ? `${head}: ${clauses[0]!}.`
        : `${head}, and each of these alone held it back: ${clauses.slice(0, -1).join('; ')}; and ${clauses.at(-1)!}.`
    return covered && drew ? `${why} Your savings still paid that year’s taxes and health premiums.` : why
  },
  /** A raise the second test stopped (`raiseBlockedByLevel`): R29's definition, the level line's percent and where it
   *  comes from (U10's B-W4: the raise trigger's share of the starting share, `guardrailsDue`'s `(1 − raiseTriggerShare) ×
   *  startingRate`, the anchor read from its own row: the start year's drawn share, the typed share, or the restart year's
   *  drawn share), and the watched rate in words, each year's where three or fewer, else the lowest and the highest with
   *  their years. `part`: the trigger's share in words ("four fifths"). */
  rdRuleBlocked: (
    years: readonly { readonly year: number; readonly pct: string; readonly value: number }[],
    level: string,
    part: string,
    anchor: { readonly kind: 'start' | 'restart'; readonly pct: string; readonly year: number; readonly self: string } | { readonly kind: 'typed'; readonly pct: string },
  ): string => {
    const from =
      anchor.kind === 'typed'
        ? `the ${anchor.pct}% you typed as its starting share`
        : `the ${anchor.pct}% ${anchor.self} drew in ${anchor.year}, ${anchor.kind === 'start' ? 'its first year under the rule' : 'when the rule started over'}`
    const head = `${yearsLead(years.map((y) => y.year))} the bar was under the raise line and no raise came: a raise also waits until the share of your savings you draw in a year is under ${level}%, ${part} of ${from}.`
    if (years.length <= 3) return `${head} It was ${andList(years.map((y) => `${y.pct}% in ${y.year}`))}.`
    const low = years.reduce((m, y) => (y.value < m.value ? y : m))
    const high = years.reduce((m, y) => (y.value > m.value ? y : m))
    return `${head} It was as low as ${low.pct}% (${low.year}) and as high as ${high.pct}% (${high.year}).`
  },
  /** Drawn years before the rule's first tested year, with no flag. */
  rdRuleStarts: (year: number): string => `The rule starts in ${year}, the first year no one is working.`,
  /** A year with no rails, by the row's own cause, with no plan-as-entered dollar, rate or balance (the chair's ruling). */
  rdRuleNoRails: (cause: 'ran-out-as-entered' | 'no-entered-dollars' | 'no-steady-savings' | 'no-reading', years: readonly number[]): string => {
    const from = Math.min(...years)
    switch (cause) {
      case 'ran-out-as-entered':
        return `From ${from} the rule makes no check: in this future the spending you entered would already have used up your savings, so there is nothing left to compare with. It makes no more cuts or raises.`
      case 'no-entered-dollars':
        return `${yearsLead(years)} the rule makes no check: the spending you entered takes nothing from savings then.`
      case 'no-steady-savings':
        return `From ${from} the rule makes no check: on a steady market the spending you entered would have used up your savings by then, so there is nothing to compare with.`
      case 'no-reading':
        return `${yearsLead(years)} the rule makes no check: there are no savings left to compare.`
    }
  },
  /** The key figure, both rules: the rule rows' own two sums over the drawn years. The second sentence names the spending
   *  entered as its own figure over the same years, never as a run that paid it (U10's B-H1: as entered, the plan can run
   *  out inside those years; `rdRuleAsEnteredRanOut` says so). */
  rdRuleTotal: (rule: string, taken: string, from: number, through: number, entered: string): string =>
    `In this future, with ${rule}, living spending adds up to about $${taken} from ${from} to ${through}. The spending you entered adds up to about $${entered} over the same years.`,
  /** The rule's own run reached its last drawn year (U10's B-H1): scoped to the rule, never `rdShortNone`'s unscoped words
   *  (which Retirement Details' other charts share), since the plan as entered can run out in this same future. */
  rdRuleShortNone: (rule: string, steady: boolean): string => `With ${rule}, no year runs out of money in the ${steady ? 'steady' : 'rough'} market.`,
  /** The plan as entered ran out in this future (U10's B-H1): Guardrails' first drawn row whose no-rails cause is
   *  'ran-out-as-entered', Floor and Ceiling's first drawn row carrying `ranOutAsEntered` (each the rule's own record of
   *  the entered pass's run-out; "by", since a restart year can delay Guardrails' first such row by one). */
  rdRuleAsEnteredRanOut: (year: number): string => `With the spending you entered, this future would have used up your savings by ${year}.`,
  /** The first death's step in the spending as entered (U10's B-W1), under the spending chart: the rows' own `alive` and
   *  living spending as entered, printed only where that figure steps down in that year. */
  rdRuleSurvivorStep: (year: number, self: string): string => `In ${year} one of you is on your own, so the spending as entered steps down to ${self}’s figure for one person.`,
  /** Guardrails' counts of the drawn years that carry each fired flag. */
  rdRuleCounts: (cut: number, raise: number, skip: number): string => {
    const n = (k: number) => (k === 0 ? 'no year' : k === 1 ? '1\u00a0year' : `${k}\u00a0years`)
    return `It cut spending in ${n(cut)}, raised it in ${n(raise)} and skipped the raise for inflation in ${n(skip)}.`
  },
  /** The year the money runs out, under the pair (both charts end there, hatched). */
  rdRuleRanOut: (year: number, ages: string, steady: boolean): string =>
    `In the ${steady ? 'steady' : 'rough'} market the money runs out in ${year}, at ${ages}: that year is drawn hatched on both charts, with no figure, and they end there.`,
  /** Where a point sits, as its sentence opens: the axis and its number, and on the ages axis the calendar year too (the
   *  rule's sentences name calendar years). */
  rdRuleAt: (axis: string, n: number, year: number): string => (n === year ? `${axis} ${n}` : `${axis} ${n} (${year})`),
  /** A check bar's sentence (spoken and hovered): its reading and that year's spending taken against entered. */
  rdRuleBarPoint: (at: string, check: string, rule: string, taken: string, entered: string): string =>
    `${at}: the check reads ${check}%. Living spending ~$${taken} with ${rule}, ~$${entered} as entered.`,
  /** A blank slot's own sentence (never the chart library's "No value"). */
  rdRuleBlankPoint: (at: string, sentence: string): string => `${at}: ${sentence}`,
  /** A mark's sentence: the flag's year; a cut or a raise shows in the next year's spending. */
  rdRuleMarkPoint: (at: string, kind: 'cut' | 'raise' | 'skip'): string =>
    kind === 'cut'
      ? `${at}: a cut, shown in the next year’s spending.`
      : kind === 'raise'
        ? `${at}: a raise, shown in the next year’s spending.`
        : `${at}: the raise for inflation skipped, so the next year’s spending stays the same in dollars.`,
  /** A year of the spending area (Guardrails). */
  rdRuleSpendPoint: (at: string, rule: string, taken: string, entered: string): string => `${at}: living spending ~$${taken} with ${rule}, ~$${entered} as entered.`,
  /** A year of Floor and Ceiling's area, with that year's two limits. */
  rdRuleLimitPoint: (at: string, taken: string, entered: string, lower: string, upper: string): string =>
    `${at}: living spending ~$${taken} with Floor and Ceiling, ~$${entered} as entered; lower limit ~$${lower}, upper limit ~$${upper}.`,
  /** Floor and Ceiling's two stepped lines, each its legend item: the percent from the side's settings (never the bare
   *  word for the essentials, R21), of the spending as entered, the dashed series' own name (U10's overruled kill: the
   *  bounds are the shares of the year's living spending as entered, `ruleLedgerYear`). */
  rdRuleLowerLimit: (pct: string): string => `Lower limit: ${pct}% of the spending as entered that year`,
  rdRuleUpperLimit: (pct: string): string => `Upper limit: ${pct}% of the spending as entered that year`,
  /** Years at a limit (the row's own bound flag). */
  rdRuleAtLimit: (which: 'lower' | 'upper', years: readonly number[]): string => `${yearsLead(years)} spending stood at the ${which} limit.`,
  /** Years Floor and Ceiling asked for less than the essentials allow (its held flag), with the dollars those rows record
   *  (the living spending taken, its essentials to the cent in such a year), as `rdRuleAtEssentials` prints them. */
  rdRuleEssentialsKept: (years: readonly number[], essentials: string, low: string, high: string): string =>
    `${yearsLead(years)} ${essentials} kept spending above what the rule asked: ${low === high ? `$${low} a year` : `$${low} to $${high} a year, depending on the year`}.`,
  savThisYearOf: (title: string): string => `Deposits this year: ${title}`,
  savPerYearOf: (title: string): string => `Deposits each year until work stops: ${title}`,
  savShareOf: (title: string): string => `Deposits as a share of pay: ${title}`,
  savLeftOverOf: (title: string): string => `Left over in working years: ${title}`,
  savThisYear: (fig: string, year: number): string => `~$${fig} goes into your accounts in ${year}.`,
  /** `pay` arrives printed as Cash Flows prints it (`tableFigure`: year 0's entered pay exact, `$110,000`). */
  savOwnShare: (own: string, share: string, pay: string): string => `Your own deposits, ~$${own}, are about ${share}% of your pay of ${pay}.`,
  savPerYear: (fig: string, from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, ~$${fig} goes into your accounts in all, in the ${steady ? 'steady' : 'rough'} market.`,
  savShare: (share: string, from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, your own deposits come to about ${share}% of your pay, in the ${steady ? 'steady' : 'rough'} market.`,
  /** The left over and the short years stated apart, never netted (the engine credits only a year with money left,
   *  `workingYearCredit`): the years with some left, then what the plan keeps of it, then what the short years draw. */
  savLeftOver: (fig: string, from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, the working years with money left over have ~$${fig} left over in all, in the ${steady ? 'steady' : 'rough'} market.`,
  savShortDrawn: (fig: string, from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, the working years that run short draw ~$${fig} from your savings in all, in the ${steady ? 'steady' : 'rough'} market.`,
  savEven: (from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, your working years come out about even, in the ${steady ? 'steady' : 'rough'} market.`,
  /** `name` is the side's in-sentence name (milestone 4's review, X3: each chart credits its own side). */
  savLeftOverKept: (name: string, fig: string): string => `Of it, ${name} adds ~$${fig} to your taxable account; the rest isn’t counted as saved.`,
  /** Where nothing is kept; `title` opens the sentence, so the side whose chart this is names itself (build 2's
   *  whole-file review, round 1, A2: the fixed "Your plan" sat under a what-if's chart beside a plan that keeps money). */
  savLeftOverNoneKept: (title: string): string => `${title} counts none of it as saved: it isn’t added to your accounts.`,
  /** Where the rest prints as $0 (O5); `title` opens the sentence. */
  savLeftOverAllKept: (title: string): string => `${title} adds all of it to your taxable account.`,
  /** Nothing deposited in any working year (X5): words, never an all-$0 chart. */
  savNoDepositsYears: (from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, nothing goes into your accounts, in the ${steady ? 'steady' : 'rough'} market.`,
  savNoOwnDeposits: (from: number, through: number, steady: boolean): string =>
    `${fromThrough(from, through)}, you put none of your pay into your accounts, in the ${steady ? 'steady' : 'rough'} market.`,
  savNoWorkingYears: (steady: boolean): string => `There are no working years to show here in the ${steady ? 'steady' : 'rough'} market.`,
} as const
