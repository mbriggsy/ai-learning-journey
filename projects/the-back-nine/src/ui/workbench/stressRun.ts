/*
 * src/ui/workbench/stressRun.ts — Retirement → Stress Test's runs (Act 6 · RC11; plan docs/plans/6-rightcapital-ui-plan.md,
 * RC11): the request builder for one stress bar over the what-if runner's ONE core (`copyRunFor`), and its slot. No UI,
 * no write path, and nothing saved anywhere: a stress is a copy of the committed plan's draft, written by
 * `src/intake/stress.ts`, never a lever (`WHAT_IF_LEVER_KINDS` is a persisted vocabulary; plan 7.5). A stress the draft
 * can't carry (the draft holds no market, life table or tax tables: lower returns, the drops, higher taxes, a longer life,
 * higher inflation) hands back an edit of the copy's built params beside its draft, and Combined hands back every such
 * edit composed into one (the engine-stresses plan's KTD1, KTD9); higher inflation also hands back its build option
 * (`inflationShift`, KTD6.3). The writer's result IS the core's `DraftCopy`, so the edit rides it as `editParams` and the
 * option as `inflationShift`, and the core applies both before KTD11's check (`stressRun.test.ts` pins the option's hop).
 *
 * Every run is the core's: the committed FINAL answer's draft (never the live draft, insight 159), compiled by the plan's
 * own table base at the plan's own stop offset on the working route, on the plan's seed, and KTD11's check (paths,
 * horizon, people, seed) refuses by name before any request where the futures would differ. So every bar reads the same
 * futures as Baseline, which is the plan's own reading (no run: `planReadingFor`, or `hostReadingFor`'s count with the style), exactly as Probability prints it.
 *
 * One slot per bar (each stress and Combined), made once by its caller; a slot asks for the many-futures run alone (a bar
 * reads its count, never rows). The one-key rule is the core's: the key is the answer's plus the stress's own token, so a
 * late result from an earlier size never renders on a later one.
 *
 * THE SPENDING STYLE ({@link barsReadStyle}): where your plan's answer reads its style, so does every bar, at the year that
 * answer gives. Each run carries both counts, so the page can show the one without the style, and the cost, beside it. A
 * what-if's bars keep the style its own copy holds, at your plan's headline year or the year it sets: the run Probability's
 * ring makes of the same what-if. Where that copy builds no style, its bars are as entered, and the page says so.
 *
 * STRESSING A WHAT-IF ({@link StressedWhatIf}): the page's plan picker. The what-if's bundle is applied to the copy first
 * (`applyBundle`), then the stress is written on that one copy, judged on the what-if's OWN built params and stop offset
 * (`copyBasesFor`), never the plan's ({@link whatIfCopy}, once per answer and what-if). A bundle the plan now refuses is refused by name before any request. The what-if's own
 * run with no stress (`unstressed`) stands where Baseline does. An ask with no `on` is your plan's, its key as it was.
 */
import { withoutUnread } from '@intake/heirs'
import { buildTableBase } from '@intake/intakeMap'
import { applyStress, applyStresses, planFacts, stressBases, type StressBases, type StressChoice, type StressPlanFacts, type StressRefusal } from '@intake/stress'
import { canonicalIdentityToken, type DateBand, type SimulationParams, type WhatIfLeverV6 } from '@shared/model'
import { draftIdentityKey, type ModelAnswer, type ScenarioDraft } from '@store/memoryModel'
import { engineRunLane } from '@store/runLanes'
import { budgetGoverns } from '@budget/budgetModel'
import { applyBundle, type WhatIfRefusal } from '@intake/whatIf'
import { copyBasesFor, copyRunFor, createCopySlot, hostReadingFor, planBaseBeside, whatIfBundleKey, type CopyRun, type CopySlot, type CopySlotLanes, type DraftCopy } from './whatIfRun'

/** The what-if a page's bars stress: its bundle, and the year the balances on screen are as of (`applyBundle`'s clock). */
export interface StressedWhatIf {
  readonly bundle: readonly WhatIfLeverV6[]
  readonly balancesYear: number
}

/** One bar's ask: one stress, or every chosen stress at once (Combined), on your plan or on a what-if (`on`); or that
 *  what-if with no stress, the bar the others stand beside (your plan's is its own reading, with no run). */
export type StressAsk =
  | { readonly kind: 'one'; readonly choice: StressChoice; readonly on?: StressedWhatIf }
  | { readonly kind: 'combined'; readonly choices: readonly StressChoice[]; readonly on?: StressedWhatIf }
  | { readonly kind: 'unstressed'; readonly on: StressedWhatIf }

const choicesOf = (ask: StressAsk): readonly StressChoice[] => (ask.kind === 'one' ? [ask.choice] : ask.kind === 'combined' ? ask.choices : [])

/** Why a bar can't run: the stress's own refusal, or its what-if's. */
export type StressRunRefusal = StressRefusal | WhatIfRefusal
export type StressRun = CopyRun<StressRunRefusal>
export type StressSlot = CopySlot<StressAsk, StressRunRefusal>

/** Whether an ask's copy build reads the committed draft beyond what the answer's key carries: higher inflation rebuilds
 *  the whole draft at a shifted price frame (`buildTableBase`'s `inflationShift`), and two drafts can build the same plan
 *  inputs at no shift yet different copies under it (a pension that rises with prices against one with a fixed raise equal
 *  to the market's inflation: (1 + r)/(1 + i) = 1), so the store settles the second under the first's answer key (its
 *  same-input settle, `src/store/memoryModel.ts`; insight 096's class, `whatIfRun.ts`' `READS_BEYOND_ANSWER_KEY`). Health
 *  premiums reads the premiums inside a working year's cost, and the run carries that cost's total alone: two drafts with one
 *  total and different premiums build one plan and two copies. */
const readsBeyondAnswerKey = (ask: StressAsk): boolean => choicesOf(ask).some((c) => c.id === 'higher-inflation' || c.id === 'health-premiums')

/** The draft's identity token, once per committed draft object (the page reads it every render). */
const draftTokens = new WeakMap<object, string>()
const draftToken = (draft: Extract<ModelAnswer, { kind: 'headline' | 'date' }>['draft']): string => {
  const known = draftTokens.get(draft)
  if (known !== undefined) return known
  // Less what net worth alone reads: typing a home's worth asks for no run.
  const t = draftIdentityKey(withoutUnread(draft))
  draftTokens.set(draft, t)
  return t
}

/** The ask's own token: the slot's bundle key (a stress never shares a key with a what-if's bundle), plus the committed
 *  draft's identity where the ask's build reads beyond the answer key (higher inflation or health premiums, alone or in Combined), so a
 *  same-input settle moves those bars' keys and every other bar's stays byte for byte. The page then asks every bar again,
 *  as a Refresh does (`useStress`' one token; a label edit costs a run per bar, never a wrong count) (the whole-file review: a pension's
 *  raise switched to a fixed 3% kept Combined at the old draft's 8 of 10 with no veil; the truth was 7). The one key of a
 *  bar's run: `stressRunFor`'s and `useStress`'s ask and current-view compare. */
export function stressKey(ask: StressAsk, answer: ModelAnswer): string {
  const style = styleToken(answer, ask.on)
  const own = `stress:${canonicalIdentityToken(choicesOf(ask))}${style === null ? '' : `|style:${style}`}`
  const token = ask.on === undefined ? own : `${own}|on:${whatIfBundleKey(ask.on.bundle, ask.on.balancesYear, answer)}`
  if (!readsBeyondAnswerKey(ask) || (answer.kind !== 'headline' && answer.kind !== 'date')) return token
  return `${token}|draft:${draftToken(answer.draft)}`
}

/** Whether your plan's bars are read with its spending style: exactly where the plan's own answer is ({@link hostReadingFor}).
 *  With no style, one not worked out, or a plan whose only date is the essentials', every bar stays as entered. */
export function barsReadStyle(answer: ModelAnswer): boolean {
  const known = readStyles.get(answer)
  if (known !== undefined) return known
  const { kind } = hostReadingFor(answer)
  const reads = kind === 'retired' || kind === 'working'
  readStyles.set(answer, reads)
  return reads
}
/** Once per answer object: every bar's key asks, on every render. */
const readStyles = new WeakMap<object, boolean>()

/** The style the bars are read with (your plan's, or the what-if's own copy's), and what its price words read of that plan,
 *  or null where they read none. It sits in the bars' keys, so a count read with one style never shows under another's name,
 *  or beside new settings. */
export function styleToken(answer: ModelAnswer, on?: StressedWhatIf): string | null {
  if (answer.kind !== 'headline' && answer.kind !== 'date') return null
  const token = (draft: ScenarioDraft): string => canonicalIdentityToken([draft.spendingStyle, budgetGoverns(draft.budget)])
  if (on === undefined) return barsReadStyle(answer) ? token(answer.draft) : null
  const copy = whatIfCopy(answer, on)
  return copy.kind === 'copy' && 'spendingRule' in copy.base.params ? token(copy.applied.draft) : null
}

/** The plan's facts for the offer gates (`src/intake/stress.ts`' header), off the answer's own table base: the same base,
 *  the same derivation, the runner's core reads before its writer runs. Null where the answer builds no run (the page then
 *  shows its waiting words, never a bar). */
export function stressPlanFacts(answer: ModelAnswer): StressPlanFacts | null {
  return stressPlan(answer)?.facts ?? null
}

/** The plan as the page reads it, off one build of the answer's own table base: the offer gates' facts, and what each
 *  size is a share of (`StressBases`, the tray's line under each row), from the same committed draft and built params
 *  every bar's writer is handed. Null where the answer builds no run. */
export function stressPlan(answer: ModelAnswer): { readonly facts: StressPlanFacts; readonly bases: StressBases } | null {
  if (answer.kind !== 'headline' && answer.kind !== 'date') return null
  // The year the bars run at: the headline's, read with the style, or else the plan's as entered (`copyBasesFor`).
  const base = buildTableBase(answer.draft, answer.kind === 'date' ? answer.outcome : undefined, barsReadStyle(answer) ? 'headline' : 'entered')
  if (base.kind !== 'run') return null
  return { facts: planFacts(base.params, base.stopOffsetYears), bases: stressBases(answer.draft, base.params, stopYearSavings(answer, base.stopOffsetYears), base.stopOffsetYears) }
}

/** The plan's middle-future savings at the opening of its stop year (`StressBases.stopYearSavings`): the answer's own
 *  band, only where it was drawn at the stop offset the bars run at (`buildTableBase`'s; the band's fan is that run's),
 *  and only for a stop year after the first (year 0 is today's balance, Market drop now's own figure). The fan's entry
 *  `k` years from now is the END of sim year k - 1, the balance sim year k opens with, which is the one a drop in sim
 *  year k falls on. */
function stopYearSavings(answer: ModelAnswer, stopOffsetYears: number | undefined): number | undefined {
  if (answer.kind !== 'date' || answer.outcome.kind !== 'dates' || stopOffsetYears === undefined || stopOffsetYears <= 0) return undefined
  const band = answer.outcome.band
  if (band === undefined || band.offsetYears !== stopOffsetYears) return undefined
  // A hand-built answer may carry a band with no fan (the shell's own read of it is as lenient): absent, never a throw.
  const byYear: DateBand['fan']['byYear'] | undefined = (band.fan as DateBand['fan'] | undefined)?.byYear
  return byYear?.find((y) => y.yearsFromNow === stopOffsetYears)?.p50
}

type CopiedAnswer = Extract<ModelAnswer, { kind: 'headline' | 'date' }>
type AppliedCopy = Extract<DraftCopy<never>, { ok: true }>

/** A what-if's copy with no stress on it, and its run as compiled, its style kept; its refusal; or `withheld`, a copy (or a
 *  plan beside it) that builds no run. One build per answer and what-if: every bar's key asks for it, on every render. */
type WhatIfCopy =
  | { readonly kind: 'refused'; readonly refusal: WhatIfRefusal }
  | { readonly kind: 'withheld'; readonly applied: AppliedCopy | null }
  | { readonly kind: 'copy'; readonly applied: AppliedCopy; readonly base: Extract<ReturnType<typeof copyBasesFor>, { kind: 'bases' }>['ring'] }
const whatIfCopies = new WeakMap<object, WeakMap<StressedWhatIf, WhatIfCopy>>()
function whatIfCopy(answer: CopiedAnswer, on: StressedWhatIf): WhatIfCopy {
  const known = whatIfCopies.get(answer) ?? new WeakMap<StressedWhatIf, WhatIfCopy>()
  whatIfCopies.set(answer, known)
  const had = known.get(on)
  if (had !== undefined) return had
  const made = ((): WhatIfCopy => {
    const beside = planBaseBeside(answer, true)
    if (beside.kind === 'withheld') return { kind: 'withheld', applied: null }
    const applied = applyBundle(answer.draft, on.bundle, on.balancesYear, beside.stopOffsetYears)
    if (!applied.ok) return { kind: 'refused', refusal: applied.refusal }
    const bases = copyBasesFor(answer, applied, true)
    return bases.kind === 'withheld' ? { kind: 'withheld', applied } : { kind: 'copy', applied, base: bases.ring }
  })()
  known.set(on, made)
  return made
}

/** What the page's bars stress, as the page reads it: its draft, the offer gates' facts and what each size is a share of. */
export type StressSubject =
  | { readonly kind: 'run'; readonly draft: ScenarioDraft; readonly facts: StressPlanFacts; readonly bases: StressBases }
  | { readonly kind: 'refused'; readonly refusal: WhatIfRefusal }
  | { readonly kind: 'withheld' }

/** Your plan ({@link stressPlan}), or a what-if off its own copy. A what-if's stop-year savings are left out: the answer's
 *  fan is your plan's, so that line falls back to the stocks the what-if starts with. */
export function stressSubject(answer: ModelAnswer, on?: StressedWhatIf): StressSubject {
  if (answer.kind !== 'headline' && answer.kind !== 'date') return { kind: 'withheld' }
  if (on === undefined) {
    const plan = stressPlan(answer)
    return plan === null ? { kind: 'withheld' } : { kind: 'run', draft: answer.draft, ...plan }
  }
  const copy = whatIfCopy(answer, on)
  if (copy.kind !== 'copy') return copy.kind === 'refused' ? copy : { kind: 'withheld' }
  const { params, stopOffsetYears } = copy.base
  return { kind: 'run', draft: copy.applied.draft, facts: planFacts(params, stopOffsetYears), bases: stressBases(copy.applied.draft, params, undefined, stopOffsetYears) }
}

/** The ask's stresses written on a draft, judged on that draft's own run. */
function stressed(ask: StressAsk, draft: ScenarioDraft, params: SimulationParams, stopOffsetYears: number | undefined): DraftCopy<StressRefusal> {
  if (ask.kind === 'unstressed') return { ok: true, draft }
  const facts = planFacts(params, stopOffsetYears)
  return ask.kind === 'one' ? applyStress(draft, ask.choice, facts) : applyStresses(draft, ask.choices, facts)
}

/** A stressed what-if's edit of its built run: the what-if's own first (the dollars a stock's fall today took, which its accounts
 *  no longer show), then the stress's. */
function editsOf(whatIf: AppliedCopy, stress: AppliedCopy): Pick<AppliedCopy, 'editParams'> {
  const [first, then] = [whatIf.editParams, stress.editParams]
  if (first === undefined) return {}
  return { editParams: then === undefined ? first : (params) => then(first(params)) }
}

/** The request builder for one stress bar: its copy written by the stress writers, judged on the plan's own compiled facts,
 *  through the one core. */
export function stressRunFor(answer: ModelAnswer, liveSeed: number | undefined, ask: StressAsk): StressRun {
  return copyRunFor(
    answer,
    liveSeed,
    stressKey(ask, answer),
    (draft, planOffsetYears, planParams): DraftCopy<StressRunRefusal> => {
      if (ask.on === undefined) return stressed(ask, draft, planParams, planOffsetYears)
      // The core calls this only on a resolved answer.
      const copy = whatIfCopy(answer as CopiedAnswer, ask.on)
      if (copy.kind === 'refused') return { ok: false, refusal: copy.refusal }
      // The core compiles the same copy again and withholds it by its own reason (it withholds a plan with no run itself).
      if (copy.kind === 'withheld') return copy.applied ?? { ok: true, draft }
      const out = stressed(ask, copy.applied.draft, copy.base.params, copy.base.stopOffsetYears)
      const stop: Pick<AppliedCopy, 'stopOffsetYears'> = copy.applied.stopOffsetYears !== undefined ? { stopOffsetYears: copy.applied.stopOffsetYears } : {}
      return out.ok ? { ...out, ...stop, ...editsOf(copy.applied, out) } : out
    },
    false,
    // Each bar keeps the style, with its cost in the table under the chart: your plan's where the answer reads it; a what-if's
    // as Probability's ring of it does (at your plan's headline year, on the essentials where that year is theirs).
    ask.on !== undefined || barsReadStyle(answer),
  )
}

/** One stress bar's slot: its many-futures lane, made here once. */
export function createStressSlot(lanes: CopySlotLanes = { many: engineRunLane() }): StressSlot {
  return createCopySlot(lanes, stressRunFor)
}
