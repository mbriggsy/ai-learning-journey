/**
 * The plaintext scenario codec (P1·U4) — the restore SEMANTIC-validation half of R19
 * (strategic review P2: GCM integrity proves the bytes are ours; it proves nothing
 * about their shape. A decoded blob is UNTRUSTED until this codec passes it).
 *
 * DIVISION OF LABOR (deliberate, drift-proof): this codec proves SHAPE — JSON
 * well-formedness, the schemaVersion ladder, field types, enum membership
 * (single-sourced vocab arrays from model.ts), finiteness-FIRST (insight 010: a null
 * or NaN in a number slot is named corruption, never silently coerced), and the
 * integer fields whose integer-ness IS the persistence contract (schemaVersion; seed —
 * the bit-identical reproduction field). The engine's R19 `validateParams` proves
 * SEMANTICS (ranges, sums, age ordering) and remains in the path of every decoded
 * scenario before an answer renders — the codec never re-implements a domain rule,
 * so the two gates cannot disagree. It moves no field, and it changes the parsed object in
 * exactly two ways: it relabels a version-3, -4, -5, -6, -7, -8, -9, -10, -11, -12, -13, -14 or -15 plan (the steps below), and it deletes a
 * savedRecommendation that fails its checks — the one tolerated atom, reported on
 * `droppedAtoms` (the bottom of `checkV3Fields`, and the 5 → 6 step). Anything else it returns is the disk's.
 *
 * VERSION LADDER: `schemaVersion` is judged BEFORE any other field (the migration
 * enabler). An integer above {@link CURRENT_SCHEMA_VERSION} surfaces the calm "saved by a
 * newer version" state, judged first, before any arm runs. Then each version has its own arm:
 *   · 1 and 2 decode as-is (legacy ladder members; the hydrate gate refuses them).
 *   · 3 is a LABEL-ONLY step: since the schema-v4 bump (2026-10-31) versions 3 and 4 carry the
 *     identical field set, so the step relabels the parsed plan to its LITERAL successor, 4, in
 *     place, and hands it to the next arm. It names the successor, never the current constant,
 *     so a later bump's own step can never be skipped. It reads version 3 FOREVER: a backup keeps
 *     the version of the save it was cut from, and a copy older than the bump can still make a
 *     real first save. Nothing after the relabel can tell which label the disk held, so nothing
 *     may key provenance on the in-memory `schemaVersion` (key it on the plan's shape).
 *   · 4 is a LABEL-ONLY step too (the schema-v5 bump, build 2's go-live): version 5 adds ONE
 *     OPTIONAL field, the left-over answer, which no version-3 or version-4 build ever writes, so
 *     a relabeled older plan lacks a key its type already calls optional — honest without a
 *     default (`docs/architecture.md` §7.3's added-optional-field case). It refuses first a plan
 *     whose disk label is 3 or 4 and that carries the answer: no build that writes those labels
 *     writes it, so it is a writer bug, named. Then it relabels to its LITERAL successor, 5, and
 *     reads version 4 forever, for the reasons above.
 *   · 5 is a LABEL-ONLY step too (the schema-v6 bump, the workbench plan's KTD16): version 6 adds
 *     three OPTIONAL shapes — a stable id on each entered account and budget line, the kept what-ifs
 *     list, and the saved recommendation's Roth plan — which no build writing 3 to 5 writes, so a
 *     relabeled older plan lacks keys its type already calls optional, and the step MINTS NOTHING (ids
 *     are minted where a draft enters, `draftFromScenario`). It refuses first a plan whose disk label
 *     is 3 to 5 and that carries an id or the list (a writer bug, named), and drops a record carrying
 *     the Roth plan under such a label (the record's own tolerated path). Then it relabels to its
 *     LITERAL successor, 6, and reads version 5 forever.
 *   · 6 → 7 (gap 3's saved shapes: the inherited-IRA kind, its facts and its pace lever), LABEL ONLY: it
 *     refuses first a plan whose disk label is 3 to 6 and that carries any of the three (a writer bug,
 *     named), then relabels to its LITERAL successor, 7, and reads version 6 forever.
 *   · 7 → 8 (gap 4's U2: a budget line's repeat and its own rate), LABEL ONLY: it refuses first a plan
 *     whose disk label is 3 to 7 and that carries either field on a plan line or on a kept what-if's
 *     added or replacing line (a writer bug, named), then relabels to its LITERAL successor, 8, and
 *     reads version 7 forever.
 *   · 8 → 9 (gap 5's U1: the one-time money list), LABEL ONLY: it refuses first a plan whose disk label is
 *     3 to 8 and that carries the list (a writer bug, named), then relabels to its LITERAL successor, 9, and
 *     reads version 8 forever.
 *   · 9 → 10 (gap 5's U7: the home-sale kind on that list), LABEL ONLY: it refuses first a plan whose disk
 *     label is 3 to 9 and that carries a home sale (a writer bug, named), then relabels to its LITERAL
 *     successor, 10, and reads version 9 forever.
 *   · 10 → 11 (the one-time what-if build's U3: the `one-time-inflow` lever kind in a kept what-if), LABEL ONLY: it
 *     refuses first a plan whose disk label is 6 to 10 and that carries one (a writer bug, named; labels 3 to 5 meet
 *     the 5 → 6 step's kept-what-ifs refusal first), then relabels to its LITERAL successor, 11, and reads version 10
 *     forever.
 *   · 11 → 12 (the yearly yield build's U3: a brokerage account's 1099 figures, `yieldForm`, and the date stamp's
 *     `yieldTableAsOf`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 11 and that carries the form (a
 *     writer bug, named), then relabels to its LITERAL successor, 12, and reads version 11 forever.
 *   · 12 → 13 (gap 6's U4: the Roth plan's line arm, `line` with no amount, in the plan's own `rothConversion`, the
 *     saved recommendation's and a kept what-if's Roth lever), LABEL ONLY: it refuses first a plan whose disk label is
 *     3 to 12 and that carries a line plan in any of the three homes (a writer bug, named; a record at labels 3 to 5
 *     is dropped by the 5 → 6 step first, and kept what-ifs there are refused by it), then relabels to its LITERAL
 *     successor, 13, and reads version 12 forever.
 *   · 13 → 14 (gap 4's U14: the loans list, `loans`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 13
 *     and that carries the list (a writer bug, named), then relabels to its LITERAL successor, 14, and reads version 13
 *     forever.
 *   · 14 → 15 (gap 9's U5: the spending style, `spendingStyle`; the hold figure, `holdFigureReal`; and the
 *     `spending-style` lever kind in a kept what-if), LABEL ONLY: it refuses first a plan whose disk label is 3 to 14 and
 *     that carries either field, or 6 to 14 and that carries the lever kind (a writer bug, named; labels 3 to 5 meet the
 *     5 → 6 step's kept-what-ifs refusal first), then relabels to its LITERAL successor, 15, and reads version 14 forever.
 *   · 15 → 16 (the separate-stops build's U4: who keeps working after the first stop, `laterStop`, and the 59½ rule,
 *     `retirementAccountsHeld`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 15 and that carries either (a
 *     writer bug, named), then relabels to its LITERAL successor, 16, and reads version 15 forever.
 *   · 16 → 17 (the account build: an account's own name, `name`, and the lines it holds, `holdings`), LABEL ONLY: it
 *     refuses first a plan whose disk label is 3 to 16 and that carries either on an account (a writer bug, named), then
 *     relabels to its LITERAL successor, 17, and reads version 16 forever.
 *   · 17 → 18 (his sit-down's note 8: a fund or stock line's own cost basis, `basis` on {@link HoldingV17}), LABEL ONLY:
 *     it refuses first a plan whose disk label is 3 to 17 and that carries one (a writer bug, named), then relabels to its
 *     LITERAL successor, 18, and reads version 17 forever.
 *   · 18 → 19 (U21, the single-stock what-if: the `stock-fall` lever in a kept what-if), LABEL ONLY: it refuses first a
 *     plan whose disk label is 3 to 18 and that carries one (a writer bug, named), then relabels to its LITERAL
 *     successor, 19, and reads version 18 forever.
 *   · 19 → 20 (his sit-down's notes 17 and 19: how an account's deposits are shown, `depositPeriod`, and the health
 *     premiums inside a working year's cost, `premiumsReal`), LABEL ONLY: it refuses first a plan whose disk label is 3 to
 *     19 and that carries either (a writer bug, named), then relabels to its LITERAL successor, 20, and reads version 19
 *     forever. A budget line's `amountPeriod` is NOT one of them: it was added inside version 19.
 *   · 20 → 21 (his sit-down's note 26: where B9 takes the marketplace prices from, `health.marketplaceArea`), LABEL ONLY:
 *     it refuses first a plan whose disk label is 3 to 20 and that carries it (a writer bug, named), then relabels to its
 *     LITERAL successor, 21, and reads version 20 forever.
 *   · 21 → 22 (his sit-down's note 30: a working year's cost line by line, `workingYearCost.itemized`), LABEL ONLY: it
 *     refuses first a plan whose disk label is 3 to 21 and that carries it (a writer bug, named), then relabels to its
 *     LITERAL successor, 22, and reads version 21 forever.
 *   · 22 → 23 (his sit-down's note 37: "neither of us works longer" as an answer, `stopTogether`; an income's own name;
 *     how pay, a smaller job's pay, outside interest and an income's amount are shown), LABEL ONLY: it refuses first a plan
 *     whose disk label is 3 to 22 and that carries any of them (a writer bug, named), then relabels to its LITERAL
 *     successor, 23, and reads version 22 forever.
 *   · 23 → 24 (the what-if tray's new levers: an income's stable id, and the `later-stop`, `new-income` and `new-account`
 *     levers in a kept what-if), LABEL ONLY: it refuses first a plan whose disk label is 3 to 23 and that carries any of
 *     them (a writer bug, named), then relabels to its LITERAL successor, 24, and reads version 23 forever.
 *   · 24 → 25 (the build menu's Build 1: each person's long-term care cost, `longTermCareByPerson`), LABEL ONLY: it
 *     refuses first a plan whose disk label is 3 to 24 and that carries it (a writer bug, named), then relabels to its
 *     LITERAL successor, 25, and reads version 24 forever.
 *   · 25 → 26 (the shifting mix build: the mix the savings move to and by which year, `mixPath`), LABEL ONLY: it refuses
 *     first a plan whose disk label is 3 to 25 and that carries it (a writer bug, named), then relabels to its LITERAL
 *     successor, 26, and reads version 25 forever.
 *   · 26 → 27 (the what-if tray's loan levers: the `loan` and `new-loan` levers in a kept what-if), LABEL ONLY: it refuses
 *     first a plan whose disk label is 3 to 26 and that carries either (a writer bug, named), then relabels to its LITERAL
 *     successor, 27, and reads version 26 forever.
 *   · 27 → 28 (a loan that starts later: `startsThen` on a loan), LABEL ONLY: it refuses first a plan whose disk label is 3
 *     to 27 and that carries it, on a loan of the plan's or in a kept what-if's new loan (a writer bug, named), then
 *     relabels to its LITERAL successor, 28, and reads version 27 forever.
 *   · 28 → 29 (the yearly update: the day each account's balance was entered, `balanceAsOf`, the balances it replaced,
 *     `pastBalances`, and the year his typed marketplace prices are for, `health.marketplaceQuoteYear`), LABEL ONLY: it
 *     refuses first a plan whose disk label is 3 to 28 and that carries any of them (a writer bug, named), then relabels to
 *     its LITERAL successor, 29, and reads version 28 forever. It dates nothing: an old plan's balances get their day where
 *     it opens (`draftFromScenario`), never here, and a price with no year is for the plan's own first year.
 *   · 29 → 30 (the spending-by-year build: the purchases, and when Retirement expenses start, inside `laterStop` on the
 *     plan and in a kept what-if's later-stop lever), LABEL ONLY: it refuses first a plan whose disk label is 3 to 29 and
 *     that carries any of them (a writer bug, named), then relabels to its LITERAL successor, 30, and reads version 29
 *     forever.
 *   · 30 → 31 (a Social Security cut in the plan: `socialSecurityCutPct`), LABEL ONLY: it refuses first a plan whose disk
 *     label is 3 to 30 and that carries it (a writer bug, named), then relabels to its LITERAL successor, 31, and reads
 *     version 30 forever.
 *   · 31 → 32 (the net worth history and the notes page: the accounts he deleted, `deletedAccounts`, and his notes,
 *     `planNotes`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 31 and that carries either (a writer bug,
 *     named), then relabels to its LITERAL successor, 32, and reads version 31 forever.
 *   · 32 → 33 (lane G: where a year nobody works sends its left over income, `retiredIncomeLeft`), LABEL ONLY: it refuses
 *     first a plan whose disk label is 3 to 32 and that carries it (a writer bug, named), then relabels to its LITERAL
 *     successor, 33, and reads version 32 forever.
 *   · 33 → 34 (the long-term care card's boxes: `careHomeChanges`), LABEL ONLY: it refuses first a plan whose disk label is
 *     3 to 33 and that carries it (a writer bug, named), then relabels to its LITERAL successor, 34, and reads version 33
 *     forever.
 *   · 34 → 35 (a purchase as a what-if: the `new-purchase` lever in a kept what-if), LABEL ONLY: it refuses first a plan
 *     whose disk label is 3 to 34 and that carries one (a writer bug, named), then relabels to its LITERAL successor, 35,
 *     and reads version 34 forever.
 *   · 35 → 36 (birth months: `birthMonth` on a person), LABEL ONLY: it refuses first a plan whose disk label is 3 to 35
 *     and that carries one (a writer bug, named), then relabels to its LITERAL successor, 36, and reads version 35 forever.
 *   · 36 → 37 (lane tax-b5: a capital loss carried over from past years, `lossCarryover`), LABEL ONLY: it refuses first a
 *     plan whose disk label is 3 to 36 and that carries it (a writer bug, named), then relabels to its LITERAL successor,
 *     37, and reads version 36 forever.
 *   · 37 → 38 (lane-roth: a Roth plan of several stretches, `rothConversion.stretches`, in any of the plan's three
 *     homes), LABEL ONLY: it refuses first a plan whose disk label is 3 to 37 and that carries one (a writer bug, named),
 *     then relabels to its LITERAL successor, 38, and reads version 37 forever.
 *   · 38 → 39 (health cover before 65: each person's cover before Medicare, `health.preMedicareCoverByPerson`, and two
 *     answers about the one who stopped, `health.couldJoinPlanAtWork` and `health.stoppedInvestmentIncome`), LABEL ONLY: it
 *     refuses first a plan whose disk label is 3 to 38 and that carries any of them (a writer bug, named), then relabels to
 *     its LITERAL successor, 39, and reads version 38 forever.
 *   · 39 → 40 (net worth over time: `homeKept`, and `nextHomeReal` on a dated home sale), LABEL ONLY: it refuses
 *     first a plan whose disk label is 3 to 39 and that carries either (a writer bug, named), then relabels to its LITERAL
 *     successor, 40, and reads version 39 forever.
 *   · 40 → 41 (life insurance: `lifeInsuranceByPerson`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 40 and
 *     that carries it (a writer bug, named), then relabels to its LITERAL successor, 41, and reads version 40 forever.
 *   · 41 → 42 (lane tax-b5: what the household may deduct on their tax return, `taxDeductions`), LABEL ONLY: it refuses
 *     first a plan whose disk label is 3 to 41 and that carries it (a writer bug, named), then relabels to its LITERAL
 *     successor, 42, and reads version 41 forever.
 *   · 42 → 43 (the health premiums taken from pay before tax, `pretaxPremiumsByPerson` on a working year's cost, finished or
 *     started), LABEL ONLY: it refuses first a plan whose disk label is 3 to 42 and that carries it (a writer bug, named),
 *     then relabels to its LITERAL successor, 43, and reads version 42 forever.
 *   · 43 → 44 (Estate → Flowchart: the household's heirs, `heirs`), LABEL ONLY: it refuses first a plan whose disk label is 3
 *     to 43 and that carries it (a writer bug, named), then relabels to its LITERAL successor, 44, and reads version 43 forever.
 *   · 44 → 45 (lane savesteps: an account's deposits from a later year on, `depositSteps`), LABEL ONLY: it refuses first a
 *     plan whose disk label is 3 to 44 and that carries any (a writer bug, named), then relabels to its LITERAL successor,
 *     45, and reads version 44 forever.
 *   · 45 → 46 (what past months cost: `pastSpending`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 45 and
 *     that carries it (a writer bug, named), then relabels to its LITERAL successor, 46, and reads version 45 forever.
 *   · 46 → 47 (the set withdrawals: `setWithdrawals`, and a kept what-if's `set-withdrawals` lever), LABEL ONLY: it refuses
 *     first a plan whose disk label is 3 to 46 and that carries either (a writer bug, named), then relabels to its LITERAL
 *     successor, 47, and reads version 46 forever.
 *   · 47 → 48 (his own growth and inflation rates: `ownRates`), LABEL ONLY: it refuses first a plan whose disk label is
 *     3 to 47 and that carries one (a writer bug, named), then relabels to its LITERAL successor, 48, and reads version 47
 *     forever.
 *   · 48 → 49 (one of the two has passed: `passed`, and a kept what-if's `madeForOne`), LABEL ONLY: it refuses first a plan
 *     whose disk label is 3 to 48 and that carries either (a writer bug, named), then relabels to its LITERAL successor, 49,
 *     and reads version 48 forever.
 *   · 49 → 50 (what investing costs a year: `investingCostPct`; and whether a traditional IRA deposit is deducted: an account's
 *     `depositDeducted`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 49 and that carries either (a writer
 *     bug, named), then relabels to its LITERAL successor, 50, and reads version 49 forever.
 *   · 50 → 51 (a yearly cost typed on a home sale: `saleId` and `saleSide` on a purchase), LABEL ONLY: it refuses first a
 *     plan whose disk label is 3 to 50 and that carries either, in the plan or in a kept what-if's purchase (a writer bug,
 *     named), then relabels to its LITERAL successor, 51, and reads version 50 forever.
 *   · 51 → 52 (a person's pay from a later year on, `paySteps`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 51
 *     and that carries one (a writer bug, named), then relabels to its LITERAL successor, 52, and reads version 51 forever.
 *   · 52 → 53 (when a person plans to stop, `plannedStop`), LABEL ONLY: it refuses first a plan whose disk label is 3 to 52
 *     and that carries one (a writer bug, named), then relabels to its LITERAL successor, 53, and reads version 52 forever.
 *   · {@link CURRENT_SCHEMA_VERSION} runs the field checks (`checkV3Fields` — they name the v3
 *     field GENERATION, which versions 4 to 53 carry, plus the fields versions 5 to 53 added).
 * A non-integer version, or one below 1, is corruption, not a branch.
 *
 * TOLERANT READER: unknown extra fields pass through untouched — the additive-within-
 * version pattern (hsa, contributions) depends on an older reader accepting a newer
 * sibling's additive optional fields under the SAME schemaVersion. Which new fields may
 * stay additive and which must bump the version is ruled once, in `docs/architecture.md`
 * §7.3 (from the older reader's side: would it answer differently, refuse the value, or drop
 * it on save?).
 */
import {
  PRE_MEDICARE_COVER_KINDS,
  ACCOUNT_KINDS,
  type AccountKind,
  BUDGET_CATEGORIES,
  BUDGET_TIERS,
  COLA_MODES,
  CONVERSION_LINES,
  DRAWDOWN_ORDER_KEYS,
  DRAWDOWN_POLICIES,
  FILING_STATUSES,
  INCOME_TYPES,
  CARE_HOME_KINDS,
  CARE_YEARS_MAX,
  CARE_YEARS_MIN,
  LIFE_POLICY_AGE_MAX,
  LIFE_POLICY_ENDS,
  LONG_TERM_CARE_ENTRY_KINDS,
  MEDICARE_EXTRAS_KINDS,
  RECOMMENDATION_GOALS,
  ROTH_CONVERSION_CHOICE_KINDS,
  SALE_SIDES,
  SAVED_AT_EPOCH_DAY_MAX,
  SAVED_AT_EPOCH_DAY_MIN,
  SAVED_RECOMMENDATION_GRADES,
  SEXES,
  SPEND_ENTRY_PERIODS,
  STATE_ROSTER,
  TICKER_CLASSIFICATION_CHOICES,
  RETIRED_INCOME_LEFT_KINDS,
  WHAT_IF_LATER_STOP_KINDS,
  SET_WITHDRAWAL_POTS,
  SET_WITHDRAWALS_CHOICE_KINDS,
  WHAT_IF_LEVER_KINDS,
  WHAT_IF_SPENDING_OPS,
  WHAT_IF_STOCK_FALLS,
  WHAT_IF_ONE_TIME_OPS,
  WORK_STATUSES,
  WORKING_YEAR_COST_KINDS,
  type WorkingCostItemizedV22,
  WORKING_YEAR_LEFT_OVER_KINDS,
  WORKING_YEAR_STATE_TAX_READINGS,
  INHERITED_ASKED_FIGURE_KINDS,
  INHERITED_LEFT_TO,
  INHERITED_PACE_KINDS,
  ONE_TIME_INFLOW_KINDS,
  LOAN_OWNERS,
  SPENDING_STARTS,
  SPENDING_STYLE_KINDS,
  SPENDING_STYLE_CHOICE_KINDS,
  CURRENT_SCHEMA_VERSION,
  INVESTING_COST_BOUNDS,
  OWN_RATE_FIELD_BOUNDS,
  PASSED_CARDS,
  YIELD_FORM_MIN_DECEMBER_BALANCE,
  type OneTimeInflowKind,
  type SpendingStyleKind,
  type AnyScenario,
  type Scenario,
  type ScenarioV2,
  type CurrentScenario,
  type WhatIfLeverKind,
  type WhatIfSpendingOp,
  type WhatIfOneTimeOp,
} from './model'
import { asksDepositDeducted, EMPLOYER_DEPOSIT_FIELD } from './depositSteps'
import { ALL_SHARES, shareHundredths } from './heirs'
import { undoPassed, withCard } from './passed'
import { PAST_CATEGORIES_MAX, PAST_DOLLARS_MAX, PAST_MONTHS_MAX, PAST_NAME_MAX, PLAN_NOTES_MAX } from './nameBounds'
import { itemizedWorkingCostReal, pretaxOver, sameYearlyTotal } from './workingCostParts'
import { COLA_PCT_MAX, COLA_PCT_MIN, LATER_STOP_YEARS_MAX, LATER_STOP_YEARS_MIN, colaRateInRange, laterStopYearsInRange } from './incomeBounds'
import {
  EVERY_YEARS_MAX,
  EVERY_YEARS_MIN,
  GROWTH_RATE_MAX,
  GROWTH_RATE_MIN,
  INTEREST_RATE_MAX,
  INTEREST_RATE_MIN,
  RULE_AGE_MAX,
  RULE_AGE_MIN,
  RULE_LOWER_SHARE_MAX,
  RULE_UPPER_SHARE_MAX,
  STARTING_RATE_ABOVE,
  STARTING_RATE_MAX,
  STEP_SIZE_MAX,
  STEP_SIZE_MIN,
  TRIGGER_SHARE_MAX,
  TRIGGER_SHARE_MIN,
  everyYearsInRange,
  PURCHASE_EVERY_YEARS_MIN,
  purchaseEveryYearsInRange,
  growthRateInRange,
  interestRateInRange,
  lowerShareInRange,
  ruleAgeInRange,
  stepSizeInRange,
  triggerShareInRange,
  typedStartingRateInRange,
  upperShareInRange,
} from './spendingBounds'

/**
 * The generous real-$ magnitude ceiling for the amount fields the codec is the SOLE restore gate for
 * (a budget line item + the Roth-conversion plan amount — the insight-046 summed/derived-away class the
 * engine never sees RAW). MIRRORS the engine's computable-domain cap `ENGINE_MAX_DOLLAR`
 * (src/engine/simulate.ts): every real-$ input the engine can compute on is ≤ that cap — its
 * `finiteNonNeg` gate rejects a larger `initialPortfolio`/`annualSpendingReal` and every per-year
 * vector — so a single field above it is corruption the engine would reject downstream ANYWAY, named
 * LOUD here instead of clamped silent. Re-declared (not imported) because src/shared is a leaf that must
 * NOT import engine (the eslint layer ban); a source-bind test asserts the two are EQUAL so the mirror
 * can never silently drift (the incomeBounds COLA_PCT_MAX precedent). Contract: reject corruption loudly,
 * generous enough that no real household is ever rejected ($1e12 in a single budget line / conversion
 * year is unreachable for a real couple).
 */
export const MAX_REAL_DOLLAR = 1e12

export type ScenarioDecode =
  | {
      readonly ok: true
      readonly scenario: AnyScenario
      /**
       * WHAT THE DECODE THREW AWAY TO STAY OPEN — the NON-FATAL DROP, made VISIBLE (U17 F-pass).
       *
       * EMPTY ARRAY when nothing was dropped: an empty list IS the absence (the `incomeStreams`
       * precedent), never `undefined`/optional — an optional field here would let a caller
       * `if (decoded.droppedAtoms)` its way past the check on the exact codepath where a drop had
       * happened, which is how a silent drop gets re-introduced.
       *
       * WHY IT EXISTS AT ALL. The tolerated drop (today: `savedRecommendation`) was charter'd for
       * the READ side — "a household's whole plan must never become unopenable because its
       * recommendation memory went bad". But `scenarioFromDraft` runs
       * `decodeScenario(encodeScenario(candidate))` as its SAVE gate, so on the WRITE side the
       * same tolerance silently DELETED a freshly-minted-but-invalid record and still reported
       * `ready: true` — the household is told "Saved" about a record the vault does not have.
       * Nothing in the read-side charter justifies that. The drop is now REPORTED and each caller
       * rules on it (write side: a minter defect, refuse; read side: ignore, deliberately — see
       * the comments at those sites).
       *
       * FORMAT: one entry per dropped atom, `"<field>: <the codec's own named reason>"`. The atom
       * name leads so a caller can name WHICH memory was lost; the codec's detail rides along so
       * the refusal can say WHY without a second validation pass.
       */
      readonly droppedAtoms: readonly string[]
    }
  | { readonly ok: false; readonly reason: 'corrupt'; readonly detail: string }
  | { readonly ok: false; readonly reason: 'newer-version'; readonly got: number }

const utf8Encoder = new TextEncoder()
const utf8Decoder = new TextDecoder()

/** Plaintext bytes for the vault/export: JSON, `schemaVersion` first by construction
 *  (the interfaces declare it first; JSON.stringify preserves declaration order). */
export function encodeScenario(scenario: AnyScenario): Uint8Array<ArrayBuffer> {
  return utf8Encoder.encode(JSON.stringify(scenario)) as Uint8Array<ArrayBuffer>
}

// --- structural check plumbing (exception-based so the first failure names its path) ---

class Corrupt extends Error {
  constructor(readonly detail: string) {
    super(detail)
  }
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function needFinite(o: Obj, field: string, path: string): void {
  if (!isFiniteNumber(o[field])) throw new Corrupt(`${path}.${field}: expected a finite number`)
}

function needInteger(o: Obj, field: string, path: string): void {
  if (!isFiniteNumber(o[field]) || !Number.isInteger(o[field])) {
    throw new Corrupt(`${path}.${field}: expected an integer`)
  }
}

function needString(o: Obj, field: string, path: string): void {
  if (typeof o[field] !== 'string') throw new Corrupt(`${path}.${field}: expected a string`)
}

function needVocab(o: Obj, field: string, vocab: readonly string[], path: string): void {
  const v = o[field]
  if (typeof v !== 'string' || !vocab.includes(v)) {
    throw new Corrupt(`${path}.${field}: expected one of [${vocab.join(', ')}]`)
  }
}

function needArray(v: unknown, path: string): asserts v is readonly unknown[] {
  if (!Array.isArray(v)) throw new Corrupt(`${path}: expected an array`)
}

function needObject(v: unknown, path: string): asserts v is Obj {
  if (!isObj(v)) throw new Corrupt(`${path}: expected an object`)
}

function needBoolean(o: Obj, field: string, path: string): void {
  if (typeof o[field] !== 'boolean') throw new Corrupt(`${path}.${field}: expected a boolean`)
}

/** An OPTIONAL number field: absent passes (the additive contract); present must be finite (insight
 *  010 — a null/NaN in a present number slot is named corruption, never silently coerced). */
function optFinite(o: Obj, field: string, path: string): void {
  if (o[field] !== undefined) needFinite(o, field, path)
}

/** An OPTIONAL boolean field: absent passes (the additive contract); present must be a real
 *  boolean. Deliberately NOT truthiness — a persisted `"false"`/`0` would coerce to the WRONG
 *  arm on a field where `false` is the answer that withholds an answer
 *  (`health.employerPlanCoversRetiredMember`), so a non-boolean is named corruption. */
function optBoolean(o: Obj, field: string, path: string): void {
  if (o[field] !== undefined) needBoolean(o, field, path)
}

/** A fraction ∈ [0, 1] (finite FIRST). The income-stream entity scalars (survivorPct / taxableFraction
 *  / exclusionFraction) are multiplied away at compile, so the engine's `validateParams` NEVER receives
 *  them to range-check (KTD-4). By the model's own contract (model.ts IncomeStream doc; sanity.ts) the
 *  restore codec is the THIRD [0,1] gate (with the intake form + the sanity rules), and on the restore
 *  path it is the ONLY one that runs — so an out-of-range-but-finite fraction here is a calm-but-wrong
 *  OPTIMISTIC load (survivorPct > 1 ⇒ the survivor "inherits" >100% of a benefit, inflating a POSITIVE
 *  per-year vector the engine's `finiteNonNeg` backstop cannot catch). NOT engine-domain duplication —
 *  the engine has no such check to drift from. Mirrors sanity.ts's income-*-range rules. */
function needUnitFraction(o: Obj, field: string, path: string): void {
  needFinite(o, field, path)
  const n = o[field] as number
  if (n < 0 || n > 1) throw new Corrupt(`${path}.${field}: expected a fraction in [0, 1]`)
}

/** A fixed-pct COLA rate within the GROUNDED band [COLA_PCT_MIN, COLA_PCT_MAX] (finite FIRST — a NaN
 *  passes every relational compare, insights 008/010). Unlike a [0,1] fraction, a COLA is a RATE with
 *  no definitional bound, so the ceiling is a grounded plausibility bound (src/shared/incomeBounds.ts,
 *  council 2026-07-01). This codec is the SOLE restore-path gate for this multiplied-away overlay
 *  (KTD-4 sibling of needUnitFraction): the compile is deterministic + seedless, so the confidence fan
 *  is structurally blind to an over-optimistic in-range COLA — an out-of-range value here is the
 *  calm-but-wrong never-deplete sin (~$689M/yr from a fat-fingered 0.30), decoded as 'corrupt'. */
function needColaRate(o: Obj, field: string, path: string): void {
  needFinite(o, field, path)
  const n = o[field] as number
  // Reuse the ONE shared predicate the two intake gates use (sanity.ts:714, incomeForm.ts:126)
  // so all THREE gates run byte-identical range logic — the band's inclusivity can never silently
  // desync via a hand-copied comparison (insight 020). needFinite ran first (colaRateInRange assumes a
  // finite caller — a NaN passes every relational compare, insights 008/010).
  if (!colaRateInRange(n)) {
    throw new Corrupt(`${path}.${field}: expected a COLA rate in [${COLA_PCT_MIN.value}, ${COLA_PCT_MAX.value}]`)
  }
}

/** A real-$ amount that must not exceed {@link MAX_REAL_DOLLAR} (the computable-domain ceiling). The
 *  restore codec is the SOLE gate for amounts summed/derived away before the engine (insight 046); an
 *  absurd magnitude is corruption the engine's own domain gate would reject downstream — named LOUD
 *  here. Assumes needFinite ran first (a NaN passes every relational compare — insights 008/010). */
function needAtMostMaxDollar(o: Obj, field: string, path: string): void {
  if ((o[field] as number) > MAX_REAL_DOLLAR) {
    throw new Corrupt(`${path}.${field}: exceeds the ${MAX_REAL_DOLLAR} real-$ computable-domain ceiling (corruption)`)
  }
}

/** Every present entry of an array of real $ must be finite (a null entry is the JSON shadow of
 *  NaN/Infinity — corruption). */
function checkFiniteArray(v: unknown, path: string): void {
  needArray(v, path)
  v.forEach((entry, i) => {
    if (!isFiniteNumber(entry)) throw new Corrupt(`${path}[${i}]: expected a finite number`)
  })
}

/** Validates a v1/v2 persisted person = the FROZEN {@link PersonInputsLegacy} shape (carries
 *  `socialSecurityReal`, never the live `pia`/`birthYear`). KEEP `socialSecurityReal` here — a
 *  v1/v2 blob never had `pia`; swapping it would mis-validate every legacy blob (plan §10).
 *  U8 (the first v3 writer) adds a SEPARATE `checkPersonV3` that `needFinite(v,'pia')` +
 *  `needInteger(v,'birthYear')` on each people[] entry — it does NOT mutate this legacy validator. */
function checkPerson(v: unknown, path: string): void {
  needObject(v, path)
  needVocab(v, 'sex', SEXES, path)
  needFinite(v, 'currentAge', path)
  needFinite(v, 'retirementAge', path)
  needFinite(v, 'earnedIncomeReal', path)
  needFinite(v, 'socialSecurityReal', path)
  needFinite(v, 'socialSecurityClaimAge', path)
}

/** A contribution stream is AUXILIARY per-year real $ — every present entry must be a
 *  finite number (a null entry is the JSON shadow of NaN/Infinity — corruption). */
function checkContributionStreams(v: unknown, path: string): void {
  needObject(v, path)
  for (const stream of ['taxable', 'pretax', 'roth', 'hsa', 'employerMatch'] as const) {
    const arr = v[stream]
    if (arr === undefined) continue
    needArray(arr, `${path}.${stream}`)
    arr.forEach((entry, i) => {
      if (!isFiniteNumber(entry)) throw new Corrupt(`${path}.${stream}[${i}]: expected a finite number`)
    })
  }
}

function checkAccounts(v: unknown, peopleCount: number, path: string): void {
  needArray(v, path)
  if (v.length !== peopleCount) {
    throw new Corrupt(`${path}: expected exactly ${peopleCount} entries (index-aligned to people)`)
  }
  v.forEach((entry, i) => {
    const p = `${path}[${i}]`
    needObject(entry, p)
    needInteger(entry, 'birthYear', p)
    needFinite(entry, 'taxable', p)
    needFinite(entry, 'taxableBasis', p)
    needFinite(entry, 'pretax', p)
    needFinite(entry, 'roth', p)
    if (entry.hsa !== undefined && !isFiniteNumber(entry.hsa)) {
      throw new Corrupt(`${p}.hsa: expected a finite number`)
    }
    if (entry.contributions !== undefined) checkContributionStreams(entry.contributions, `${p}.contributions`)
  })
}

/** The v1 spine fields (shared verbatim by v2 — additive versioning). */
function checkV1Fields(o: Obj): void {
  needFinite(o, 'initialPortfolio', 'scenario')
  needFinite(o, 'annualSpendingReal', 'scenario')
  needFinite(o, 'stockWeight', 'scenario')
  needFinite(o, 'survivorSpendingRatio', 'scenario')
  needVocab(o, 'drawdownPolicy', DRAWDOWN_POLICIES, 'scenario')
  // The persisted seed carries the bit-identical reproduction contract — a
  // non-integer here means the writer violated it: corruption, not a value.
  needInteger(o, 'seed', 'scenario')
  needArray(o.people, 'scenario.people')
  if (o.people.length === 0) throw new Corrupt('scenario.people: must not be empty')
  o.people.forEach((p, i) => checkPerson(p, `people[${i}]`))
}

function checkV2Fields(o: Obj): void {
  checkV1Fields(o)
  checkAccounts(o.accounts, (o.people as readonly unknown[]).length, 'accounts')
  needVocab(o, 'filing', FILING_STATUSES, 'scenario')
  needInteger(o, 'startCalendarYear', 'scenario')
  needString(o, 'taxVintage', 'scenario')
  needString(o, 'appDefaultVersion', 'scenario')
}

// --- v3 (the current field set — first written at P2·U8 as version 3; written as version 4, 5, 6, 7 and 8
// since the schema-v4, -v5, -v6, -v7 and -v8 bumps, each label-only, so these checks judge them all) ---
// The account-level intake truth. SEPARATE validators from the v1/v2 arm (the field shapes differ —
// the live `pia`/`birthYear` person, entered accounts, two discriminated unions); the legacy
// `checkPerson` is NEVER reused or mutated (plan §10). Same finiteness-first / vocab discipline.

/** The v3 live person ({@link PersonInputsV3} = {@link PersonInputs} + name + workStatus). Carries
 *  `pia` + `birthYear` (the live SS fields), NEVER the legacy `socialSecurityReal` — a SEPARATE
 *  validator from {@link checkPerson} so the field-set difference can never be mis-applied (plan §10). */
function checkPersonV3(v: unknown, path: string): void {
  needObject(v, path)
  needVocab(v, 'sex', SEXES, path)
  needFinite(v, 'currentAge', path)
  needInteger(v, 'birthYear', path) // the FRA-lookup key — integer year is the contract
  // Their birth month (schema version 36), optional: 1 to 12, and a blank one is written as absence.
  if (v.birthMonth !== undefined) {
    needInteger(v, 'birthMonth', path)
    if ((v.birthMonth as number) < 1 || (v.birthMonth as number) > 12) throw new Corrupt(`${path}.birthMonth: expected a month, 1 to 12`)
  }
  needVocab(v, 'workStatus', WORK_STATUSES, path) // the discriminant — read BEFORE the field it gates
  // `retirementAge` is a BICONDITIONAL of `workStatus` (council 2026-06-30 — Option B, STRICT form).
  // A retired person's ENTERED stop age is required; a still-working person genuinely HAS no
  // retirement age (the swept fuck-off-date is the ANSWER, never an input — field-fidelity §264), so
  // it must be ABSENT. Present-on-working is the Option-A masquerade artifact: a synthetic value that
  // `questions.tsx`'s flip-to-retired would surface as the user's "entered" age. We REJECT it here at
  // the SOLE restore gate (insight 046) — `optFinite` is deliberately NOT used (it would let a retired
  // person decode with no stop age, weakening the retired invariant; and it would ACCEPT the working
  // masquerade). This is a divergence within an UN-shipped v3 (read+write land atomically at this U8),
  // not a relaxation of a field any shipped reader trusts — tolerant-reader buys ADDING optionals.
  if (v.workStatus === 'retired') {
    needFinite(v, 'retirementAge', path)
  } else if (v.retirementAge !== undefined) {
    throw new Corrupt(`${path}.retirementAge: a still-working person carries no retirement age`)
  }
  needFinite(v, 'earnedIncomeReal', path)
  if (v.paySteps !== undefined) {
    if (v.workStatus !== 'working') throw new Corrupt(`${path}.paySteps: only someone still working has pay that changes`)
    checkPaySteps(v.paySteps, `${path}.paySteps`)
  }
  if (v.plannedStop !== undefined) {
    if (v.workStatus !== 'working') throw new Corrupt(`${path}.plannedStop: only someone still working plans a stop`)
    checkPlannedStop(v.plannedStop, `${path}.plannedStop`)
  }
  needFinite(v, 'pia', path) // the live SS field (v3) — never socialSecurityReal
  needFinite(v, 'socialSecurityClaimAge', path)
  needString(v, 'name', path)
  needMonthOrAbsent(v, 'payPeriod', path)
  needMonthOrAbsent(v, 'workInvestPeriod', path)
}

/** When a person plans to stop (schema version 53): an age, or a month and year, never both and never a part of one. Never judged
 *  against the plan's first year: a saved plan is opened in later ones, and a stop already passed is said over the pages
 *  (`sanity.ts`), never a reason not to open. */
function checkPlannedStop(v: unknown, path: string): void {
  needObject(v, path)
  const unknown = Object.keys(v).find((k) => k !== 'age' && k !== 'year' && k !== 'month')
  if (unknown !== undefined) throw new Corrupt(`${path}.${unknown}: a planned stop is an age, or a month and year, and nothing else`)
  const byMonth = v.year !== undefined || v.month !== undefined
  if (v.age !== undefined) {
    if (byMonth) throw new Corrupt(`${path}: expected an age or a month and year, never both`)
    needInteger(v, 'age', path)
    if ((v.age as number) < 1 || (v.age as number) > 120) throw new Corrupt(`${path}.age: expected an age from 1 to 120`)
    return
  }
  if (!byMonth) throw new Corrupt(`${path}: expected an age, or a month and year (leave the stop out instead)`)
  needInteger(v, 'year', path)
  needInteger(v, 'month', path)
  if ((v.month as number) < 1 || (v.month as number) > 12) throw new Corrupt(`${path}.month: expected a month, 1 to 12`)
}

/** A person's pay from a later year on (schema version 52): at least one change, their calendar years rising, each a whole figure
 *  above $0 (a year with no pay is a stop, which B9 finds). Never judged against the plan's first year or a stop, for
 *  {@link checkDepositSteps}'s reason. */
function checkPaySteps(v: unknown, path: string): void {
  if (!Array.isArray(v) || v.length === 0) throw new Corrupt(`${path}: expected at least one change (leave the list out instead)`)
  let before = -Infinity
  v.forEach((step: unknown, i) => {
    const at = `${path}[${i}]`
    needObject(step, at)
    needInteger(step, 'fromYear', at)
    if (!((step.fromYear as number) > before)) throw new Corrupt(`${at}.fromYear: the changes must be in order of year, no two the same`)
    before = step.fromYear as number
    needDollar(step, 'payReal', at)
    if (step.payReal === 0) throw new Corrupt(`${at}.payReal: a change of pay is above $0`)
  })
}

/** How a yearly figure is shown (schema version 23): by the month, or absent for by the year. Display only. */
function needMonthOrAbsent(v: Obj, field: string, path: string): void {
  if (v[field] !== undefined && v[field] !== 'month') {
    throw new Corrupt(`${path}.${field}: expected 'month' (by the year is written as absence)`)
  }
}

/** The ticker-classification discriminated union ({@link TickerClassification}): the calm 3-choice
 *  (`simple`) or the exact %-split (`exact`). The `kind` discriminant is a structural literal pair
 *  (no model-exported array), so it is the one inline vocab here. */
function checkTickerClassification(v: unknown, path: string): void {
  needObject(v, path)
  needVocab(v, 'kind', ['simple', 'exact'], path)
  if (v.kind === 'simple') {
    needVocab(v, 'choice', TICKER_CLASSIFICATION_CHOICES, path)
  } else {
    needFinite(v, 'stockPct', path)
    needFinite(v, 'bondPct', path)
    needFinite(v, 'cashPct', path)
    // The exact blend is collapsed downstream by stockWeightForBlend (tickerBlend.ts:1608), which
    // THROWS on any negative component or a zero sum — an UNCAUGHT throw in the hydrate/render builder,
    // never a calm typed failure. The codec is the SOLE restore-path gate, so mirror that exact
    // invariant here (insight 027: derive the guard from the hazard-creator's own domain) → a damaged
    // blend decodes as calm 'corrupt', never a downstream crash. Shares need not sum to 1 (the collapse
    // renormalizes by the actual sum); only ≥ 0 and a positive sum are load-bearing.
    const stockPct = v.stockPct as number
    const bondPct = v.bondPct as number
    const cashPct = v.cashPct as number
    if (stockPct < 0 || bondPct < 0 || cashPct < 0) {
      throw new Corrupt(`${path}: blend components must be ≥ 0`)
    }
    if (stockPct + bondPct + cashPct <= 0) {
      throw new Corrupt(`${path}: blend must not sum to zero`)
    }
    // A finite sum too: parts near 1e308 sum to Infinity, and dividing by it reads every part as 0, so the account would
    // grow and yield as if it held nothing (the yield's estimate rosy; U3's review, 2026-12-02).
    if (!Number.isFinite(stockPct + bondPct + cashPct)) {
      throw new Corrupt(`${path}: blend must sum to a finite figure`)
    }
  }
}

/** A stable id (schema version 6): a non-empty string. Returns it. */
function needId(o: Obj, field: string, path: string): string {
  needString(o, field, path)
  const id = o[field] as string
  if (id.length === 0) throw new Corrupt(`${path}.${field}: expected a non-empty id`)
  return id
}

/** Ids are unique within their kind (schema version 6): two accounts, or two budget lines, sharing an
 *  id would let one kept what-if's lever name two entries at once. An absent id is skipped — a
 *  version-5 plan relabeled to 6 carries none until `draftFromScenario` mints them at open. */
function needUniqueIds(entries: readonly unknown[], path: string): void {
  const seen = new Set<string>()
  entries.forEach((e, i) => {
    const id = (e as Obj).id
    if (id === undefined) return
    if (seen.has(id as string)) {
      throw new Corrupt(`${path}[${i}].id: "${String(id)}" is already another entry's id (ids are unique within their kind)`)
    }
    seen.add(id as string)
  })
}

/** One {@link EnteredAccount} — the entered truth (R35/R36). `ownerIndex` must index into people
 *  (a dangling owner is a fold-time crash); `manualBlend`, when present, is the ticker union.
 *  `id` (schema version 6, optional): a non-empty string, unique among the accounts (checked by the
 *  caller). §7.3, from a version-5 copy's side: (a) no — no params builder reads an id, so the answer
 *  never moves; (b) no — a version-5 codec passes an unknown key nested in an account; (c) YES — a
 *  version-5 copy's account editor rebuilds the account from its form without the id, and its Add mints
 *  none, so one save there strips the target a kept what-if's deposits lever names. That is the bump's
 *  own case: version 6, which such a copy refuses calmly. */
function checkEnteredAccount(v: unknown, peopleCount: number, path: string): void {
  needObject(v, path)
  if (v.id !== undefined) needId(v, 'id', path)
  needInteger(v, 'ownerIndex', path)
  const owner = v.ownerIndex as number
  if (owner < 0 || owner >= peopleCount) {
    throw new Corrupt(`${path}.ownerIndex: expected an index into people [0, ${peopleCount})`)
  }
  needVocab(v, 'kind', ACCOUNT_KINDS, path)
  // The inherited-IRA kind and its facts (schema version 7, U13): present exactly together, both directions (as a
  // custom withdrawal order is checked against its order). The kind takes no basis and no deposits (KTD20): a stored
  // one would be a writer bug the account form refuses (`buildAccount`).
  if (v.kind === 'inherited-ira') {
    refuseFields(v, ['basis', 'annualContribution', 'employerMatchAnnual', 'hsaEmployerAnnual', 'depositPeriod', 'depositSteps'], path, 'an inherited IRA takes no basis and no deposits')
    checkInheritedIraV7(v.inherited, peopleCount, `${path}.inherited`)
  } else {
    refuseFields(v, ['inherited'], path, "only an 'inherited-ira' account carries inherited facts")
  }
  // A brokerage account's 1099 figures (schema version 12, the yearly yield build's KTD5): on that kind alone, both
  // directions (only a taxable account's yield is charged), and only whole.
  if (v.kind === 'brokerage') {
    if (v.yieldForm !== undefined) checkYieldFormV12(v.yieldForm, `${path}.yieldForm`)
  } else {
    refuseFields(v, ['yieldForm'], path, "only a 'brokerage' account carries 1099 figures")
  }
  // What the household calls it (schema version 17): never blank, or a screen would name an account with nothing. Its
  // length is the drawer's to cap, never this reader's.
  if (v.name !== undefined) {
    needString(v, 'name', path)
    if ((v.name as string).trim() === '') throw new Corrupt(`${path}.name: a name is never blank (leave it out instead)`)
  }
  if (v.ticker !== undefined) needString(v, 'ticker', path)
  if (v.manualBlend !== undefined) checkTickerClassification(v.manualBlend, `${path}.manualBlend`)
  if (v.holdings !== undefined) {
    refuseFields(v, ['ticker', 'manualBlend'], path, 'an account that lists its holdings takes its mix from them alone')
    checkHoldingsV17(v.holdings, `${path}.holdings`)
  }
  // P3·U11 (the filed insight-046 follow-up): every account dollar gets the full RANGE gate,
  // not finiteness alone — a negative or absurd-magnitude balance/contribution is corruption
  // (the engine sees only the SUMMED initialPortfolio, so a negative entry hiding inside a
  // positive sum escapes its non-negativity backstop — the multiplied-away class).
  needFinite(v, 'valueToday', path)
  needNonNegativeDollar(v, 'valueToday', path)
  // The day the balance was entered, and the balances it replaced (schema version 29), each optional. An empty list is
  // refused, as an empty `holdings` is: none replaced is written as absence.
  if (v.balanceAsOf !== undefined) needEpochDay(v, 'balanceAsOf', path)
  if (v.pastBalances !== undefined) checkDatedBalances(v.pastBalances, `${path}.pastBalances`)
  for (const field of ['basis', 'annualContribution', 'employerMatchAnnual', 'hsaEmployerAnnual'] as const) {
    if (v[field] !== undefined) {
      needFinite(v, field, path)
      needNonNegativeDollar(v, field, path)
    }
  }
  // How the deposits are shown (schema version 20): by the month, or absent for by the year. Display only.
  if (v.depositPeriod !== undefined && v.depositPeriod !== 'month') {
    throw new Corrupt(`${path}.depositPeriod: expected 'month' (by the year is written as absence)`)
  }
  if (v.depositSteps !== undefined) checkDepositSteps(v.depositSteps, v.kind as AccountKind, `${path}.depositSteps`)
  // Whether the deposit is deducted (schema version 50): a traditional IRA's alone. Never tied to a deposit beside it: a plan
  // moved to a new year can drop the deposit's figures and keep the answer.
  if (v.depositDeducted !== undefined) {
    if (!asksDepositDeducted(v.kind as AccountKind)) throw new Corrupt(`${path}.depositDeducted: only a traditional IRA's deposit is deducted or not (writer bug)`)
    needBoolean(v, 'depositDeducted', path)
  }
}

/** An account's deposits from a later year on (schema version 45): at least one change, their calendar years rising, every
 *  figure whole and in range, and an employer figure only on a kind that carries one. Never whether a year is still ahead of the
 *  plan's first year: a plan's move takes the passed ones off, and a clock set back must never make a plan that can't be saved. */
function checkDepositSteps(v: unknown, kind: AccountKind, path: string): void {
  if (!Array.isArray(v) || v.length === 0) throw new Corrupt(`${path}: expected at least one change (leave the list out instead)`)
  let before = -Infinity
  v.forEach((step: unknown, i) => {
    const at = `${path}[${i}]`
    needObject(step, at)
    needInteger(step, 'fromYear', at)
    if (!((step.fromYear as number) > before)) throw new Corrupt(`${at}.fromYear: the changes must be in order of year, no two the same`)
    before = step.fromYear as number
    needDollar(step, 'annualContribution', at)
    const employer = EMPLOYER_DEPOSIT_FIELD[kind]
    refuseFields(step, (['employerMatchAnnual', 'hsaEmployerAnnual'] as const).filter((f) => f !== employer), at, 'this kind of account carries no such employer figure')
    if (employer !== null && step[employer] !== undefined) needDollar(step, employer, at)
  })
}

/** Balances with their days ({@link PastBalance}): at least one. Their order is not checked: a clock set back must never
 *  make a plan that can't be saved, and the reader sorts them. */
function checkDatedBalances(v: unknown, path: string): void {
  if (!Array.isArray(v) || v.length === 0) throw new Corrupt(`${path}: expected at least one balance (leave the list out instead)`)
  v.forEach((entry: unknown, i) => {
    const at = `${path}[${i}]`
    needObject(entry, at)
    needEpochDay(entry, 'asOf', at)
    needDollar(entry, 'valueToday', at)
  })
}

/** An account he deleted (schema version 32, {@link DeletedAccount}). */
function checkDeletedAccount(v: unknown, path: string): void {
  needObject(v, path)
  needString(v, 'name', path)
  if ((v.name as string).trim() === '') throw new Corrupt(`${path}.name: a name is never blank`)
  needVocab(v, 'kind', ACCOUNT_KINDS, path)
  needEpochDay(v, 'deletedOn', path)
  checkDatedBalances(v.balances, `${path}.balances`)
}

/** What past months cost (schema version 46, {@link PastSpending}). Every number is checked, and each list has a limit. A
 *  category's line is NOT checked against the budget: deleting a line leaves its id behind. */
function checkPastSpending(v: unknown, p: string): void {
  needObject(v, p)
  const onlyTrue = (o: Obj, field: string, path: string): void => {
    if (o[field] !== undefined && o[field] !== true) throw new Corrupt(`${path}.${field}: expected true, or no key`)
  }
  const { categories, months } = v
  needArray(categories, `${p}.categories`)
  needArray(months, `${p}.months`)
  if (categories.length > PAST_CATEGORIES_MAX) throw new Corrupt(`${p}.categories: ${categories.length}, over the ${PAST_CATEGORIES_MAX} limit`)
  if (months.length > PAST_MONTHS_MAX) throw new Corrupt(`${p}.months: ${months.length}, over the ${PAST_MONTHS_MAX} limit`)
  const numbers = new Set<unknown>()
  let medical = false
  categories.forEach((c, i) => {
    const at = `${p}.categories[${i}]`
    needObject(c, at)
    needInteger(c, 'n', at)
    if ((c.n as number) < 1) throw new Corrupt(`${at}.n: expected 1 or more`)
    if (numbers.has(c.n)) throw new Corrupt(`${at}.n: ${String(c.n)} is another category's`)
    numbers.add(c.n)
    needString(c, 'name', at)
    const name = c.name as string
    if (name.trim() === '') throw new Corrupt(`${at}.name: a name is never blank`)
    if (name.length > PAST_NAME_MAX) throw new Corrupt(`${at}.name: ${name.length} characters, over the ${PAST_NAME_MAX} limit`)
    onlyTrue(c, 'medical', at)
    onlyTrue(c, 'hidden', at)
    if (c.lineId !== undefined) {
      needId(c, 'lineId', at)
      if (c.medical === true) throw new Corrupt(`${at}: a category is a line's or the medical costs', never both`)
    }
    if (c.medical === true) {
      if (medical) throw new Corrupt(`${at}.medical: another category holds the medical costs`)
      medical = true
    }
  })
  const seen = new Set<unknown>()
  months.forEach((m, i) => {
    const at = `${p}.months[${i}]`
    needObject(m, at)
    needString(m, 'month', at)
    if (!/^(19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(m.month as string)) throw new Corrupt(`${at}.month: expected a month such as 2026-11`)
    if (seen.has(m.month)) throw new Corrupt(`${at}.month: ${String(m.month)} is here twice`)
    seen.add(m.month)
    onlyTrue(m, 'finished', at)
    needArray(m.spent, `${at}.spent`)
    const once = new Set<unknown>()
    m.spent.forEach((pair, j) => {
      const here = `${at}.spent[${j}]`
      if (!Array.isArray(pair) || pair.length !== 2) throw new Corrupt(`${here}: expected a category's number, then its dollars`)
      const [n, dollars] = pair as readonly unknown[]
      if (!numbers.has(n)) throw new Corrupt(`${here}: no category has the number ${String(n)}`)
      if (once.has(n)) throw new Corrupt(`${here}: the category ${String(n)} is in this month twice`)
      once.add(n)
      if (!isFiniteNumber(dollars) || !Number.isInteger(dollars) || dollars < 0 || dollars > PAST_DOLLARS_MAX) {
        throw new Corrupt(`${here}: expected whole dollars from 0 to ${PAST_DOLLARS_MAX}`)
      }
    })
  })
}

/** The lines an account holds (schema version 17, {@link HoldingV17}): at least one, each a ticker or cash with its dollars
 *  in range, and some dollars in all, since the mix divides by their sum. Lines that miss the balance are never
 *  corruption: the mix is weighted by the lines' own sum, and the drawer writes that sum as the balance on its next Save. */
function checkHoldingsV17(v: unknown, path: string): void {
  if (!Array.isArray(v) || v.length === 0) throw new Corrupt(`${path}: expected at least one line (leave the list out instead)`)
  let total = 0
  v.forEach((line: unknown, i) => {
    const at = `${path}[${i}]`
    needObject(line, at)
    needVocab(line, 'kind', ['fund', 'cash'], at)
    if (line.kind === 'fund') {
      needString(line, 'ticker', at)
      if ((line.ticker as string).trim() === '') throw new Corrupt(`${at}.ticker: a fund or stock line names its ticker`)
      if (line.basis !== undefined) needDollar(line, 'basis', at)
    } else {
      refuseFields(line, ['ticker', 'basis'], at, 'a cash line has no ticker, and its cost basis is its dollars')
    }
    needDollar(line, 'valueToday', at)
    total += line.valueToday as number
  })
  if (!(total > 0)) throw new Corrupt(`${path}: the lines must hold some dollars (the mix divides by their sum)`)
}

/** A local day as an epoch day (schema version 29), in `savedAt`'s own range (insight 046: an epoch-millisecond value is an
 *  integer too, and would read as a far-future year). */
function needEpochDay(o: Obj, field: string, path: string): void {
  needInteger(o, field, path)
  const day = o[field] as number
  if (day < SAVED_AT_EPOCH_DAY_MIN || day > SAVED_AT_EPOCH_DAY_MAX) {
    throw new Corrupt(`${path}.${field}: ${day} outside the epoch-day range [${SAVED_AT_EPOCH_DAY_MIN}, ${SAVED_AT_EPOCH_DAY_MAX}]`)
  }
}

/** A finite real-$ amount ≥ 0 within the computable-domain ceiling (insight 046), in one call. */
function needDollar(o: Obj, field: string, path: string): void {
  needFinite(o, field, path)
  needNonNegativeDollar(o, field, path)
}

/** The seven dollar figures of a brokerage account's 1099 form ({@link YieldFormV12}), in its declared order. */
const YIELD_FORM_DOLLARS = [
  'ordinaryDividends',
  'qualifiedDividends',
  'capitalGainDistributions',
  'interest',
  'treasuryInterest',
  'taxFreeInterest',
  'decemberBalance',
] as const

/**
 * A brokerage account's 1099 figures (schema version 12, the yearly yield build's KTD5 and AE7): their SHAPES. The tax
 * year is an integer (its shape only, as one-time money's year: a plan keeps its build year as it ages, so a ceiling
 * there would refuse every newer form, and a clock-read ceiling would call a saved plan damaged). Every one of the seven
 * dollars is present, finite, at least $0 and inside the computable domain (a blank box is never saved as $0, so a
 * missing one is a partial form: corruption). Box 1b (qualified dividends) is part of box 1a, so it is never above it;
 * the December 31 balance is every rate's denominator, so it is above $0. A $0 box is a real answer and passes.
 */
function checkYieldFormV12(v: unknown, path: string): void {
  needObject(v, path)
  needInteger(v, 'taxYear', path)
  for (const field of YIELD_FORM_DOLLARS) needDollar(v, field, path)
  if ((v.qualifiedDividends as number) > (v.ordinaryDividends as number)) {
    throw new Corrupt(`${path}.qualifiedDividends: box 1b is part of box 1a, so it cannot be above it`)
  }
  // At least $1, not merely above $0: every rate divides by it, and a balance of a cent's fraction (1e-300) makes an
  // Infinity rate the engine then refuses on every run, so the plan would open and never figure (U3's review, 2026-12-02).
  if (!((v.decemberBalance as number) >= YIELD_FORM_MIN_DECEMBER_BALANCE)) {
    throw new Corrupt(`${path}.decemberBalance: every rate is a figure over this balance, so it must be at least $${YIELD_FORM_MIN_DECEMBER_BALANCE}`)
  }
}

/**
 * An inherited IRA's saved facts ({@link InheritedIraV7}, schema version 7, U13): their SHAPES. Every year is an integer
 * and every dollar finite, ≥ 0 and inside the computable domain (insight 046: a computed figure's December balance is
 * divided away before the engine sees it, so the codec is its only range gate on restore). The owner was born no later
 * than the death. The optional answers are real booleans, and the ten-years-younger answer is stored only as `true`
 * (a "no" is refused at intake, never saved). Each asked-figure kind carries exactly its own fields. The earlier
 * withdrawals run in strictly ascending calendar years, all before the asked year. Who gets the account if the heir dies
 * first is required for a couple and absent for one person (the engine's own gate). The pace is in its vocabulary, with
 * a chosen last year exactly on `even-to-year`.
 *
 * What the codec does NOT judge: whether each optional answer is present exactly where the rule asks it, a death
 * before 2020, or the cross-check. Those read the law's required beginning date and the heir's age (the engine's
 * producer, `src/engine/inheritedRmd.ts`), which this leaf layer cannot import; intake's inherited-IRA rules re-check
 * the stored facts on every read (`src/intake/inheritedIra.ts`), and a plan that fails them is refused by name there,
 * never called damaged here.
 */
function checkInheritedIraV7(v: unknown, peopleCount: number, path: string): void {
  needObject(v, path)
  needInteger(v, 'ownerBirthYear', path)
  needInteger(v, 'ownerDeathYear', path)
  if ((v.ownerDeathYear as number) < (v.ownerBirthYear as number)) {
    throw new Corrupt(`${path}.ownerDeathYear: the owner cannot die before being born`)
  }
  optBoolean(v, 'ownerBornFirstHalf', path)
  optBoolean(v, 'ownerDiedBeforeApril1', path)
  if (v.heirMoreThanTenYearsYounger !== undefined && v.heirMoreThanTenYearsYounger !== true) {
    throw new Corrupt(`${path}.heirMoreThanTenYearsYounger: stored only as true (a "no" is refused at intake, never saved)`)
  }
  needInteger(v, 'askedYear', path)
  const askedYear = v.askedYear as number
  needObject(v.askedFigure, `${path}.askedFigure`)
  const figure = v.askedFigure
  const fp = `${path}.askedFigure`
  needVocab(figure, 'kind', INHERITED_ASKED_FIGURE_KINDS, fp)
  const FIGURE_FIELDS = { 'not-asked': [], custodian: ['figure', 'decemberBalance'], computed: ['decemberBalance'], 'death-year': ['untaken'] } as const
  const own: readonly string[] = FIGURE_FIELDS[figure.kind as keyof typeof FIGURE_FIELDS]
  for (const f of own) needDollar(figure, f, fp)
  refuseFields(figure, ['figure', 'decemberBalance', 'untaken'].filter((f) => !own.includes(f)), fp, `not part of a '${String(figure.kind)}' figure`)
  needDollar(v, 'takenInAskedYear', path)
  if (v.deathYearUntaken !== undefined) needDollar(v, 'deathYearUntaken', path)
  needArray(v.earlierWithdrawals, `${path}.earlierWithdrawals`)
  let before = -Infinity
  v.earlierWithdrawals.forEach((e, i) => {
    const ep = `${path}.earlierWithdrawals[${i}]`
    needObject(e, ep)
    needInteger(e, 'calendarYear', ep)
    const year = e.calendarYear as number
    if (year <= before) throw new Corrupt(`${ep}.calendarYear: the earlier withdrawals run in strictly ascending years`)
    if (year >= askedYear) throw new Corrupt(`${ep}.calendarYear: an earlier withdrawal is for a year before the asked year ${askedYear}`)
    before = year
    needDollar(e, 'amount', ep)
  })
  if (peopleCount > 1) needVocab(v, 'leftTo', INHERITED_LEFT_TO, path)
  else refuseFields(v, ['leftTo'], path, 'who gets it if the heir dies first is asked of a couple only')
  checkInheritedPaceV7(v.pace, `${path}.pace`)
}

/** The fields only a home sale carries ({@link OneTimeHomeSale}): refused on an inheritance or gift. */
const HOME_SALE_FIELDS = ['soldForReal', 'paidDollars', 'mainHome', 'closed', 'nextHomeReal'] as const

/** One piece of one-time money in ({@link OneTimeInflow}, schema versions 9 and 10; gap 5's plan, KTD10): its SHAPE
 *  only. Common to both kinds: the id a non-empty string (unique across the list, checked by the caller); the kind in
 *  the vocabulary (a version-9 plan carrying a home sale is refused before this, by the 9 → 10 step); the name a
 *  string; the year an integer, with no floor or ceiling against `startCalendarYear` (intake re-asks a year out of
 *  range and the engine refuses one by name: gap 4's KTD9 precedent); the amount finite, at least $0 and inside the
 *  computable domain (insight 046: the year-end credit adds it away before the engine's own range gate). Then each
 *  kind's own arm: {@link checkOneTimeGiftV9} or {@link checkOneTimeHomeSaleV10}, each refusing the other kind's fields.
 *  Returns the id. §7.3, from an older copy's side: (a) yes at both bumps — a version-8 copy would run the plan
 *  without the money, and a version-9 copy refuses the home-sale kind as damaged (read as a gift it would count the
 *  kept money with no tax on the gain), so the plan must not open there; hence each bump and its step's refusal. */
function checkOneTimeInflowV9(v: unknown, peopleCount: number, path: string): string {
  needObject(v, path)
  const id = needId(v, 'id', path)
  needVocab(v, 'kind', ONE_TIME_INFLOW_KINDS, path)
  needString(v, 'name', path)
  needInteger(v, 'year', path)
  needDollar(v, 'amountReal', path)
  const kind = v.kind as OneTimeInflowKind
  switch (kind) {
    case 'gift':
      checkOneTimeGiftV9(v, peopleCount, path)
      break
    case 'homeSale':
      checkOneTimeHomeSaleV10(v, path)
      break
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
  return id
}

/** An inheritance or gift's own arm ({@link OneTimeGift}, version 9): the amount above $0; no home-sale field; the
 *  heir fields (KTD12) as a pair on a couple's plan, the heir an index into `people`, and never on a one-person plan
 *  (gap 3's `leftTo` rule). */
function checkOneTimeGiftV9(v: Obj, peopleCount: number, path: string): void {
  if ((v.amountReal as number) <= 0) {
    throw new Corrupt(`${path}.amountReal: an inheritance or gift is above $0 (an item with none is deleted, never saved)`)
  }
  refuseFields(v, HOME_SALE_FIELDS, path, 'only a home sale carries what it sells for, what was paid, whether it was the main home, whether it closed and what the next home is worth')
  if (peopleCount > 1) {
    if (v.heirIndex !== undefined) {
      needInteger(v, 'heirIndex', path)
      const heir = v.heirIndex as number
      if (heir < 0 || heir >= peopleCount) throw new Corrupt(`${path}.heirIndex: expected an index into people (0 to ${peopleCount - 1})`)
      needVocab(v, 'leftTo', INHERITED_LEFT_TO, path)
    } else {
      refuseFields(v, ['leftTo'], path, 'who it goes to if the heir dies first is asked only of an item that is one person’s')
    }
  } else {
    refuseFields(v, ['heirIndex', 'leftTo'], path, 'whose it is is asked of a couple only')
  }
}

/** A home sale's own arm ({@link OneTimeHomeSale}, version 10; R4, R17): what it sells for, finite, above $0 and inside
 *  the computable domain; what was paid, finite, at least $0 and inside it; the main-home answer a boolean; what is
 *  kept at most what it sells for; `closed` only as the literal `true` (absent is not closed) and only with $0 kept;
 *  no heir fields, on any plan (a home is the household's). */
function checkOneTimeHomeSaleV10(v: Obj, path: string): void {
  needDollar(v, 'soldForReal', path)
  if ((v.soldForReal as number) <= 0) {
    throw new Corrupt(`${path}.soldForReal: a home sale sells for above $0`)
  }
  needDollar(v, 'paidDollars', path)
  needBoolean(v, 'mainHome', path)
  if ((v.amountReal as number) > (v.soldForReal as number)) {
    throw new Corrupt(`${path}.amountReal: what is kept from a home sale is at most what it sells for`)
  }
  if (v.closed !== undefined) {
    if (v.closed !== true) throw new Corrupt(`${path}.closed: expected the literal true (a sale not closed carries no key)`)
    if ((v.amountReal as number) !== 0) {
      throw new Corrupt(`${path}.amountReal: a sale saved as closed keeps $0 (its money is in the balances already)`)
    }
    refuseFields(v, ['nextHomeReal'], path, 'the next home of a closed sale is owned today, so homeKept holds it')
  }
  if (v.nextHomeReal !== undefined) needDollar(v, 'nextHomeReal', path)
  refuseFields(v, ['heirIndex', 'leftTo'], path, 'a home is the household’s, so a home sale names no heir')
}

/** One loan ({@link LoanRecord}, schema version 14; gap 4's plan, KTD7 and KTD9): its SHAPE and simple arithmetic only.
 *  The id a non-empty string (unique across the list, checked by the caller); the name a string; the owner in the
 *  vocabulary and bounded by the household's people (a one-person plan holds only `'first'`); the balance and the
 *  monthly payment each finite, inside the computable domain and above $0; the read year an integer and the read month
 *  an integer 1 to 12; the rate finite and in [0, 0.30]; an early payoff year an integer at or after the read year.
 *  It sets no floor on the read year against `startCalendarYear` (the drawer stamps it from the wall date, never
 *  before the build year, and the schedule charges no year before the plan), never reads the wall clock (the hydrate
 *  step re-runs the codec on every open, so a passed year would make a plan unopenable), and never runs the schedule
 *  (a payment that never pays the balance off is the drawer's refusal, `loanProblems`: a computed bound that tightened
 *  later would make a good saved plan read as damaged). Returns the id. §7.3, from an older copy's side: rule (a) yes —
 *  a version-13 copy would run the plan without the payments (rosy), so the plan must not open there; hence the bump
 *  and its step's refusal. (Rule (c) no: a version-13 copy passes `loans` through on save.) */
function checkLoanV14(v: unknown, peopleCount: number, path: string): string {
  needObject(v, path)
  const id = needId(v, 'id', path)
  needString(v, 'name', path)
  needVocab(v, 'owner', LOAN_OWNERS, path)
  if (peopleCount < 2 && v.owner !== 'first') {
    throw new Corrupt(`${path}.owner: a one-person plan’s loan is that person’s ("first")`)
  }
  needDollar(v, 'balance', path)
  if ((v.balance as number) <= 0) throw new Corrupt(`${path}.balance: a loan owes above $0 (one paid off is deleted, never saved)`)
  needInteger(v, 'balanceYear', path)
  needInteger(v, 'balanceMonth', path)
  const month = v.balanceMonth as number
  if (month < 1 || month > 12) throw new Corrupt(`${path}.balanceMonth: expected a month, 1 to 12`)
  // Finite FIRST: the predicate assumes it (a NaN passes every relational compare, insights 008/010).
  needFinite(v, 'interestRate', path)
  if (!interestRateInRange(v.interestRate as number)) {
    throw new Corrupt(`${path}.interestRate: expected a yearly rate in [${INTEREST_RATE_MIN.value}, ${INTEREST_RATE_MAX.value}]`)
  }
  needDollar(v, 'monthlyPayment', path)
  if ((v.monthlyPayment as number) <= 0) throw new Corrupt(`${path}.monthlyPayment: a loan's payment is above $0`)
  if (v.payoffYear !== undefined) {
    needInteger(v, 'payoffYear', path)
    if ((v.payoffYear as number) < (v.balanceYear as number)) {
      throw new Corrupt(`${path}.payoffYear: an early payoff year is at or after the year the balance was read`)
    }
  }
  // Schema version 28: a flag, so `true` or absent.
  if (v.startsThen !== undefined && v.startsThen !== true) throw new Corrupt(`${path}.startsThen: expected true, or no field`)
  return id
}

/** Who keeps working after the first stop (schema version 16): each figure in its own range. Never judged against the two
 *  people's work status: a legal edit elsewhere must never make a plan unsaveable, and intake runs the answer only while
 *  both work. */
function checkLaterStopV16(v: unknown, peopleCount: number, path: string): void {
  needObject(v, path)
  needInteger(v, 'personIndex', path)
  const person = v.personIndex as number
  if (person < 0 || person >= peopleCount) throw new Corrupt(`${path}.personIndex: expected one of the plan's people`)
  needInteger(v, 'years', path)
  if (!laterStopYearsInRange(v.years as number)) {
    throw new Corrupt(`${path}.years: expected whole years in [${LATER_STOP_YEARS_MIN.value}, ${LATER_STOP_YEARS_MAX.value}]`)
  }
  if (v.payReal !== undefined) {
    needDollar(v, 'payReal', path)
    if ((v.payReal as number) <= 0) throw new Corrupt(`${path}.payReal: a smaller job pays above $0 (the same job writes no pay)`)
  }
  needMonthOrAbsent(v, 'payPeriod', path)
  if (v.payPeriod !== undefined && v.payReal === undefined) throw new Corrupt(`${path}.payPeriod: only beside a smaller job's pay (writer bug)`)
  needBoolean(v, 'coversBoth', path)
  if (v.spendingStarts !== undefined) needVocab(v, 'spendingStarts', SPENDING_STARTS, path)
}

/** One purchase ({@link PurchaseRecord}, schema version 30): its shape and each figure's own range. It never judges a year
 *  against the plan's years: as years pass a purchase falls before the plan's first, and a plan must not become
 *  unopenable for it. Returns the id. */
function checkPurchaseV30(v: unknown, path: string): string {
  needObject(v, path)
  const id = needId(v, 'id', path)
  needString(v, 'name', path)
  needInteger(v, 'year', path)
  needDollar(v, 'amount', path)
  if ((v.amount as number) <= 0) throw new Corrupt(`${path}.amount: a purchase costs above $0 (one with no cost is deleted, never saved)`)
  if (v.everyYears !== undefined) {
    needInteger(v, 'everyYears', path)
    if (!purchaseEveryYearsInRange(v.everyYears as number)) {
      throw new Corrupt(`${path}.everyYears: expected whole years in [${PURCHASE_EVERY_YEARS_MIN.value}, ${EVERY_YEARS_MAX.value}]`)
    }
  }
  if (v.throughYear !== undefined) {
    needInteger(v, 'throughYear', path)
    if (v.everyYears === undefined) throw new Corrupt(`${path}.throughYear: only beside a repeat (writer bug)`)
    if ((v.throughYear as number) < (v.year as number)) throw new Corrupt(`${path}.throughYear: a repeat's last year is at or after its first`)
  }
  if (v.growthRate !== undefined) {
    // Finite FIRST: the predicate assumes it (a NaN passes every relational compare, insights 008/010).
    needFinite(v, 'growthRate', path)
    if (!growthRateInRange(v.growthRate as number)) {
      throw new Corrupt(`${path}.growthRate: expected a yearly rate in [${GROWTH_RATE_MIN.value}, ${GROWTH_RATE_MAX.value}]`)
    }
  }
  // Schema version 51. Never whether the sale is still in the plan: a purchase that names none is one of its own.
  if ((v.saleId === undefined) !== (v.saleSide === undefined)) throw new Corrupt(`${path}.${v.saleId === undefined ? 'saleId' : 'saleSide'}: a home sale's cost carries both, or neither (writer bug)`)
  if (v.saleId !== undefined) {
    needId(v, 'saleId', path)
    needVocab(v, 'saleSide', SALE_SIDES, path)
  }
  return id
}

/** Each style's own settings (the extras biconditional idiom: the other style's are refused, a writer bug). */
const GUARDRAILS_FIELDS = ['cutBeforeAge', 'raiseBeforeAge', 'cutTriggerShare', 'raiseTriggerShare', 'cutSize', 'raiseSize', 'skipInflationAfterLoss', 'startingRate'] as const
const FLOOR_CEILING_FIELDS = ['lowerShare', 'upperShare'] as const

/** A fraction in its one range: finite FIRST (a NaN passes every relational compare, insights 008/010), then the
 *  predicate from `spendingBounds.ts`, never a compare typed here (insight 020). */
function needFractionIn(o: Obj, field: string, path: string, inRange: (v: number) => boolean, min: number, max: number): void {
  needFinite(o, field, path)
  if (!inRange(o[field] as number)) throw new Corrupt(`${path}.${field}: expected a fraction in [${min}, ${max}]`)
}

/** Each style's arm: every setting present, each in its one range (the reacting-spending plan's KTD12), so the engine
 *  reads no default (KTD1) and the codec fills nothing in. */
const SPENDING_STYLE_ARMS: Record<SpendingStyleKind, (v: Obj, path: string) => void> = {
  guardrails: (v, p) => {
    for (const field of ['cutBeforeAge', 'raiseBeforeAge'] as const) {
      needInteger(v, field, p)
      if (!ruleAgeInRange(v[field] as number)) throw new Corrupt(`${p}.${field}: expected an age in [${RULE_AGE_MIN.value}, ${RULE_AGE_MAX.value}]`)
    }
    for (const field of ['cutTriggerShare', 'raiseTriggerShare'] as const) {
      needFractionIn(v, field, p, triggerShareInRange, TRIGGER_SHARE_MIN.value, TRIGGER_SHARE_MAX.value)
    }
    for (const field of ['cutSize', 'raiseSize'] as const) needFractionIn(v, field, p, stepSizeInRange, STEP_SIZE_MIN.value, STEP_SIZE_MAX.value)
    needBoolean(v, 'skipInflationAfterLoss', p)
    const rate = v.startingRate
    if (rate !== 'calculated' && !(isFiniteNumber(rate) && typedStartingRateInRange(rate))) {
      throw new Corrupt(`${p}.startingRate: expected 'calculated' or a typed rate above ${STARTING_RATE_ABOVE.value} and at most ${STARTING_RATE_MAX.value}`)
    }
    refuseFields(v, FLOOR_CEILING_FIELDS, p, 'a Floor and Ceiling setting on a Guardrails style')
  },
  'floor-and-ceiling': (v, p) => {
    needFractionIn(v, 'lowerShare', p, lowerShareInRange, 0, RULE_LOWER_SHARE_MAX.value)
    needFractionIn(v, 'upperShare', p, upperShareInRange, 0, RULE_UPPER_SHARE_MAX.value)
    refuseFields(v, GUARDRAILS_FIELDS, p, 'a Guardrails setting on a Floor and Ceiling style')
  },
}

/** A saved spending style ({@link SpendingStyleV15}, schema version 15; the reacting-spending plan's KTD11, KTD12): the
 *  tag in its vocabulary, then that style's arm. Read on the plan's own `spendingStyle` and inside a style lever. §7.3,
 *  from an older copy's side: (a) yes from U5's intake step on — a version-14 copy runs the plan with no rule, an answer
 *  the household did not choose; (c) no — a version-14 copy carries an unknown top-level key through `...draft`; so the
 *  bump, and its step's refusal. */
function checkSpendingStyleV15(v: unknown, path: string): void {
  needObject(v, path)
  needVocab(v, 'style', SPENDING_STYLE_KINDS, path)
  SPENDING_STYLE_ARMS[v.style as SpendingStyleKind](v, path)
}

/** A style choice ({@link SpendingStyleChoiceV15}): a rule, checked whole, or `none`, which carries no rule (both
 *  directions, the Roth choice's idiom). */
function checkSpendingStyleChoiceV15(v: unknown, path: string): void {
  needObject(v, path)
  needVocab(v, 'kind', SPENDING_STYLE_CHOICE_KINDS, path)
  if (v.kind === 'rule') checkSpendingStyleV15(v.rule, `${path}.rule`)
  else refuseFields(v, ['rule'], path, "only meaningful when kind is 'rule'")
}

/** An inherited IRA's pace ({@link InheritedPace}): the kind in its vocabulary, and a chosen last year (an integer)
 *  exactly on `even-to-year`, both directions. Read by the account's facts and by the pace lever. */
function checkInheritedPaceV7(v: unknown, path: string): void {
  needObject(v, path)
  needVocab(v, 'kind', INHERITED_PACE_KINDS, path)
  if (v.kind === 'even-to-year') needInteger(v, 'lastYear', path)
  else refuseFields(v, ['lastYear'], path, "only an 'even-to-year' pace carries a chosen last year")
}

/** A real-$ amount that must be ≥ 0 AND within the computable-domain ceiling (assumes
 *  needFinite ran first — insights 008/010). The negative arm is the insight-046 sibling of
 *  {@link needAtMostMaxDollar}: a negative entry inside a positive SUM escapes the engine's
 *  non-negativity backstop, silently shrinking a sibling's contribution to the total. */
function needNonNegativeDollar(o: Obj, field: string, path: string): void {
  if ((o[field] as number) < 0) {
    throw new Corrupt(`${path}.${field}: expected a non-negative real-$ amount (corruption)`)
  }
  needAtMostMaxDollar(o, field, path)
}

/** The health premiums taken from pay before tax, by person (schema version 43), on a finished working-year cost or a started
 *  one: each a dollar figure, together at most the premiums they are part of (to half a cent: a month's figure times 12
 *  leaves dust), and never without them. Never checked against who works: that would make a plan impossible to save. */
function checkPretaxPremiums(o: Obj, path: string): void {
  const parts = o.pretaxPremiumsByPerson
  if (parts === undefined) return
  const at = `${path}.pretaxPremiumsByPerson`
  checkFiniteArray(parts, at)
  const figures = parts as readonly number[]
  if (figures.some((x) => x < 0)) throw new Corrupt(`${at}: must be ≥ 0`)
  if (o.premiumsReal === undefined) throw new Corrupt(`${at}: never without premiumsReal (the premiums they are part of)`)
  if (pretaxOver(figures, o.premiumsReal as number)) throw new Corrupt(`${at}: together at most premiumsReal`)
}

/** The household health entry ({@link HealthIntakeV3}) — every field optional (its absence is a
 *  modeled state); a present scalar must be finite, a present MAGI array all-finite. */
function checkHealthIntakeV3(v: unknown, path: string): void {
  needObject(v, path)
  optFinite(v, 'enrolledPremiumMonthlyToday', path)
  optFinite(v, 'slcspMonthlyToday', path)
  // Where B9 takes the prices from (schema version 21): a county's code or a state's letters. Never "is on the list": the
  // list changes each year, and a place it no longer holds prices nothing, so the figures are asked again.
  if (v.marketplaceArea !== undefined && !(typeof v.marketplaceArea === 'string' && /^(\d{5}|[A-Z]{2})$/.test(v.marketplaceArea))) {
    throw new Corrupt(`${path}.marketplaceArea: expected a county's five-digit code or a state's two letters`)
  }
  // The year the typed prices are for (schema version 29), a calendar year as every other one here is: an integer.
  if (v.marketplaceQuoteYear !== undefined) needInteger(v, 'marketplaceQuoteYear', path)
  optFinite(v, 'oopMedicalAnnual', path)
  if (v.irmaaMagiSeed !== undefined) checkFiniteArray(v.irmaaMagiSeed, `${path}.irmaaMagiSeed`)
  if (v.workingYearInvestmentByPerson !== undefined) {
    checkFiniteArray(v.workingYearInvestmentByPerson, `${path}.workingYearInvestmentByPerson`)
  }
  // Additive-optional within v3 (no version bump): absent ⇒ unanswered, and unanswered is a
  // MISSING FACT for a mixed pre-65 household, never a silent "covered".
  optBoolean(v, 'employerPlanCoversRetiredMember', path)
  // Schema version 39. Never checked against the people: a change on Family would make the plan impossible to save. A price
  // still owed is absent, and one on the marketplace is refused: its two prices are the quote's.
  if (v.preMedicareCoverByPerson !== undefined) {
    const covers = v.preMedicareCoverByPerson
    if (!Array.isArray(covers)) throw new Corrupt(`${path}.preMedicareCoverByPerson: expected a list`)
    covers.forEach((c: unknown, i) => {
      const at = `${path}.preMedicareCoverByPerson[${i}]`
      needObject(c, at)
      needVocab(c, 'kind', PRE_MEDICARE_COVER_KINDS, at)
      if (c.premiumMonthlyToday === undefined) return
      if (c.kind === 'marketplace') throw new Corrupt(`${at}.premiumMonthlyToday: marketplace cover is priced by the quote, never by its own price`)
      needDollar(c, 'premiumMonthlyToday', at)
    })
  }
  optBoolean(v, 'couldJoinPlanAtWork', path)
  if (v.stoppedInvestmentIncome !== undefined) needDollar(v, 'stoppedInvestmentIncome', path)
}

/** One {@link IncomeStream} = the common fields + the `type`-keyed tax-treatment union (KTD-6). The
 *  union is erased at restore (`JSON.parse + as`), so this re-validates the FULL arm: each `type`'s
 *  required scalars, and `colaPct` REQUIRED-and-finite under `fixed-pct` (absent ≠ 0 — DND-009, the
 *  optimistic-erosion direction). `ownerIndex` is bounded to people (the type's `0 | 1` reflects the
 *  married-couple precondition; bounding to `peopleCount` is the stricter dangling-reference guard).
 *  `id` (schema version 24, optional): a non-empty string, unique among the plan's streams (checked by the caller). */
function checkIncomeStreamV3(v: unknown, peopleCount: number, path: string): void {
  needObject(v, path)
  if (v.id !== undefined) needId(v, 'id', path)
  needInteger(v, 'ownerIndex', path)
  const owner = v.ownerIndex as number
  if (owner < 0 || owner >= peopleCount) {
    throw new Corrupt(`${path}.ownerIndex: expected an index into people [0, ${peopleCount})`)
  }
  needFinite(v, 'annualRealToday', path)
  needFinite(v, 'startAge', path)
  optFinite(v, 'endAge', path) // absent ≡ lifetime — never an Infinity/NaN sentinel (DND-009)
  needVocab(v, 'colaMode', COLA_MODES, path)
  if (v.colaMode === 'fixed-pct') needColaRate(v, 'colaPct', path)
  else optFinite(v, 'colaPct', path)
  needUnitFraction(v, 'survivorPct', path) // ∈ [0,1] — the codec is the sole [0,1] gate on restore (KTD-4)
  // The type-keyed tax-treatment union (KTD-6): each arm's required scalars.
  needVocab(v, 'type', INCOME_TYPES, path)
  const type = v.type
  if (type === 'pension' || type === 'rental' || type === 'other') {
    if (v.taxableFraction !== undefined) needUnitFraction(v, 'taxableFraction', path)
  } else if (type === 'alimony') {
    needBoolean(v, 'executedAfter2018', path)
    if (v.modifiedAdoptsPost2018Rules !== undefined) needBoolean(v, 'modifiedAdoptsPost2018Rules', path)
  } else if (type === 'annuity') {
    needBoolean(v, 'qualified', path)
    if (v.qualified === false) needUnitFraction(v, 'exclusionFraction', path) // qualified ⇒ no exclusion field
  }
  // Schema version 23: its own name (never blank, as an account's), and how its amount is shown.
  if (v.name !== undefined) {
    needString(v, 'name', path)
    if ((v.name as string).trim() === '') throw new Corrupt(`${path}.name: a name is never blank (leave it out instead)`)
  }
  needMonthOrAbsent(v, 'amountPeriod', path)
}

/** What every line of a list holds, a budget's or an itemized working year's (schema version 22): its category, its name,
 *  its yearly dollars and how they are shown. */
function checkLineAmount(v: Obj, path: string): void {
  needVocab(v, 'category', BUDGET_CATEGORIES, path)
  needString(v, 'label', path)
  needFinite(v, 'annualAmountReal', path)
  if ((v.annualAmountReal as number) < 0) {
    throw new Corrupt(`${path}.annualAmountReal: must be ≥ 0 (an offsetting negative nets past the engine's post-summation gate)`)
  }
  needAtMostMaxDollar(v, 'annualAmountReal', path)
  // How the amount is shown (his sit-down's note 16): by the month, or absent for by the year. Display only.
  if (v.amountPeriod !== undefined && v.amountPeriod !== 'month') {
    throw new Corrupt(`${path}.amountPeriod: expected 'month' (by the year is written as absence)`)
  }
}

/** One {@link BudgetLineItem} (P3·U9) — shape PLUS the one amount-domain rule the engine
 *  cannot backstop: NON-NEGATIVITY is checked HERE because the engine's gate sees only
 *  the POST-SUMMATION profile — an offsetting pair (+200/−100, same tier + window) nets
 *  to a positive slot and sails past `validateParams`, silently UNDERSTATING spend (the
 *  optimistic cardinal direction). That is insight 046's netted-away class, which the
 *  two-gate rule assigns to the codec (the sole restore gate for values multiplied/summed
 *  away before the engine). The WINDOW relation is structural (the ownerIndex-bounds
 *  precedent): a reversed window has no meaning any layer can compute on. `endYear`
 *  ABSENT = lifelong (DND-009 — a null/Infinity in the slot is corruption, never coerced).
 *  `id` (schema version 6, optional): a non-empty string, unique among the plan's lines (checked by
 *  the caller). §7.3, from a version-5 copy's side: (a) no — the budget compile reads no id; (b) no —
 *  an unknown key nested in a line passes; (c) partly — a version-5 budget editor carries a line's
 *  unknown keys through an edit, but its Add mints a line with none. It rides the account id's bump.
 *  `everyYears` and `growthRate` (schema version 8, gap 4's U2, both optional): each in its band from
 *  `spendingBounds.ts`, the restore path's only range gate on the raw value (insights 046 and 050: the compile
 *  turns them into windows and factors the engine sees only as dollars). §7.3, from a version-7 copy's side:
 *  (a) yes — its compile would charge the line every year at prices, so the plan must not open there; hence
 *  the bump and the 7 → 8 step's refusal. Both run through this one check on a plan line and on a kept
 *  lever's `line` alike. */
function checkBudgetLineItemV3(v: unknown, path: string): void {
  needObject(v, path)
  if (v.id !== undefined) needId(v, 'id', path)
  checkLineAmount(v, path)
  needVocab(v, 'tier', BUDGET_TIERS, path)
  needInteger(v, 'startYear', path)
  const start = v.startYear as number
  if (start < 0) throw new Corrupt(`${path}.startYear: expected a year offset ≥ 0`)
  if (v.endYear !== undefined) {
    needInteger(v, 'endYear', path)
    if ((v.endYear as number) < start) {
      throw new Corrupt(`${path}.endYear: must be ≥ startYear (a reversed window has no meaning)`)
    }
  }
  if (v.everyYears !== undefined) {
    needInteger(v, 'everyYears', path)
    if (!everyYearsInRange(v.everyYears as number)) {
      throw new Corrupt(
        `${path}.everyYears: expected a repeat of ${EVERY_YEARS_MIN.value} to ${EVERY_YEARS_MAX.value} years (every year is written as absence)`,
      )
    }
  }
  if (v.growthRate !== undefined) {
    // Finite FIRST: the predicate assumes it (a NaN passes every relational compare, insights 008/010).
    needFinite(v, 'growthRate', path)
    if (!growthRateInRange(v.growthRate as number)) {
      throw new Corrupt(
        `${path}.growthRate: expected a yearly rate in [${GROWTH_RATE_MIN.value}, ${GROWTH_RATE_MAX.value}] (with prices is written as absence)`,
      )
    }
  }
}

/** P3·U10 — the Roth-conversion lever's persisted inputs. The codec is the SOLE restore
 *  gate for these (the per-year vector they expand into is derived downstream, so the
 *  engine's `validateParams` never sees the RAW plan — the insight-046 multiplied-away
 *  class, assigned to the codec by the two-gate rule). Finiteness FIRST, then range:
 *  a present plan must be MEANINGFUL (amount > 0 — a "no conversions" state is written
 *  as ABSENCE, so present-but-zero is a writer bug, named as corruption), the window
 *  integers non-negative / ≥ 1 (DND-009: no Infinity/NaN can hide in a JSON slot).
 *
 *  Schema version 13 (gap 6's U4, the fill-to-a-line plan's KTD2): a plan carrying `line` is the LINE arm
 *  (`RothConversionLinePlan`, `model.ts`). Its line must be in the closed vocabulary, the FULL list the model holds
 *  (`CONVERSION_LINES`, never only what the tray offers, so a later widening needs no schema step), and it carries no
 *  amount: no writer puts one there (the engine sizes each year to the line), so one present is a writer bug. The
 *  amount arm (no `line`, the shape every save before version 13 carries, no discriminant written) is unchanged. The
 *  window checks are the two arms' shared ones. ONE check for all three homes of a Roth plan: the plan's own
 *  `rothConversion`, and through {@link checkRothConversionChoiceV6} the saved recommendation's and a kept what-if's
 *  Roth lever. */
function checkRothConversionPlanV3(v: unknown, path: string): void {
  needObject(v, path)
  if (v.stretches === undefined) return checkRothStretch(v, path)
  // Schema version 38: a LIST of stretches, each one of the two arms above. One stretch is written bare, so a list holds two
  // or more, in order and never sharing a year (two in one year have no meaning the engine's one entry a year can hold), and
  // two that touch and convert the same way are one (`rothPlanOf`, the one writer, joins them).
  refuseFields(v, ['line', 'annualAmountReal', 'startYearOffset', 'years'], path, 'a list of stretches carries its figures inside each stretch')
  needArray(v.stretches, `${path}.stretches`)
  const stretches: readonly unknown[] = v.stretches
  if (stretches.length < 2) throw new Corrupt(`${path}.stretches: expected two or more stretches (one is written bare, none as absence)`)
  let free = 0
  let lastStart = -1
  stretches.forEach((s, i) => {
    const at = `${path}.stretches[${i}]`
    needObject(s, at)
    refuseFields(s, ['stretches'], at, 'a stretch holds no list of its own')
    checkRothStretch(s, at)
    const start = s.startYearOffset as number
    if (start <= lastStart) throw new Corrupt(`${at}.startYearOffset: the stretches must be in order of first year`)
    if (start < free) throw new Corrupt(`${at}.startYearOffset: this stretch shares a year with the one before it`)
    const before = stretches[i - 1] as Obj | undefined
    if (before !== undefined && start === free && s.line === before.line && s.annualAmountReal === before.annualAmountReal) {
      throw new Corrupt(`${at}: this stretch carries on the one before it — the two are written as one`)
    }
    lastStart = start
    free = start + (s.years as number)
  })
}

/** One stretch of a Roth plan: the amount arm or the line arm ({@link checkRothConversionPlanV3}). */
function checkRothStretch(v: Obj, path: string): void {
  if (v.line !== undefined) {
    needVocab(v, 'line', CONVERSION_LINES, path)
    refuseFields(v, ['annualAmountReal'], path, 'a line plan carries no amount — the engine sizes each year to its line')
  } else {
    needFinite(v, 'annualAmountReal', path)
    if ((v.annualAmountReal as number) <= 0) {
      throw new Corrupt(`${path}.annualAmountReal: must be > 0 (a zero/negative plan is written as absence, never persisted)`)
    }
    needAtMostMaxDollar(v, 'annualAmountReal', path)
  }
  needInteger(v, 'startYearOffset', path)
  if ((v.startYearOffset as number) < 0) {
    throw new Corrupt(`${path}.startYearOffset: expected a sim-year offset ≥ 0`)
  }
  needInteger(v, 'years', path)
  if ((v.years as number) < 1) {
    throw new Corrupt(`${path}.years: expected ≥ 1 active year`)
  }
}

/** P3·U10 — the custom bucket order: EXACTLY the three general buckets, each once (a
 *  permutation — a short/duplicated/unknown-key order has no allocation meaning any
 *  layer can compute on; `hsa` is excluded by the vocabulary itself, the M5 laundering
 *  guard's persisted half). */
function checkDrawdownOrderV3(v: unknown, path: string): void {
  needArray(v, path)
  if (v.length !== DRAWDOWN_ORDER_KEYS.length) {
    throw new Corrupt(`${path}: expected exactly [${DRAWDOWN_ORDER_KEYS.join(', ')}] in some order`)
  }
  for (const key of v) {
    if (typeof key !== 'string' || !(DRAWDOWN_ORDER_KEYS as readonly string[]).includes(key)) {
      throw new Corrupt(`${path}: ${String(key)} is not a general drawdown bucket`)
    }
  }
  if (new Set(v).size !== DRAWDOWN_ORDER_KEYS.length) {
    throw new Corrupt(`${path}: each bucket must appear exactly once`)
  }
}

// --- schema version 6: the kept what-ifs and the Roth choice (the workbench plan's KTD16, KTD18) ------

/** The other arms' fields, refused (the extras biconditional idiom): no writer emits them. */
function refuseFields(o: Obj, fields: readonly string[], path: string, why: string): void {
  for (const f of fields) {
    if (o[f] !== undefined) throw new Corrupt(`${path}.${f}: ${why} (writer bug)`)
  }
}

/** A Roth conversion choice ({@link RothConversionChoiceV6}): the plan itself — the plan field's own
 *  check, amount > 0 included, since "converts nothing" is the explicit none, never a zero plan — or
 *  `none`, which carries no plan (both directions). */
function checkRothConversionChoiceV6(v: unknown, path: string): void {
  needObject(v, path)
  needVocab(v, 'kind', ROTH_CONVERSION_CHOICE_KINDS, path)
  if (v.kind === 'plan') checkRothConversionPlanV3(v.plan, `${path}.plan`)
  else refuseFields(v, ['plan'], path, "only meaningful when kind is 'plan'")
}

/** The tolerance a mix's three figures may miss 100 by: the intake's own allocation rule
 *  (`classifyLegs`, `src/intake/AllocationEntry.tsx`, refuses a sum at least 0.001 away), re-declared
 *  because `src/shared` may not import intake. Typed percentages like 33.3 / 33.3 / 33.4 do not always
 *  sum to exactly 100 in floating point. */
const MIX_SUM_TOLERANCE = 0.001

/** A household mix's three percentages, each ≥ 0 and together 100: the what-if's mix lever and a mix that shifts. */
function checkMixPercents(v: Obj, p: string): void {
  let sum = 0
  for (const field of ['stockPct', 'bondPct', 'cashPct'] as const) {
    needFinite(v, field, p)
    const pct = v[field] as number
    if (pct < 0) throw new Corrupt(`${p}.${field}: expected a percentage ≥ 0`)
    sum += pct
  }
  if (Math.abs(sum - 100) >= MIX_SUM_TOLERANCE) {
    throw new Corrupt(`${p}: the stock, bond and cash percentages must sum to 100 (got ${sum})`)
  }
}

/** What they may deduct on their tax return (schema version 42). Each yearly cost is $0 or more; the marks that are only ever
 *  on are `true` or absent; a home loan's id is not checked against the loans list (deleting a loan leaves one behind). */
function checkTaxDeductions(v: unknown, p: string): void {
  needObject(v, p)
  const onlyTrue = (o: Obj, field: string, path: string): void => {
    if (o[field] !== undefined && o[field] !== true) throw new Corrupt(`${path}.${field}: expected true, or no key`)
  }
  for (const key of ['propertyTax', 'giving'] as const) {
    const cost = v[key]
    if (cost === undefined) continue
    needObject(cost, `${p}.${key}`)
    needDollar(cost, 'amount', `${p}.${key}`)
    optBoolean(cost, 'inExpenses', `${p}.${key}`)
    if (key === 'giving') onlyTrue(cost, 'fromIra', `${p}.${key}`)
  }
  if (v.homeLoanIds !== undefined) {
    needArray(v.homeLoanIds, `${p}.homeLoanIds`)
    v.homeLoanIds.forEach((id, i) => {
      if (typeof id !== 'string') throw new Corrupt(`${p}.homeLoanIds[${i}]: expected a string`)
    })
  }
  onlyTrue(v, 'medical', p)
  onlyTrue(v, 'care', p)
}

/** The heirs (schema version 44): at least one, each with its own id and never a blank name. Every heir has a share or none
 *  has, and the shares add to exactly 100 in whole hundredths. */
function checkHeirs(v: unknown, p: string): void {
  needArray(v, p)
  if (v.length === 0) throw new Corrupt(`${p}: expected at least one heir (leave the list out instead)`)
  const ids = new Set<string>()
  let sum = 0
  let shares = 0
  v.forEach((h, i) => {
    const at = `${p}[${i}]`
    needObject(h, at)
    const id = needId(h, 'id', at)
    if (ids.has(id)) throw new Corrupt(`${at}.id: "${id}" is already another heir's id`)
    ids.add(id)
    if (h.name !== undefined && (typeof h.name !== 'string' || h.name.trim() === '')) throw new Corrupt(`${at}.name: expected a name, or no key`)
    if (h.sharePercent === undefined) return
    const hundredths = typeof h.sharePercent === 'number' ? shareHundredths(h.sharePercent) : null
    if (hundredths === null) throw new Corrupt(`${at}.sharePercent: expected a percent above 0, to two decimals`)
    shares += 1
    sum += hundredths
  })
  if (shares !== 0 && shares !== v.length) throw new Corrupt(`${p}: expected a share for every heir, or for none`)
  if (shares !== 0 && sum !== ALL_SHARES) throw new Corrupt(`${p}: the shares add to ${sum / 100}, not 100`)
}

/** The set withdrawals (schema version 47), on the plan and in a kept what-if: never an empty list; each names a kind of account
 *  (whose, for pre-tax alone), a figure above $0 and a run of calendar years; no two share a year for one kind and one person.
 *  An age or an account that no longer fits is NOT refused: another card can change either, and the plan must still open
 *  (`src/intake/setWithdrawals.ts` leaves those years out and the screens say so). */
function checkSetWithdrawals(v: unknown, peopleCount: number, p: string): void {
  needArray(v, p)
  if (v.length === 0) throw new Corrupt(`${p}: an empty list (absent means none)`)
  const taken = new Map<string, readonly { readonly from: number; readonly to: number }[]>()
  v.forEach((w, i) => {
    const at = `${p}[${i}]`
    needObject(w, at)
    needVocab(w, 'pot', SET_WITHDRAWAL_POTS, at)
    if (w.pot === 'pretax') {
      needInteger(w, 'personIndex', at)
      const person = w.personIndex as number
      if (person < 0 || person >= peopleCount) throw new Corrupt(`${at}.personIndex: expected an index into people [0, ${peopleCount})`)
    } else refuseFields(w, ['personIndex'], at, 'only pre-tax money is one person’s')
    needDollar(w, 'amountReal', at)
    if ((w.amountReal as number) <= 0) throw new Corrupt(`${at}.amountReal: a set withdrawal is above $0`)
    needInteger(w, 'firstYear', at)
    needInteger(w, 'years', at)
    if ((w.years as number) < 1) throw new Corrupt(`${at}.years: expected at least one year`)
    const from = w.firstYear as number
    const to = from + (w.years as number) - 1
    const key = `${String(w.pot)}:${String(w.personIndex)}`
    const before = taken.get(key) ?? []
    if (before.some((r) => from <= r.to && r.from <= to)) throw new Corrupt(`${at}: shares a year with another set withdrawal from the same accounts`)
    taken.set(key, [...before, { from, to }])
  })
}

/** One of the two has passed (schema version 49): who, the year, the two answers, and the couple's figures each card saved since
 *  replaced, which must make a sound plan when Undo puts them back. A birth year, a benefit or a start age that no longer fits
 *  is NOT refused: another card can change each, and the plan must still open (`src/intake/planForOne.ts` holds the run's own
 *  limits). */
function checkPassed(o: Obj, p: string): void {
  const v: unknown = o.passed
  needObject(v, p)
  if (!Array.isArray(o.people) || o.people.length !== 2) throw new Corrupt(`${p}: only a plan for two people can hold it`)
  needInteger(v, 'personIndex', p)
  if (v.personIndex !== 0 && v.personIndex !== 1) throw new Corrupt(`${p}.personIndex: expected 0 or 1`)
  needInteger(v, 'year', p)
  if ((v.year as number) < 1900 || (v.year as number) > (o.startCalendarYear as number)) throw new Corrupt(`${p}.year: expected a year no later than the plan's first`)
  needBoolean(v, 'started', p)
  if (v.startedAge !== undefined) {
    needInteger(v, 'startedAge', p)
    if (v.started !== true) throw new Corrupt(`${p}.startedAge: only where they had started`)
    if ((v.startedAge as number) < 62 || (v.startedAge as number) > 70) throw new Corrupt(`${p}.startedAge: expected a whole age in [62, 70]`)
  }
  if (v.survivorStartAge !== undefined) {
    needInteger(v, 'survivorStartAge', p)
    if ((v.survivorStartAge as number) < 60 || (v.survivorStartAge as number) > 119) throw new Corrupt(`${p}.survivorStartAge: expected a whole age in [60, 119]`)
  }
  const since: unknown = v.savedSince
  if (since === undefined) return
  needObject(since, `${p}.savedSince`)
  const cards = Object.keys(since)
  if (cards.length === 0) throw new Corrupt(`${p}.savedSince: an empty record (absent means none)`)
  for (const card of cards) {
    if (!(PASSED_CARDS as readonly string[]).includes(card)) throw new Corrupt(`${p}.savedSince.${card}: not a card that holds the couple's figures`)
    needObject(since[card], `${p}.savedSince.${card}`)
  }
  try {
    // A couple who had not entered their spending yet held no figure to give back: Undo asks for it again, so that card alone is
    // checked as the plan holds it now.
    const held = (since as { readonly retirement?: object }).retirement
    const couple = undoPassed(o as Parameters<typeof undoPassed>[0])
    const blank = held !== undefined && !('annualSpendingReal' in held)
    const unit = held !== undefined && !('spendEntryPeriod' in held) ? { spendEntryPeriod: o.spendEntryPeriod } : {}
    checkV3Fields((blank ? withCard(couple, 'retirement', o, o.health as object) : { ...couple, ...unit }) as unknown as Obj)
  } catch (e) {
    if (e instanceof Corrupt) throw new Corrupt(`${p}.savedSince: the couple's plan it gives back: ${e.detail}`)
    throw e
  }
}

/** A mix that shifts (schema version 26): its target, then its years, whole calendar years with the start at or before the end.
 *  An end at or before the plan's first year is legal: the change is over, and the run reads none of it. */
function checkMixPath(v: unknown, p: string): void {
  if (!isObj(v)) throw new Corrupt(`${p}: expected an object`)
  checkMixPercents(v, p)
  needInteger(v, 'byYear', p)
  if (v.fromYear === undefined) return
  needInteger(v, 'fromYear', p)
  if ((v.fromYear as number) > (v.byYear as number)) throw new Corrupt(`${p}.fromYear: the change starts at or before the year it ends`)
}

/** The long-term care card's boxes (schema version 34): at least one is on, and someone has care in a care home. */
function checkCareHomeChanges(v: unknown, care: unknown, oneTime: unknown, p: string): void {
  needObject(v, p)
  if (v.stopsLiving !== undefined && v.stopsLiving !== true) throw new Corrupt(`${p}.stopsLiving: expected true, or no field`)
  if (v.stopsLiving === undefined && v.homeSale === undefined) throw new Corrupt(`${p}: no box is on (a plan with none carries no field)`)
  if (v.homeSale !== undefined) {
    needObject(v.homeSale, `${p}.homeSale`)
    needDollar(v.homeSale, 'amountReal', `${p}.homeSale`)
    checkOneTimeHomeSaleV10(v.homeSale, `${p}.homeSale`)
    refuseFields(v.homeSale, ['closed', 'year', 'name', 'nextHomeReal'], `${p}.homeSale`, 'a sale when care begins has no year of its own, and buys no next home')
    if (Array.isArray(oneTime) && oneTime.some((i) => isObj(i) && i.kind === 'homeSale')) throw new Corrupt(`${p}.homeSale: the plan already sells a home in oneTimeInflows`)
  }
  const inCareHome = Array.isArray(care) && care.some((e) => isObj(e) && (CARE_HOME_KINDS as readonly unknown[]).includes(e.kind))
  if (!inCareHome) throw new Corrupt(`${p}: nobody has care in a care home`)
}

/** Life insurance (schema version 41): one entry per person, at least one a policy, each whole. An age already reached is
 *  legal, and so is cover from a job on someone who has stopped: the policy has ended, and the run counts nothing for it. */
function checkLifeInsurance(v: unknown, peopleCount: number, path: string): void {
  needArray(v, path)
  if (v.length !== peopleCount) throw new Corrupt(`${path}: expected exactly ${peopleCount} entries (one per person)`)
  if (v.every((e) => e === null)) throw new Corrupt(`${path}: no policy (a plan with none carries no field)`)
  v.forEach((e, i) => {
    if (e === null) return
    const p = `${path}[${i}]`
    needObject(e, p)
    needDollar(e, 'amount', p)
    if (!((e.amount as number) > 0)) throw new Corrupt(`${p}.amount: expected an amount above $0`)
    needVocab(e, 'ends', LIFE_POLICY_ENDS, p)
    if (e.ends === 'age') {
      needInteger(e, 'endsAtAge', p)
      if ((e.endsAtAge as number) < 1 || (e.endsAtAge as number) > LIFE_POLICY_AGE_MAX) throw new Corrupt(`${p}.endsAtAge: expected a whole age in [1, ${LIFE_POLICY_AGE_MAX}]`)
    } else refuseFields(e, ['endsAtAge'], p, 'only a policy that ends at an age carries one')
    needBoolean(e, 'paysOther', p)
  })
}

/** One spending op's arm: checks the op's own fields, refuses the others', returns the lever's target. */
function spendingLineTarget(v: Obj, path: string): string {
  refuseFields(v, ['lineId', 'annualSpendingReal'], path, 'a line lever carries its whole line, whose id is the target')
  checkBudgetLineItemV3(v.line, `${path}.line`)
  // Required here, unlike on a plan line: an added line lands in the plan with the id it was kept under.
  return `line:${needId(v.line as Obj, 'id', `${path}.line`)}`
}
const SPENDING_OP_ARMS: Record<WhatIfSpendingOp, (v: Obj, path: string) => string> = {
  add: spendingLineTarget,
  replace: spendingLineTarget,
  remove: (v, p) => {
    refuseFields(v, ['line', 'annualSpendingReal'], p, 'a remove names its line by lineId alone')
    return `line:${needId(v, 'lineId', p)}`
  },
  // The plan's own `annualSpendingReal` check: finite, and the engine's gate judges the range (the total
  // reaches it raw, through the plan's own builders).
  total: (v, p) => {
    refuseFields(v, ['line', 'lineId'], p, 'a total carries the one figure alone')
    needFinite(v, 'annualSpendingReal', p)
    return 'total'
  },
}

/** Each one-time op's own fields (schema version 11), both directions: a move carries its year, a leave-out none. */
const ONE_TIME_OP_ARMS: Record<WhatIfOneTimeOp, (v: Obj, path: string) => void> = {
  'leave-out': (v, p) => refuseFields(v, ['year'], p, 'a leave-out carries no year'),
  move: (v, p) => needInteger(v, 'year', p),
}

/**
 * Each lever kind's arm (the table in model.ts, `WhatIfLeverFieldsV6`): checks that kind's fields and
 * returns the lever's TARGET, so a bundle holding two levers of one kind on one target is refused by
 * the caller. An exhaustive Record (insight 147): a kind added to the vocabulary fails to compile here.
 * No arm checks that a target still exists in the plan — a kept what-if may outlive the account or line
 * it names (deleted after the keep), and refusing it here would call a good plan "damaged" after an
 * ordinary edit; what a dangling target means is the apply arm's call (U14).
 */
type LeverArm = (v: Obj, path: string, peopleCount: number) => string
const LEVER_ARMS: Record<WhatIfLeverKind, LeverArm> = {
  // A calendar year (the bundle's one calendar value, KTD18); each run refuses one outside the date
  // window by name, so the codec checks the shape.
  'stop-year': (v, p) => {
    needInteger(v, 'calendarYear', p)
    return 'household'
  },
  spending: (v, p) => {
    needVocab(v, 'op', WHAT_IF_SPENDING_OPS, p)
    return SPENDING_OP_ARMS[v.op as WhatIfSpendingOp](v, p)
  },
  // The account dollars' own gate (finite, ≥ 0, ≤ the ceiling — insight 046): a deposit is summed away
  // into a contribution stream before the engine sees it. The employer overrides are optional, absent
  // meaning the plan's own fact.
  deposits: (v, p) => {
    const accountId = needId(v, 'accountId', p)
    needFinite(v, 'annualContribution', p)
    needNonNegativeDollar(v, 'annualContribution', p)
    for (const field of ['employerMatchAnnual', 'hsaEmployerAnnual'] as const) {
      if (v[field] !== undefined) {
        needFinite(v, field, p)
        needNonNegativeDollar(v, field, p)
      }
    }
    return `account:${accountId}`
  },
  // Its own rule (KTD16), stricter than an account mix's positive-sum check: each a finite percentage
  // ≥ 0, the three summing to 100.
  mix: (v, p) => {
    checkMixPercents(v, p)
    return 'household'
  },
  roth: (v, p) => {
    checkRothConversionChoiceV6(v.conversion, `${p}.conversion`)
    return 'household'
  },
  // The plan's own biconditional (custom ⟺ an order), both directions.
  'withdrawal-order': (v, p) => {
    needVocab(v, 'policy', DRAWDOWN_POLICIES, p)
    if (v.policy === 'custom') checkDrawdownOrderV3(v.drawdownOrder, `${p}.drawdownOrder`)
    else refuseFields(v, ['drawdownOrder'], p, "only meaningful when policy is 'custom' (it would not govern)")
    return 'household'
  },
  // An index into people (a dangling person is a crash at apply), and the plan's own claim-age check
  // (finite; the engine's gate judges the range — the age reaches it raw on the copy's person).
  'claim-age': (v, p, peopleCount) => {
    needInteger(v, 'personIndex', p)
    const person = v.personIndex as number
    if (person < 0 || person >= peopleCount) {
      throw new Corrupt(`${p}.personIndex: expected an index into people [0, ${peopleCount})`)
    }
    needFinite(v, 'claimAge', p)
    return `person:${person}`
  },
  'aca-subsidy': (v, p) => {
    needBoolean(v, 'enhanced', p)
    return 'household'
  },
  // Schema version 7 (U13; offered by U17's tray row): per inherited IRA, by id, the pace the account's own facts carry
  // (the same check). Its target never collides with a deposits lever's on the same id: the kind prefixes the key.
  'inherited-pace': (v, p) => {
    const accountId = needId(v, 'accountId', p)
    checkInheritedPaceV7(v.pace, `${p}.pace`)
    return `account:${accountId}`
  },
  // Schema version 11 (the one-time what-if plan's U3): per one-time item, by its id, an op in its vocabulary. A
  // leave-out carries no year and a move carries an integer calendar year, with no floor or ceiling (the one-time
  // item's own year rule: the apply arm refuses a year outside the plan's years, or one whose money may already be in
  // the balances, by name, and the codec never reads a clock — the hydrate step re-runs it on every open). Never that
  // the item still exists (a kept what-if may outlive it, §7.3). The kind prefixes the target, so it never collides.
  'one-time-inflow': (v, p) => {
    const itemId = needId(v, 'itemId', p)
    needVocab(v, 'op', WHAT_IF_ONE_TIME_OPS, p)
    ONE_TIME_OP_ARMS[v.op as WhatIfOneTimeOp](v, p)
    return `item:${itemId}`
  },
  // Schema version 15 (the reacting-spending plan's KTD11): the plan's style, a rule checked as the plan's own is, or the
  // explicit none. One per plan. Never the hold figure, a fact of the plan (R19): a lever carrying it is a writer bug.
  'spending-style': (v, p) => {
    checkSpendingStyleChoiceV15(v.choice, `${p}.choice`)
    refuseFields(v, ['holdFigureReal'], p, 'a style lever never carries the hold figure, a fact of the plan')
    return 'household'
  },
  // Schema version 19 (U21): per stock, by its ticker, how far it falls. Never that the plan still holds it (a kept
  // what-if may outlive it, §7.3: the apply arm refuses it by name).
  'stock-fall': (v, p) => {
    const ticker = needId(v, 'ticker', p)
    needVocab(v, 'to', WHAT_IF_STOCK_FALLS, p)
    return `ticker:${ticker}`
  },
  // Schema version 24: who works past the first stop, checked as the plan's own answer is, or the explicit neither. One
  // per plan. Never that both still work (a kept what-if may outlive it, §7.3: the apply arm refuses it by name).
  'later-stop': (v, p, peopleCount) => {
    const at = `${p}.choice`
    needObject(v.choice, at)
    needVocab(v.choice, 'kind', WHAT_IF_LATER_STOP_KINDS, at)
    if (v.choice.kind === 'later') checkLaterStopV16(v.choice.laterStop, peopleCount, `${at}.laterStop`)
    else refuseFields(v.choice, ['laterStop'], at, "only meaningful when kind is 'later'")
    return 'household'
  },
  // Schema version 24: the plan's own stream check, and an id: Apply writes the stream into the plan under it.
  'new-income': (v, p, peopleCount) => {
    checkIncomeStreamV3(v.stream, peopleCount, `${p}.stream`)
    needNonNegativeDollar(v.stream as Obj, 'annualRealToday', `${p}.stream`)
    return `income:${needId(v.stream as Obj, 'id', `${p}.stream`)}`
  },
  // Schema version 24: the plan's own account check, an id, and the two things that keep it honest: it opens at $0 (an
  // opening balance is money the household doesn't have), and its mix is the one typed.
  'new-account': (v, p, peopleCount) => {
    const at = `${p}.account`
    checkEnteredAccount(v.account, peopleCount, at)
    const a = v.account as Obj
    if (a.kind === 'inherited-ira') throw new Corrupt(`${at}.kind: a what-if never adds an inherited IRA`)
    if (a.valueToday !== 0) throw new Corrupt(`${at}.valueToday: an account a what-if adds opens at $0`)
    // A brokerage account with no cost basis owes a fact, and the what-if would build no run.
    if (a.basis !== (a.kind === 'brokerage' ? 0 : undefined)) throw new Corrupt(`${at}.basis: $0 on a brokerage account that opens at $0, and absent on any other`)
    if (a.manualBlend === undefined) throw new Corrupt(`${at}.manualBlend: expected the mix as typed`)
    refuseFields(a, ['ticker', 'holdings', 'yieldForm', 'depositSteps', 'depositDeducted'], at, 'an account a what-if adds carries its typed mix alone')
    return `account:${needId(a, 'id', at)}`
  },
  // Schema version 27: a higher payment, an earlier payoff year, or both, on the loan it names. Never whether the loan is
  // still there or the figure still higher (a kept what-if may outlive both, §7.3: the apply arm refuses it by name).
  loan: (v, p) => {
    const loanId = needId(v, 'loanId', p)
    if (v.monthlyPayment === undefined && v.payoffYear === undefined) throw new Corrupt(`${p}: a loan lever changes the payment, the payoff year, or both (writer bug)`)
    if (v.monthlyPayment !== undefined) {
      needDollar(v, 'monthlyPayment', p)
      if ((v.monthlyPayment as number) <= 0) throw new Corrupt(`${p}.monthlyPayment: a loan's payment is above $0`)
    }
    if (v.payoffYear !== undefined) needInteger(v, 'payoffYear', p)
    return `loan:${loanId}`
  },
  // Schema version 27: the plan's own loan check, whole.
  'new-loan': (v, p, peopleCount) => `loan:${checkLoanV14(v.loan, peopleCount, `${p}.loan`)}`,
  // Schema version 35: the plan's own purchase check, whole. Never whether its year is still in the plan's (a kept what-if
  // may outlive it, §7.3: the apply arm refuses it by name).
  'new-purchase': (v, p) => `purchase:${checkPurchaseV30(v.purchase, `${p}.purchase`)}`,
  // Schema version 47: the plan's own list check, or the explicit none.
  'set-withdrawals': (v, p, peopleCount) => {
    needObject(v.choice, `${p}.choice`)
    needVocab(v.choice, 'kind', SET_WITHDRAWALS_CHOICE_KINDS, `${p}.choice`)
    if (v.choice.kind === 'list') checkSetWithdrawals(v.choice.list, peopleCount, `${p}.choice.list`)
    else refuseFields(v.choice, ['list'], `${p}.choice`, 'none carries no list')
    return 'household'
  },
}

/** One kept what-if ({@link KeptWhatIfV6}): a non-empty id (returned, for the caller's uniqueness
 *  check), a name, and its bundle — every lever of a known kind, at most one per kind and target, and
 *  never a total beside a line lever (each line lever re-reconciles the very total a total lever sets,
 *  so the pair is two levers on one figure). An empty bundle passes: it is the plan itself. */
function checkKeptWhatIfV6(v: unknown, peopleCount: number, path: string): string {
  needObject(v, path)
  const id = needId(v, 'id', path)
  needString(v, 'name', path)
  if (v.madeForOne !== undefined && v.madeForOne !== true) throw new Corrupt(`${path}.madeForOne: expected true, or no field at all`)
  needArray(v.levers, `${path}.levers`)
  const targets = new Set<string>()
  v.levers.forEach((lever, i) => {
    const p = `${path}.levers[${i}]`
    needObject(lever, p)
    needVocab(lever, 'kind', WHAT_IF_LEVER_KINDS, p)
    const kind = lever.kind as WhatIfLeverKind
    const target = `${kind} ${LEVER_ARMS[kind](lever, p, peopleCount)}`
    if (targets.has(target)) throw new Corrupt(`${p}: a second ${kind} lever on the same target (one lever per kind and target)`)
    targets.add(target)
  })
  const lineLever = [...targets].some((t) => t.startsWith('spending line:'))
  if (targets.has('spending total') && lineLever) {
    throw new Corrupt(`${path}.levers: a spending total beside a line lever (the line lever re-reconciles the total it would set)`)
  }
  return id
}

// --- the vintage-stamp validators (ONE home each) --------------------------------------------
// Extracted at U17·S3 because the saved-recommendation record carries the SAME four stamp
// objects as its frozen era snapshot. Two hand-copied validators for one shape is the drift the
// repo refuses (insight 022's per-figure-provenance sibling: a second copy that silently accepts
// a shape the first rejects makes the two gates disagree). Each keeps its atomic-object contract
// verbatim: a PARTIAL stamp set is meaningless, so every non-additive field is required when the
// object is present, and the additive members stay optional (absent = not-comparable, quiet).

/** P3·U11 — the healthcare vintage stamp. TWO additive-optional members ride inside it (the
 *  extras-typical vintage and the Part-B-trend vintage) — a pre-unit stamp legitimately lacks
 *  each, and absence reads not-comparable, never "unchanged". */
function checkHealthcareVintageV3(v: unknown, path: string): void {
  needObject(v, path)
  needInteger(v, 'coverageYear', path)
  needString(v, 'acaStatus', path)
  needString(v, 'acaVerifiedOn', path)
  needInteger(v, 'fplGuidelineYear', path)
  needInteger(v, 'irmaaTopTierFrozenThrough', path)
  needFinite(v, 'partBStandardMonthly', path)
  if (v.medicareExtrasTypicalVintage !== undefined) needString(v, 'medicareExtrasTypicalVintage', path)
  if (v.partBTrendVintage !== undefined) needString(v, 'partBTrendVintage', path)
}

/** P3·U13 — the structured tax vintage (one atomic object — the healthcareVintage precedent). */
function checkTaxVintageV3(v: unknown, path: string): void {
  needObject(v, path)
  needInteger(v, 'taxYear', path)
  needString(v, 'legalBasis', path)
}

/** P3·U13 — the date-surface vintage (same atomic-object contract). TWO additive-optional members
 *  ride inside it: the working-years table's vintage (the pay check's U13) and the yield table's as-of
 *  date (the yearly yield build's U3, schema version 12) — a stamp minted before either table existed
 *  legitimately lacks it, and absence reads not-comparable (the clock stays quiet), never "unchanged"
 *  (the healthcare sub-vintage precedent above). */
function checkDateVintageV3(v: unknown, path: string): void {
  needObject(v, path)
  needInteger(v, 'contributionYear', path)
  needString(v, 'blendSnapshotAsOf', path)
  if (v.workingYearsVintage !== undefined) needString(v, 'workingYearsVintage', path)
  if (v.yieldTableAsOf !== undefined) needString(v, 'yieldTableAsOf', path)
}

/** The state-tax vintage stamp. Each field is a serialized per-state profile (a plain string);
 *  the staleness reader diffs the household's own state's string. */
function checkStateTaxVintageV3(v: unknown, path: string): void {
  needObject(v, path)
  needString(v, 'ncProfile', path)
  needString(v, 'paProfile', path)
  needString(v, 'flProfile', path)
}

/**
 * Act-4 · U17 — the saved-recommendation record (the spec's Q5 payload; model.ts
 * {@link SavedRecommendationV3}). Written in this file's NORMAL throwing idiom — every failure is
 * a named `Corrupt` — because the TOLERANCE is the CALLER's decision, not this validator's: the
 * v3 arm wraps it in a local try/catch that DELETES the atom and continues (the one deliberate
 * divergence from the file's loud-over-silent discipline; see the call site).
 *
 * Every gate here answers a specific way the record could lie if it decoded:
 *  - `mintedAt` gets the SAME epoch-day RANGE gate as `savedAt` (insight 046): an epoch-MS value
 *    is a finite integer that silently reads as year ~55000, and "your recommendation is from
 *    the year 55000" is in-range garbage, worse than a reject.
 *  - `fingerprint` must be a NON-EMPTY string. An empty one is not a fingerprint any minter
 *    produces; leaving it would persist a value that can only ever mismatch, i.e. a record that
 *    is silently un-re-presentable forever with no named reason.
 *  - `solverCodeVersion` must be an integer ≥ 1 — the engine's own shape contract (a monotone
 *    integer, never a float/sentinel). A 0 or a float means the writer violated it.
 *  - the action's custom-order BICONDITIONAL is enforced in BOTH directions (the
 *    `scenario.drawdownOrder` precedent): 'custom' with no order names no strategy, and an order
 *    riding a named policy would silently NOT govern.
 *  - `subTenthCollapse` rides a SECOND biconditional, on `grade`, also in both directions. It
 *    lives inside the engine's `GradeResult`, so a qualifier with no grade is UNPRODUCIBLE — and
 *    requiring it unconditionally would force the withheld-grade writer to invent a `false`, the
 *    structurally-dormant disclosure fed from an empty default that solve.ts's phasing law names.
 *  - `noDollarRegister` is REQUIRED and un-derivable record-side (model.ts spells out why): it is
 *    the only carrier of "the live surface refused to make a dollar claim at all", so a decoder
 *    that defaulted it would let a card re-tell a refusal as an active switch.
 *  - ALL FIVE ERA FIELDS ARE REQUIRED — no presence guard anywhere in the era block. The
 *    scenario-level stamps' absent-is-quiet contract does NOT transplant (model.ts
 *    {@link SavedRecommendationEraV3} names the premise and where it fails): a record is born
 *    after all four stamps exist, so absence is a minter bug that would pin `rulesMoved: false`
 *    forever. Refusing it here is the fail-CLOSED direction — the record drops, the plan opens.
 */
function checkSavedRecommendationV3(v: unknown, path: string): void {
  needObject(v, path)
  needInteger(v, 'mintedAt', path)
  const mintedAt = v.mintedAt as number
  if (mintedAt < SAVED_AT_EPOCH_DAY_MIN || mintedAt > SAVED_AT_EPOCH_DAY_MAX) {
    throw new Corrupt(
      `${path}.mintedAt: ${mintedAt} outside the epoch-day range [${SAVED_AT_EPOCH_DAY_MIN}, ${SAVED_AT_EPOCH_DAY_MAX}] (an epoch-ms value silently reads as a far-future year)`,
    )
  }
  needString(v, 'fingerprint', path)
  if ((v.fingerprint as string).length === 0) {
    throw new Corrupt(`${path}.fingerprint: expected a non-empty solver-run identity (an empty one can only ever mismatch)`)
  }
  needInteger(v, 'solverCodeVersion', path)
  if ((v.solverCodeVersion as number) < 1) {
    throw new Corrupt(`${path}.solverCodeVersion: expected the engine's monotone integer ≥ 1`)
  }
  needVocab(v, 'goal', RECOMMENDATION_GOALS, path)

  const actionPath = `${path}.action`
  const action = v.action
  needObject(action, actionPath)
  needString(action, 'candidateId', actionPath)
  if ((action.candidateId as string).length === 0) {
    throw new Corrupt(`${actionPath}.candidateId: expected a non-empty solver candidate id`)
  }
  needVocab(action, 'policy', DRAWDOWN_POLICIES, actionPath)
  if (action.policy === 'custom' && action.drawdownOrder === undefined) {
    throw new Corrupt(`${actionPath}.drawdownOrder: required when policy is 'custom'`)
  }
  if (action.drawdownOrder !== undefined) {
    if (action.policy !== 'custom') {
      throw new Corrupt(`${actionPath}.drawdownOrder: only meaningful when policy is 'custom' (it would not govern)`)
    }
    checkDrawdownOrderV3(action.drawdownOrder, `${actionPath}.drawdownOrder`)
  }
  // Schema version 6: the winner's Roth plan, so the rail can run the recommendation (R22). OPTIONAL —
  // a record minted before version 6 lacks it, and absence means "not recorded", never "converts
  // nothing" (that is the explicit none). §7.3, from a version-5 copy's side: (a) no — no version-5
  // reader re-enacts a conversion from the record (its one reader compares `candidateId`); (b) no — an
  // unknown action key passes; (c) no — the record rides `...draft`, minted once. Additive alone; it
  // rides the ids' bump. (Under a disk label below 6 the 5 → 6 step drops the record before this runs.)
  if (action.rothConversion !== undefined) {
    checkRothConversionChoiceV6(action.rothConversion, `${actionPath}.rothConversion`)
  }

  const verdictPath = `${path}.verdict`
  const verdict = v.verdict
  needObject(verdict, verdictPath)
  // ABSENT grade = WITHHELD (the B-floor refusal / no runner-up) — the burned/062 sentinel.
  // A PRESENT one must be in the mirrored vocabulary; an out-of-vocab letter is corruption, never
  // coerced to the conservative 'coin-flip' (a fabricated reading the run never made).
  if (verdict.grade !== undefined) needVocab(verdict, 'grade', SAVED_RECOMMENDATION_GRADES, verdictPath)
  // THE QUALIFIER'S BICONDITIONAL, both directions (the drawdownOrder-iff-'custom' idiom above).
  if (verdict.grade !== undefined) {
    needBoolean(verdict, 'subTenthCollapse', verdictPath)
  } else if (verdict.subTenthCollapse !== undefined) {
    throw new Corrupt(
      `${verdictPath}.subTenthCollapse: only meaningful when a grade is present (it lives inside the engine's GradeResult — a qualifier with nothing to qualify is unproducible)`,
    )
  }
  needBoolean(verdict, 'noChange', verdictPath)
  needBoolean(verdict, 'surplusRegime', verdictPath)
  needBoolean(verdict, 'noDollarRegister', verdictPath)

  const eraPath = `${path}.era`
  const era = v.era
  needObject(era, eraPath)
  // ALL FIVE, NO PRESENCE GUARD (see the header). An absent stamp here is not a pre-unit vault —
  // it is a minter that failed to snapshot the era, and tolerating it would pin every rulebook
  // clock quiet forever on a record that then re-presents as CURRENT.
  needString(era, 'appDefaultVersion', eraPath)
  checkTaxVintageV3(era.taxVintageDetail, `${eraPath}.taxVintageDetail`)
  checkStateTaxVintageV3(era.stateTaxVintage, `${eraPath}.stateTaxVintage`)
  checkHealthcareVintageV3(era.healthcareVintage, `${eraPath}.healthcareVintage`)
  checkDateVintageV3(era.dateVintage, `${eraPath}.dateVintage`)
}

/**
 * VALIDATE A RECORD AT THE MINT — the seam that keeps an invalid record out of the draft entirely.
 *
 * THE PROBLEM IT SOLVES. The record is the ONE atom `decodeScenario` drops non-fatally, and that
 * tolerance is charter'd for the READ side ("a household's plan must never become unopenable
 * because its recommendation memory went bad"). On the WRITE side the same tolerance is a trap:
 * whatever `scenarioFromDraft` does about a dropped atom, it is already choosing between two bad
 * outcomes — save the plan and lose the record silently, or refuse the save and strand the
 * household's real edits over a defect in OUR minting code. Neither is good, because BOTH are
 * downstream of the actual mistake.
 *
 * The actual mistake is letting an invalid record onto the draft in the first place. S5's save
 * gesture mints this record from a solve payload we control, so it can — and per the obligation
 * recorded on {@link SaveReady} MUST — validate its own mint HERE, before the record ever touches
 * the draft. Then the write-side drop is unreachable by construction rather than handled by a
 * consolation prize.
 *
 * Same validator as the decode path (never a parallel copy that could drift — the whole reason
 * `scenarioFromDraft` round-trips the codec instead of hand-rolling a save gate), just returned
 * rather than thrown, because a mint-time refusal is a control-flow decision at the caller and not
 * a corrupt-vault event.
 */
export function validateSavedRecommendation(
  record: unknown,
): { readonly ok: true } | { readonly ok: false; readonly detail: string } {
  try {
    checkSavedRecommendationV3(record, 'savedRecommendation')
    return { ok: true }
  } catch (e) {
    if (e instanceof Corrupt) return { ok: false, detail: e.detail }
    throw e
  }
}

/** Returns the NON-FATAL DROPS (`ScenarioDecode.droppedAtoms`) — empty when the whole payload was
 *  accepted intact. Everything else still throws {@link Corrupt}; only the atoms enumerated at the
 *  bottom of this function are ever tolerated, and each one REPORTS itself on the way out. */
function checkV3Fields(o: Obj): string[] {
  const droppedAtoms: string[] = []
  needArray(o.people, 'scenario.people')
  if (o.people.length === 0) throw new Corrupt('scenario.people: must not be empty')
  o.people.forEach((p, i) => checkPersonV3(p, `people[${i}]`))
  const peopleCount = o.people.length
  needArray(o.enteredAccounts, 'scenario.enteredAccounts')
  o.enteredAccounts.forEach((a, i) => checkEnteredAccount(a, peopleCount, `enteredAccounts[${i}]`))
  needUniqueIds(o.enteredAccounts, 'enteredAccounts')
  needObject(o.tickerClassifications, 'scenario.tickerClassifications')
  for (const [k, val] of Object.entries(o.tickerClassifications)) {
    checkTickerClassification(val, `tickerClassifications.${k}`)
  }
  checkHealthIntakeV3(o.health, 'scenario.health')
  needFinite(o, 'annualSpendingReal', 'scenario')
  needVocab(o, 'spendEntryPeriod', SPEND_ENTRY_PERIODS, 'scenario')
  needFinite(o, 'survivorSpendingRatio', 'scenario')
  needVocab(o, 'drawdownPolicy', DRAWDOWN_POLICIES, 'scenario')
  needVocab(o, 'filing', FILING_STATUSES, 'scenario')
  needInteger(o, 'startCalendarYear', 'scenario')
  needString(o, 'taxVintage', 'scenario')
  needString(o, 'appDefaultVersion', 'scenario')
  // The persisted seed carries the bit-identical reproduction contract — a non-integer means the
  // writer violated it: corruption, not a value (same rule as v1/v2).
  needInteger(o, 'seed', 'scenario')
  needArray(o.incomeStreams, 'scenario.incomeStreams')
  o.incomeStreams.forEach((s, i) => checkIncomeStreamV3(s, peopleCount, `incomeStreams[${i}]`))
  needUniqueIds(o.incomeStreams, 'incomeStreams')
  // P3·U9 budget — ADDITIVE-OPTIONAL within v3 (the hsa/contributions tolerant-reader
  // precedent): a pre-U9 vault simply lacks the field and passes; a PRESENT field must
  // be a fully-valid line-item array (an unvalidated field passing the tolerant reader
  // silently is the one place shape drift can hide — burned/063).
  if (o.budget !== undefined) {
    needArray(o.budget, 'scenario.budget')
    o.budget.forEach((b, i) => checkBudgetLineItemV3(b, `budget[${i}]`))
    needUniqueIds(o.budget, 'budget')
  }
  // P3·U10 — the Roth-conversion lever (additive-optional, same precedent).
  if (o.rothConversion !== undefined) {
    checkRothConversionPlanV3(o.rothConversion, 'scenario.rothConversion')
  }
  // P3·U10 — the custom-order biconditional (the retirementAge-biconditional precedent:
  // both directions, so a mismatched pair is unrepresentable-persisted). 'custom' with no
  // order would reach the engine only to be rejected as indeterminate; an order riding a
  // named policy would silently NOT govern — both are writer bugs, named here.
  if (o.drawdownPolicy === 'custom' && o.drawdownOrder === undefined) {
    throw new Corrupt("scenario.drawdownOrder: required when drawdownPolicy is 'custom'")
  }
  if (o.drawdownOrder !== undefined) {
    if (o.drawdownPolicy !== 'custom') {
      throw new Corrupt("scenario.drawdownOrder: only meaningful when drawdownPolicy is 'custom' (it would not govern)")
    }
    checkDrawdownOrderV3(o.drawdownOrder, 'scenario.drawdownOrder')
  }
  // P3·U11 — the enhanced-subsidy regime toggle (additive-optional). PRESENCE-KEYED with the
  // literal `true`: the writer strips the key on revert, so a persisted `false` (or any other
  // value) is a writer bug named loud — never a silently-ignored slot that would desync the
  // sheet's face from the engine's regime.
  if (o.enhancedSubsidies !== undefined && o.enhancedSubsidies !== true) {
    throw new Corrupt('scenario.enhancedSubsidies: expected the literal true (absence IS the reverted regime — false is written as absence)')
  }
  // The ask-for-Medicare-extras payment fork (wf_efc6ece2-675 — additive-optional). WHEN
  // PRESENT: exactly one entry per person, each kind-discriminated with BOTH biconditionals
  // enforced in BOTH directions (monthly iff 'entered'; adoptionVintage iff 'typical') — a
  // mismatched pair is unrepresentable-persisted (the drawdownOrder precedent). The 'entered'
  // dollar runs the STRICT gate (needFinite → needNonNegativeDollar): a negative extras
  // premium inside the funding sum is the insight-046 optimistic class the engine cannot
  // backstop; the siblings' optFinite / finite-only checkFiniteArray are deliberately NOT
  // reused (the spec's ship gate names this trap).
  if (o.medicareExtrasByPerson !== undefined) {
    const path = 'scenario.medicareExtrasByPerson'
    needArray(o.medicareExtrasByPerson, path)
    if (o.medicareExtrasByPerson.length !== peopleCount) {
      throw new Corrupt(`${path}: expected exactly ${peopleCount} entries (one per person)`)
    }
    o.medicareExtrasByPerson.forEach((e, i) => {
      const p = `${path}[${i}]`
      needObject(e, p)
      needVocab(e, 'kind', MEDICARE_EXTRAS_KINDS, p)
      if (e.kind === 'entered') {
        needFinite(e, 'monthly', p)
        needNonNegativeDollar(e, 'monthly', p)
      } else if (e.monthly !== undefined) {
        throw new Corrupt(`${p}.monthly: only meaningful when kind is 'entered' (it would not price — writer bug)`)
      }
      if (e.kind === 'typical') {
        needString(e, 'adoptionVintage', p)
      } else if (e.adoptionVintage !== undefined) {
        throw new Corrupt(`${p}.adoptionVintage: only meaningful when kind is 'typical' (no adoption occurred — writer bug)`)
      }
    })
  }
  // The retirement state (the state-tax unit; additive-optional). needVocab against the SINGLE-
  // SOURCED STATE_ROSTER (model.ts) inside the tolerant-reader guard: a pre-unit vault lacks the
  // key and passes unchanged. An out-of-vocab string is corruption named LOUD (never silently
  // treated as 'elsewhere' — a typo'd 'NC' silently unpriced would UNDERSTATE tax for a household
  // that meant a priced state, the calm-but-wrong direction). 'elsewhere' is an EXPLICIT member —
  // a chosen "somewhere else" persists as a fact, distinct from never-asked ABSENT (not a
  // strip-on-revert field: it is never collapsed to absence).
  if (o.retirementState !== undefined) {
    needVocab(o, 'retirementState', STATE_ROSTER, 'scenario')
  }
  // P3·U11 — the healthcare vintage stamp (additive-optional; one atomic object — a partial
  // stamp set is meaningless, so every field is required when the object is present; TWO
  // additive-optional members ride inside it — the extras-typical vintage (the extras unit)
  // and the Part-B-trend vintage (the trend unit) — a pre-unit stamp legitimately lacks each,
  // and absence reads not-comparable, never "unchanged").
  if (o.healthcareVintage !== undefined) {
    checkHealthcareVintageV3(o.healthcareVintage, 'scenario.healthcareVintage')
  }
  // P3·U13 — the save wall-time anchor (additive-optional). RANGE-gated, not merely
  // finite (insight 046): an epoch-MILLISECOND value here is a finite integer that would
  // silently read as year ~55000 — in-range garbage is worse than a reject.
  if (o.savedAt !== undefined) {
    const sa = o.savedAt
    if (!isFiniteNumber(sa) || !Number.isInteger(sa)) {
      throw new Corrupt('scenario.savedAt: expected an integer epoch-day')
    }
    if (sa < SAVED_AT_EPOCH_DAY_MIN || sa > SAVED_AT_EPOCH_DAY_MAX) {
      throw new Corrupt(
        `scenario.savedAt: ${sa} outside the epoch-day range [${SAVED_AT_EPOCH_DAY_MIN}, ${SAVED_AT_EPOCH_DAY_MAX}] (an epoch-ms value silently reads as a far-future year)`,
      )
    }
  }
  // P3·U13 — the structured tax vintage (additive-optional; one atomic object — a partial
  // stamp set is meaningless, the healthcareVintage precedent).
  if (o.taxVintageDetail !== undefined) {
    checkTaxVintageV3(o.taxVintageDetail, 'scenario.taxVintageDetail')
  }
  // P3·U13 — the date-surface vintage (additive-optional; same atomic-object contract).
  if (o.dateVintage !== undefined) {
    checkDateVintageV3(o.dateVintage, 'scenario.dateVintage')
  }
  // The state-tax vintage stamp (the state-tax unit; additive-optional; one atomic object — a
  // partial stamp set is meaningless, so every field is required when the object is present; the
  // healthcareVintage/taxVintageDetail precedent). Each field is a serialized per-state profile
  // (a plain string); the staleness reader diffs the household's own state's string.
  if (o.stateTaxVintage !== undefined) {
    checkStateTaxVintageV3(o.stateTaxVintage, 'scenario.stateTaxVintage')
  }
  // Act-4 · U15 — the recommender's chosen Tier-2 goal (additive-optional). needVocab against the
  // SINGLE-SOURCED RECOMMENDATION_GOALS (model.ts) inside the tolerant-reader guard: a pre-U15
  // vault lacks the key and passes unchanged (ABSENCE is the explicit unset sentinel — burned/062,
  // never a default goal). An out-of-vocab string is corruption named LOUD — never silently coerced
  // to a default goal (fabricating a goal the user never picked is the calm-but-wrong shape).
  if (o.chosenGoal !== undefined) {
    needVocab(o, 'chosenGoal', RECOMMENDATION_GOALS, 'scenario')
  }
  // The assumed heir bracket (additive-optional; absence = took our default, never a seeded 0.24).
  // RANGE-GATED, not merely finite, and the upper bound is EXCLUSIVE: `afterTaxBequestPerPath`
  // throws outside [0, 1), and a persisted `24` — a percent where a fraction belongs — is finite
  // and would pass a finiteness check, then detonate inside the engine one beat later. This codec
  // is the ONLY [0,1) gate on the restore path (the panel's closed vocabulary cannot express an
  // out-of-range value, so intake never needs a sanity rule for it). `needUnitFraction` is
  // deliberately NOT reused: it admits 1, which throws.
  if (o.heirBracket !== undefined) {
    needFinite(o, 'heirBracket', 'scenario')
    const hb = o.heirBracket as number
    if (hb < 0 || hb >= 1) {
      throw new Corrupt(`scenario.heirBracket: expected a fraction in [0, 1) (got ${hb})`)
    }
  }
  // The pay check's W, what a year costs while someone still works (`docs/plans/features/
  // working-year-pay-check-build-spec.md` KTD4; it landed additive-optional within version 3, the
  // heirBracket precedent, and the schema-v4 bump of 2026-10-31 is what makes a copy built before W
  // refuse a plan carrying it — the header). One kind-discriminated object over a CLOSED vocabulary. On the restore path
  // every check below is this codec's alone: the engine's `validateParams` sees only the figure
  // (through `buildDateInput`), never the kind, the period or the reading.
  //  · `stateTaxReading` is required on BOTH kinds: it is what makes a change of state stale the
  //    answer (R4), so a missing one would read "never stale" forever. Its vocabulary is the
  //    persisted one, never the engine's `StateBaseSystem` names (`federal-agi-derived` is refused).
  //  · The kind's figure (confirmed → `quotedReal`, entered → `amountReal`, both ANNUAL real $) runs
  //    finite FIRST, then > 0, then ≤ the ceiling — the `checkRothConversionPlanV3` shape, NOT the
  //    extras' `needNonNegativeDollar`, which admits 0. KTD4 refuses ≤ 0: intake never commits an
  //    entered $0 (`working-cost-zero`) and never mints a confirmed $0 quote, so a present ≤ 0 figure
  //    is a writer bug. The ceiling is insight 046 (finiteness is not range): the engine's own W bound
  //    (R19) would otherwise throw at run time instead of this decode failing calm.
  //  · The other kind's fields are refused (the extras biconditional, both directions): a `confirmed`
  //    carrying `amountReal` or `entryPeriod`, or an `entered` carrying `quotedReal`, is a mismatched
  //    pair no writer emits. An UNKNOWN extra key still passes (the tolerant reader, header).
  //  · `entered` requires its `entryPeriod`, the unit the figure was typed in (display only, KTD4).
  //  · The keep stamp `keptOverQuoteReal` (build 2's KTD10, R13) is OPTIONAL on `entered` — absent is a
  //    typed figure, a real population — and refused on `confirmed`, where no writer mints it. Present,
  //    it runs finite, then > 0, then ≤ the ceiling, like the figures: it records the quote a stale
  //    yes was kept over, and a keep never mints one off a $0 quote. Added inside label 4 under a new
  //    name, so a copy built before it reads the key as unknown (the line above) and opens the plan.
  if (o.workingYearCost !== undefined) {
    const p = 'scenario.workingYearCost'
    const w = o.workingYearCost
    needObject(w, p)
    needVocab(w, 'kind', WORKING_YEAR_COST_KINDS, p)
    needVocab(w, 'stateTaxReading', WORKING_YEAR_STATE_TAX_READINGS, p)
    const confirmed = w.kind === 'confirmed'
    const figure = confirmed ? 'quotedReal' : 'amountReal'
    needFinite(w, figure, p)
    if ((w[figure] as number) <= 0) {
      throw new Corrupt(`${p}.${figure}: must be > 0 (a $0 answer is refused at intake, never persisted)`)
    }
    needAtMostMaxDollar(w, figure, p)
    if (confirmed) {
      if (w.amountReal !== undefined) {
        throw new Corrupt(`${p}.amountReal: only meaningful when kind is 'entered' (writer bug)`)
      }
      if (w.entryPeriod !== undefined) {
        throw new Corrupt(`${p}.entryPeriod: only meaningful when kind is 'entered' (writer bug)`)
      }
      if (w.keptOverQuoteReal !== undefined) {
        throw new Corrupt(`${p}.keptOverQuoteReal: only meaningful when kind is 'entered' (writer bug)`)
      }
      if (w.premiumsReal !== undefined) {
        throw new Corrupt(`${p}.premiumsReal: only meaningful when kind is 'entered' (writer bug)`)
      }
      if (w.pretaxPremiumsByPerson !== undefined) {
        throw new Corrupt(`${p}.pretaxPremiumsByPerson: only meaningful when kind is 'entered' (writer bug)`)
      }
      if (w.itemized !== undefined) {
        throw new Corrupt(`${p}.itemized: only meaningful when kind is 'entered' (writer bug)`)
      }
    } else {
      if (w.quotedReal !== undefined) {
        throw new Corrupt(`${p}.quotedReal: only meaningful when kind is 'confirmed' (writer bug)`)
      }
      needVocab(w, 'entryPeriod', SPEND_ENTRY_PERIODS, p)
      if (w.keptOverQuoteReal !== undefined) {
        needFinite(w, 'keptOverQuoteReal', p)
        if ((w.keptOverQuoteReal as number) <= 0) {
          throw new Corrupt(`${p}.keptOverQuoteReal: must be > 0 (a keep never stamps a $0 quote)`)
        }
        needAtMostMaxDollar(w, 'keptOverQuoteReal', p)
      }
      // The health premiums inside the figure (schema version 20): 0 is an answer, and the rest, the spending, is above
      // $0. An answer in two parts was typed, so it never carries a keep's stamp.
      if (w.premiumsReal !== undefined) {
        needDollar(w, 'premiumsReal', p)
        if ((w.premiumsReal as number) >= (w.amountReal as number)) {
          throw new Corrupt(`${p}.premiumsReal: must be below amountReal (the spending part is above $0)`)
        }
        if (w.keptOverQuoteReal !== undefined) {
          throw new Corrupt(`${p}.premiumsReal: never beside keptOverQuoteReal (a figure kept from a yes has no parts)`)
        }
      }
      checkPretaxPremiums(w, p)
      // The spending line by line (schema version 22). The engine reads the total alone, so nothing after this would ever
      // see a bad line: each part is checked here, and the parts must come to the total.
      if (w.itemized !== undefined) {
        const at = `${p}.itemized`
        needObject(w.itemized, at)
        const lines: unknown = w.itemized.lines
        if (!Array.isArray(lines) || lines.length === 0) throw new Corrupt(`${at}.lines: expected at least one line (one figure is written as absence)`)
        lines.forEach((line: unknown, i) => {
          needObject(line, `${at}.lines[${i}]`)
          checkLineAmount(line, `${at}.lines[${i}]`)
        })
        needDollar(w.itemized, 'medicalReal', at)
        if (w.premiumsReal === undefined) throw new Corrupt(`${at}: never without premiumsReal (the premiums are asked beside the lines)`)
        const sum = itemizedWorkingCostReal(w.itemized as unknown as WorkingCostItemizedV22, w.premiumsReal as number)
        if (!sameYearlyTotal(sum, w.amountReal as number)) {
          throw new Corrupt(`${at}: the lines, the medical costs and the premiums must add up to amountReal`)
        }
      }
    }
  }
  // The same card started and not finished (added inside schema version 23, with no step; his sit-down's note 34). Passed
  // beside a finished answer too: a copy from before this field finishes the card and carries this along, and the answer
  // wins (`startedWorkingCost`).
  if (o.workingYearCostStarted !== undefined) {
    const p = 'scenario.workingYearCostStarted'
    const s = o.workingYearCostStarted
    needObject(s, p)
    needVocab(s, 'entryPeriod', SPEND_ENTRY_PERIODS, p)
    const figures = ['spendingReal', 'medicalReal', 'premiumsReal'].filter((f) => s[f] !== undefined)
    for (const f of figures) needDollar(s, f, p)
    checkPretaxPremiums(s, p)
    if (s.lines !== undefined) {
      if (!Array.isArray(s.lines) || s.lines.length === 0) throw new Corrupt(`${p}.lines: expected at least one line (none is written as absence)`)
      s.lines.forEach((line: unknown, i) => {
        needObject(line, `${p}.lines[${i}]`)
        checkLineAmount(line, `${p}.lines[${i}]`)
      })
    }
    if (figures.length === 0 && s.lines === undefined) throw new Corrupt(`${p}: holds nothing typed (write its absence instead)`)
    if (s.spendingReal !== undefined && (s.lines !== undefined || s.medicalReal !== undefined)) {
      throw new Corrupt(`${p}.spendingReal: never beside the line-by-line parts (writer bug)`)
    }
  }
  // Build 2's left-over answer (`docs/plans/features/working-year-surplus-build-spec.md` R1, R2, KTD1),
  // the field the schema-v5 bump exists for. One kind-discriminated object over a CLOSED vocabulary,
  // optional, and ABSENT is the unanswered state: the codec writes nothing for it and reads nothing
  // into it (never a token, never `?? 'spent'`).
  //  · `saved` requires `quotedReal`, the whole-dollar year-0 Left over the reply was given against:
  //    finite FIRST (insight 010), then an INTEGER (the face prints whole dollars and stores what it
  //    printed), then at least 1 (the question is never asked below a printed $1, R5), then at most the
  //    ceiling (insight 046 — the engine's own `validateParams` refusal would otherwise fire at run
  //    time instead of this decode failing calm).
  //  · `spent` and `not-sure` refuse a `quotedReal` (the biconditional, both directions): no writer
  //    stores a figure with them.
  //  · Accepted whether or not W is present (R2): the answer is held through a W clear and stays inert
  //    until W is fresh again (U7), so a plan without W carrying it is a real shape.
  //  · An UNKNOWN extra key still passes (the tolerant reader, header).
  if (o.workingYearLeftOver !== undefined) {
    const p = 'scenario.workingYearLeftOver'
    const a = o.workingYearLeftOver
    needObject(a, p)
    needVocab(a, 'kind', WORKING_YEAR_LEFT_OVER_KINDS, p)
    if (a.kind === 'saved') {
      needInteger(a, 'quotedReal', p)
      if ((a.quotedReal as number) < 1) {
        throw new Corrupt(`${p}.quotedReal: must be at least 1 (the question is never asked below a printed $1)`)
      }
      needAtMostMaxDollar(a, 'quotedReal', p)
    } else if (a.quotedReal !== undefined) {
      throw new Corrupt(`${p}.quotedReal: only meaningful when kind is 'saved' (writer bug)`)
    }
  }
  // The kept what-ifs (schema version 6; the workbench plan's KTD16, KTD18), optional, ABSENT meaning
  // none kept. Every kept what-if passes `checkKeptWhatIfV6`, and no two share an id. Loud, like every
  // field but the record: a kept what-if is the household's own work, never a disposable memory.
  // §7.3, from a version-5 copy's side: (a) no — the plan's own answer never reads them (a what-if runs
  // on a copy, KTD10); (b) no — an unknown top-level key passes the tolerant reader; (c) a version-5
  // copy carries the list through `...draft` untouched, but its levers name account and line ids that
  // copy does not keep (the account check above), so the ids' bump covers them.
  if (o.keptWhatIfs !== undefined) {
    needArray(o.keptWhatIfs, 'scenario.keptWhatIfs')
    const ids = new Set<string>()
    o.keptWhatIfs.forEach((k, i) => {
      const id = checkKeptWhatIfV6(k, peopleCount, `keptWhatIfs[${i}]`)
      if (ids.has(id)) throw new Corrupt(`keptWhatIfs[${i}].id: "${id}" is already another kept what-if's id`)
      ids.add(id)
    })
  }
  // One-time money in (schema version 9, the home sale at 10; gap 5's plan, KTD10), optional, ABSENT meaning none. Every item passes
  // `checkOneTimeInflowV9`, and no two share an id. An EMPTY list decodes as none (gap 4's KTD9 accepted an empty
  // `loans` list on purpose): refusing it would send the whole saved plan to the damaged-data screen over one writer
  // slip. The writer never writes one, and the engine still refuses an empty list (its own arm, KTD2). Loud, like
  // every field but the record: an item is the household's own money.
  if (o.oneTimeInflows !== undefined) {
    needArray(o.oneTimeInflows, 'scenario.oneTimeInflows')
    const ids = new Set<string>()
    o.oneTimeInflows.forEach((item, i) => {
      const id = checkOneTimeInflowV9(item, peopleCount, `oneTimeInflows[${i}]`)
      if (ids.has(id)) throw new Corrupt(`oneTimeInflows[${i}].id: "${id}" is already another item's id`)
      ids.add(id)
    })
  }
  // Loans (schema version 14; gap 4's plan, KTD7 and KTD9), optional, ABSENT meaning none. Every loan passes
  // `checkLoanV14`, and no two share an id. An EMPTY list decodes as none (KTD9: refusing it would send the whole saved
  // plan to the damaged-data screen over one writer slip); the writers never store one. Loud, like every field but the
  // record: a loan is the household's own payment.
  if (o.loans !== undefined) {
    needArray(o.loans, 'scenario.loans')
    const ids = new Set<string>()
    o.loans.forEach((loan, i) => {
      const id = checkLoanV14(loan, peopleCount, `loans[${i}]`)
      if (ids.has(id)) throw new Corrupt(`loans[${i}].id: "${id}" is already another loan's id`)
      ids.add(id)
    })
  }
  // The spending style and the hold figure (schema version 15; the reacting-spending plan's KTD11), each optional and
  // ABSENT meaning keeps pace with inflation and not answered. The style's settings each in their one range; the hold
  // figure in its OWN range only (finite, $0 or more, under the dollar ceiling), never against the spending figure or
  // beside a budget: a legal edit elsewhere (the spending lowered, a budget taken) must never make a plan unsaveable.
  if (o.spendingStyle !== undefined) checkSpendingStyleV15(o.spendingStyle, 'scenario.spendingStyle')
  if (o.holdFigureReal !== undefined) needDollar(o, 'holdFigureReal', 'scenario')
  // Who keeps working after the first stop, and the 59½ rule (schema version 16; the separate-stops build's D8), each
  // optional. The rule is `true` or absent: a `false` would be a second spelling of no rule.
  if (o.laterStop !== undefined) checkLaterStopV16(o.laterStop, peopleCount, 'scenario.laterStop')
  // "Neither of us works longer", an answer (schema version 23): two answers to one question would leave the card saying
  // one thing and the run doing the other.
  if (o.stopTogether !== undefined) {
    if (o.stopTogether !== true) throw new Corrupt('scenario.stopTogether: expected true (not answered is written as absence)')
    if (o.laterStop !== undefined) throw new Corrupt('scenario.stopTogether: never beside laterStop (writer bug)')
  }
  if (o.retirementAccountsHeld !== undefined && o.retirementAccountsHeld !== true) {
    throw new Corrupt('scenario.retirementAccountsHeld: expected true, or no field at all')
  }
  // Each person's long-term care cost (schema version 25), optional. One entry per person; a person with a cost carries
  // dollars above $0 and whole years in range. A list where nobody has one is their answer ("no care cost"), told apart
  // from a question nobody has answered; neither reaches a run.
  if (o.longTermCareByPerson !== undefined) {
    const path = 'scenario.longTermCareByPerson'
    needArray(o.longTermCareByPerson, path)
    if (o.longTermCareByPerson.length !== peopleCount) {
      throw new Corrupt(`${path}: expected exactly ${peopleCount} entries (one per person)`)
    }
    o.longTermCareByPerson.forEach((e, i) => {
      const p = `${path}[${i}]`
      needObject(e, p)
      needVocab(e, 'kind', LONG_TERM_CARE_ENTRY_KINDS, p)
      if (e.kind === 'none') {
        if (e.yearlyCost !== undefined || e.years !== undefined) throw new Corrupt(`${p}: a person with no care cost carries no cost and no years (writer bug)`)
        return
      }
      needDollar(e, 'yearlyCost', p)
      if (!((e.yearlyCost as number) > 0)) throw new Corrupt(`${p}.yearlyCost: expected a cost above $0 (no care cost is written as kind 'none')`)
      needInteger(e, 'years', p)
      if ((e.years as number) < CARE_YEARS_MIN || (e.years as number) > CARE_YEARS_MAX) {
        throw new Corrupt(`${p}.years: expected whole years in [${CARE_YEARS_MIN}, ${CARE_YEARS_MAX}]`)
      }
    })
  }
  // The boxes beside it (schema version 34), optional.
  if (o.careHomeChanges !== undefined) checkCareHomeChanges(o.careHomeChanges, o.longTermCareByPerson, o.oneTimeInflows, 'scenario.careHomeChanges')
  // Life insurance (schema version 41), optional.
  if (o.lifeInsuranceByPerson !== undefined) checkLifeInsurance(o.lifeInsuranceByPerson, peopleCount, 'scenario.lifeInsuranceByPerson')
  // A mix that shifts (schema version 26), optional.
  if (o.mixPath !== undefined) checkMixPath(o.mixPath, 'scenario.mixPath')
  // The purchases (schema version 30), optional, ABSENT meaning none, on the loans' terms: no two share an id, and an EMPTY
  // list decodes as none.
  if (o.purchases !== undefined) {
    needArray(o.purchases, 'scenario.purchases')
    const ids = new Set<string>()
    o.purchases.forEach((purchase, i) => {
      const id = checkPurchaseV30(purchase, `purchases[${i}]`)
      if (ids.has(id)) throw new Corrupt(`purchases[${i}].id: "${id}" is already another purchase's id`)
      ids.add(id)
    })
  }
  // A Social Security cut (schema version 31), optional: a whole percent, 1 to 100 (no cut is written as absence).
  if (o.socialSecurityCutPct !== undefined) {
    needInteger(o, 'socialSecurityCutPct', 'scenario')
    const cut = o.socialSecurityCutPct as number
    if (cut < 1 || cut > 100) throw new Corrupt('scenario.socialSecurityCutPct: expected a whole percent in [1, 100], or no field at all')
  }
  // His own rates (schema version 48), optional: at least one of the three (none is written as absence).
  if (o.ownRates !== undefined) {
    const rates: unknown = o.ownRates
    needObject(rates, 'scenario.ownRates')
    let held = 0
    for (const field of Object.keys(OWN_RATE_FIELD_BOUNDS) as (keyof typeof OWN_RATE_FIELD_BOUNDS)[]) {
      const pct = rates[field]
      if (pct === undefined) continue
      held++
      const { min, max } = OWN_RATE_FIELD_BOUNDS[field]
      if (typeof pct !== 'number' || !Number.isFinite(pct) || pct < min || pct > max) throw new Corrupt(`scenario.ownRates.${field}: expected a percent in [${min}, ${max}]`)
    }
    if (held === 0) throw new Corrupt('scenario.ownRates: expected at least one rate, or no field at all')
  }
  // What investing costs a year (schema version 50), optional; 0 is an answer.
  if (o.investingCostPct !== undefined) {
    const pct: unknown = o.investingCostPct
    const { min, max } = INVESTING_COST_BOUNDS
    if (typeof pct !== 'number' || !Number.isFinite(pct) || pct < min || pct > max) throw new Corrupt(`scenario.investingCostPct: expected a percent in [${min}, ${max}]`)
  }
  if (o.passed !== undefined) checkPassed(o, 'scenario.passed')
  // The accounts he deleted (schema version 32), optional. An EMPTY list decodes as none, as `loans` does; no writer stores one.
  if (o.deletedAccounts !== undefined) {
    needArray(o.deletedAccounts, 'scenario.deletedAccounts')
    o.deletedAccounts.forEach((d, i) => checkDeletedAccount(d, `deletedAccounts[${i}]`))
  }
  // His notes (schema version 32), optional: never blank, and within the box's own limit.
  if (o.planNotes !== undefined) {
    needString(o, 'planNotes', 'scenario')
    const notes = o.planNotes as string
    if (notes.trim() === '') throw new Corrupt('scenario.planNotes: notes are never blank (leave them out instead)')
    if (notes.length > PLAN_NOTES_MAX) throw new Corrupt(`scenario.planNotes: ${notes.length} characters, over the ${PLAN_NOTES_MAX} limit`)
  }
  // What the homes he keeps are worth (schema version 40), optional: $0 is an answer.
  if (o.homeKept !== undefined) {
    needObject(o.homeKept, 'scenario.homeKept')
    needDollar(o.homeKept, 'worthReal', 'scenario.homeKept')
    needEpochDay(o.homeKept, 'asOf', 'scenario.homeKept')
  }
  if (o.retiredIncomeLeft !== undefined) needVocab(o, 'retiredIncomeLeft', RETIRED_INCOME_LEFT_KINDS, 'scenario')
  // A capital loss carried over from past years (schema version 37), optional: $0 is an answer, and any whole year is legal
  // (one that is not the plan's first year is an older figure, which the run leaves out).
  if (o.lossCarryover !== undefined) {
    needObject(o.lossCarryover, 'scenario.lossCarryover')
    needDollar(o.lossCarryover, 'amount', 'scenario.lossCarryover')
    needInteger(o.lossCarryover, 'year', 'scenario.lossCarryover')
  }
  // What they may deduct on their tax return (schema version 42), optional.
  if (o.taxDeductions !== undefined) checkTaxDeductions(o.taxDeductions, 'scenario.taxDeductions')
  // Their heirs (schema version 44), optional.
  if (o.heirs !== undefined) checkHeirs(o.heirs, 'scenario.heirs')
  // What past months cost (schema version 46), optional.
  if (o.pastSpending !== undefined) checkPastSpending(o.pastSpending, 'scenario.pastSpending')
  // The set withdrawals (schema version 47), optional.
  if (o.setWithdrawals !== undefined) checkSetWithdrawals(o.setWithdrawals, peopleCount, 'scenario.setWithdrawals')
  // ─────────────────────────────────────────────────────────────────────────────────────────
  // Act-4 · U17 — the saved-recommendation record: THE FIRST AND ONLY TOLERATED DROP IN THIS
  // CODEC, a DELIBERATE, spec-named divergence from the file's loud-over-silent discipline
  // (U17 build spec, Q5: "a corrupt/unknown record DROPS THE ATOM and keeps the model").
  //
  // WHY THE DIVERGENCE IS RIGHT HERE AND NOWHERE ELSE. Every other field in this codec is part
  // of the ANSWER: a bad `people[0].pia` or a bad budget line means the plan we would recompute
  // is not the plan that was saved, so refusing loudly (→ the terminal "data damaged" door,
  // session.ts:710-715 / 516-520) is the honest outcome. This record is a MEMORY OF A PAST
  // RECOMMENDATION — nothing in the household's plan depends on it. Bouncing the entire vault,
  // and with it every balance, budget line and date the household entered, because their saved
  // recommendation went bad would be a catastrophic over-reaction: the plan is the asset, the
  // record is a note about it.
  //
  // THE DELETE MUST MUTATE `o`, NOT MERELY "IGNORE" THE FIELD. `o` IS the object `decodeScenario`
  // casts and returns (`{ ok: true, scenario: parsed as … }`) — this codec constructs nothing. An
  // atom that is validated-and-ignored would still ride the returned scenario into
  // draftFromScenario's `...rest`, into the draft, and back onto disk at the next save: a
  // corrupt record that survives forever and re-poisons every future read. Deleting it here is
  // what makes "drops the atom" true rather than aspirational.
  //
  // ONLY `Corrupt` IS CAUGHT. A TypeError (or anything else) from a real defect in the validator
  // must stay LOUD and propagate to decodeScenario's outer catch, which re-throws it — a
  // programming error laundered into a calm dropped atom is exactly the silent-wrongness this
  // whole file exists to prevent.
  //
  // BOTH RE-THROWS ARE PINNED (2026-08-01) — this one and the outer `throw e` in decodeScenario,
  // by the single arm "a NON-Corrupt throw from INSIDE a validator ESCAPES decodeScenario" in
  // `__tests__/scenarioCodec.test.ts`; they chain, so one arm kills both mutants. They had been
  // filed as untestable ("seam-less") on the reasoning that the input is a `JSON.parse` product
  // with no getters — TRUE of the input, but the modelled failure is a defect in the VALIDATOR,
  // and `needInteger` calls `Number.isInteger`, which a value-targeted spy can make throw.
  // Do NOT re-file this branch as unreachable.
  //
  // AND THE DROP IS REPORTED, NEVER SILENT (the F-pass fix). "Tolerated" is a READ-side charter;
  // this same function is `scenarioFromDraft`'s SAVE gate, where a dropped atom means the MINTER
  // emitted an invalid record and the household would otherwise be told "Saved" about a record
  // that is not on disk. The atom name + the codec's own reason ride out on `droppedAtoms`; each
  // caller rules on it (ScenarioDecode's doc).
  if (o.savedRecommendation !== undefined) {
    try {
      checkSavedRecommendationV3(o.savedRecommendation, 'scenario.savedRecommendation')
    } catch (e) {
      if (!(e instanceof Corrupt)) throw e
      delete o.savedRecommendation
      droppedAtoms.push(`savedRecommendation: ${e.detail}`)
    }
  }
  return droppedAtoms
}

/** The path of the first plan-level field only version 6 writes (an account's or a line's id, the kept
 *  what-ifs list) — `undefined` when the plan carries none. Read by the 5 → 6 step BEFORE any field is
 *  checked, so every access is guarded; the arms judge the shapes afterwards. */
function versionSixFieldIn(o: Obj): string | undefined {
  if (o.keptWhatIfs !== undefined) return 'scenario.keptWhatIfs'
  const firstWithId = (list: unknown, path: string): string | undefined => {
    if (!Array.isArray(list)) return undefined
    const i = list.findIndex((e) => isObj(e) && e.id !== undefined)
    return i === -1 ? undefined : `${path}[${i}].id`
  }
  return firstWithId(o.enteredAccounts, 'enteredAccounts') ?? firstWithId(o.budget, 'budget')
}

/** The path of the first field only version 7 writes (an `inherited-ira` account, an account's `inherited` facts, an
 *  `inherited-pace` lever in a kept what-if) — `undefined` when the plan carries none. Read by the 6 → 7 step BEFORE any
 *  field is checked, so every access is guarded; the arms judge the shapes afterwards. */
function versionSevenFieldIn(o: Obj): string | undefined {
  if (Array.isArray(o.enteredAccounts)) {
    const i = o.enteredAccounts.findIndex((a) => isObj(a) && (a.kind === 'inherited-ira' || a.inherited !== undefined))
    if (i !== -1) {
      const a = o.enteredAccounts[i] as Obj
      return a.kind === 'inherited-ira' ? `enteredAccounts[${i}].kind` : `enteredAccounts[${i}].inherited`
    }
  }
  if (Array.isArray(o.keptWhatIfs)) {
    for (let k = 0; k < o.keptWhatIfs.length; k++) {
      const kept = o.keptWhatIfs[k]
      if (!isObj(kept) || !Array.isArray(kept.levers)) continue
      const j = kept.levers.findIndex((l) => isObj(l) && l.kind === 'inherited-pace')
      if (j !== -1) return `keptWhatIfs[${k}].levers[${j}].kind`
    }
  }
  return undefined
}

/** A budget line's two version-8 fields, in the order the 7 → 8 step looks for them. */
const BUDGET_LINE_V8_FIELDS = ['everyYears', 'growthRate'] as const

/** The path of the first field only version 8 writes (a budget line's `everyYears` or `growthRate`, on a plan line or
 *  on a kept what-if's spending `add` or `replace` lever's `line`) — `undefined` when the plan carries none. Read by
 *  the 7 → 8 step BEFORE any field is checked, so every access is guarded; the arms judge the shapes afterwards. */
function versionEightFieldIn(o: Obj): string | undefined {
  const fieldOn = (line: unknown, path: string): string | undefined => {
    if (!isObj(line)) return undefined
    const f = BUDGET_LINE_V8_FIELDS.find((name) => line[name] !== undefined)
    return f === undefined ? undefined : `${path}.${f}`
  }
  if (Array.isArray(o.budget)) {
    for (let i = 0; i < o.budget.length; i++) {
      const hit = fieldOn(o.budget[i], `budget[${i}]`)
      if (hit !== undefined) return hit
    }
  }
  if (Array.isArray(o.keptWhatIfs)) {
    for (let k = 0; k < o.keptWhatIfs.length; k++) {
      const kept = o.keptWhatIfs[k]
      if (!isObj(kept) || !Array.isArray(kept.levers)) continue
      for (let j = 0; j < kept.levers.length; j++) {
        const lever = kept.levers[j]
        if (!isObj(lever) || lever.kind !== 'spending' || (lever.op !== 'add' && lever.op !== 'replace')) continue
        const hit = fieldOn(lever.line, `keptWhatIfs[${k}].levers[${j}].line`)
        if (hit !== undefined) return hit
      }
    }
  }
  return undefined
}

/** The path of the field only version 9 writes (the one-time money list) — `undefined` when the plan carries none.
 *  Read by the 8 → 9 step BEFORE any field is checked; the list arm judges its shape afterwards. */
function versionNineFieldIn(o: Obj): string | undefined {
  return o.oneTimeInflows !== undefined ? 'scenario.oneTimeInflows' : undefined
}

/** The path of the first item only version 10 writes (a home sale on the one-time list) — `undefined` when the plan
 *  carries none. Read by the 9 → 10 step BEFORE any field is checked, so it reads the raw list with care (a list that
 *  is not an array, or an item that is not an object, is the list arm's to name afterwards). */
function versionTenFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.oneTimeInflows)) return undefined
  const at = o.oneTimeInflows.findIndex((item) => isObj(item) && item.kind === 'homeSale')
  return at === -1 ? undefined : `scenario.oneTimeInflows[${at}]`
}

/** The path of the first lever only version 11 writes (a `one-time-inflow` lever in a kept what-if) — `undefined` when
 *  the plan carries none. Read by the 10 → 11 step BEFORE any field is checked, so every access is guarded (the
 *  6 → 7 probe's kept-lever scan); the arms judge the shapes afterwards. */
function versionElevenFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (let k = 0; k < o.keptWhatIfs.length; k++) {
    const kept = o.keptWhatIfs[k]
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex((l) => isObj(l) && l.kind === 'one-time-inflow')
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}].kind`
  }
  return undefined
}

/** The path of the first field only version 12 writes (a brokerage account's 1099 figures, `yieldForm`) — `undefined`
 *  when the plan carries none. Read by the 11 → 12 step BEFORE any field is checked, so every access is guarded; the
 *  account arm judges the shape afterwards. */
function versionTwelveFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.enteredAccounts)) return undefined
  const at = o.enteredAccounts.findIndex((a) => isObj(a) && a.yieldForm !== undefined)
  return at === -1 ? undefined : `enteredAccounts[${at}].yieldForm`
}

/** The path of the first Roth plan only version 13 writes (a line plan: a plan carrying `line`, the rule
 *  `checkRothConversionPlanV3` tells the arms apart by) in any of the plan's three homes, in this order — the plan's own
 *  `rothConversion`, the saved recommendation's, a kept what-if's Roth lever — `undefined` when the plan carries none.
 *  Read by the 12 → 13 step BEFORE any field is checked, so every access is guarded; the arms judge the shapes
 *  afterwards. A choice's plan is read whatever its kind (a `none` carrying a plan is refused either way). */
function versionThirteenFieldIn(o: Obj): string | undefined {
  return rothPlansIn(o).find(([plan]) => isObj(plan) && plan.line !== undefined)?.[1].concat('.line')
}

/** Every Roth plan a raw plan holds, with its path: its own, the saved recommendation's, each kept what-if's Roth lever, in
 *  that order. Nothing is checked yet, so every access is guarded. A choice's plan is read whatever its kind. */
function rothPlansIn(o: Obj): readonly (readonly [plan: unknown, path: string])[] {
  const out: (readonly [unknown, string])[] = [[o.rothConversion, 'scenario.rothConversion']]
  const choice = (c: unknown, path: string): void => {
    if (isObj(c)) out.push([c.plan, `${path}.plan`])
  }
  const record = o.savedRecommendation
  if (isObj(record) && isObj(record.action)) choice(record.action.rothConversion, 'scenario.savedRecommendation.action.rothConversion')
  if (Array.isArray(o.keptWhatIfs)) {
    o.keptWhatIfs.forEach((kept: unknown, k) => {
      if (!isObj(kept) || !Array.isArray(kept.levers)) return
      kept.levers.forEach((lever: unknown, j) => {
        if (isObj(lever) && lever.kind === 'roth') choice(lever.conversion, `keptWhatIfs[${k}].levers[${j}].conversion`)
      })
    })
  }
  return out
}

/** The path of the field only version 14 writes (the loans list) — `undefined` when the plan carries none. Read by the
 *  13 → 14 step BEFORE any field is checked; the list arm judges its shape afterwards. */
function versionFourteenFieldIn(o: Obj): string | undefined {
  return o.loans !== undefined ? 'scenario.loans' : undefined
}

/** The path of the first field only version 15 writes (the spending style, the hold figure, or a `spending-style` lever
 *  in a kept what-if) — `undefined` when the plan carries none. Read by the 14 → 15 step BEFORE any field is checked, so
 *  every access is guarded (the 10 → 11 probe's kept-lever scan); the arms judge the shapes afterwards. */
function versionFifteenFieldIn(o: Obj): string | undefined {
  if (o.spendingStyle !== undefined) return 'scenario.spendingStyle'
  if (o.holdFigureReal !== undefined) return 'scenario.holdFigureReal'
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (let k = 0; k < o.keptWhatIfs.length; k++) {
    const kept = o.keptWhatIfs[k]
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex((l) => isObj(l) && l.kind === 'spending-style')
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}].kind`
  }
  return undefined
}

/** The path of the first field only version 16 writes (who keeps working after the first stop, or the 59½ rule) —
 *  `undefined` when the plan carries neither. Read by the 15 → 16 step BEFORE any field is checked. */
function versionSixteenFieldIn(o: Obj): string | undefined {
  if (o.laterStop !== undefined) return 'scenario.laterStop'
  return o.retirementAccountsHeld !== undefined ? 'scenario.retirementAccountsHeld' : undefined
}

/** The path of the first field only version 17 writes (an account's name, or the lines it holds) — `undefined` when the
 *  plan carries neither. Read by the 16 → 17 step BEFORE any field is checked. */
function versionSeventeenFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.enteredAccounts)) return undefined
  for (let i = 0; i < o.enteredAccounts.length; i++) {
    const a: unknown = o.enteredAccounts[i]
    if (!isObj(a)) continue
    if (a.name !== undefined) return `enteredAccounts[${i}].name`
    if (a.holdings !== undefined) return `enteredAccounts[${i}].holdings`
  }
  return undefined
}

/** The path of the first field only version 18 writes (a holdings line's own cost basis) — `undefined` when the plan
 *  carries none. Read by the 17 → 18 step BEFORE any field is checked, so a half-typed or odd line is skipped here. */
function versionEighteenFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.enteredAccounts)) return undefined
  for (let i = 0; i < o.enteredAccounts.length; i++) {
    const a: unknown = o.enteredAccounts[i]
    if (!isObj(a) || !Array.isArray(a.holdings)) continue
    const j = a.holdings.findIndex((line: unknown) => isObj(line) && line.basis !== undefined)
    if (j !== -1) return `enteredAccounts[${i}].holdings[${j}].basis`
  }
  return undefined
}

/** The path of the first field only version 19 writes (a `stock-fall` lever in a kept what-if) — `undefined` when the plan
 *  carries none. Read by the 18 → 19 step BEFORE any field is checked, so every access is guarded. */
function versionNineteenFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (let k = 0; k < o.keptWhatIfs.length; k++) {
    const kept: unknown = o.keptWhatIfs[k]
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex((l: unknown) => isObj(l) && l.kind === 'stock-fall')
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}].kind`
  }
  return undefined
}

/** The path of the first field only version 20 writes (how an account's deposits are shown, or the health premiums inside a
 *  working year's cost) — `undefined` when the plan carries neither. Read by the 19 → 20 step BEFORE any field is checked,
 *  so every access is guarded. Never a budget line's `amountPeriod`: that was added inside version 19, and a setup kept at
 *  19 may hold it. */
function versionTwentyFieldIn(o: Obj): string | undefined {
  if (Array.isArray(o.enteredAccounts)) {
    const i = o.enteredAccounts.findIndex((a: unknown) => isObj(a) && a.depositPeriod !== undefined)
    if (i !== -1) return `enteredAccounts[${i}].depositPeriod`
  }
  return isObj(o.workingYearCost) && o.workingYearCost.premiumsReal !== undefined ? 'scenario.workingYearCost.premiumsReal' : undefined
}

/** The path of the field only version 21 writes (where B9 takes the marketplace prices from) — `undefined` when the plan
 *  doesn't carry it. Read by the 20 → 21 step BEFORE any field is checked, so the access is guarded. */
function versionTwentyOneFieldIn(o: Obj): string | undefined {
  return isObj(o.health) && o.health.marketplaceArea !== undefined ? 'health.marketplaceArea' : undefined
}

/** The path of the field only version 22 writes (a working year's cost line by line) — `undefined` when the plan doesn't
 *  carry it. Read by the 21 → 22 step BEFORE any field is checked, so the access is guarded. */
function versionTwentyTwoFieldIn(o: Obj): string | undefined {
  return isObj(o.workingYearCost) && o.workingYearCost.itemized !== undefined ? 'scenario.workingYearCost.itemized' : undefined
}

/** The path of the first field only version 23 writes ("neither works longer", an income's name, how an income figure is
 *  shown) — `undefined` when the plan carries none. Read by the 22 → 23 step BEFORE any field is checked, so every access
 *  is guarded. */
function versionTwentyThreeFieldIn(o: Obj): string | undefined {
  if (o.stopTogether !== undefined) return 'scenario.stopTogether'
  if (isObj(o.laterStop) && o.laterStop.payPeriod !== undefined) return 'scenario.laterStop.payPeriod'
  const inList = (list: unknown, name: string, fields: readonly string[]): string | undefined => {
    if (!Array.isArray(list)) return undefined
    for (const [i, item] of list.entries()) {
      const field = isObj(item) ? fields.find((f) => item[f] !== undefined) : undefined
      if (field !== undefined) return `${name}[${i}].${field}`
    }
    return undefined
  }
  return inList(o.people, 'people', ['payPeriod', 'workInvestPeriod']) ?? inList(o.incomeStreams, 'incomeStreams', ['name', 'amountPeriod'])
}

/** The path of the first field only version 24 writes (an income's id, or a kept what-if's later-stop, new-income or
 *  new-account lever) — `undefined` when the plan carries none. Read by the 23 → 24 step BEFORE any field is checked, so
 *  every access is guarded. */
function versionTwentyFourFieldIn(o: Obj): string | undefined {
  if (Array.isArray(o.incomeStreams)) {
    const i = o.incomeStreams.findIndex((s: unknown) => isObj(s) && s.id !== undefined)
    if (i !== -1) return `incomeStreams[${i}].id`
  }
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (const [k, kept] of o.keptWhatIfs.entries()) {
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex((l: unknown) => isObj(l) && (l.kind === 'later-stop' || l.kind === 'new-income' || l.kind === 'new-account'))
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}].kind`
  }
  return undefined
}

/** The path of the field only version 25 writes (each person's long-term care cost) — `undefined` when the plan doesn't
 *  carry it. Read by the 24 → 25 step BEFORE any field is checked. */
function versionTwentyFiveFieldIn(o: Obj): string | undefined {
  return o.longTermCareByPerson !== undefined ? 'scenario.longTermCareByPerson' : undefined
}
/** The path of the field only version 26 writes (a mix that shifts) — `undefined` when the plan doesn't carry it. */
const versionTwentySixFieldIn = (o: Obj): string | undefined => (o.mixPath !== undefined ? 'scenario.mixPath' : undefined)

/** The path of the first field only version 27 writes (a kept what-if's loan or new-loan lever) — `undefined` when the plan
 *  carries none. Read by the 26 → 27 step BEFORE any field is checked, so every access is guarded. */
function versionTwentySevenFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (const [k, kept] of o.keptWhatIfs.entries()) {
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex((l: unknown) => isObj(l) && (l.kind === 'loan' || l.kind === 'new-loan'))
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}].kind`
  }
  return undefined
}

/** The path of the field only version 28 writes (a loan that starts later), on a loan of the plan's or in a kept what-if's
 *  new loan — `undefined` when the plan carries none. Read by the 27 → 28 step BEFORE any field is checked, so every access
 *  is guarded. */
function versionTwentyEightFieldIn(o: Obj): string | undefined {
  const later = (l: unknown): boolean => isObj(l) && l.startsThen !== undefined
  if (Array.isArray(o.loans)) {
    const i = o.loans.findIndex(later)
    if (i !== -1) return `loans[${i}].startsThen`
  }
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (const [k, kept] of o.keptWhatIfs.entries()) {
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex((l: unknown) => isObj(l) && later(l.loan))
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}].loan.startsThen`
  }
  return undefined
}

/** The path of the first field only version 29 writes (the year his typed marketplace prices are for, the day an account's
 *  balance was entered, the balances it replaced) — `undefined` when the plan carries none. Read by the 28 → 29 step BEFORE
 *  any field is checked, so every access is guarded. */
function versionTwentyNineFieldIn(o: Obj): string | undefined {
  if (isObj(o.health) && o.health.marketplaceQuoteYear !== undefined) return 'health.marketplaceQuoteYear'
  if (!Array.isArray(o.enteredAccounts)) return undefined
  for (const [i, account] of o.enteredAccounts.entries()) {
    const field = isObj(account) ? ['balanceAsOf', 'pastBalances'].find((f) => account[f] !== undefined) : undefined
    if (field !== undefined) return `enteredAccounts[${i}].${field}`
  }
  return undefined
}

/** The path of the first field only version 30 writes (the purchases, or when Retirement expenses start: on the plan's own
 *  later stop, or inside a kept what-if's later-stop lever, which versions 24 to 29 write without it) — `undefined` when
 *  the plan carries none. Read by the 29 → 30 step BEFORE any field is checked, so every access is guarded. */
function versionThirtyFieldIn(o: Obj): string | undefined {
  if (o.purchases !== undefined) return 'scenario.purchases'
  if (isObj(o.laterStop) && o.laterStop.spendingStarts !== undefined) return 'scenario.laterStop.spendingStarts'
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (const [k, kept] of o.keptWhatIfs.entries()) {
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex(
      (l: unknown) => isObj(l) && l.kind === 'later-stop' && isObj(l.choice) && isObj(l.choice.laterStop) && l.choice.laterStop.spendingStarts !== undefined,
    )
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}].choice.laterStop.spendingStarts`
  }
  return undefined
}

/** The path of the field only version 31 writes (a Social Security cut). */
const versionThirtyOneFieldIn = (o: Obj): string | undefined => (o.socialSecurityCutPct !== undefined ? 'scenario.socialSecurityCutPct' : undefined)

/** The path of the first field only version 32 writes (the accounts he deleted, his notes) — `undefined` when the plan
 *  carries neither. */
function versionThirtyTwoFieldIn(o: Obj): string | undefined {
  return ['deletedAccounts', 'planNotes'].find((f) => o[f] !== undefined)
}
/** The path of the first field only version 33 writes, or undefined. */
const versionThirtyThreeFieldIn = (o: Obj): string | undefined => (o.retiredIncomeLeft !== undefined ? 'scenario.retiredIncomeLeft' : undefined)

/** The path of the field only version 34 writes (the long-term care card's boxes) — `undefined` when the plan doesn't carry it. */
const versionThirtyFourFieldIn = (o: Obj): string | undefined => (o.careHomeChanges !== undefined ? 'scenario.careHomeChanges' : undefined)

/** The path of the first field only version 35 writes (a kept what-if's new-purchase lever) — `undefined` when the plan
 *  carries none. */
function versionThirtyFiveFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (const [k, kept] of o.keptWhatIfs.entries()) {
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex((l: unknown) => isObj(l) && l.kind === 'new-purchase')
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}]`
  }
  return undefined
}

/** The path of the field only version 36 writes (a person's birth month) — `undefined` when the plan carries none. Read by
 *  the 35 → 36 step BEFORE any field is checked, so every access is guarded. */
function versionThirtySixFieldIn(o: Obj): string | undefined {
  const i = Array.isArray(o.people) ? o.people.findIndex((p) => isObj(p) && p.birthMonth !== undefined) : -1
  return i === -1 ? undefined : `people[${i}].birthMonth`
}

/** The path of the field only version 37 writes (a capital loss carried over) — `undefined` when the plan doesn't carry it. */
const versionThirtySevenFieldIn = (o: Obj): string | undefined => (o.lossCarryover !== undefined ? 'scenario.lossCarryover' : undefined)

/** The path of the first Roth plan only version 38 writes (a list of stretches), or undefined: the three homes. Read BEFORE
 *  any field is checked, so every access is guarded. */
function versionThirtyEightFieldIn(o: Obj): string | undefined {
  return rothPlansIn(o).find(([plan]) => isObj(plan) && plan.stretches !== undefined)?.[1].concat('.stretches')
}

/** The path of the first field only version 39 writes (health cover before 65) — `undefined` when the plan carries none. Read by
 *  the 38 → 39 step BEFORE any field is checked, so every access is guarded. */
function versionThirtyNineFieldIn(o: Obj): string | undefined {
  const health = o.health
  if (!isObj(health)) return undefined
  const field = ['preMedicareCoverByPerson', 'couldJoinPlanAtWork', 'stoppedInvestmentIncome'].find((f) => health[f] !== undefined)
  return field === undefined ? undefined : `health.${field}`
}

/** The path of the first field only version 40 writes (a home he keeps, or a dated sale's next home) — `undefined`
 *  when the plan carries none. A half-typed setup climbs too, so every access is guarded. */
function versionFortyFieldIn(o: Obj): string | undefined {
  if (o.homeKept !== undefined) return 'scenario.homeKept'
  const at = Array.isArray(o.oneTimeInflows) ? o.oneTimeInflows.findIndex((i) => isObj(i) && i.nextHomeReal !== undefined) : -1
  return at === -1 ? undefined : `scenario.oneTimeInflows[${at}].nextHomeReal`
}

/** The path of the field only version 41 writes (life insurance) — `undefined` when the plan doesn't carry it. */
const versionFortyOneFieldIn = (o: Obj): string | undefined => (o.lifeInsuranceByPerson !== undefined ? 'scenario.lifeInsuranceByPerson' : undefined)

/** The path of the field only version 42 writes (what they may deduct) — `undefined` when the plan doesn't carry it. */
const versionFortyTwoFieldIn = (o: Obj): string | undefined => (o.taxDeductions !== undefined ? 'scenario.taxDeductions' : undefined)

/** The path of the field only version 43 writes (the premiums taken from pay before tax) — `undefined` when the plan doesn't
 *  carry it. Read by the 42 → 43 step BEFORE any field is checked, so every access is guarded. */
function versionFortyThreeFieldIn(o: Obj): string | undefined {
  const at = ['workingYearCost', 'workingYearCostStarted'].find((f) => isObj(o[f]) && (o[f] as Obj).pretaxPremiumsByPerson !== undefined)
  return at === undefined ? undefined : `scenario.${at}.pretaxPremiumsByPerson`
}

/** The path of the field only version 44 writes (their heirs) — `undefined` when the plan doesn't carry it. */
const versionFortyFourFieldIn = (o: Obj): string | undefined => (o.heirs !== undefined ? 'scenario.heirs' : undefined)

/** The path of the first field only version 45 writes (an account's deposits from a later year on) — `undefined` when the plan
 *  carries none. */
function versionFortyFiveFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.enteredAccounts)) return undefined
  const i = o.enteredAccounts.findIndex((a: unknown) => isObj(a) && a.depositSteps !== undefined)
  return i === -1 ? undefined : `enteredAccounts[${i}].depositSteps`
}

/** The path of the field only version 46 writes (what past months cost) — `undefined` when the plan doesn't carry it. */
const versionFortySixFieldIn = (o: Obj): string | undefined => (o.pastSpending !== undefined ? 'scenario.pastSpending' : undefined)

/** The path of the first field only version 47 writes (the set withdrawals, on the plan or in a kept what-if's lever) —
 *  `undefined` when the plan carries neither. Read BEFORE any field is checked, so every access is guarded. */
function versionFortySevenFieldIn(o: Obj): string | undefined {
  if (o.setWithdrawals !== undefined) return 'scenario.setWithdrawals'
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (const [k, kept] of o.keptWhatIfs.entries()) {
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    const j = kept.levers.findIndex((l: unknown) => isObj(l) && l.kind === 'set-withdrawals')
    if (j !== -1) return `keptWhatIfs[${k}].levers[${j}]`
  }
  return undefined
}

/** The path of the field only version 48 writes (his own rates), or `undefined`. */
const versionFortyEightFieldIn = (o: Obj): string | undefined => (o.ownRates !== undefined ? 'scenario.ownRates' : undefined)

/** The path of the first field only version 49 writes (one of the two has passed, or a kept what-if made after it), or
 *  `undefined`. Read BEFORE any field is checked, so every access is guarded. */
function versionFortyNineFieldIn(o: Obj): string | undefined {
  if (o.passed !== undefined) return 'scenario.passed'
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  const k = o.keptWhatIfs.findIndex((w: unknown) => isObj(w) && w.madeForOne !== undefined)
  return k === -1 ? undefined : `keptWhatIfs[${k}].madeForOne`
}

/** The path of the first field only version 50 writes (what investing costs, or whether a deposit is deducted), or `undefined`.
 *  Read BEFORE any field is checked, so every access is guarded. A kept what-if's own account refuses the second at every
 *  version. */
function versionFiftyFieldIn(o: Obj): string | undefined {
  if (o.investingCostPct !== undefined) return 'scenario.investingCostPct'
  if (!Array.isArray(o.enteredAccounts)) return undefined
  const i = o.enteredAccounts.findIndex((a: unknown) => isObj(a) && a.depositDeducted !== undefined)
  return i === -1 ? undefined : `enteredAccounts[${i}].depositDeducted`
}

/** The path of the first field only version 51 writes (a yearly cost typed on a home sale), in the plan's purchases or in a
 *  kept what-if's, or `undefined`. Read BEFORE any field is checked, so every access is guarded. */
function versionFiftyOneFieldIn(o: Obj): string | undefined {
  const linked = (p: unknown): string | undefined => (isObj(p) ? ['saleId', 'saleSide'].find((f) => p[f] !== undefined) : undefined)
  if (Array.isArray(o.purchases)) {
    for (const [i, p] of o.purchases.entries()) {
      const field = linked(p)
      if (field !== undefined) return `purchases[${i}].${field}`
    }
  }
  if (!Array.isArray(o.keptWhatIfs)) return undefined
  for (const [k, kept] of o.keptWhatIfs.entries()) {
    if (!isObj(kept) || !Array.isArray(kept.levers)) continue
    for (const [j, l] of kept.levers.entries()) {
      const field = isObj(l) ? linked(l.purchase) : undefined
      if (field !== undefined) return `keptWhatIfs[${k}].levers[${j}].purchase.${field}`
    }
  }
  return undefined
}

/** The path of the first field only version 52 writes (a person's pay from a later year on), or `undefined`. No kept what-if holds
 *  one. Read BEFORE any field is checked, so every access is guarded. */
function versionFiftyTwoFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.people)) return undefined
  const i = o.people.findIndex((p: unknown) => isObj(p) && p.paySteps !== undefined)
  return i === -1 ? undefined : `people[${i}].paySteps`
}

/** The path of the first field only version 53 writes (when a person plans to stop), or `undefined`. No kept what-if holds one.
 *  Read BEFORE any field is checked, so every access is guarded. */
function versionFiftyThreeFieldIn(o: Obj): string | undefined {
  if (!Array.isArray(o.people)) return undefined
  const i = o.people.findIndex((p: unknown) => isObj(p) && p.plannedStop !== undefined)
  return i === -1 ? undefined : `people[${i}].plannedStop`
}

/** THE VERSION STEPS, 3 to the current version, one label at a time. A saved plan ({@link decodeScenario}) and a setup kept
 *  in the browser ({@link climbSetupDraft}) both climb them, so a change to the saved shape carries both forward and can't
 *  reach one without the other. Moves `parsed` in place; a label outside the ladder comes back as it was. */
function climbToCurrent(parsed: Obj, onDisk: number): { readonly version: number; readonly stepDrops: string[] } {
  // The version each step hands on. A label-only step moves it (and the parsed object's own label)
  // to its literal successor; the next arm then judges it exactly as if the disk had said so.
  let version = onDisk
  // A record the 5 → 6 step drops (the record's own tolerated path), reported ahead of the field checks'.
  const stepDrops: string[] = []
  // 3 → 4, LABEL ONLY (the schema-v4 bump, 2026-10-31): the two carry the identical field set, so
  // only the discriminant moves, in place — every stamp the staleness reader diffs at unlock stays
  // as written. The LITERAL successor, never `CURRENT_SCHEMA_VERSION`: a later bump adds its own
  // 4 → 5 step after this one, and a step that jumped straight to "current" would skip it. Read
  // forever (the header). Never call such a plan "legacy" — that word already means a plan missing
  // optional fields (`staleness.ts`, `resultSave.ts`).
  if (version === 3) {
    parsed.schemaVersion = 4
    version = 4
  }
  // 4 → 5, LABEL ONLY (the schema-v5 bump, build 2's go-live, KTD6): version 5 adds one OPTIONAL
  // field, the left-over answer, so a version-4 plan is a version-5 plan with that key absent —
  // nothing is written into it (no default, no token, never `?? 'spent'`). Before the relabel, a
  // plan whose DISK label is 3 or 4 and that carries the answer is refused: no build writing those
  // labels writes it, and a copy at those labels would ignore a "saved" answer (§7.3's rule (a)),
  // so such a plan is a writer bug, named. The LITERAL successor again, never
  // `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 4) {
    if (parsed.workingYearLeftOver !== undefined) {
      throw new Corrupt(
        `scenario.workingYearLeftOver: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 5
    version = 5
  }
  // 5 → 6, LABEL ONLY (the schema-v6 bump, the workbench plan's KTD16, U9): version 6 adds three
  // OPTIONAL shapes — a stable id on each entered account and budget line, the kept what-ifs list, and
  // the saved recommendation's Roth plan — so a version-5 plan is a version-6 plan with those keys
  // absent, and the step MINTS NOTHING (ids are minted where a draft enters, `draftFromScenario`).
  // Before the relabel, a plan whose DISK label is 3 to 5 and that carries an id or the list is
  // refused: no build writing those labels writes either, so it is a writer bug, named (§7.3). A
  // record carrying the Roth plan under such a label drops instead, through the record's own
  // tolerated path (a memory never makes the plan unopenable). The LITERAL successor again, never
  // `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 5) {
    const newer = versionSixFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    const record = parsed.savedRecommendation
    if (isObj(record) && isObj(record.action) && record.action.rothConversion !== undefined) {
      delete parsed.savedRecommendation
      stepDrops.push(
        `savedRecommendation: scenario.savedRecommendation.action.rothConversion: a record saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 6
    version = 6
  }
  // 6 → 7, LABEL ONLY (the schema-v7 bump, the workbench plan's U13 — gap 3's saved shapes): version 7 adds three
  // NESTED shapes — the `inherited-ira` account kind, an account's `inherited` facts, and the `inherited-pace` lever
  // kind — so a version-6 plan is a version-7 plan holding none of them, and the step writes nothing into it. Before
  // the relabel, a plan whose DISK label is 3 to 6 and that carries any of the three is refused: no build writing
  // those labels writes one, and after the relabel the kind vocabularies would accept it, so such a plan is a writer
  // bug, named (§7.3). The LITERAL successor again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 6) {
    const newer = versionSevenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 7
    version = 7
  }
  // 7 → 8, LABEL ONLY (the schema-v8 bump, gap 4's U2): version 8 adds two OPTIONAL fields on a budget line — its
  // repeat (`everyYears`) and its own rate (`growthRate`), on a plan line and on a kept what-if's added or replacing
  // line — so a version-7 plan is a version-8 plan holding neither, and the step writes nothing into it. Before the
  // relabel, a plan whose DISK label is 3 to 7 and that carries either is refused: no build writing those labels writes
  // one, and a copy at those labels would charge the line every year at prices (§7.3's rule (a)), so such a plan is a
  // writer bug, named. The LITERAL successor again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 7) {
    const newer = versionEightFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 8
    version = 8
  }
  // 8 → 9, LABEL ONLY (gap 5's U1): version 9 adds one OPTIONAL top-level field, the one-time money list, so a
  // version-8 plan is a version-9 plan holding none, and the step writes nothing into it. Before the relabel, a plan
  // whose DISK label is 3 to 8 and that carries the list is refused: no build writing those labels writes it, and a
  // copy at those labels would run the plan without the money (§7.3's rule (a)), so such a plan is a writer bug,
  // named. The LITERAL successor again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 8) {
    const newer = versionNineFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 9
    version = 9
  }
  // 9 → 10, LABEL ONLY (gap 5's U7): version 10 adds one KIND to the one-time money list, the home sale, with its own
  // flat fields, so a version-9 plan is a version-10 plan holding no home sale, and the step writes nothing into it.
  // Before the relabel, a plan whose DISK label is 3 to 9 and that carries a home sale is refused: no build writing
  // those labels writes one, and after the relabel the kind vocabulary would accept it, so such a plan is a writer bug,
  // named (§7.3). (A list at labels 3 to 8 is refused by the 8 → 9 step first.) The LITERAL successor again, never
  // `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 9) {
    const newer = versionTenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 10
    version = 10
  }
  // 10 → 11, LABEL ONLY (the one-time what-if build's U3): version 11 adds one lever KIND a kept what-if can hold,
  // `one-time-inflow`, with its own op vocabulary, so a version-10 plan is a version-11 plan holding none, and the
  // step writes nothing into it. Before the relabel, a plan whose DISK label is 6 to 10 and that carries one is
  // refused: no build writing those labels writes it, and after the relabel the kind vocabulary would accept it, so
  // such a plan is a writer bug, named (§7.3). (Kept what-ifs at labels 3 to 5 are refused by the 5 → 6 step first.)
  // The LITERAL successor again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 10) {
    const newer = versionElevenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 11
    version = 11
  }
  // 11 → 12, LABEL ONLY (the yearly yield build's U3, KTD5): version 12 adds one NESTED optional field on a brokerage
  // account, its 1099 figures (`yieldForm`), and one optional key in the date stamp (`yieldTableAsOf`), so a version-11
  // plan is a version-12 plan holding neither, and the step writes nothing into it. Before the relabel, a plan whose
  // DISK label is 3 to 11 and that carries the form is refused: no build writing those labels writes it, and a copy at
  // those labels would drop it on save (§7.3's rule (c)), so such a plan is a writer bug, named. The LITERAL successor
  // again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 11) {
    const newer = versionTwelveFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 12
    version = 12
  }
  // 12 → 13, LABEL ONLY (gap 6's U4, the fill-to-a-line plan's KTD2): version 13 adds the Roth plan's LINE arm (`line`
  // from the closed list, the window, no amount) in each of the plan's three homes — its own `rothConversion`, the
  // saved recommendation's, a kept what-if's Roth lever — so a version-12 plan is a version-13 plan holding no line
  // plan, and the step writes nothing into it (an amount plan keeps its bytes: no discriminant is written). Before the
  // relabel, a plan whose DISK label is 3 to 12 and that carries a line plan in any home is refused: no build writing
  // those labels writes one, and after the relabel the line arm would accept it, so such a plan is a writer bug, named
  // (§7.3). (A record at labels 3 to 5 is dropped by the 5 → 6 step first, and kept what-ifs there are refused by it.)
  // The LITERAL successor again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 12) {
    const newer = versionThirteenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 13
    version = 13
  }
  // 13 → 14, LABEL ONLY (gap 4's U14, KTD9): version 14 adds one optional top-level list, the loans (`loans`), so a
  // version-13 plan is a version-14 plan holding none, and the step writes nothing into it. Before the relabel, a plan
  // whose DISK label is 3 to 13 and that carries the list is refused: no build writing those labels writes it, and a
  // copy at those labels would run the plan without the payments (§7.3's rule (a)), so such a plan is a writer bug,
  // named. The LITERAL successor again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note
  // above). Read forever.
  if (version === 13) {
    const newer = versionFourteenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 14
    version = 14
  }
  // 14 → 15, LABEL ONLY (gap 9's U5, the reacting-spending plan's KTD11): version 15 adds two optional top-level fields,
  // the spending style (`spendingStyle`) and the hold figure (`holdFigureReal`), and one lever KIND a kept what-if can
  // hold, `spending-style`, so a version-14 plan is a version-15 plan holding none, and the step writes nothing into
  // it. Before the relabel, a plan whose DISK label is 3 to 14 and that carries either field, or 6 to 14 and that
  // carries the kind, is refused: no build writing those labels writes them, and a copy at those labels would run the
  // plan with no rule (§7.3's rule (a)) and refuse the kind (rule (b)), so such a plan is a writer bug, named. (Kept
  // what-ifs at labels 3 to 5 meet the 5 → 6 step's refusal first.) The LITERAL successor again, never
  // `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 14) {
    const newer = versionFifteenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 15
    version = 15
  }
  // 15 → 16, LABEL ONLY (the separate-stops build's U4): version 16 adds two optional top-level fields, who keeps working
  // after the first stop (`laterStop`) and the 59½ rule (`retirementAccountsHeld`), so a version-15 plan is a version-16
  // plan holding neither, and the step writes nothing into it. Before the relabel, a plan whose DISK label is 3 to 15 and
  // that carries either is refused: no build writing those labels writes them, and a copy at those labels would stop both
  // people together and spend held accounts (§7.3's rule (a)), so such a plan is a writer bug, named. The LITERAL
  // successor again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 15) {
    const newer = versionSixteenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 16
    version = 16
  }
  // 16 → 17, LABEL ONLY (the account build, his sit-down's notes 2 to 6): version 17 adds two optional fields on an
  // account, its name (`name`) and the lines it holds (`holdings`), so a version-16 plan is a version-17 plan holding
  // neither, and the step writes nothing into it. Before the relabel, a plan whose DISK label is 3 to 16 and that carries
  // either is refused: no build writing those labels writes them, and a copy at those labels drops both on an account edit
  // and finds no mix on an account that lists its holdings (§7.3's rule (c)), so such a plan is a writer bug, named. The
  // LITERAL successor again, never `CURRENT_SCHEMA_VERSION` (the 3 → 4 note above). Read forever.
  if (version === 16) {
    const newer = versionSeventeenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 17
    version = 17
  }
  // 17 → 18, LABEL ONLY (his sit-down's note 8): version 18 adds one optional field on a fund or stock line, its own cost
  // basis, so a version-17 plan is a version-18 plan holding none, and the step writes nothing into it: an account whose
  // basis he typed as one total keeps it. Before the relabel, a plan whose DISK label is 3 to 17 and that carries one is
  // refused: no build writing those labels writes it, and a version-17 drawer rebuilds the lines on an account edit and
  // drops it (§7.3's rule (c)), so such a plan is a writer bug, named. The LITERAL successor again. Read forever.
  if (version === 17) {
    const newer = versionEighteenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 18
    version = 18
  }
  // 18 → 19, LABEL ONLY (U21): version 19 adds one lever kind to a kept what-if, a single stock's fall, so a version-18
  // plan is a version-19 plan holding none, and the step writes nothing into it. Before the relabel, a plan whose DISK
  // label is 3 to 18 and that carries one is refused: no build writing those labels writes it, and a version-18 reader
  // calls the unknown kind damaged (§7.3's rule (b)), so such a plan is a writer bug, named. The LITERAL successor again.
  // Read forever.
  if (version === 18) {
    const newer = versionNineteenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 19
    version = 19
  }
  // 19 → 20, LABEL ONLY (his sit-down's notes 17 and 19): version 20 adds how an account's deposits are shown and the
  // health premiums inside a working year's cost, so a version-19 plan is a version-20 plan holding neither, and the step
  // writes nothing into it: its deposits are shown by the year, and its premiums were never asked apart (absent, never 0).
  // Before the relabel, a plan whose DISK label is 3 to 19 and that carries either is refused: no build writing those
  // labels writes it, and a version-19 drawer rebuilds the account and the answer without them (§7.3's rule (c)), so such
  // a plan is a writer bug, named. The LITERAL successor again. Read forever.
  if (version === 19) {
    const newer = versionTwentyFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 20
    version = 20
  }
  // 20 → 21, LABEL ONLY (his sit-down's note 26): version 21 adds where B9 takes the marketplace prices from, so a
  // version-20 plan is a version-21 plan whose prices were typed, and the step writes nothing into it. Before the relabel, a
  // plan whose DISK label is 3 to 20 and that carries it is refused: no build writing those labels writes it, and a
  // version-20 build finds no price beside it, so it can't work the plan out (§7.3's rule (a)). The LITERAL successor again.
  // Read forever.
  if (version === 20) {
    const newer = versionTwentyOneFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 21
    version = 21
  }
  // 21 → 22, LABEL ONLY (his sit-down's note 30): version 22 adds a working year's cost line by line, so a version-21 plan
  // is a version-22 plan that gave one figure, and the step writes nothing into it. Before the relabel, a plan whose DISK
  // label is 3 to 21 and that carries the lines is refused: no build writing those labels writes them, and a version-21
  // drawer rebuilds the answer without them (§7.3's rule (c)). The LITERAL successor again. Read forever.
  if (version === 21) {
    const newer = versionTwentyTwoFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 22
    version = 22
  }
  // 22 → 23, LABEL ONLY (his sit-down's note 37): version 23 adds "neither of us works longer" as an answer, an income's
  // own name and how each income figure is shown, so a version-22 plan is a version-23 plan that gave none of them, and the
  // step writes nothing into it: a plan with no later stop opens as not answered, and runs as it did. Before the relabel, a
  // plan whose DISK label is 3 to 22 and that carries one is refused: no build writing those labels writes them, and a
  // version-22 drawer rebuilds the record without it (§7.3's rule (c)). The LITERAL successor again. Read forever.
  if (version === 22) {
    const newer = versionTwentyThreeFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 23
    version = 23
  }
  // 23 → 24, LABEL ONLY (the what-if tray's new levers): version 24 adds an income's stable id and three lever kinds to a
  // kept what-if, so a version-23 plan is a version-24 plan holding none, and the step writes nothing into it (no id is
  // minted: an income entered on the Income page carries none). Before the relabel, a plan whose DISK label is 3 to 23 and
  // that carries one is refused: no build writing those labels writes it, a version-23 reader calls the unknown kinds
  // damaged (§7.3's rule (b)), and its income drawer rebuilds the stream without the id (rule (c)), after which a kept
  // what-if would pay that income twice. The LITERAL successor again. Read forever.
  if (version === 23) {
    const newer = versionTwentyFourFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 24
    version = 24
  }
  // 24 → 25, LABEL ONLY (the build menu's Build 1): version 25 adds each person's long-term care cost, so a version-24 plan
  // is a version-25 plan with none, and the step writes nothing into it: it runs as it did. Before the relabel, a plan
  // whose DISK label is 3 to 24 and that carries the field is refused: no build writing those labels writes it. The bump
  // is owed by §7.3's rule (a): a version-24 copy would run such a plan with no care cost, a better answer than its own.
  // The LITERAL successor again. Read forever.
  if (version === 24) {
    const newer = versionTwentyFiveFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 25
    version = 25
  }
  // 25 → 26, LABEL ONLY (the shifting mix build): version 26 adds the mix the savings move to, so a version-25 plan is a
  // version-26 plan that holds today's mix for life, and the step writes nothing into it. Before the relabel, a plan whose
  // DISK label is 3 to 25 and that carries one is refused: no build writing those labels writes it, and a version-25 build
  // would run the plan on today's mix (§7.3's rule (a)). The LITERAL successor again. Read forever.
  if (version === 25) {
    const newer = versionTwentySixFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 26
    version = 26
  }
  // 26 → 27, LABEL ONLY (the what-if tray's loan levers): version 27 adds two lever kinds to a kept what-if and nothing
  // else, so a version-26 plan is a version-27 plan holding neither. Before the relabel, a plan whose DISK label is 3 to 26
  // and that carries one is refused: no build writing those labels writes it, and a version-26 reader calls the unknown kind
  // damaged (§7.3's rule (b)). The LITERAL successor again. Read forever.
  if (version === 26) {
    const newer = versionTwentySevenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 27
    version = 27
  }
  // 27 → 28, LABEL ONLY (a loan that starts later): version 28 adds one flag to a loan, so a version-27 plan is a version-28
  // plan whose loans are all owed already, and the step writes nothing into it. Before the relabel, a plan whose DISK label
  // is 3 to 27 and that carries the flag is refused: no build writing those labels writes it. The bump is owed by §7.3's
  // rule (a): a version-27 copy would charge the loan from the plan's first year. The LITERAL successor again. Read forever.
  if (version === 27) {
    const newer = versionTwentyEightFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 28
    version = 28
  }
  // 28 → 29, LABEL ONLY (the yearly update): version 29 adds the day each account's balance was entered, the balances it
  // replaced, and the year his typed marketplace prices are for, so a version-28 plan is a version-29 plan with none of
  // them, and the step writes nothing into it: a day invented here would be one nobody entered, and this step also runs on a
  // half-finished setup. Before the relabel, a plan whose DISK label is 3 to 28 and that carries one is refused: no build
  // writing those labels writes them, a version-28 drawer rebuilds the account without its two (§7.3's rule (c)), and a
  // version-28 run reads an earlier year's price as the plan's own, a better answer than its own (rule (a)). The LITERAL
  // successor again. Read forever.
  if (version === 28) {
    const newer = versionTwentyNineFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 29
    version = 29
  }
  // 29 → 30, LABEL ONLY (the spending-by-year build): version 30 adds the purchases and when Retirement expenses start, so a
  // version-29 plan is a version-30 plan with neither, and the step writes nothing into it: it runs as it did. Before the
  // relabel, a plan whose DISK label is 3 to 29 and that carries either is refused: no build writing those labels writes
  // one. The bump is owed by §7.3's rule (a): a version-29 copy would charge no purchase, a better answer than the plan's
  // own. The LITERAL successor again. Read forever.
  if (version === 29) {
    const newer = versionThirtyFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 30
    version = 30
  }
  // 30 → 31, LABEL ONLY (a Social Security cut): version 31 adds one optional percent, so a version-30 plan is a version-31
  // plan with no cut, and the step writes nothing into it. Before the relabel, a plan whose DISK label is 3 to 30 and that
  // carries it is refused: no build writing those labels writes it. The bump is owed by §7.3's rule (a): a version-30 copy
  // would count full benefits. The LITERAL successor again. Read forever.
  if (version === 30) {
    const newer = versionThirtyOneFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 31
    version = 31
  }
  // 31 → 32, LABEL ONLY (the net worth history and the notes page): a version-31 plan is a version-32 plan that deleted no
  // account and holds no notes. Before the relabel, a plan whose DISK label is 3 to 31 and that carries either is refused: no
  // build writing those labels writes them. The LITERAL successor again. Read forever.
  if (version === 31) {
    const newer = versionThirtyTwoFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 32
    version = 32
  }
  // 32 → 33, LABEL ONLY (lane G): version 33 adds one optional answer, so a version-32 plan is a version-33 plan without it.
  // Refused first where a plan labeled 3 to 32 carries it. The LITERAL successor again. Read forever.
  if (version === 32) {
    const newer = versionThirtyThreeFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 33
    version = 33
  }
  // 33 → 34, LABEL ONLY (the long-term care card's boxes): version 34 adds one optional field, so a version-33 plan is a
  // version-34 plan with no box on, and the step writes nothing into it. Before the relabel, a plan whose DISK label is 3 to
  // 33 and that carries the field is refused. The bump is owed by §7.3's rule (a): a version-33 copy would go on charging
  // the expenses. The LITERAL successor again. Read forever.
  if (version === 33) {
    const newer = versionThirtyFourFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 34
    version = 34
  }
  // 34 → 35, LABEL ONLY (a purchase as a what-if): a version-34 plan is a version-35 plan whose kept what-ifs add no
  // purchase. Before the relabel, a plan whose DISK label is 3 to 34 and that carries one is refused: no build writing those
  // labels writes it. The bump is owed by §7.3's rule (b): a version-34 copy refuses a lever kind it does not know. The
  // LITERAL successor again. Read forever.
  if (version === 34) {
    const newer = versionThirtyFiveFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 35
    version = 35
  }
  // 35 → 36, LABEL ONLY (birth months): a version-35 plan is a version-36 plan with no month given, which pays a claim
  // year its twelve months as it always did. Before the relabel, a plan whose DISK label is 3 to 35 and that carries one is
  // refused: no build writing those labels writes it. The LITERAL successor again. Read forever.
  if (version === 35) {
    const newer = versionThirtySixFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 36
    version = 36
  }
  // 36 → 37, LABEL ONLY (lane tax-b5): version 37 adds one optional figure, so a version-36 plan is a version-37 plan without
  // it. Refused first where a plan labeled 3 to 36 carries it. The LITERAL successor again. Read forever.
  if (version === 36) {
    const newer = versionThirtySevenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 37
    version = 37
  }
  // 37 → 38, LABEL ONLY (lane-roth): version 38 adds a third form of the Roth plan, a list of stretches, so a version-37 plan
  // is a version-38 plan holding none (a plan of one stretch keeps its bytes). Refused first where a plan labeled 3 to 37
  // carries one in any of the three homes. The LITERAL successor again. Read forever.
  if (version === 37) {
    const newer = versionThirtyEightFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 38
    version = 38
  }
  // 38 → 39, LABEL ONLY (health cover before 65): version 39 adds three optional answers to `health`, so a version-38 plan is a
  // version-39 plan whose people are all on the marketplace once cover at work ends, and the step writes nothing into it.
  // Before the relabel, a plan whose DISK label is 3 to 38 and that carries one is refused: no build writing those labels
  // writes it. The bump is owed by §7.3's rule (a): a version-38 copy would price a former employer's plan as marketplace
  // cover, with a discount. The LITERAL successor again. Read forever.
  if (version === 38) {
    const newer = versionThirtyNineFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 39
    version = 39
  }
  // 39 → 40, LABEL ONLY (net worth over time): version 40 adds optional fields, so a version-39 plan is a version-40 plan
  // with no home figure, and the step writes nothing into it. Before the relabel, a plan whose DISK label is 3 to 39 and
  // that carries one is refused. The bump is owed by §7.3's rule (c): a version-39 sale drawer rebuilds the sale without its
  // next home and drops it on Save. The LITERAL successor again. Read forever.
  if (version === 39) {
    const newer = versionFortyFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 40
    version = 40
  }
  // 40 → 41, LABEL ONLY (life insurance): version 41 adds one optional field, so a version-40 plan is a version-41 plan with
  // no policy, and the step writes nothing into it. Before the relabel, a plan whose DISK label is 3 to 40 and that carries
  // the field is refused. The bump is owed by §7.3's rule (a): a version-40 copy would leave the payout out of every answer.
  // The LITERAL successor again. Read forever.
  if (version === 40) {
    const newer = versionFortyOneFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 41
    version = 41
  }
  // 41 → 42, LABEL ONLY (lane tax-b5): version 42 adds one optional record, so a version-41 plan is a version-42 plan without
  // it. Refused first where a plan labeled 3 to 41 carries it. The LITERAL successor again. Read forever.
  if (version === 41) {
    const newer = versionFortyTwoFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 42
    version = 42
  }
  // 42 → 43, LABEL ONLY (the health premiums taken from pay before tax): version 43 adds one optional part to a working year's
  // cost, so a version-42 plan is a version-43 plan that never answered it, and the step writes nothing into it. Before the
  // relabel, a plan whose DISK label is 3 to 42 and that carries it is refused. The bump is owed by §7.3's rules (a) and (c): a
  // version-42 copy would tax that pay, and its next edit of the cost would drop the part. The LITERAL successor again.
  if (version === 42) {
    const newer = versionFortyThreeFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 43
    version = 43
  }
  // 43 → 44, LABEL ONLY (Estate → Flowchart): version 44 adds one optional list, so a version-43 plan is a version-44 plan
  // without it. Refused first where a plan labeled 3 to 43 carries it. The LITERAL successor again. Read forever.
  if (version === 43) {
    const newer = versionFortyFourFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 44
    version = 44
  }
  // 44 → 45, LABEL ONLY (lane savesteps): version 45 adds one optional list on an account, so a version-44 plan is a version-45
  // plan without it. Refused first where a plan labeled 3 to 44 carries one. The LITERAL successor again. Read forever.
  if (version === 44) {
    const newer = versionFortyFiveFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 45
    version = 45
  }
  // 45 → 46, LABEL ONLY: version 46 adds one optional record, so a version-45 plan is a version-46 plan without it. Refused
  // first where a plan labeled 3 to 45 carries it. The LITERAL successor again. Read forever.
  if (version === 45) {
    const newer = versionFortySixFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 46
    version = 46
  }
  // 46 → 47, LABEL ONLY (the set withdrawals): version 47 adds one optional list and one kept lever kind, so a version-46 plan
  // is a version-47 plan without them. Refused first where a plan labeled 3 to 46 carries either. The LITERAL successor again.
  // Read forever.
  if (version === 46) {
    const newer = versionFortySevenFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 47
    version = 47
  }
  // 47 → 48, LABEL ONLY (his own growth and inflation rates): version 48 adds one optional record, so a version-47 plan is a
  // version-48 plan on B9's own figures, and the step writes nothing into it. Before the relabel, a plan whose DISK label is
  // 3 to 47 and that carries it is refused. The bump is owed by §7.3's rule (a): a version-47 copy would answer on B9's
  // figures. The LITERAL successor again. Read forever.
  if (version === 47) {
    const newer = versionFortyEightFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 48
    version = 48
  }
  // 48 → 49, LABEL ONLY (one of the two has passed): version 49 adds one optional record and one optional mark on a kept
  // what-if, so a version-48 plan is a version-49 plan for two living people. Refused first where a plan labeled 3 to 48
  // carries either. The bump is owed by §7.3's rule (a): a version-48 copy would answer for two. The LITERAL successor again.
  // Read forever.
  if (version === 48) {
    const newer = versionFortyNineFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 49
    version = 49
  }
  // 49 → 50, LABEL ONLY (what investing costs, and whether an IRA deposit is deducted): version 50 adds two optional answers, so
  // a version-49 plan is a version-50 plan that gives neither. Refused first where a plan labeled 3 to 49 carries either. The
  // bump is owed by §7.3's rule (a): a version-49 copy would run without the cost, and deduct the deposit. The LITERAL successor
  // again. Read forever.
  if (version === 49) {
    const newer = versionFiftyFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 50
    version = 50
  }
  // 50 → 51, LABEL ONLY (a yearly cost typed on a home sale): version 51 adds two optional fields to a purchase, so a
  // version-50 plan is a version-51 plan whose purchases are all their own. Refused first where a plan labeled 3 to 50
  // carries either. The bump is owed by §7.3's rule (c): a version-50 copy's purchase drawer drops both on Save, and the
  // cost no longer follows the sale. The LITERAL successor again. Read forever.
  if (version === 50) {
    const newer = versionFiftyOneFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 51
    version = 51
  }
  // 51 → 52, LABEL ONLY (a person's pay from a later year on): version 52 adds one optional list to a person, so a version-51 plan
  // is a version-52 plan whose pay never changes. Refused first where a plan labeled 3 to 51 carries one. The bump is owed by
  // §7.3's rule (a): a version-51 copy pays today's figure in every working year, with nothing on screen to say so. The LITERAL
  // successor again. Read forever.
  if (version === 51) {
    const newer = versionFiftyTwoFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 52
    version = 52
  }
  // 52 → 53, LABEL ONLY (when a person plans to stop): version 53 adds one optional field to a person, so a version-52 plan is
  // a version-53 plan that types none. Refused first where a plan labeled 3 to 52 carries one. The bump is owed by §7.3's rule
  // (a): a version-52 copy would search for its own year and never say the typed one is not read. The LITERAL successor again.
  // Read forever.
  if (version === 52) {
    const newer = versionFiftyThreeFieldIn(parsed)
    if (newer !== undefined) {
      throw new Corrupt(
        `${newer}: a plan saved as version ${onDisk} cannot carry it — no build that writes version ${onDisk} writes it (writer bug)`,
      )
    }
    parsed.schemaVersion = 53
    version = 53
  }
  return { version, stepDrops }
}

/** A setup kept before the first Save (`src/store/setupDraft.ts`), climbed to the current version: the saved plan's own
 *  steps, without its field checks. Those require every fact, and a half-finished setup owes some of them. The store
 *  checks the shape; the first Save runs the whole decode. */
export function climbSetupDraft(
  raw: unknown,
): { readonly ok: true; readonly fields: Readonly<Record<string, unknown>> } | { readonly ok: false; readonly reason: 'corrupt' | 'newer-version' } {
  if (!isObj(raw) || !isFiniteNumber(raw.schemaVersion)) return { ok: false, reason: 'corrupt' }
  if (raw.schemaVersion > CURRENT_SCHEMA_VERSION) return { ok: false, reason: 'newer-version' }
  const parsed = { ...raw }
  try {
    const { version } = climbToCurrent(parsed, raw.schemaVersion)
    return version === CURRENT_SCHEMA_VERSION ? { ok: true, fields: parsed } : { ok: false, reason: 'corrupt' }
  } catch (e) {
    if (e instanceof Corrupt) return { ok: false, reason: 'corrupt' }
    throw e
  }
}

/**
 * Decode + structurally validate plaintext vault/export bytes. Never throws on bad DATA:
 * every data failure is a typed result the store maps to its calm states ("data damaged" /
 * "saved by a newer version"). A defect inside a validator (a throw that is not `Corrupt`)
 * propagates on purpose — pinned in the codec suite (the note above the tolerated drop).
 */
export function decodeScenario(bytes: Uint8Array): ScenarioDecode {
  let parsed: unknown
  try {
    parsed = JSON.parse(utf8Decoder.decode(bytes))
  } catch {
    return { ok: false, reason: 'corrupt', detail: 'plaintext is not valid JSON' }
  }
  if (!isObj(parsed)) return { ok: false, reason: 'corrupt', detail: 'plaintext is not a JSON object' }

  // The ladder discriminant — judged before ANY other field is trusted.
  const onDisk = parsed.schemaVersion
  if (!isFiniteNumber(onDisk) || !Number.isInteger(onDisk)) {
    return { ok: false, reason: 'corrupt', detail: 'scenario.schemaVersion: expected an integer' }
  }
  // "Newer" is judged first, before any arm (the `backup.ts` format-check order): the output is
  // the same for every input, and the threshold reads the one constant.
  if (onDisk > CURRENT_SCHEMA_VERSION) return { ok: false, reason: 'newer-version', got: onDisk }

  try {
    // The legacy ladders carry no tolerated atom — every field is fatal-or-fine, so their
    // `droppedAtoms` is the EMPTY LIST (the absence, spelled; never `undefined`).
    if (onDisk === 1) {
      checkV1Fields(parsed)
      return { ok: true, scenario: parsed as unknown as Scenario, droppedAtoms: [] }
    }
    if (onDisk === 2) {
      checkV2Fields(parsed)
      return { ok: true, scenario: parsed as unknown as ScenarioV2, droppedAtoms: [] }
    }
    const { version, stepDrops } = climbToCurrent(parsed, onDisk)
    if (version === CURRENT_SCHEMA_VERSION) {
      const droppedAtoms = [...stepDrops, ...checkV3Fields(parsed)]
      return { ok: true, scenario: parsed as unknown as CurrentScenario, droppedAtoms }
    }
  } catch (e) {
    if (e instanceof Corrupt) return { ok: false, reason: 'corrupt', detail: e.detail }
    throw e
  }

  // Reached by 0 and below, or by a version no arm takes — the latter only if a bump raised the
  // constant without adding its step (the ladder pin in the codec suite reds on exactly that).
  return { ok: false, reason: 'corrupt', detail: `scenario.schemaVersion: ${onDisk} is not a valid version` }
}
