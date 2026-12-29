/*
 * src/ui/assumptionRegistry.ts — the R7 COMPILE-ENFORCED assumption registry (U12 · C1;
 * council wf_dff75c2f-9e3 supersession #6: "R7 completeness is compile-enforced"). Since Act 6 · RC18 its rows are
 * Settings' (the gear's page, `src/ui/screens/settings/settingsView.ts`), which replaced the old assumption panel.
 *
 * R7 says every assumption behind the answer is visible and editable. The old way to hold
 * that promise was author discipline — a new ScenarioDraft field could silently ship with
 * no row in Settings and nobody would notice until a cold read. This registry
 * makes the omission a BUILD ERROR instead:
 *
 *  - {@link DRAFT_DISPOSITIONS} is a `Record<Exclude<keyof ScenarioDraft, 'forOne'>, AssumptionDisposition>`
 *    (the ScenarioDraft⟷CurrentScenario tie precedent — memoryModel.ts's `_DraftKeysAreV3Keys` /
 *    `_V3KeysAreDraftKeys` / `_draftShapeTied` block, cited by NAME because the old `:133-155`
 *    line cite had drifted onto unrelated prose): a future draft
 *    field WITHOUT a declared disposition fails `tsc`, and an entry for a REMOVED field
 *    fails as an excess property. The registry can never lag the model.
 *  - {@link METHODOLOGY_DISCLOSURES} carries the NON-draft methodology constants — the
 *    four non-parameters (supersession #1: longevity table, survivor-SS §202, death-order
 *    mixture, conversion-tax funding) plus the hardcoded market moments, plus (2026-10-20, R13)
 *    the working-year tax floor's pricing of entered investment income. These are baked
 *    engine behavior, not draft fields, so the compiler cannot tie them to a model key;
 *    the rendered-seat test walks this list instead (the runtime half of the pin).
 *
 * THE SEAT WALK (the R7 completeness pin, tested in `src/ui/screens/settings/__tests__/settingsView.test.ts`): every
 * `setting` disposition names the Settings row(s) where it shows (each row's `seat`, stamped `data-assumption-seat` by
 * `Settings.tsx`). The test composes every Settings tab over households that hold every gated row between them and
 * asserts every named seat is there — delete a row and the pin goes red. A `profile` entry is a fact the household gave:
 * its one home is its Profile drawer, proven by the fact registry's field walk (`src/ui/workbench/factRegistry.ts`), so
 * Settings never grows a second door to it (insight 058). `internal` entries carry a one-line justification instead of
 * a seat: the WHY a user never sees this knob, auditable in one screen.
 */
import type { WorkingYearStateTaxReading } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
// A type only (no runtime edge): build 2's shown-state vocabulary lives in its pure intake leaf.
import type { LeftOverShownState } from '@intake/workingYearLeftOverState'
import { LEFT_OVER_WAITING_COPY, type CopyKey, type LeftOverWaitingWords } from './copy'

/** A Settings row — the `data-assumption-seat` vocabulary the completeness test walks. Adding a seat here without a
 *  row in `settingsView.ts` fails the walk; a row with an unnamed seat is inert (the walk is one-directional by design —
 *  Settings may show MORE than the registry demands, never less). */
export type AssumptionSeat =
  | 'survivor-ratio' // the ONE real R7-editable methodology knob (council F1/F3); its door is the Retirement expenses drawer
  | 'heir-bracket' // the assumed heir tax bracket — leave-more ONLY (it ranks nothing under pay-less-tax, so no hollow door); set on Tax Strategies
  | 'market' // the productionMarket disclosure block (visible-with-provenance; his own averages over B9's in the own-rates drawer its door opens)
  | 'longevity' // SSA cohort tables — disclosure (a baked constant, not a parameter)
  | 'social-security-cut' // the household's own Social Security cut (schema version 31), or that none is entered; its door is the first person's Social Security drawer
  | 'survivor-ss' // §202 RIB-LIM law — disclosure (law-computed, not a parameter)
  | 'outlive-order' // the per-path sampled death-order mixture — disclosure (no conditional knob exists)
  | 'conversion-tax' // the v1 per-policy gross-up funding rule — disclosure + its conservative direction
  | 'working-year-tax' // the working-year tax floor (2026-10-20, R13) — how a working year's investment income is priced, and what is left out
  | 'investment-income-tax' // the 3.8% surtax on investment income (the surtax build's U5, KTD11) — a disclosure with no door, hand-built in `settingsView.ts` because its line carries a slot
  | 'taxable-yield' // how the brokerage accounts' yearly interest and dividends are figured, and that the rates and the mix are held (the yearly yield build's U5, R17) — a disclosure with no door, hand-built after the surtax row because its line carries the yield table's date
  | 'drawdown' // the withdrawal order — tried and applied in the Action Items tray (U15's rule; one home per fact, insight 058)
  | 'roth-conversion' // the Roth plan — tried and applied in the Action Items tray
  | 'subsidy-regime' // the marketplace subsidy rules — tried and applied in the Action Items tray
  | 'inherited-pace' // each inherited IRA's withdrawal pace (U17) — tried and applied in the Action Items tray; a nested fact (`enteredAccounts[].inherited.pace`), so the fact registry's INHERITED_FACTS accounts for it, not a draft disposition
  | 'spending-rule' // what the plan's spending style does to this household (gap 9's U9, part B, R24), present only when the plan holds a style; its door is the Retirement expenses drawer. Pinned by hand in `settingsView.test.ts` (the style's disposition is `profile`, so the completeness walk never sees it)
  | 'spending-rule-guardrails' // how B9 reads Guardrails, with what B9 measured (R24), present whenever the plan holds either style; no door
  | 'spending-rule-floor-ceiling' // how B9 reads Floor and Ceiling, with what B9 measured (R24), present whenever the plan holds either style; no door
  | 'one-time-money' // how an inheritance, gift or home sale counts (gap 5's U5 and U11, R14), present only when the plan holds one — a disclosure with no door: the items are facts whose one home is Profile → Income (`oneTimeInflows`' `profile` disposition), never a second editor here
  | 'working-year-cost' // W, what a year costs while someone still works (date route); its door is the W drawer
  | 'working-year-left-over' // build 2's left-over answer (date route, where the question is asked); the W drawer holds it
  | 'medicare-extras' // the per-person Medicare-extras answer (the details home for the funded typical); its door is the Medicare drawer
  | 'retirement-state' // the household's retirement state (the state-tax unit S3 — a changeable best guess); its door is the state drawer

/** The seats the StaleBanner's standing line opens (`answerNotes.ts`'s `StandingNote.seat`): the W answer (the stale,
 *  typed-below and unanswered lines) and build 2's left-over answer (its moved line). Both open the working-years
 *  drawer, which holds the two questions (RC13b). */
export type AssumptionLandingSeat = Extract<AssumptionSeat, 'working-year-cost' | 'working-year-left-over'>

/** How one draft field reaches the household. A `setting` names the Settings row(s) where it shows; a `profile` field
 *  is a fact the household gave, edited in its Profile drawer (the fact registry proves the drawer); an `internal` field
 *  carries the one-line justification for why no user-facing row exists (the auditable half of the R7 claim — "every
 *  assumption visible OR accounted for"). */
export type AssumptionDisposition =
  | { readonly kind: 'setting'; readonly seats: readonly AssumptionSeat[] }
  | { readonly kind: 'profile'; readonly why: string }
  | { readonly kind: 'internal'; readonly why: string }

/**
 * EVERY ScenarioDraft key, mapped. `Record<keyof ScenarioDraft, …>` is the compile gate:
 * a new draft field (which, by the memoryModel shape tie, is a new persisted v3 field)
 * cannot ship without deciding — and declaring — how the user sees it.
 *
 * ⚠️ GATE-SCOPE — THE GATE IS EXACTLY ONE LEVEL DEEP, AND NOTHING WARNS YOU AT THE BOUNDARY.
 * `keyof` sees only ScenarioDraft's OWN keys. Five of them are CONTAINERS — `people`,
 * `enteredAccounts`, `incomeStreams`, `tickerClassifications`, `health` — and each already
 * has its entry below. So a new sub-field on `HealthDraft`, `PersonDraft`, `EnteredAccount`,
 * `IncomeStream`, or a `tickerClassifications` value is a new user-facing assumption at
 * `draft.health.*` / `draft.people[].*` that compiles GREEN with no disposition, no seat, and
 * an unchanged `requiredSeats()` — the container's single entry already satisfies the Record.
 * NEST A USER FACT AND YOU HAVE SILENTLY OPTED OUT OF R7.
 *
 * This is why `medicareExtrasByPerson` and `retirementState` are TOP-LEVEL by deliberate
 * design rather than tucked under `health`/`people`. Read that as precedent, not accident:
 * when a new fact is a user assumption, hoisting it to a top-level key is what buys it the
 * gate. If it genuinely must nest, the disposition has to be argued in a review — the
 * compiler will not ask.
 *
 * A FULLY RECURSIVE MAPPED TYPE IS NOT AVAILABLE (checked in the types, not assumed): it
 * degenerates on two of the five, and on one of them it would give FALSE assurance — which is
 * worse than the honest gap this warning names.
 *   - `tickerClassifications` is `Readonly<Record<string, TickerClassification>>`; its `keyof`
 *     is `string`, so recursion there enforces nothing at all.
 *   - `IncomeStream` is `{…} & IncomeTaxTreatment`, and `IncomeTaxTreatment` is a discriminated
 *     union whose arms share exactly ONE key: `type`. So `keyof` silently drops every
 *     arm-specific field — including `executedAfter2018`, whose own doc calls it "the
 *     highest-leverage field in the feature — NEVER defaulted (intake asks it)", plus
 *     `modifiedAdoptsPost2018Rules`, `qualified` and `taxableFraction`. A recursive gate would
 *     report full coverage while missing the most consequential user answer in the union.
 * Sibling FLAT records (`Record<keyof HealthDraft, …>`, `Record<keyof PersonDraft, …>`) WOULD
 * work — both are plain object types — and are cheap. They are not shipped here because that
 * is a scope decision to be argued, not a comment to be written.
 */
export const DRAFT_DISPOSITIONS: Record<Exclude<keyof ScenarioDraft, 'forOne'>, AssumptionDisposition> = {
  people: { kind: 'profile', why: 'Names, birth years, work, stop ages, pay and Social Security: Profile → Family and Income.' },
  enteredAccounts: { kind: 'profile', why: 'The accounts, their balances, deposits and mix: Profile → Net Worth and Savings.' },
  incomeStreams: { kind: 'profile', why: 'Pensions and other income: Profile → Income.' },
  oneTimeInflows: { kind: 'profile', why: 'Inheritances, gifts and home sales the household expects once: Profile → Income.' },
  // Gap 4's U14 saves the loans; U7 built their drawer on Net Worth.
  loans: { kind: 'profile', why: 'Mortgages and other fixed-payment loans: Profile → Net Worth.' },
  // The reacting-spending plan's U5 saves both; its U6 builds their section in the Retirement expenses drawer.
  spendingStyle: { kind: 'profile', why: 'How spending reacts to the markets, and each of its settings: Profile → Expenses → Retirement expenses.' },
  holdFigureReal: { kind: 'profile', why: 'How much of the spending figure can’t be cut under a spending style: Profile → Expenses → Retirement expenses.' },
  laterStop: { kind: 'profile', why: 'Who keeps working after the first of them stops, and at what job: Profile → Income.' },
  stopTogether: { kind: 'profile', why: 'That neither of them works longer than the other, an answer on the same card: Profile → Income.' },
  retirementAccountsHeld: { kind: 'profile', why: 'Whether retirement accounts stay shut before 59½: Profile → Goals.' },
  longTermCareByPerson: { kind: 'profile', why: 'What a long-term care need would cost each of them, and for how many years: Profile → Goals.' },
  retiredIncomeLeft: { kind: 'profile', why: 'Where a year no one works sends its left over income: Profile → Income.' },
  careHomeChanges: { kind: 'profile', why: 'What stops at home once everyone still living is in a care home: Profile → Goals.' },
  lifeInsuranceByPerson: { kind: 'profile', why: 'What a life insurance policy on either of them pays the other one, and when it ends: Profile → Goals.' },
  mixPath: { kind: 'profile', why: 'The mix the savings move to, and by which year: Profile → Goals.' },
  purchases: { kind: 'profile', why: 'Cars, trips and other purchases, each in its own calendar year: Profile → Goals.' },
  // The household's own cut to both benefits. B9 pays full benefits without one, which nobody can promise, so Settings always
  // shows the row; its one editor is the Social Security drawer (one shared box in each person's), which the row opens.
  socialSecurityCutPct: { kind: 'setting', seats: ['social-security-cut'] },
  // His own growth and inflation, in the drawer the market row opens.
  ownRates: { kind: 'setting', seats: ['market'] },
  // What his funds and any adviser cost, in the same drawer and row.
  investingCostPct: { kind: 'setting', seats: ['market'] },
  passed: { kind: 'profile', why: 'Which of the two has passed, and what that answers: Profile → Family.' },
  homeKept: { kind: 'profile', why: 'What a home the plan does not sell is worth, which no run reads: Profile → Net Worth.' },
  heirs: { kind: 'profile', why: 'Who gets what is left, and each one’s share, which no run reads: Profile → Family.' },
  pastSpending: { kind: 'internal', why: 'What past months cost, typed on Dashboard → Past Spending, a page and not a setting; no run reads it.' },
  planNotes: { kind: 'profile', why: 'His notes on the plan, which no run reads: Profile → Notes.' },
  deletedAccounts: { kind: 'internal', why: 'Kept at a delete for Balance Sheet’s History, where each has its Delete; no run reads it.' },
  lossCarryover: { kind: 'profile', why: 'The loss from past years still to use on their taxes, and the year it is carried into: Profile → Income.' },
  taxDeductions: { kind: 'profile', why: 'Property tax, giving, the home’s loans and medical costs their tax return may deduct: Profile → Income.' },
  tickerClassifications: {
    kind: 'internal',
    why: 'Rides the accounts: a per-ticker classification is edited where its account is edited (its Profile drawer), never as a free-floating row.',
  },
  health: { kind: 'profile', why: 'The marketplace quote, each person’s cover before Medicare, out-of-pocket medical, working-year investment income and the Medicare look-back income: Profile → Goals, Expenses and Income.' },
  annualSpendingReal: { kind: 'profile', why: 'The spending figure: Profile → Expenses → Retirement expenses.' },
  spendEntryPeriod: { kind: 'profile', why: 'The spending figure’s unit, asked with the figure in its drawer.' },
  // The survivor's share is methodology the household may change (council F1/F3), so it has a Settings row; its one
  // editor is the Retirement expenses drawer, which the row opens.
  survivorSpendingRatio: { kind: 'setting', seats: ['survivor-ratio'] },
  // The assumed heir bracket. A REAL ranking parameter for a leave-more solve (it sets the IRD rate
  // the pre-tax + HSA bequest is scored at, and the recommendation surface already discloses it as
  // `r7-editable`) — so it owes a genuine editor, not a disclosure. The row is gated on
  // `chosenGoal === 'leave-more'`, the only goal whose objective reads it.
  heirBracket: { kind: 'setting', seats: ['heir-bracket'] },
  // W, the pay check's answer. A household fact the run uses in every working year, so Settings shows how the run reads
  // it (its value line) and opens its one editor, the W drawer (RC13b), which answers, corrects or re-confirms it and
  // shows the money picture. Gated on the date route (W is a working-household answer; the spine never reads it).
  workingYearCost: { kind: 'setting', seats: ['working-year-cost'] },
  workingYearCostStarted: { kind: 'profile', why: 'The same card, started and not finished: no run reads it, and the card says what is still to enter.' },
  // Build 2's left-over answer. A household fact the run uses (a "saved" answer credits each working year's left over
  // while W is fresh): Settings shows its methodology line by shown state and opens the W drawer, where the question
  // sits in its own seat under W's, with its own gesture hold (KTD8). Gated like W, on the date route, where asked.
  workingYearLeftOver: { kind: 'setting', seats: ['working-year-left-over'] },
  drawdownPolicy: { kind: 'setting', seats: ['drawdown'] },
  drawdownOrder: { kind: 'setting', seats: ['drawdown'] },
  setWithdrawals: { kind: 'setting', seats: ['drawdown'] },
  filing: {
    kind: 'internal',
    why: 'mfj IS the product — the married-couple posture is the precondition, not a setting.',
  },
  startCalendarYear: {
    kind: 'internal',
    why: 'The plan’s first year: the wall clock at first run, then the year he moves the plan to by entering its balances.',
  },
  taxVintage: {
    kind: 'internal',
    why: 'The LEGACY opaque tax-vintage string (P2-era; rides the draft unchanged, never re-stamped). Superseded by taxVintageDetail — U13 staleness reads THAT; this stays for the add-only vault law only.',
  },
  appDefaultVersion: {
    kind: 'internal',
    why: 'The app methodology-vintage stamp — app-written at save, never user-set.',
  },
  seed: {
    kind: 'internal',
    why: 'Minted once and persisted unchanged — the CRN anchor that keeps the saved headline byte-reproducible; a knob here would be a jitter machine.',
  },
  budget: { kind: 'profile', why: 'The budget lines: Profile → Expenses → Retirement expenses’ worksheet.' },
  rothConversion: { kind: 'setting', seats: ['roth-conversion'] },
  enhancedSubsidies: { kind: 'setting', seats: ['subsidy-regime'] },
  medicareExtrasByPerson: { kind: 'setting', seats: ['medicare-extras'] },
  // S3: the changeable best guess decides whether the plan prices a state income tax at all, so Settings shows it (with
  // the unset note's honesty); its one editor is the state drawer, which the row opens.
  retirementState: { kind: 'setting', seats: ['retirement-state'] },
  healthcareVintage: {
    kind: 'internal',
    why: 'Stamped fresh at Save from the current build’s constants (scenarioFromDraft) — whatever the draft carries mid-session is never the written truth.',
  },
  savedAt: {
    kind: 'internal',
    why: 'The save wall-time anchor (epoch-day), stamped fresh at every save-commit — U13’s “~N years since your save” clock reads the RAW persisted value at unlock; never a user-facing knob.',
  },
  taxVintageDetail: {
    kind: 'internal',
    why: 'The structured tax vintage (taxVintageStamp), stamped fresh at Save — read by U13 staleness against the live constants; the controls surface names the drift, the user never sets it.',
  },
  dateVintage: {
    kind: 'internal',
    why: 'The date-surface vintage (contribution-limit year + ticker-blend snapshot as-of + the pay check’s working-years table, workingYearsVintage + the yield table’s as-of date, yieldTableAsOf), stamped fresh at Save — read by U13 staleness (the yield table’s clock is nameless, like the blend snapshot’s); app-written, never user-set.',
  },
  stateTaxVintage: {
    kind: 'internal',
    why: 'The state-tax vintage (serialized per-state roster profiles), stamped fresh at Save from the current build’s stateTaxConstants — read by staleness.ts’s controls.stateTaxMoved clock; app-written, never user-set (the taxVintageDetail/dateVintage precedent).',
  },
  chosenGoal: {
    kind: 'internal',
    why: 'The recommender’s Tier-2 goal (leave-more / pay-less-tax) — NOT an assumption behind the FIRST answer (the spine): it is the recommendation-time pick made on Tax Strategies, never a silent default (burned/062). The solve is refused while it is unset, so no Settings row asserts a goal the user never chose; its editable home is Tax Strategies’ goal picker.',
  },
  savedRecommendation: {
    kind: 'internal',
    why: 'A MEMORY of a past recommendation, not an assumption behind the current answer: nothing in the projection reads it, so no R7 row could honestly say “this is what we assumed.” It is minted once by the explicit save gesture (U17·S5) and is never user-settable — an editable row would let a household hand-edit what the solver is recorded as having said, the one thing that must stay a faithful record. Its rendering home is the record card on the recommendation surface (which also owns the staleness trichotomy that decides whether it may be re-presented as current); the honest edit is re-solving and re-saving, never a knob.',
  },
  keptWhatIfs: {
    kind: 'internal',
    why: 'The workbench’s kept what-ifs (schema version 6): alternatives the household is trying BESIDE the plan, never an assumption behind the current answer — each runs on a copy of the draft (workbench plan KTD10), so nothing in the plan’s own projection reads them and no R7 row could honestly say “this is what we assumed.” Their door is Probability’s plan list (RC5), where Keep and Apply live, never Settings.',
  },
}

/** One non-draft methodology constant’s disclosure row: where it renders (`seat`), what the
 *  row is called (`nameKey`), and its static disclosure/provenance sentences (`lineKeys`).
 *  The market row ALSO renders live figures read from `productionMarket.value` (never
 *  re-typed) plus the standing market-floor line — composed in `settingsView.ts`, pinned in tests. */
export interface MethodologyDisclosure {
  readonly id: 'market' | 'longevity' | 'social-security-cut' | 'survivor-ss' | 'outlive-order' | 'conversion-tax' | 'working-year-tax'
  readonly seat: AssumptionSeat
  readonly nameKey: CopyKey
  /** The row's lines — for `working-year-tax`, the arm of an all-retired household (its run carries no W). */
  readonly lineKeys: readonly CopyKey[]
  /** The pay check's arm (U9, R17): the lines a household whose run carries W reads INSTEAD of
   *  `lineKeys`. Present only on `working-year-tax`; read only through {@link methodologyLines}. */
  readonly workingCostLineKeys?: readonly CopyKey[]
}

/** Which arm a methodology row renders: `'workingCost'` where THIS run carries the pay check's W, or no run is built on the
 *  date route (the run that will show carries it: `methodologyArmFor`). */
export type MethodologyArm = 'default' | 'workingCost'

/** K7 — where a working year's state tax on pay comes from — by the W answer's state reading. ONE key
 *  per household, exhaustive over the readings, so a reading added later fails to compile here instead
 *  of silently dropping the line (insight 147):
 *  · NC (AGI-derived) — the run taxes working years by the retirement state, which may tax pay more or
 *    less than the state worked in: either way;
 *  · FL (no income tax) — the run charges the least any state can, so a taxing work state only flatters
 *    through a short year: the rosy group (for a "saved" left-over answer the untaxed pay also reaches the
 *    credited left over, a reach R16 holds unmeasured until U11);
 *  · PA (class-based) and an unpriced state — the run charges no state tax on pay at all; it counts only
 *    where the household added it to W, as the W step's help asks (the b9-3 walk's "one sheet, two
 *    answers" ruled out the "taxed by the state you'll live in" words there). */
const WORK_STATE_KEY: Readonly<Record<WorkingYearStateTaxReading, CopyKey>> = {
  'agi-derived': 'assumptionWorkingYearCheckWorkState',
  none: 'assumptionWorkingYearCheckWorkStateNoTax',
  'class-based': 'assumptionWorkingYearCheckStateTaxInW',
  unpriced: 'assumptionWorkingYearCheckStateTaxInW',
}
/** The same where Retirement expenses start at the first of two stops: “Expenses while you work” holds the tax on pay only until
 *  then. The two readings whose tax the run prices, or that have none, keep their line. */
const FIRST_STOP_WORK_STATE_KEY: Partial<Record<WorkingYearStateTaxReading, CopyKey>> = {
  'class-based': 'assumptionWorkingYearCheckStatePayFirst',
  unpriced: 'assumptionWorkingYearCheckStateTaxFirst',
}
// Sets of strings, never of `CopyKey`: a set of that union makes the compiler compare every copy key with every other, and past
// about 3,200 keys that passes its limit (TS2859, on every line after it).
const WORK_STATE_FAMILY: ReadonlySet<string> = new Set<string>([...Object.values(WORK_STATE_KEY), ...Object.values(FIRST_STOP_WORK_STATE_KEY)])

/** Build 2's left-over line (KTD11; it replaced K9) — by R3's shown state, ONE static line per state, exhaustive
 *  over the seven so a state added later fails to compile here (insight 147), and by the act where the state
 *  names it: "waiting on W" says the act in its own verb, the reader acting (U11 walk 5's (bn);
 *  `WORKING_COST_ACT_COPY`, the act's one home) — or, B only, the update act's form with no "until" where updating carries
 *  nothing either (U11 walk 6's R3: `LEFT_OVER_WAITING_COPY`, `workingYearLeftOverWaitingWords`), split by year 0's sign at
 *  the quote since U11 walk 7's R5 (it comes up short, or exactly $0). No dollars, no lean (R14, R16): the dollars ride
 *  the question's own line under its radios. */
const sameForEitherAct = (k: CopyKey): Readonly<Record<LeftOverWaitingWords, CopyKey>> => ({
  update: k,
  updateShort: k,
  updateNone: k,
  updateLaterShort: k,
  confirmOrChange: k,
})
const LEFT_OVER_KEY: Readonly<Record<LeftOverShownState, Readonly<Record<LeftOverWaitingWords, CopyKey>>>> = {
  'not-asked': sameForEitherAct('assumptionWorkingYearCheckLeftOverNotAsked'),
  'waiting-on-w': {
    update: LEFT_OVER_WAITING_COPY.update.method,
    updateShort: LEFT_OVER_WAITING_COPY.updateShort.method,
    updateNone: LEFT_OVER_WAITING_COPY.updateNone.method,
    updateLaterShort: LEFT_OVER_WAITING_COPY.updateLaterShort.method,
    confirmOrChange: LEFT_OVER_WAITING_COPY.confirmOrChange.method,
  },
  absent: sameForEitherAct('assumptionWorkingYearCheckLeftOverAbsent'),
  saved: sameForEitherAct('assumptionWorkingYearCheckLeftOverSaved'),
  'saved-moved': sameForEitherAct('assumptionWorkingYearCheckLeftOverSavedMoved'),
  spent: sameForEitherAct('assumptionWorkingYearCheckLeftOverSpent'),
  'not-sure': sameForEitherAct('assumptionWorkingYearCheckLeftOverNotSure'),
}
const LEFT_OVER_FAMILY: ReadonlySet<string> = new Set<string>(Object.values(LEFT_OVER_KEY).flatMap((byAct) => Object.values(byAct)))

/** Build 2's left-over line for a shown state in the draft's waiting words: the ONE selector over `LEFT_OVER_KEY`, read by
 *  {@link methodologyLines}, by Settings' left-over row and by Profile's Expenses card, so none words one state two ways. */
export function leftOverLineKey(leftOver: LeftOverShownState, waiting: LeftOverWaitingWords): CopyKey {
  return LEFT_OVER_KEY[leftOver][waiting]
}

/** Can a working year draw from a retirement account before 59½? `'held'`: the household told B9 to leave those accounts
 *  alone until then (`retirementAccountsHeld`), so no such draw happens and the line on its missing penalty is not read. */
export type EarlyDraws = 'free' | 'held'
const BIRTH_MONTH_KEYS: ReadonlySet<string> = new Set<string>(['assumptionWorkingYearCheckFullYearClaim', 'assumptionWorkingYearCheckBirthMonth'])
const EARLY_DRAW_KEY: CopyKey = 'assumptionWorkingYearCheckEarlyCharge'

/** A methodology row's lines for an arm — the ONE selector Settings and the disclosure test both
 *  call, so the arm choice cannot drift between them (insight 086). A row without a W arm reads its
 *  `lineKeys` on both arms. Every reading is REQUIRED, so no caller can skip a family's choice: of the K7
 *  family in the list, only the draft's working-year state-tax reading's key reads (the W step's own,
 *  `workingYearStateTaxReading`); of build 2's left-over family, only the draft's shown state's key
 *  (`workingYearLeftOverShownState`, the one read — KTD11) in the draft's waiting words (`workingYearLeftOverWaitingWords`:
 *  the act, or B's no-"until" form; read on every draft, it decides only "waiting on W"'s words); and the early-withdrawal line only where such a draw can happen ({@link EarlyDraws}). Positional, and safe from a swap only because the vocabularies
 *  share no member and are typed apart. */
export function methodologyLines(
  m: MethodologyDisclosure,
  arm: MethodologyArm,
  stateReading: WorkingYearStateTaxReading,
  leftOver: LeftOverShownState,
  waiting: LeftOverWaitingWords,
  earlyDraws: EarlyDraws,
  /** Retirement expenses start at the first of two stops; `no-premiums`: and the years between charge no health premium
   *  (`laterPremiumsMissing`), so the line that calls a counted premium a cautious lean is out and the one that says so is in. */
  spendsFirst: boolean | 'no-premiums' = false,
  /** Is someone's birth month still blank? With every month in, the two lines that ask for one are out. */
  birthMonths: 'blank' | 'in' = 'blank',
  /** The plan holds health premiums taken from pay before tax: the line on them says what B9 does with them. */
  pretaxPremiums = false,
  /** Does a traditional IRA deposit still wait for "do you deduct it?" The line on what B9 assumes shows only while one does. */
  iraDeposits: 'unanswered' | 'settled' = 'unanswered',
): readonly CopyKey[] {
  const workState = (spendsFirst !== false ? FIRST_STOP_WORK_STATE_KEY[stateReading] : undefined) ?? WORK_STATE_KEY[stateReading]
  const keys = arm === 'workingCost' && m.workingCostLineKeys !== undefined ? m.workingCostLineKeys : m.lineKeys
  return keys.filter(
    (k) =>
      (k !== 'assumptionWorkingYearCheckFirstStop' || spendsFirst !== false) &&
      (k !== 'assumptionWorkingYearCheckNoLaterPremiums' || spendsFirst === 'no-premiums') &&
      (k !== 'assumptionWorkingYearCheckSpouseMedicare' || spendsFirst !== 'no-premiums') &&
      (!WORK_STATE_FAMILY.has(k) || k === workState) &&
      (!LEFT_OVER_FAMILY.has(k) || k === leftOverLineKey(leftOver, waiting)) &&
      (!BIRTH_MONTH_KEYS.has(k) || birthMonths === 'blank') &&
      (k !== EARLY_DRAW_KEY || earlyDraws === 'free') &&
      (k !== 'assumptionWorkingYearCheckIraDeduction' || iraDeposits === 'unanswered') &&
      k !== (pretaxPremiums ? 'assumptionWorkingYearCheckPreTaxBenefits' : 'assumptionWorkingYearCheckPreTaxBenefitsEntered'),
  )
}

/**
 * The non-parameter methodology constants (council 2026-07-08, supersession #1): all ship
 * as on-your-behalf DISCLOSURE rows — visible, provenance-named, honestly non-editable.
 * Fabricated knobs for them were explicitly rejected; the market row alone opens an
 * editor, his own averages (`ownRates`, 2026-12-24), inside limits sourced from history.
 *
 * The SIXTH row, `working-year-tax` (R13 — the working-year tax floor, 2026-10-20; council
 * wf_ef6cf7c5-a2b): how a §7-clamped working year's entered investment income is priced (the
 * costliest of three readings — `taxOverlay.ts`'s `prepareWorkingYearFloor`) and what is left out.
 * Its `lineKeys` are static like the five before it — every sentence is scoped by its own words ("While
 * either of you is still working…"), so it stays true for an all-retired household it never touches.
 * Since the pay check (U9) it has a SECOND arm, `workingCostLineKeys`, for a household whose run carries
 * W, and on the date route while no run can be built (W still owed): the old row's line is false there.
 * The arm is `methodologyArmFor`'s (`src/intake/assumptionLines.ts`), read through {@link methodologyLines}.
 * Its own seat, `seat === id`, the way the five pick theirs. The census, the banned-word guard and the
 * engine referent behind its "higher still" sentence live in `workingYearTaxDisclosure.test.ts`.
 */
export const METHODOLOGY_DISCLOSURES: readonly MethodologyDisclosure[] = [
  {
    id: 'market',
    seat: 'market',
    nameKey: 'assumptionMarketName',
    lineKeys: ['assumptionMarketProvenance'],
  },
  {
    id: 'longevity',
    seat: 'longevity',
    nameKey: 'assumptionLongevityName',
    lineKeys: ['assumptionLongevityValue'],
  },
  {
    id: 'social-security-cut',
    seat: 'social-security-cut',
    nameKey: 'assumptionSsCutName',
    lineKeys: ['ssCutNobodyKnows'],
  },
  {
    id: 'survivor-ss',
    seat: 'survivor-ss',
    nameKey: 'assumptionSurvivorSsName',
    lineKeys: ['assumptionSurvivorSsValue'],
  },
  {
    id: 'outlive-order',
    seat: 'outlive-order',
    nameKey: 'assumptionOutliveName',
    lineKeys: ['assumptionOutliveValue'],
  },
  {
    id: 'conversion-tax',
    seat: 'conversion-tax',
    nameKey: 'assumptionConversionTaxName',
    lineKeys: ['assumptionConversionTaxValue'],
  },
  {
    id: 'working-year-tax',
    seat: 'working-year-tax',
    nameKey: 'assumptionWorkingYearTaxName',
    // With nobody working the row says only that it changes nothing: the two paragraphs below it describe a working year.
    lineKeys: ['assumptionWorkingYearTaxValue'],
    // The pay check's arm (U9): the rewritten paragraph, the two unchanged ones, then one key per open
    // gap that can move the check, in the pinned order — looks better than it really is (K1–K5, and K7
    // where the reading makes it rosy), either way (K6–K8), then build 2's left-over family (no lean; it
    // replaced K9), then a little worse (K10–K13, K15). The K7 family holds three keys, one per reading
    // (`WORK_STATE_KEY`), and the left-over family nine, one per shown state and three for "waiting on W", one per act and B's (`LEFT_OVER_KEY`); each
    // household reads one of each. The build that closes a gap deletes its key. (K6 stays, reworded, since
    // changes of pay can be entered: a change he doesn't enter is still a gap.)
    workingCostLineKeys: [
      'assumptionWorkingYearCheckValue',
      'assumptionWorkingYearCheckFirstStop',
      'assumptionWorkingYearTaxReadings',
      'assumptionWorkingYearTaxOmissions',
      'assumptionWorkingYearCheckEarlyCharge',
      'assumptionWorkingYearCheckSelfEmployed',
      'assumptionWorkingYearCheckIraDeduction',
      'assumptionWorkingYearCheckRothCatchUp',
      'assumptionWorkingYearCheckFullYearClaim',
      'assumptionWorkingYearCheckSurvivorYear',
      'assumptionWorkingYearCheckWorkStateNoTax',
      'assumptionWorkingYearCheckStateTaxInW',
      'assumptionWorkingYearCheckNoLaterPremiums',
      'assumptionWorkingYearCheckStatePayFirst',
      'assumptionWorkingYearCheckStateTaxFirst',
      'assumptionWorkingYearCheckSteadyPay',
      'assumptionWorkingYearCheckWorkState',
      'assumptionWorkingYearCheckWageFigures',
      'assumptionWorkingYearCheckLeftOverNotAsked',
      'assumptionWorkingYearCheckLeftOverWaitingUpdate',
      'assumptionWorkingYearCheckLeftOverWaitingUpdateShort',
      'assumptionWorkingYearCheckLeftOverWaitingUpdateNone',
      'assumptionWorkingYearCheckLeftOverWaitingUpdateLaterShort',
      'assumptionWorkingYearCheckLeftOverWaitingConfirm',
      'assumptionWorkingYearCheckLeftOverAbsent',
      'assumptionWorkingYearCheckLeftOverSaved',
      'assumptionWorkingYearCheckLeftOverSavedMoved',
      'assumptionWorkingYearCheckLeftOverSpent',
      'assumptionWorkingYearCheckLeftOverNotSure',
      'assumptionWorkingYearCheckBirthMonth',
      'assumptionWorkingYearCheckPreTaxBenefits',
      'assumptionWorkingYearCheckPreTaxBenefitsEntered',
      'assumptionWorkingYearCheckNoSocialSecurityJob',
      'assumptionWorkingYearCheckEarlierHeldBack',
      'assumptionWorkingYearCheckSpouseMedicare',
    ],
  },
]

/** Every seat the registry PROMISES a rendering home for — the set the completeness test
 *  walks against Settings' rows (`data-assumption-seat`). Pure derivation, exported so
 *  the test cannot drift from the registry it verifies (burned/063 single-source-the-gate). */
export function requiredSeats(): readonly AssumptionSeat[] {
  const seats = new Set<AssumptionSeat>()
  for (const disposition of Object.values(DRAFT_DISPOSITIONS)) {
    if (disposition.kind === 'setting') for (const s of disposition.seats) seats.add(s)
  }
  for (const m of METHODOLOGY_DISCLOSURES) seats.add(m.seat)
  return [...seats]
}
