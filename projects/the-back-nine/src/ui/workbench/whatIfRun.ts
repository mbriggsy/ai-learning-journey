/*
 * src/ui/workbench/whatIfRun.ts — a what-if's runs beside the plan (the workbench plan's U14, KTD10 to KTD13): the
 * request builder for one what-if slot ({@link whatIfRunFor}), and the slot runner that keeps the one-key rule
 * ({@link createWhatIfSlot}). No UI and no write path: the rail is U15.
 *
 * THE TIER (U14's timing measurement, 2026-11-23, recorded in the plan's U14 "As built" note and `docs/landmines.md`):
 * a working household's what-if runs at the date search's FINAL tier (`DATE_SEARCH_PATHS.final`, 16,000 paths) on the
 * plan's seed, so the plan's own odds are read off the committed answer's curve at the base offset, with NO run and no
 * plan-base lane: the plan cell is the pinned answer's own reading, and the what-if cell is the same statistic
 * (`offsetReading`, the curve's own per-offset producer) on the same futures. An all-retired household's what-if is the
 * spine run on its copy; the plan's side is the store's own headline, with no run.
 *
 * THE BUILDER reads only the store's committed FINAL answer (`answer.draft`, never the live draft: a run that sampled a
 * half-edited live draft would carry inputs the store never committed, insight 159) and the LIVE draft's seed (a
 * household's first answer carries none: `recompute` captures the draft before `ensureSeed` mints it). The bundle is
 * applied to a copy (`applyBundle`) and compiled by the plan's own table base (`buildTableBase`, with the stop-year
 * lever's offset and the plan's left-over credit), once for each of the copy's two runs ({@link copyBasesFor}): the
 * many-futures run (2,000 paths on the spine, the committed curve's 16,000-path candidate on the date route), and the rows'
 * one named future, through the core the plan's table uses (`tableRequestsOn`). The track is always the plan's (KTD12): it
 * picks the reading (the floor pass's survival or the full one's) and `ledgerTrack` for the rows, never what is run.
 * KTD11's check sits here: the plan's and the what-if's many-futures parameters must match on paths, horizon and the
 * number of people, on the same seed, or the builder refuses by name before any request.
 *
 * THE ONE-KEY RULE (insights 094 and 159). The lanes carry no epoch; their only defence is that a newer request
 * supersedes an older one. So every slot state carries a key — the answer key plus the bundle key, or the refusal's
 * key — and a result renders only on its key ({@link whatIfSlotView}). A refusal, the empty bundle and "back to the
 * plan" each move the key, so a late result from an earlier key is dropped. Nothing skips a request because the bundle
 * looks like what is shown: every `ask` with a runnable state sends its requests. Each slot's lanes (the many-futures
 * run, the two named futures, and the plan run that only the working route's subsidy-rules health line asks for,
 * {@link PlanHealth}) are made ONCE, with the slot; they call only `engine.run`, never the date search, the solve or the
 * store's epoch setters, and an `EngineResetError` reaches the lane unwrapped, so the lane re-sends (insight 113).
 *
 * THE ONE CORE (Act 6 · RC11): the builder and the slot are `copyRunFor` and `createCopySlot` over any writer of the
 * committed draft's copy; a what-if is the core over `applyBundle`, a Stress Test bar the core over `src/intake/stress.ts`'s
 * writers (`stressRun.ts`), so the plan's reading, KTD11's check and the one-key rule are written once.
 *
 * THE BALANCES' YEAR (the one-time what-if plan's KTD4): `applyBundle` takes the year the balances on screen are as of,
 * and a save moves that year with no change to the draft. So a what-if asks with the year beside its bundle
 * ({@link WhatIfAsk}), and its bundle key is {@link whatIfBundleKey}: the bundle's identity, plus the year and the plan's
 * own one-time list only where a lever in it reads them ({@link READS_BEYOND_ANSWER_KEY}), so a re-save, or an Income-page
 * answer the plan's own run never reads, re-asks that bundle, and every other slot's key stays byte for byte. A spending
 * style lever's key carries the committed draft's identity the same way (its copy reads the plan's hold figure).
 *
 * THE SPENDING RULE (map gap 9, the reacting-spending plan's KTD10): a copy's runs are the plan as entered unless its
 * caller asks to keep the rule. The ask is a REQUIRED argument at every builder ({@link copyRunFor}, {@link whatIfRunFor},
 * {@link WhatIfAsk}, `useSlotRun`), so a new caller states its choice and typecheck lists every one (insight 212). These
 * keep it: Probability's two sides, on every pick they run (the tray's own what-if, a kept what-if, and Recommended, whose
 * ranking alone leaves the rule out: no solve ever carries it), on both routes; Stress Test's bars, on your plan where its
 * answer reads the style and on every what-if (`stressRun.ts`); Social Security's choices, for Summary's odds; and the
 * Winner card's table, for the pick's own count. Everyone else strips it: Tax Strategies' Comparison and Details, the
 * rows-only and copay readers and Cash Flows' own slot strip. Kept, the rule
 * rides the many-futures run alone: the two table lanes strip in {@link tableRequestsOn} and the health line's plan run is
 * the plan as entered, so no row pairs the rule's spending with the plan's balances (insight 056). A run that carries a
 * rule adds `|rule` to its key, so a stripped run's late result on the same bundle never renders as the kept run's.
 *
 * THE TWO YEARS (the headline plan's KTD5). While someone works, keeping the style also says which of the plan's two stop
 * years a copy's ring runs at (`stopYears.ts`): the headline year with it, the entered year without it. Its rows stay at the
 * entered year either way, and everything the ring is held against moves with it ({@link planBaseBeside}). A stop-year lever
 * sets both, on the headline's spending track whoever asks ({@link copyBasesFor}). The key needs no year: the answer and the
 * bundle fix both.
 */
import { withoutUnread } from '@intake/heirs'
import { laterStopFor, typedStopsFor } from '@intake/laterStop'
import type { DateSurvivor } from '@shared/model'
import { applyBundle, type WhatIfRefusal } from '@intake/whatIf'
import { buildTableBase, carriedWorkingYearLeftOver, type TableBase } from '@intake/intakeMap'
import { datedOffset, readAtTypedStop, stopYearsOf, type StopYear, type StopYearWhich } from '@intake/stopYears'
import { DATE_SEARCH_PATHS, offsetReading, survivorAtOffset } from '@engine/dateSearch'
import { engineRunLane, type EngineRunRequest, type Lane, type LaneResult } from '@store/runLanes'
import { draftIdentityKey, type ModelAnswer, type ScenarioDraft } from '@store/memoryModel'
import {
  canonicalIdentityToken,
  isDepleted,
  NEVER_DEPLETED,
  planAsEntered,
  type DateOffsetReading,
  type DateRuleOutcome,
  type DateSearchOutcome,
  type OutcomeState,
  type DateTrackOutcome,
  type Headline,
  type LedgerAfterRunOut,
  type LedgerYearRow,
  type SimulationParams,
  type SimulationResult,
  type SpendingRuleFacts,
  type SpendingRuleSummary,
  type SpendingStyleKind,
  type SurvivorReading,
  type TaxAwareDistribution,
  type WhatIfLeverKind,
  type WhatIfLeverV6,
} from '@shared/model'
import { composeDateSplit, type DateSplitView } from '../dateSplit'
import { earlierStopYears, type EarlierStopYears } from '../earlierStopYears'
import { readingCount } from '../readingCount'
import { unbuiltCauseOf, type UnreadCause } from '../ruleFigures'
import { answerKey, ruleLaneOn, tableRequestsOn, withEnteredStop, type RuleLane, type RuleLaneMeta, type TableMeta, type TableRun, type TableView, type ViewRequest } from './tableRun'

/**
 * What one future's RULE LANE run yields (map gap 9's U8; KTD6, KTD8): the rule-track rows with the lane's own meta, the
 * facts of the compile that produced them ({@link RuleLaneMeta}), never the table's; or `unread`, the rule's pass failed in
 * that run (it returns no rule-track rows, and the rule's own reading says why), so the chart shows R16's unread words and
 * never "the rule did not fire"; or `refused`, the rough market refused by name (a correlated market), so the chart's tops
 * read the steady future alone.
 */
export type RuleYield =
  | {
      readonly kind: 'rows'
      readonly rows: readonly LedgerYearRow[]
      readonly meta: RuleLaneMeta
      /** The plan as entered's run-out year in this same run, a calendar year, or null where it lasts (U10's second read,
       *  B-H2): the run's one path's `distribution.depletionYears[0]`, the ENTERED pass's (a rule-track run records the
       *  rule's pass in its rows and the entered pass in its depletion years; `simulate.ts` hands that same year to the
       *  rule as `ruleFutureFacts`' `ranOutAsEnteredYear`). Absent where the run carries no such entry. */
      readonly enteredRanOut?: number | null
      /** The later years as entered where the rule ran out (b9-106): the run's `distribution.enteredLivingFromRuleRunOut`,
       *  its first year (the rule's run-out row's) a calendar year, `living[i]` the spending the plan asks for in
       *  `fromYear + i`, whether or not the plan as entered lasts. Absent where the rule's own run lasts. */
      readonly enteredLivingFromRuleRunOut?: { readonly fromYear: number; readonly living: readonly number[] }
      /** The same future's later years WITH the rule (the after-run-out plan's U7, KTD8): the run's
       *  `distribution.ruleLivingFromRunOut`, its first year (the rule's run-out year) a calendar year, `living[i]` what
       *  the rule's own run paid for living in `fromYear + i`. The engine writes it exactly where it writes its twin above;
       *  absent where the run carries none. */
      readonly ruleLivingFromRunOut?: { readonly fromYear: number; readonly living: readonly number[] }
      /** What the plan as entered PAID for living where it ran out (the key figure's council, 2026-12-16): the run's
       *  `distribution.enteredLivingPaid`, from the rule's start year (a calendar year) to the plan's last. Absent where
       *  the plan as entered lasts. */
      readonly enteredLivingPaid?: { readonly fromYear: number; readonly living: readonly number[] }
      /** The plan as entered's savings at the end of this same run, where it lasts (the key figure's council, 2026-12-16):
       *  the ENTERED pass's `distribution.terminalValuesReal[0]`, in today's dollars, before any tax owed on it. Absent
       *  where that pass ran out (its terminal is 0 by construction). */
      readonly enteredSavingsLeft?: number
    }
  | { readonly kind: 'unread' }
  | { readonly kind: 'refused' }

/** A table run's years from its run-out on, as the engine wrote them beside its rows; null where its money lasts, or the
 *  run gave no rows. The one read every host of a table run makes. */
export const afterOf = (res: Exclude<LaneResult<SimulationResult>, { kind: 'superseded' }>): LedgerAfterRunOut | null =>
  (res.kind === 'ok' ? res.value.distribution.ledgerAfterRunOut : undefined) ?? null

/** One rule-lane result read: its rows, the unread reading (a run that landed with no rows and the rule unread), or null
 *  (a calm error: the engine refused the run, or it landed with neither). */
export function ruleYieldOf(res: Exclude<LaneResult<SimulationResult>, { kind: 'superseded' }>, meta: RuleLaneMeta): RuleYield | null {
  if (res.kind !== 'ok') return null
  const rows = res.value.distribution.ledgerRows
  if (rows !== undefined && rows.length > 0) {
    const d = res.value.distribution.depletionYears[0]
    const later = res.value.distribution.enteredLivingFromRuleRunOut
    const ruleLater = res.value.distribution.ruleLivingFromRunOut
    const paid = res.value.distribution.enteredLivingPaid
    const left = res.value.distribution.terminalValuesReal[0]
    return {
      kind: 'rows',
      rows,
      meta,
      ...(d === undefined ? {} : { enteredRanOut: d === NEVER_DEPLETED ? null : meta.startCalendarYear + d }),
      ...(later === undefined ? {} : { enteredLivingFromRuleRunOut: { fromYear: meta.startCalendarYear + later.fromT, living: later.living } }),
      ...(ruleLater === undefined ? {} : { ruleLivingFromRunOut: { fromYear: meta.startCalendarYear + ruleLater.fromT, living: ruleLater.living } }),
      ...(paid === undefined ? {} : { enteredLivingPaid: { fromYear: meta.startCalendarYear + paid.fromT, living: paid.living } }),
      ...(d === NEVER_DEPLETED && left !== undefined ? { enteredSavingsLeft: left } : {}),
    }
  }
  const rule = res.value.distribution.rule
  return rule !== undefined && 'unread' in rule ? { kind: 'unread' } : null
}

/** A many-futures reading, in the statistic the plan's pinned answer reads. */
export type WhatIfReading =
  /** All retired: the spine run's own headline (the store's for the plan; the copy's run for the what-if).
   *  `survivalFraction` is that run's own share of futures where the money lasts, the figure its count is rounded from
   *  (`headlineReading`). Two readers: Probability's finer count, which prints it as futures in every 100 beside a ring it
   *  agrees with (`probabilityDifferencePer100`), and Stress Test's same-count line, which only ORDERS bars that print the
   *  same count. Absent on an indeterminate run (its fraction is a 0 stand-in) and on an answer that carries no futures (a
   *  test's hand-built one): a reader then has nothing to say. */
  | { readonly kind: 'headline'; readonly headline: Headline; readonly survivalFraction?: number }
  /** Working: one offset of the §3c curve at the final tier — the committed curve's entry for the plan, the same
   *  producer (`offsetReading`) over the what-if's own run for the what-if. `track` is the pass it reads, the plan's
   *  table base's (`buildTableBase`, KTD12): `floor` is the essentials-only pass (a floor-keyed band, the lifestyle track
   *  undated), and every caption of it says so (`ringFace`), on both sides alike. */
  | { readonly kind: 'offset'; readonly reading: DateOffsetReading; readonly track: 'full' | 'floor' }

/** The runner's own refusals, beside the copy's (whatever wrote the copy: a what-if's bundle, a stress). */
export type RunnerRefusal =
  /** The live draft carries no seed (never on a committed final answer; a calm refusal, never a guessed seed). */
  | { readonly kind: 'no-seed' }
  /** KTD11: the two runs would not share futures. No version-1 lever and no stress's params edit causes it today (each
   *  edit moves no dimension, the engine-stresses plan's R14); an inside check, run after any edit. */
  | { readonly kind: 'futures-differ'; readonly field: 'paths' | 'maxHorizonYears' | 'people' | 'seed' }

/** Why a what-if cannot run: the bundle's own refusal, or the runner's. */
export type WhatIfRunRefusal = WhatIfRefusal | RunnerRefusal

/**
 * A copy of the committed draft to run, written by its caller (the what-if's bundle through `applyBundle`; Act 6 · RC11's
 * stresses through `src/intake/stress.ts`), or the writer's own refusal by name. `stopOffsetYears` is the stop-year
 * lever's offset (absent: the plan's own base offset).
 *
 * `editParams` (the engine-stresses plan's KTD1): an edit of the copy's BUILT params, for a stress the draft can't carry
 * (the draft holds no market, life table or tax tables). `copyRunFor` applies it after the copy's table base and before
 * KTD11's check and every request, so an edit that moved a dimension is refused by name. It returns a new object and
 * never writes the one it is handed. Absent, the requests are exactly what they were.
 *
 * `inflationShift` (the engine-stresses plan's KTD1 and KTD6.3, higher inflation's build option): the points, as a fraction,
 * every dollar figure intake fixes in dollars loses value faster on the copy. `copyRunFor` hands it to the copy's
 * `buildTableBase` (`TableBaseWhatIf.inflationShift`), so a pension without a full raise, a home sale's fixed figures, a
 * payment at the same dollar amount and the HSA catch-up are built shrunk; the run's own shift and market ride
 * `editParams`. Absent, the copy is built as the plan's own figures are.
 */
export type DraftCopy<R> =
  | {
      readonly ok: true
      readonly draft: ScenarioDraft
      readonly stopOffsetYears?: number
      readonly editParams?: (params: SimulationParams) => SimulationParams
      readonly inflationShift?: number
    }
  | { readonly ok: false; readonly refusal: R }

type TableWithheldReason = Extract<TableRun, { kind: 'withheld' }>['reason']

/**
 * THE HEALTH LINE'S PLAN SIDE (the register's Tier 0 *The subsidy-rules comparison lost its lifetime health-cost line with
 * RC10…*; council 2026-07-03: the rules move health costs far more than the odds). Where the bundle tries the subsidy
 * rules, Analysis prints each side's lifetime health cost beside the odds, so the plan's figure must come off the same
 * futures as the what-if's. All retired: the committed spine run kept its futures, so its figure is read off them (no
 * run; `plan` is undefined where that run carried no tax surfaces). Working: the committed answer keeps only its curve,
 * so the plan's own candidate runs on the plan's seed (`planRun`), at the stop year the what-if's ring runs at without a lever
 * ({@link planBaseBeside}), or the line would compare premiums from two different years and blame the rules; this line is
 * that run's one reader, and nothing else in the slot waits for it.
 */
export type PlanHealth =
  | { readonly kind: 'known'; readonly plan: number | undefined }
  | { readonly kind: 'run'; readonly planRun: EngineRunRequest }

/** Which lever kinds' copies read what the committed answer's key does not carry (exhaustive over the kinds, insight 147:
 *  a kind added to `WHAT_IF_LEVER_KINDS` fails to compile here until its row says), and what:
 *  - `'draft'`: the whole committed draft (insight 096's class; `stressRun.ts`' higher-inflation key is the precedent).
 *    The style lever's writer reads nothing itself, but the copy it makes builds a rule from draft facts the plan's own
 *    built inputs need not carry: a plan that keeps pace with inflation builds no rule (KTD1), so its hold figure moves
 *    nothing in the answer's key, and the store settles an edit to it under the same key. The style's copy would then
 *    read a rule built on the old figure, or none where the figure was blank (the reacting-spending plan's U5). The whole
 *    draft, not that one figure, so a fact the rule's build reads later cannot be left out by omission.
 *  - `'balances-and-draft'`: the draft, and the balances' year, which a save moves with no change to the draft. The arm reads
 *    answers the plan's own run may not (a sale answered as the main home within two years of another is taxed either way,
 *    R13), and a sale takes its yearly costs and its loan's payoff along, by ids and links the run's series never hold.
 *  - `false`: the copy reads only what the answer's key already carries. */
const READS_BEYOND_ANSWER_KEY: { readonly [K in WhatIfLeverKind]: false | 'balances-and-draft' | 'draft' } = {
  // With stops entered, the copy moves them, each in its own month. A stop already passed runs with no month of its own, so an
  // edit to that month leaves the key as it was.
  'stop-year': 'draft',
  spending: false,
  deposits: false,
  mix: false,
  roth: false,
  'withdrawal-order': false,
  'claim-age': false,
  'aca-subsidy': false,
  'inherited-pace': false,
  // R15's rule and R17's question, against the balances' year; and the plan's own list, which the arm's checks read
  // (a closed sale, a main-home answer, the other main-home sale's name) (the one-time what-if plan's KTD4).
  'one-time-inflow': 'balances-and-draft',
  // The copy's rule reads the plan's hold figure, which a plan with no style carries in no built input (the header).
  'spending-style': 'draft',
  // The fall reads which tickers are single stocks and each line's own cost basis (U21). The plan's built inputs carry
  // neither: a stock re-marked as a fund that is all stocks, or a basis moved between two lines, leaves the key as it was.
  'stock-fall': 'draft',
  // The years between the two stops read facts (each person's own investment income, whose cover ends) that a plan whose two
  // stop together never uses. Asking again on any edit costs one run; an old copy would be a wrong answer.
  'later-stop': 'draft',
  // Both arms refuse an id the plan already holds, and no id ever reaches the built inputs (`stableIds.ts`); the
  // account's arm also reads who owns each HSA.
  'new-income': 'draft',
  'new-account': 'draft',
  // The run holds the loans as one summed series, with no id, name or place in it, and both arms read the list itself.
  loan: 'draft',
  'new-loan': 'draft',
  // The run holds one summed series here too, and the arm refuses an id the plan holds.
  'new-purchase': 'draft',
  // The arm judges only what the what-if chose, against the plan's own list, the ages and who holds a Roth: a year left out
  // before 60 moves no built input.
  'set-withdrawals': 'draft',
}

/** The committed draft's identity token, once per draft object (a slot reads the key every render). */
const draftTokens = new WeakMap<object, string>()
const draftToken = (draft: ScenarioDraft): string => {
  const known = draftTokens.get(draft)
  if (known !== undefined) return known
  // Less what net worth alone reads: typing a home's worth asks for no run.
  const t = draftIdentityKey(withoutUnread(draft))
  draftTokens.set(draft, t)
  return t
}

/**
 * A what-if run's bundle key: the bundle's identity token, plus, only when a lever in the bundle reads them (the header),
 * the balances' year, and the identity of the committed draft the copy is made from. The one key of a slot's run: `whatIfRunFor`'s, `useSlotRun`'s ask and current-view
 * compare, Apply's `isCurrent`; both ends read the same answer, so they agree. A bundle identity shared across slots
 * (`useWhatIf`'s `shownKey`, the Shell's Cash Flows share test, the tray's edits) stays the plain token: a shared view is
 * current by the slot's own compare.
 */
export function whatIfBundleKey(bundle: readonly WhatIfLeverV6[], balancesYear: number, answer: ModelAnswer): string {
  const token = canonicalIdentityToken(bundle)
  const reads = new Set(bundle.map((l) => READS_BEYOND_ANSWER_KEY[l.kind]))
  const committed = answer.kind === 'headline' || answer.kind === 'date' ? answer.draft : undefined
  let key = token
  if (reads.has('balances-and-draft')) key += `|balances:${balancesYear}`
  if ((reads.has('draft') || reads.has('balances-and-draft')) && committed !== undefined) key += `|draft:${draftToken(committed)}`
  return key
}

/** Does a bundle try the subsidy rules (the one lever the health line serves)? */
export const triesSubsidyRules = (bundle: readonly WhatIfLeverV6[]): boolean => bundle.some((l) => l.kind === 'aca-subsidy')

/** One slot's state for a committed answer and a copy (`R`: the copy writer's refusals). Every arm carries its key. */
export type CopyRun<R> =
  | {
      readonly kind: 'run'
      readonly key: string
      readonly answerKey: string
      readonly bundleKey: string
      /** The pass the many-futures run is read off ({@link CopyBases.ring}); the rows' own is their meta's. */
      readonly track: 'full' | 'floor'
      /** The plan's many-futures reading at that run's own stop year without a lever ({@link planBaseBeside}): the store's
       *  own, no run. */
      readonly plan: WhatIfReading
      /** The what-if's many-futures run, and the offset it reads at (the date route; absent on the spine). */
      readonly many: EngineRunRequest
      readonly offsetYears?: number
      /** The what-if's rows: the meta and the two named futures' requests, from the plan's table core
       *  ({@link CopyBases.tables}). */
      readonly meta: TableMeta
      readonly views: Readonly<Record<TableView, ViewRequest>>
      /** The plan's side of the health line (present only where the bundle tries the subsidy rules, {@link triesSubsidyRules}). */
      readonly health?: PlanHealth
      /** The copy's rule lane (U8, `tableRun.ts`' {@link RuleLane}): present only where its rows' base carries the rule
       *  ({@link CopyBases.tables}), so never while someone works. */
      readonly rule?: RuleLane
    }
  | { readonly kind: 'refused'; readonly key: string; readonly bundleKey: string; readonly refusal: R | RunnerRefusal }
  | { readonly kind: 'withheld'; readonly key: string; readonly bundleKey: string; readonly reason: TableWithheldReason }
  /** No final answer yet (pending, provisional, or none). */
  | { readonly kind: 'waiting'; readonly key: string; readonly bundleKey: string }
  | { readonly kind: 'answer-error'; readonly key: string; readonly bundleKey: string }

/** One what-if slot's state for a committed answer and a bundle. */
export type WhatIfRun = CopyRun<WhatIfRefusal>

/**
 * KTD11: do two many-futures runs share futures? `buildDraws` reads only the seed, the path count, the horizon and the
 * number of people, so those four must match. Returns the first field that differs, or null.
 */
export function futuresDiffer(
  a: SimulationParams,
  seedA: number,
  b: SimulationParams,
  seedB: number,
): 'paths' | 'maxHorizonYears' | 'people' | 'seed' | null {
  if (a.paths !== b.paths) return 'paths'
  if (a.maxHorizonYears !== b.maxHorizonYears) return 'maxHorizonYears'
  if (a.people.length !== b.people.length) return 'people'
  if (seedA !== seedB) return 'seed'
  return null
}

/** A spine run's reading: its headline, and beside it the run's own survival fraction (the header on the type). A
 *  hand-built result may carry no futures, and an indeterminate run's fraction is a stand-in: no fraction on either. */
function headlineReading(result: Pick<SimulationResult, 'headline' | 'distribution'>): Extract<WhatIfReading, { kind: 'headline' }> {
  const survival: unknown = result.headline.outcomeState === 'indeterminate' ? undefined : (result.distribution as SimulationResult['distribution'] | undefined)?.survivalFraction
  return { kind: 'headline', headline: result.headline, ...(typeof survival === 'number' && Number.isFinite(survival) ? { survivalFraction: survival } : {}) }
}

/** The plan's many-futures reading off its committed answer, and the seed that answer ran on (no run). */
function planReading(
  answer: Extract<ModelAnswer, { kind: 'headline' | 'date' }>,
  base: Extract<TableBase, { kind: 'run' }>,
): { readonly reading: WhatIfReading; readonly seed: number } | null {
  if (answer.kind === 'headline') return { reading: headlineReading(answer.result), seed: answer.result.seed }
  const outcome: DateSearchOutcome = answer.outcome
  if (outcome.kind !== 'dates' || base.stopOffsetYears === undefined) return null
  const curve = (base.track === 'floor' ? outcome.floor : outcome.lifestyle).curve
  const reading = curve[base.stopOffsetYears]
  return reading === undefined ? null : { reading: { kind: 'offset', reading, track: base.track }, seed: outcome.seed }
}

/**
 * THE ONE PLAN READING (Act 6, plan 4.0 "One plan reading"): the plan's own many-futures reading AS ENTERED, without any
 * spending style, from the same composer the what-if compares against, so two derivations of one reading never exist.
 * Stress Test's Baseline (where the answer reads no style) and Social Security's odds read it, and so do Probability's halves, whose rings print it unless the
 * half's spending style was read, when it is the count without the style under the ring. It is not the main answer of a
 * plan that holds a style: that is {@link headlineReadingFor}'s, which carries this one beside it. All retired: the committed headline. Working:
 * the committed curve's entry at the offset
 * `buildTableBase` decides (the band's, on the band's track; with no date, the full track at the window's top). `null`
 * where the answer carries no reading (not resolved, no date search yet, or a base the table builder withholds).
 */
export function planReadingFor(answer: ModelAnswer): WhatIfReading | null {
  if (answer.kind === 'headline') return headlineReading(answer.result)
  if (answer.kind !== 'date') return null
  const base = buildTableBase(answer.draft, answer.outcome, 'entered')
  if (base.kind !== 'run') return null
  return planReading(answer, base)?.reading ?? null
}

/** The essentials' own date beside the full budget's (`dateSplit.ts`), which the line that names it is composed off. */
type DateSplit = Extract<DateSplitView, { kind: 'split' }>

/** The retired headline's state, on the two PRINTED counts: the style's count is higher, the same or lower than the plan's
 *  as entered; `ceiling`, the fall from "better than 9 of 10" to 9 of 10, whose two counts print too close to show it. */
export type RetiredHeadlineState = 'higher' | 'same' | 'lower' | 'ceiling'

/** The still-working headline's state, on the two full-budget dates: both found, the style's sooner, the same or later;
 *  only one of them found; or neither. */
export type WorkingHeadlineState = 'sooner' | 'same' | 'later' | 'only-with' | 'none-with' | 'neither'

/** Where they typed their stop there are no two dates to compare: the style's count against the plan's as entered at that
 *  stop, as all retired, and the word for the style's count off its own futures (the engine's). */
export interface TypedStopState {
  readonly state: 'typed'
  readonly against: RetiredHeadlineState
  readonly outcomeState: OutcomeState
}

/** One stop year (or the retired plan's one run) read both ways on the same futures, with the style's own facts there. */
export interface RuledPair {
  /** With the style. */
  readonly ruled: WhatIfReading
  /** As entered, without it. */
  readonly entered: WhatIfReading
  readonly facts: SpendingRuleFacts
}

/** A stop year read both ways, with its offset from the plan's first year. */
export type StopYearPair = RuledPair & { readonly offsetYears: number }

/**
 * THE HEADLINE'S READING: your plan's main answer, read with the spending style the household chose, beside the plan as
 * entered (the headline plan's KTD1). It holds no words and works out no count or grade: both are the engine's. The state is
 * decided here, once, so no host decides it again. It is deliberately not a {@link WhatIfReading}: handed whole to a ring or a
 * stress bar, which read one run one way, it does not compile. Each arm carries the ANSWERED draft, so every word about the
 * household (whose age, its lower limit, its essentials) is read off the plan the answer ran, never one edited since.
 */
export type HeadlineReading =
  /** The plan holds no style: every host prints what it prints today. */
  | { readonly kind: 'today' }
  /** The plan holds one and the answer stays as entered: the style was not read, with its cause. */
  | { readonly kind: 'entered'; readonly why: 'unread'; readonly cause: UnreadCause; /** Read at a stop they typed: there is no date with the style to say isn't worked out. */ readonly typed: boolean; readonly style: SpendingStyleKind; readonly draft: ScenarioDraft; readonly entered: WhatIfReading }
  /** …or the style was read and finds no date, and as entered only the essentials have one: the ring, its year and every
   *  figure stay on that date (`stopYearsOf`'s third rule). */
  | { readonly kind: 'entered'; readonly why: 'essentials'; readonly style: SpendingStyleKind; readonly draft: ScenarioDraft; readonly entered: WhatIfReading; readonly windowYears: number; readonly essentials: DateSplit }
  /** All retired. */
  | ({ readonly kind: 'retired'; readonly state: RetiredHeadlineState; readonly style: SpendingStyleKind; readonly draft: ScenarioDraft } & RuledPair)
  /** Someone still works. The pair is read at `stop`, the headline's stop year, on the full budget both ways. */
  | ({
      readonly kind: 'working'
      readonly style: SpendingStyleKind
      readonly draft: ScenarioDraft
      readonly stop: StopYear
      /** The style's date is the window's last year, so no later year confirms it holds. */
      readonly edge: boolean
      /** The date as entered on the full budget, years from the plan's first; null where there is none. */
      readonly enteredOffset: number | null
      readonly windowYears: number
      /** S8's years at the plan's own first year. A host's words ask again at its own clock ({@link earlierStopYears}). */
      readonly earlier: EarlierStopYears | null
      /** The only date as entered is the essentials' own, which the lead then names after the style's. */
      readonly essentials: DateSplit | null
      /** The style's own curve over the window as the engine decided it (its date, the years that clear and then don't),
       *  which Odds by stop year draws. */
      readonly track: DateTrackOutcome
      /** Every stop year of that curve read both ways on the same futures, with that year's own facts, in offset order: each
       *  of its bars' count, and its price (never the headline year's on another year's bar). */
      readonly curve: readonly StopYearPair[]
    } & RuledPair &
      ({ readonly state: WorkingHeadlineState } | TypedStopState))

type ReadCount = NonNullable<ReturnType<typeof readingCount>>

/** The state of two printed counts, all retired (a ceiling reads as 10, `readingCount`). */
const retiredState = (ruled: ReadCount, entered: ReadCount): RetiredHeadlineState =>
  ruled.n > entered.n ? 'higher' : ruled.n === entered.n ? 'same' : entered.ceiling && ruled.n === 9 ? 'ceiling' : 'lower'

function workingState(ruled: number | null, entered: number | null): WorkingHeadlineState {
  if (ruled === null) return entered === null ? 'neither' : 'none-with'
  if (entered === null) return 'only-with'
  return ruled < entered ? 'sooner' : ruled === entered ? 'same' : 'later'
}

/** One stop year of a date answer both ways, on the full budget; null where the engine handed no reading or no facts
 *  there. */
function pairAt(outcome: Extract<DateSearchOutcome, { kind: 'dates' }>, rule: Extract<DateRuleOutcome, { kind: 'read' }>, offsetYears: number): RuledPair | null {
  const ruled = rule.track.curve[offsetYears]
  const entered = outcome.lifestyle.curve[offsetYears]
  const facts = rule.facts[offsetYears]
  if (ruled === undefined || entered === undefined || facts === undefined) return null
  return { ruled: { kind: 'offset', reading: ruled, track: 'full' }, entered: { kind: 'offset', reading: entered, track: 'full' }, facts }
}

/**
 * The headline's reading of an answer ({@link HeadlineReading}), or null where {@link planReadingFor} has none: no answer
 * yet, no date searched, or a base the table builder withholds.
 */
export function headlineReadingFor(answer: ModelAnswer): HeadlineReading | null {
  const entered = planReadingFor(answer)
  if (entered === null || (answer.kind !== 'headline' && answer.kind !== 'date')) return null
  const { draft } = answer
  const style = draft.spendingStyle?.style
  if (style === undefined) return { kind: 'today' }
  const typed = answer.kind === 'date' && answer.outcome.kind === 'dates' && readAtTypedStop(answer.outcome)
  const unread = (cause: UnreadCause): HeadlineReading => ({ kind: 'entered', why: 'unread', cause, typed, style, draft, entered })
  if (answer.kind === 'headline') {
    const rule = answer.result.ruleSummary
    // No reading on the run: the style built none (said why), else the run carried none, which is not a reading either.
    if (rule === undefined) return unread(unbuiltCauseOf(draft) ?? 'failed')
    if (rule.kind === 'unread') return unread('failed')
    const ruled = ruledHeadline(rule.headline, ruleSurvivalOf(answer.result).ruleSurvival)
    const counts = [readingCount(ruled), readingCount(entered)] as const
    if (counts[0] === null || counts[1] === null) return unread('failed')
    return { kind: 'retired', state: retiredState(counts[0], counts[1]), style, draft, ruled, entered, facts: rule.facts }
  }
  const { outcome } = answer
  if (outcome.kind !== 'dates') return null
  const { rule } = outcome
  if (rule === undefined) return unread(unbuiltCauseOf(draft) ?? 'failed')
  if (rule.kind === 'unread') return unread('failed')
  const years = stopYearsOf(outcome)
  if (years.kind === 'band-missing') return null
  const stop = years.headline
  const split = composeDateSplit(outcome.floor, outcome.lifestyle)
  const essentials = years.entered.track === 'floor' && split.kind === 'split' ? split : null
  if (stop.track === 'floor' && essentials !== null) return { kind: 'entered', why: 'essentials', style, draft, entered, windowYears: outcome.windowTopYears, essentials }
  const pair = pairAt(outcome, rule, stop.offsetYears)
  const curve = rule.track.curve.map((r) => {
    const at = pairAt(outcome, rule, r.offsetYears)
    return at === null ? null : { ...at, offsetYears: r.offsetYears }
  })
  // The engine publishes one candidate's facts per offset; a reading without its own facts is not read.
  if (pair === null || !curve.every((y) => y !== null)) return unread('failed')
  const shared = { kind: 'working' as const, style, draft, stop, windowYears: outcome.windowTopYears, curve, ...pair }
  const { lifestyle } = outcome
  const { track } = rule
  if (track.kind === 'at-typed-stop' || lifestyle.kind === 'at-typed-stop') {
    const counts = [readingCount(pair.ruled), readingCount(pair.entered)] as const
    if (track.kind !== 'at-typed-stop' || counts[0] === null || counts[1] === null) return unread('failed')
    return { ...shared, state: 'typed', against: retiredState(counts[0], counts[1]), outcomeState: track.outcomeState, edge: false, enteredOffset: null, earlier: null, essentials: null, track }
  }
  const enteredOffset = datedOffset(lifestyle)
  const state = workingState(datedOffset(track), enteredOffset)
  return {
    ...shared,
    state,
    edge: track.kind === 'window-edge-unconfirmed',
    enteredOffset,
    earlier: earlierStopYears({ state, draft, track, curve }, 0),
    essentials,
    track,
  }
}

/**
 * The reading every host of the main answer composes its words from: {@link headlineReadingFor}, and `today` where the answer
 * has no reading at all, so a host prints its own words there. One place decides it for all of them.
 */
export function hostReadingFor(answer: ModelAnswer): HeadlineReading {
  return headlineReadingFor(answer) ?? { kind: 'today' }
}

/** Why an answer stays as entered with a style it holds: {@link hostReadingFor}'s own `entered` reason. */
export type EnteredWhy = Extract<HeadlineReading, { readonly kind: 'entered' }>['why']

/** {@link hostReadingFor}'s reason where the answer stays as entered with a style it holds, null on every other reading.
 *  The still-working rule charts' lead says it (`rdRuleStartYear`'s `entered`): read here, never re-derived from a lane. */
export function enteredWhyOf(answer: ModelAnswer): EnteredWhy | null {
  const reading = hostReadingFor(answer)
  return reading.kind === 'entered' ? reading.why : null
}

/**
 * Whether the rings on Probability read each side's spending style: false only where your plan's headline year is on the
 * essentials (`stopYears.ts`' headline track), where every ring, your plan's and a what-if's, is read on the essentials
 * without a style (S20). The pages that point at a side's ring for its reading with a style say so only where it is true.
 */
export function ringsReadStyles(answer: ModelAnswer): boolean {
  if (answer.kind !== 'date' || answer.outcome.kind !== 'dates') return true
  const years = stopYearsOf(answer.outcome)
  return years.kind !== 'years' || years.headline.track === 'full'
}

/**
 * THE RETIRED ROUTE'S EXTRA READINGS (Act 6 · RC4, Probability's halves): beside the count, a spine run carries the
 * survivor reading (present iff the run opted into the survivor surface and a survivor phase occurred), the essentials
 * reading (present iff a budget rode the run) and the balance each future ends on (`terminalValuesReal`: the balance
 * when the second of you dies, capped at the plan's last year). Carried verbatim, never re-derived (insight 045); the
 * median is the one figure computed here, the plain middle of the sorted futures.
 */
export interface HeadlineExtras {
  readonly survivorReading?: SurvivorReading
  readonly floorReading?: Headline
  /** The median of `distribution.terminalValuesReal`, in today's dollars; absent on an empty sample. */
  readonly terminalMedianReal?: number
  /** The run's spending rule as a screen shows it (map gap 9, the reacting-spending plan's U7; R11, R13, R16): the rule
   *  pass's own count and R13's facts, or the unread reading with its reason, as `summarize` tagged them engine-side
   *  (`SimulationResult.ruleSummary`), passed through and never re-derived. Absent where the run carried no rule. */
  readonly rule?: SpendingRuleSummary
  /** The share of futures the money lasts in with that rule, as the count's own survival fraction is without it. It orders
   *  bars that print the same count, and no screen prints it. Absent where the rule's pass was not read. */
  readonly ruleSurvival?: number
}

/** The middle of a sample (the mean of the two middle values on an even count); undefined on an empty one. */
export function medianOf(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/** The two per-future lifetime sums a run's health cost is read from (index-aligned: entry i is one future). */
export type LifetimeHealth = Pick<TaxAwareDistribution, 'lifetimeNetPremiumReal' | 'lifetimeMedicareCostReal'>

/** A run's lifetime health cost: the median of each future's own total (its net marketplace premiums plus its Medicare
 *  costs, summed per future first, in today's dollars), so the figure is one future's, never a sum of two medians.
 *  Undefined where the run carried no tax surfaces or an empty sample. Health Care's hero reads the same statistic. */
export function lifetimeHealthMedianReal(ta: LifetimeHealth | undefined): number | undefined {
  if (ta === undefined || ta.lifetimeNetPremiumReal.length === 0) return undefined
  return medianOf(ta.lifetimeNetPremiumReal.map((premium, i) => premium + (ta.lifetimeMedicareCostReal[i] ?? 0)))
}

/** The extras a spine run's result carries (the plan's from its committed answer; the what-if's from its own run). */
export function headlineExtras(result: SimulationResult): HeadlineExtras {
  // A result with no sample (a test's hand-built answer) has no median: absent, never a guessed figure.
  const sample = result.distribution?.terminalValuesReal
  const median = Array.isArray(sample) ? medianOf(sample) : undefined
  return {
    ...(result.survivorReading !== undefined ? { survivorReading: result.survivorReading } : {}),
    ...(result.floorReading !== undefined ? { floorReading: result.floorReading } : {}),
    ...(median !== undefined ? { terminalMedianReal: median } : {}),
    ...(result.ruleSummary !== undefined ? { rule: result.ruleSummary } : {}),
    ...ruleSurvivalOf(result),
  }
}

/** The rule's own survival fraction on a run whose rule was read ({@link HeadlineExtras.ruleSurvival}); none on a
 *  hand-built result with no such pass. */
function ruleSurvivalOf(result: SimulationResult): Pick<HeadlineExtras, 'ruleSurvival'> {
  const pass = result.distribution?.rule
  return pass === undefined || 'unread' in pass ? {} : { ruleSurvival: pass.survivalFraction }
}

/**
 * The what-if's many-futures reading from its run, in the plan's statistic: the spine's headline; or, on the date route,
 * the §3c reading of the plan's track (the floor pass's survival on the floor track) at the what-if's offset.
 */
export function whatIfReading(
  result: SimulationResult,
  track: 'full' | 'floor',
  offsetYears: number | undefined,
): WhatIfReading | null {
  if (offsetYears === undefined) return headlineReading(result)
  // An engine refusal (R19's indeterminate: `validateParams` turned the run down) has no survival to read: its fraction
  // is the reading's 0 stand-in (`confidence.ts`), which an offset reading would print as "0 of 10". A failed run, never
  // a count (the engine-stresses plan's R11). The spine's headline already carries the state, and shows no count.
  if (result.headline.outcomeState === 'indeterminate') return null
  const survivalFraction = track === 'floor' ? result.distribution.floor?.survivalFraction : result.distribution.survivalFraction
  if (survivalFraction === undefined) return null
  return { kind: 'offset', reading: offsetReading({ offsetYears, survivalFraction }, DATE_SEARCH_PATHS.final), track }
}

/** A retired run's count with its style, with the share it is rounded from where the run gave it. */
const ruledHeadline = (headline: Headline, survivalFraction: number | undefined): Extract<WhatIfReading, { kind: 'headline' }> => ({ kind: 'headline', headline, ...(survivalFraction !== undefined ? { survivalFraction } : {}) })

/** One copy's run read both ways: with its style and without it, on the same futures; or its style's pass failed there. */
export type StyledHalf = { readonly kind: 'read'; readonly pair: RuledPair } | { readonly kind: 'unread'; readonly style: SpendingStyleKind }

/**
 * {@link StyledHalf} off one delivered run, or null where it carried no style. All its figures are that run's own: all
 * retired, the run's own summary; still working, its reading at the stop year it ran at (never that summary's count, which is
 * the all-retired statistic). `entered`: the same run's count without the style.
 */
export function styledHalfOf(run: { readonly entered: WhatIfReading; readonly extras?: HeadlineExtras | undefined; readonly ruled?: RuledOffset | undefined }): StyledHalf | null {
  const { entered, ruled } = run
  const summary = run.extras?.rule
  if (summary !== undefined && entered.kind === 'headline') {
    return summary.kind === 'read'
      ? { kind: 'read', pair: { ruled: ruledHeadline(summary.headline, run.extras?.ruleSurvival), entered, facts: summary.facts } }
      : { kind: 'unread', style: summary.style }
  }
  if (ruled === undefined) return null
  return ruled.kind === 'read' ? { kind: 'read', pair: { ruled: ruled.reading, entered, facts: ruled.facts } } : { kind: 'unread', style: ruled.style }
}

/** One still-working run read with the copy's spending style, at the stop year it ran at; `unread`, the style's pass failed in
 *  that run. */
export type RuledOffset =
  | { readonly kind: 'read'; readonly reading: Extract<WhatIfReading, { kind: 'offset' }>; readonly facts: SpendingRuleFacts }
  | { readonly kind: 'unread'; readonly style: SpendingStyleKind }

/**
 * {@link RuledOffset} off one run, or undefined where it carried no style. The count is the date search's own statistic
 * ({@link offsetReading}) over the style's survival, the one your plan's own curve with the style is read in, at the same
 * path count; never `ruleSummary.headline`, the count as an all-retired plan's is taken. A style spends from the full
 * budget, so the reading is the full track's. The facts are the run's own, as the engine reduced them.
 */
export function ruledOffset(result: SimulationResult, offsetYears: number): RuledOffset | undefined {
  const pass = result.distribution.rule
  const summary = result.ruleSummary
  if (pass === undefined || summary === undefined) return undefined
  if ('unread' in pass || summary.kind === 'unread') return { kind: 'unread', style: summary.style }
  const reading = offsetReading({ offsetYears, survivalFraction: pass.survivalFraction }, DATE_SEARCH_PATHS.final)
  return { kind: 'read', reading: { kind: 'offset', reading, track: 'full' }, facts: summary.facts }
}

/** The offset a what-if without a stop lever compiles its ring at on the date route (`copyRunFor`'s `planOffsetYears`): the
 *  headline year, as Probability's slots ask ({@link planBaseBeside}). Gap 6's U7: the tray's line offers, its wait words
 *  and Apply's line check read it too, so the row, the reading and Apply judge one run. `undefined` on the spine and
 *  wherever the table base is withheld. */
export function planRunOffset(answer: ModelAnswer): number | undefined {
  if (answer.kind !== 'date') return undefined
  const base = planBaseBeside(answer, true)
  return base.kind === 'run' ? base.stopOffsetYears : undefined
}

/** The request builder for one what-if slot: its bundle applied to the copy (`applyBundle`, on the balances' year),
 *  through the one core, keyed by {@link whatIfBundleKey}. `keepRule`: the caller's choice whether the many-futures run
 *  keeps the copy's spending rule (the header's THE SPENDING RULE). */
export function whatIfRunFor(answer: ModelAnswer, liveSeed: number | undefined, bundle: readonly WhatIfLeverV6[], balancesYear: number, keepRule: boolean): WhatIfRun {
  // The plan's own offset on the date route: a line plan's check (gap 6's KTD12) reads the run the copy compiles at.
  return copyRunFor(answer, liveSeed, whatIfBundleKey(bundle, balancesYear, answer), (draft, planOffsetYears) => applyBundle(draft, bundle, balancesYear, planOffsetYears), triesSubsidyRules(bundle), keepRule)
}

/** The answer a copy is made from. */
type CopiedAnswer = Extract<ModelAnswer, { kind: 'headline' | 'date' }>
type RunBase = Extract<TableBase, { kind: 'run' }>

const outcomeOf = (answer: CopiedAnswer): DateSearchOutcome | undefined => (answer.kind === 'date' ? answer.outcome : undefined)

/**
 * YOUR PLAN'S OWN RUN BESIDE A COPY: at the headline year where the copy keeps its spending style, at the entered year where
 * it doesn't, the year the copy's ring runs at when no lever moves it. Everything the ring is held against is read off this
 * one base, so nothing beside it stops in another year: your plan's reading, its lifetime health cost, the offset the copy's
 * writer is handed, and KTD11's check of the futures the two share.
 */
export const planBaseBeside = (answer: CopiedAnswer, keepStyle: boolean): TableBase => buildTableBase(answer.draft, outcomeOf(answer), keepStyle ? 'headline' : 'entered')

/** The bases a copy's two runs are built on ({@link copyBasesFor}), or why it has none. */
export type CopyBases =
  | {
      readonly kind: 'bases'
      /** The many-futures run's, which the ring reads. */
      readonly ring: RunBase
      /** The rows': the two table views', their meta's, and the copy's rule lane's where it has one. */
      readonly tables: RunBase
    }
  | { readonly kind: 'withheld'; readonly reason: TableWithheldReason }

/**
 * A COPY'S TWO RUNS, compiled from ONE applied copy, so the two can't refuse differently. While someone works:
 *
 *  - `ring`: the headline year, with the copy's own style. `tables`: the entered year, as entered. Rows drawn at the headline
 *    year would show an early stop with none of the cuts that make it possible. They carry no rule, so a still-working copy
 *    has no rule lane.
 *  - A stop-year lever wins on both, on the headline's spending track, whether or not the caller keeps the style: one year on
 *    the full budget beside the same year on the essentials would be two plans, and Cash Flows' own slot, which drops the
 *    style, draws the same what-if as Probability's.
 *  - Where the headline is the essentials' own date, both are that one date's run without the style: your plan's ring is read
 *    on the essentials there, so a copy's is too.
 *
 * Where the caller drops the style (`keepStyle` false) both are the entered year's run, or the lever's, as entered. All
 * retired, there is one run and no year: both are it, its style kept where the caller keeps it (`tableRequestsOn` builds the
 * rule lane from it and strips the table's own views).
 *
 * The copy's params edit reaches both, and the style is dropped after it, so no edit can carry one into a run without it.
 */
export function copyBasesFor(answer: CopiedAnswer, applied: Extract<DraftCopy<never>, { ok: true }>, keepStyle: boolean): CopyBases {
  const { editParams, inflationShift, stopOffsetYears: lever } = applied
  const whatIf = {
    ...(lever !== undefined ? { offsetYears: lever } : {}),
    // Stops entered with the first this year leave no whole working year to read the left over off, so the plan they make carries
    // none: a copy that kept your plan's would read better than your plan does after Apply.
    leftOver: { fromPlan: typedStopsFor(applied.draft)?.firstStop === 0 ? undefined : carriedWorkingYearLeftOver(answer.draft) },
    ...(inflationShift !== undefined ? { inflationShift } : {}),
  }
  const compiled = (which: StopYearWhich): TableBase => {
    const base = buildTableBase(applied.draft, outcomeOf(answer), which, whatIf)
    return base.kind === 'withheld' || editParams === undefined ? base : { ...base, params: editParams(base.params) }
  }
  const asEntered = (base: RunBase): RunBase => ({ ...base, params: planAsEntered(base.params) })
  const both = (base: RunBase): CopyBases => ({ kind: 'bases', ring: base, tables: base })

  const ring = compiled(keepStyle || lever !== undefined ? 'headline' : 'entered')
  if (ring.kind === 'withheld') return ring
  if (!keepStyle || ring.track === 'floor') return both(asEntered(ring))
  if (ring.route === 'spine') return both(ring)
  const tables = lever === undefined ? compiled('entered') : ring
  return tables.kind === 'withheld' ? tables : { kind: 'bases', ring, tables: asEntered(tables) }
}

/**
 * THE ONE CORE every slot's requests come from (the what-if's bundle, RC11's stresses): the committed FINAL answer's draft
 * copied by `makeCopy`, compiled by the plan's own table base on the plan's futures ({@link copyBasesFor}), the plan's
 * reading off the committed answer (no run), KTD11's check, and the key (`bundleKey` names the copy; the answer's key joins
 * it). `health` asks for the health line's plan side (the what-if's subsidy-rules bundle only). `keepRule` asks the
 * many-futures run to keep the copy's spending rule, at the year the plan is read with it; false, every run is the plan as
 * entered (the header's THE SPENDING RULE).
 */
export function copyRunFor<R extends { readonly kind: string }>(
  answer: ModelAnswer,
  liveSeed: number | undefined,
  bundleKey: string,
  /** `planOffsetYears`: the offset the plan's own run beside the copy is built at ({@link planBaseBeside}), the one a copy
   *  without a stop lever is read at. `planParams`: that base's built params, for a writer whose refusal reads the plan as
   *  compiled (the market drops read its stock share; the engine-stresses plan's KTD7). Never written. */
  makeCopy: (draft: ScenarioDraft, planOffsetYears: number | undefined, planParams: SimulationParams) => DraftCopy<R>,
  health: boolean,
  keepRule: boolean,
): CopyRun<R> {
  type Run = CopyRun<R>
  if (answer.kind === 'compute-error') return { kind: 'answer-error', key: `answer-error|${bundleKey}`, bundleKey }
  if (answer.kind === 'inputs-incomplete') return { kind: 'withheld', key: `withheld:no-run|${bundleKey}`, bundleKey, reason: 'no-run' }
  if ((answer.kind !== 'headline' && answer.kind !== 'date') || answer.tier !== 'final') {
    return { kind: 'waiting', key: `waiting|${bundleKey}`, bundleKey }
  }
  const aKey = answerKey(answer)
  const key = `${aKey}|${bundleKey}`
  const refused = (refusal: R | RunnerRefusal): Run => ({ kind: 'refused', key: `${key}|${refusal.kind}`, bundleKey, refusal })
  const planBase = planBaseBeside(answer, keepRule)
  if (planBase.kind === 'withheld') {
    return { kind: 'withheld', key: `${aKey}|withheld:${planBase.reason}|${bundleKey}`, bundleKey, reason: planBase.reason }
  }
  if (liveSeed === undefined) return refused({ kind: 'no-seed' })
  const applied = makeCopy(answer.draft, planBase.stopOffsetYears, planBase.params)
  if (!applied.ok) return refused(applied.refusal)
  const bases = copyBasesFor(answer, applied, keepRule)
  if (bases.kind === 'withheld') {
    return { kind: 'withheld', key: `${aKey}|withheld:${bases.reason}|${bundleKey}`, bundleKey, reason: bases.reason }
  }
  const { ring, tables } = bases
  const runKey = 'spendingRule' in ring.params ? `${key}|rule` : key
  const plan = planReading(answer, planBase)
  if (plan === null) return { kind: 'withheld', key: `${aKey}|withheld:no-date-answer|${bundleKey}`, bundleKey, reason: 'no-date-answer' }
  // The ring against the plan's run at the ring's own year, the run your plan's reading beside it came from. The rows need no
  // check: each is one named future, with no draw to share.
  const differ = futuresDiffer(planBase.params, plan.seed, ring.params, liveSeed)
  if (differ !== null) return refused({ kind: 'futures-differ', field: differ })
  const { meta: tableMeta, views, rule } = tableRequestsOn(applied.draft, tables, answer.draft)
  // Why the copy's rows stop in the plan's year, off the plan's own answer and style, whatever style the copy holds.
  const own = laterStopFor(answer.draft)
  const copys = laterStopFor(applied.draft)
  const lastStopMoved = own?.personIndex !== copys?.personIndex || own?.years !== copys?.years
  const meta: TableMeta = { ...withEnteredStop(tableMeta, answer), ...(lastStopMoved ? { lastStopMoved: true } : {}) }
  // The spine's committed run kept its futures (a test's hand-built answer may carry none: no figure, never a guess).
  const planHealth: PlanHealth | undefined = !health
    ? undefined
    : answer.kind === 'headline'
      ? { kind: 'known', plan: lifetimeHealthMedianReal(answer.result.distribution?.taxAware) }
      : { kind: 'run', planRun: { params: planAsEntered(planBase.params), seed: plan.seed } }
  return {
    kind: 'run',
    key: runKey,
    answerKey: aKey,
    bundleKey,
    track: ring.track,
    plan: plan.reading,
    // The spine's run asks for the survivor surface too (a parallel observed surface: it perturbs no draw, so the count
    // is byte-identical to the run without it), so the what-if half reads its survivor row as the plan's half does.
    // Still working it asks for both passes, since the ring can read the essentials'.
    many: { params: ring.params, seed: liveSeed, options: { survivorConditioned: ring.stopOffsetYears === undefined ? true : ('both-tracks' as const) } },
    ...(ring.stopOffsetYears !== undefined ? { offsetYears: ring.stopOffsetYears } : {}),
    meta,
    views,
    ...(planHealth !== undefined ? { health: planHealth } : {}),
    // A copy's lane runs only where its tables keep the style, all retired: no year of its comes off a date.
    ...(rule !== undefined ? { rule: ruleLaneOn(rule, meta, false) } : {}),
  }
}

// ---------------------------------------------------------------------------
// The slot runner
// ---------------------------------------------------------------------------

/** A delivered part, tagged with the key it was asked under. */
interface Tagged {
  readonly key: string
  readonly answerKey: string
  readonly bundleKey: string
}

/** The plan's reading and the what-if's, from one answer (so a pair never mixes two answers). */
export interface ReadingPair {
  readonly plan: WhatIfReading
  readonly whatIf: WhatIfReading
  /** The what-if run's extra readings on the spine (absent on the date route). */
  readonly extras?: HeadlineExtras
  /** Still working: the same run read with the copy's spending style ({@link ruledOffset}), so `whatIf`, the count without
   *  it, and this one come from one run. Absent where that run carried no style, and all retired ({@link HeadlineExtras}'
   *  own `rule`). Its reading and its facts alone: a balance here would light a balance bar on one half. */
  readonly ruled?: RuledOffset
  /** Still working: how the survivor fares at the what-if's stop year, from the same run. Its own field: the spine's extras
   *  also hold the balance median, which would light a bar on one half. */
  readonly survivor?: DateSurvivor
  /** The what-if run's lifetime health cost ({@link lifetimeHealthMedianReal}), on both routes; read only where the bundle
   *  tries the subsidy rules, and absent where the run carried no tax surfaces. */
  readonly whatIfHealthReal?: number
  /** Some future of the what-if run ran out of money: its lifetime health sums stop that year, so they can read low
   *  (`taxOverlay.ts` accrues only funded years). Present beside {@link whatIfHealthReal}. */
  readonly whatIfHealthRanOut?: boolean
}

/** The what-if's rows for one view, with the meta of the compile that produced them. */
export interface WhatIfRows {
  readonly rows: readonly LedgerYearRow[]
  /** The years after the rows' run-out (`Distribution.ledgerAfterRunOut`), or null where the money lasts. */
  readonly after: LedgerAfterRunOut | null
  readonly meta: TableMeta
}

type Part<T> = Tagged & ({ readonly kind: 'ok'; readonly value: T } | { readonly kind: 'error' })

export interface CopySlotSnapshot<R> {
  /** The newest state asked for (its key is the slot's key). */
  readonly run: CopyRun<R>
  /** The newest delivered result of each part, each with its own key (it may belong to an older ask). */
  readonly many?: Part<ReadingPair>
  readonly steady?: Part<WhatIfRows>
  readonly rough?: Part<WhatIfRows>
  /** The plan's lifetime health cost for the health line ({@link PlanHealth}); asked only where the bundle tries the
   *  subsidy rules. */
  readonly planHealth?: Part<number>
  /** The rule lane's two futures (U8): asked only where the run carries a rule lane and the slot has its lanes. */
  readonly ruleSteady?: Part<RuleYield>
  readonly ruleRough?: Part<RuleYield>
}

export type WhatIfSlotSnapshot = CopySlotSnapshot<WhatIfRefusal>

/** A slot's lanes, made once with the slot. `plan` runs only the working route's plan side of the health line; a caller
 *  that passes no `plan` lane (a test's three) asks for none, and the line stays unprinted. */
export interface WhatIfSlotLanes {
  readonly many: Lane<EngineRunRequest, SimulationResult>
  readonly steady: Lane<EngineRunRequest, SimulationResult>
  readonly rough: Lane<EngineRunRequest, SimulationResult>
  readonly plan?: Lane<EngineRunRequest, SimulationResult>
  /** The rule lane's two futures (U8): a caller that passes none (a test's three) asks for no rule rows. */
  readonly ruleSteady?: Lane<EngineRunRequest, SimulationResult>
  readonly ruleRough?: Lane<EngineRunRequest, SimulationResult>
}

/** A copy slot's lanes: the many-futures run's always; the two named futures' only where the slot's reader shows rows
 *  (a stress bar reads its count alone, so RC11's slots ask for no rows). */
export interface CopySlotLanes {
  readonly many: Lane<EngineRunRequest, SimulationResult>
  readonly steady?: Lane<EngineRunRequest, SimulationResult>
  readonly rough?: Lane<EngineRunRequest, SimulationResult>
  readonly plan?: Lane<EngineRunRequest, SimulationResult>
  readonly ruleSteady?: Lane<EngineRunRequest, SimulationResult>
  readonly ruleRough?: Lane<EngineRunRequest, SimulationResult>
}

export interface CopySlot<A, R> {
  /** Ask for the copy of `a` on the store's committed `answer`, on the live draft's seed. Always sends the runnable
   *  state's requests; never skips because the copy looks like what is shown. */
  ask(answer: ModelAnswer, liveSeed: number | undefined, a: A): void
  getSnapshot(): CopySlotSnapshot<R>
  subscribe(listener: () => void): () => void
}

/** A what-if slot's ask: the bundle, and the year the balances on screen are as of (`applyBundle`'s clock; the header). */
export interface WhatIfAsk {
  readonly bundle: readonly WhatIfLeverV6[]
  readonly balancesYear: number
  /** Whether the many-futures run keeps the copy's spending rule (the header's THE SPENDING RULE); required, so every
   *  asker states it. */
  readonly keepRule: boolean
}

export type WhatIfSlot = CopySlot<WhatIfAsk, WhatIfRefusal>

/** One what-if slot: its lanes (made here, once), its newest state and its newest delivered parts. */
export function createWhatIfSlot(
  lanes: WhatIfSlotLanes = { many: engineRunLane(), steady: engineRunLane(), rough: engineRunLane(), plan: engineRunLane(), ruleSteady: engineRunLane(), ruleRough: engineRunLane() },
): WhatIfSlot {
  return createCopySlot(lanes, (answer, liveSeed, a: WhatIfAsk) => whatIfRunFor(answer, liveSeed, a.bundle, a.balancesYear, a.keepRule))
}

/** One slot over the one core: `build` turns the ask into its state ({@link copyRunFor} under it), the lanes are made by
 *  the caller once, and the one-key rule holds for every reader. */
export function createCopySlot<A, R>(lanes: CopySlotLanes, build: (answer: ModelAnswer, liveSeed: number | undefined, a: A) => CopyRun<R>): CopySlot<A, R> {
  let snapshot: CopySlotSnapshot<R> = { run: { kind: 'waiting', key: 'waiting|', bundleKey: '' } }
  const listeners = new Set<() => void>()
  const set = (next: Partial<CopySlotSnapshot<R>>): void => {
    snapshot = { ...snapshot, ...next }
    for (const l of listeners) l()
  }
  return {
    ask(answer, liveSeed, a) {
      const run = build(answer, liveSeed, a)
      // A retry on the same key (a same-bundle Refresh after a failed run) shows the run working, never the failure it
      // is retrying: a part that failed on this very key is dropped until the retry delivers.
      const keep = <T>(p: Part<T> | undefined): Part<T> | undefined => (p !== undefined && run.kind === 'run' && p.kind === 'error' && p.key === run.key ? undefined : p)
      const many = keep(snapshot.many)
      const steady = keep(snapshot.steady)
      const rough = keep(snapshot.rough)
      const planHealth = keep(snapshot.planHealth)
      const ruleSteady = keep(snapshot.ruleSteady)
      const ruleRough = keep(snapshot.ruleRough)
      snapshot = {
        run,
        ...(many !== undefined ? { many } : {}),
        ...(steady !== undefined ? { steady } : {}),
        ...(rough !== undefined ? { rough } : {}),
        ...(planHealth !== undefined ? { planHealth } : {}),
        ...(ruleSteady !== undefined ? { ruleSteady } : {}),
        ...(ruleRough !== undefined ? { ruleRough } : {}),
      }
      for (const l of listeners) l()
      if (run.kind !== 'run') return
      const tag: Tagged = { key: run.key, answerKey: run.answerKey, bundleKey: run.bundleKey }
      void lanes.many.request(run.many).then((res: LaneResult<SimulationResult>) => {
        if (res.kind === 'superseded') return
        const whatIf = res.kind === 'ok' ? whatIfReading(res.value, run.track, run.offsetYears) : null
        const extras = res.kind === 'ok' && run.offsetYears === undefined ? headlineExtras(res.value) : undefined
        const ruled = res.kind === 'ok' && run.offsetYears !== undefined ? ruledOffset(res.value, run.offsetYears) : undefined
        const survivor = res.kind === 'ok' && run.offsetYears !== undefined ? survivorAtOffset(run.offsetYears, res.value.distribution) : undefined
        const health = res.kind === 'ok' && run.health !== undefined ? lifetimeHealthMedianReal(res.value.distribution.taxAware) : undefined
        const healthRanOut = res.kind === 'ok' && health !== undefined && res.value.distribution.depletionYears.some(isDepleted)
        set({
          many:
            whatIf === null
              ? { ...tag, kind: 'error' }
              : {
                  ...tag,
                  kind: 'ok',
                  value: { plan: run.plan, whatIf, ...(extras !== undefined ? { extras } : {}), ...(ruled !== undefined ? { ruled } : {}), ...(survivor !== undefined ? { survivor } : {}), ...(health !== undefined ? { whatIfHealthReal: health, whatIfHealthRanOut: healthRanOut } : {}) },
                },
        })
      })
      // The health line's plan side: the spine's figure off its committed futures, at once; the working route's off the
      // plan's own run on its own lane, so the ring never waits for it.
      const h = run.health
      if (h?.kind === 'known') {
        set({ planHealth: h.plan === undefined ? { ...tag, kind: 'error' } : { ...tag, kind: 'ok', value: h.plan } })
      } else if (h?.kind === 'run' && lanes.plan !== undefined) {
        void lanes.plan.request(h.planRun).then((res) => {
          if (res.kind === 'superseded') return
          const figure = res.kind === 'ok' ? lifetimeHealthMedianReal(res.value.distribution.taxAware) : undefined
          set({ planHealth: figure === undefined ? { ...tag, kind: 'error' } : { ...tag, kind: 'ok', value: figure } })
        })
      }
      for (const v of ['steady', 'rough'] as const) {
        const deliver = (part: Part<WhatIfRows>) => set(v === 'steady' ? { steady: part } : { rough: part })
        const view = run.views[v]
        const lane = lanes[v]
        if (lane === undefined) continue
        if (view.kind === 'refused') {
          deliver({ ...tag, kind: 'error' })
          continue
        }
        void lane.request(view.request).then((res) => {
          if (res.kind === 'superseded') return
          const rows = res.kind === 'ok' ? res.value.distribution.ledgerRows : undefined
          deliver(rows !== undefined && rows.length > 0 ? { ...tag, kind: 'ok', value: { rows, after: afterOf(res), meta: run.meta } } : { ...tag, kind: 'error' })
        })
      }
      // The rule lane's two futures (U8), only where this run carries one: a refused rough market is delivered as such
      // (the chart's tops then read the steady future alone), a failed rule pass as unread (KTD6).
      const rule = run.rule
      if (rule !== undefined) {
        for (const v of ['steady', 'rough'] as const) {
          const deliver = (part: Part<RuleYield>) => set(v === 'steady' ? { ruleSteady: part } : { ruleRough: part })
          const view = rule.views[v]
          const lane = v === 'steady' ? lanes.ruleSteady : lanes.ruleRough
          if (lane === undefined) continue
          if (view.kind === 'refused') {
            deliver({ ...tag, kind: 'ok', value: { kind: 'refused' } })
            continue
          }
          void lane.request(view.request).then((res) => {
            if (res.kind === 'superseded') return
            const y = ruleYieldOf(res, rule.meta)
            deliver(y === null ? { ...tag, kind: 'error' } : { ...tag, kind: 'ok', value: y })
          })
        }
      }
    },
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** One part as it may render. */
export type PartView<T> =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  /** `updating`: the same bundle's result on an older answer, shown marked while the newer one is worked out. */
  | { readonly kind: 'ready'; readonly value: T; readonly answerKey: string; readonly updating: boolean }

export type CopySlotView<R> =
  | { readonly kind: 'refused'; readonly refusal: R | RunnerRefusal }
  | { readonly kind: 'withheld'; readonly reason: TableWithheldReason }
  | { readonly kind: 'answer-error' }
  | {
      readonly kind: 'shown'
      readonly many: PartView<ReadingPair>
      readonly steady: PartView<WhatIfRows>
      readonly rough: PartView<WhatIfRows>
      /** The plan's side of the health line (loading where the bundle tries no subsidy rules: nothing asks for it). */
      readonly planHealth: PartView<number>
      /** The copy's rule lane (U8): its settings (on the run the slot asked, so the chart menu has them before any row lands)
       *  and its two futures. Absent where the run carries no rule. */
      readonly rule?: {
        readonly settings: RuleLane['settings']
        readonly medicalApart: boolean
        readonly medicalBlank: boolean
        readonly lineEnds: RuleLane['lineEnds']
        readonly oneTimeYears: RuleLane['oneTimeYears']
        /** The copy's rough market is refused by name, off its rule lane's rough request (`SideRule.roughRefused`). */
        readonly roughRefused: boolean
        readonly steady: PartView<RuleYield>
        readonly rough: PartView<RuleYield>
      }
    }

export type WhatIfSlotView = CopySlotView<WhatIfRefusal>

/**
 * THE ONE-KEY RULE, as the slot renders: a part renders as current only on the slot's own key; the same bundle's part on
 * an older answer renders marked as updating (as the table keeps its prior rows), and never under a refusal or a
 * withheld state; a part asked under ANY other bundle never renders (a lever pulled and put back while its run was in
 * flight shows the put-back run, never the pulled one).
 */
export function whatIfSlotView<R>(s: CopySlotSnapshot<R>): CopySlotView<R> {
  const run = s.run
  if (run.kind === 'refused') return { kind: 'refused', refusal: run.refusal }
  if (run.kind === 'withheld') return { kind: 'withheld', reason: run.reason }
  if (run.kind === 'answer-error') return { kind: 'answer-error' }
  const view = <T>(part: Part<T> | undefined): PartView<T> => {
    if (part === undefined || part.bundleKey !== run.bundleKey) return { kind: 'loading' }
    const current = run.kind === 'run' && part.key === run.key
    if (part.kind === 'error') return current ? { kind: 'error' } : { kind: 'loading' }
    return { kind: 'ready', value: part.value, answerKey: part.answerKey, updating: !current }
  }
  // Rows on the slot's own key take the current run's names: an account renamed moves no key, so no new rows are asked.
  const rows = <T extends { readonly meta: TableMeta }>(part: Part<T> | undefined): PartView<T> => {
    const v = view(part)
    return v.kind === 'ready' && !v.updating && run.kind === 'run' ? { ...v, value: { ...v.value, meta: run.meta } } : v
  }
  const rule = run.kind === 'run' ? run.rule : undefined
  return {
    kind: 'shown',
    many: view(s.many),
    steady: rows(s.steady),
    rough: rows(s.rough),
    planHealth: view(s.planHealth),
    ...(rule !== undefined
      ? { rule: { settings: rule.settings, medicalApart: rule.medicalApart, medicalBlank: rule.medicalBlank, lineEnds: rule.lineEnds, oneTimeYears: rule.oneTimeYears, roughRefused: rule.views.rough.kind === 'refused', steady: view(s.ruleSteady), rough: view(s.ruleRough) } }
      : {}),
  }
}
