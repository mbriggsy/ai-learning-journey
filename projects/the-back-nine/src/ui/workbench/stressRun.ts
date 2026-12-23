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
 * futures as Baseline, which is the plan's own reading (`planReadingFor`, no run), exactly as Probability prints it.
 *
 * One slot per bar (each stress and Combined), made once by its caller; a slot asks for the many-futures run alone (a bar
 * reads its count, never rows). The one-key rule is the core's: the key is the answer's plus the stress's own token, so a
 * late result from an earlier size never renders on a later one.
 */
import { buildTableBase } from '@intake/intakeMap'
import { applyStress, applyStresses, planFacts, stressBases, type StressBases, type StressChoice, type StressPlanFacts, type StressRefusal } from '@intake/stress'
import { canonicalIdentityToken, type DateBand } from '@shared/model'
import { draftIdentityKey, type ModelAnswer } from '@store/memoryModel'
import { engineRunLane } from '@store/runLanes'
import { copyRunFor, createCopySlot, type CopyRun, type CopySlot, type CopySlotLanes } from './whatIfRun'

/** One bar's ask: one stress, or every chosen stress at once (Combined). */
export type StressAsk = { readonly kind: 'one'; readonly choice: StressChoice } | { readonly kind: 'combined'; readonly choices: readonly StressChoice[] }

export type StressRun = CopyRun<StressRefusal>
export type StressSlot = CopySlot<StressAsk, StressRefusal>

/** Whether an ask's copy build reads the committed draft beyond what the answer's key carries: higher inflation rebuilds
 *  the whole draft at a shifted price frame (`buildTableBase`'s `inflationShift`), and two drafts can build the same plan
 *  inputs at no shift yet different copies under it (a pension that rises with prices against one with a fixed raise equal
 *  to the market's inflation: (1 + r)/(1 + i) = 1), so the store settles the second under the first's answer key (its
 *  same-input settle, `src/store/memoryModel.ts`; insight 096's class, `whatIfRun.ts`' `READS_BEYOND_ANSWER_KEY`). */
const readsBeyondAnswerKey = (ask: StressAsk): boolean => (ask.kind === 'one' ? [ask.choice] : ask.choices).some((c) => c.id === 'higher-inflation')

/** The draft's identity token, once per committed draft object (the page reads it every render). */
const draftTokens = new WeakMap<object, string>()
const draftToken = (draft: Extract<ModelAnswer, { kind: 'headline' | 'date' }>['draft']): string => {
  const known = draftTokens.get(draft)
  if (known !== undefined) return known
  const t = draftIdentityKey(draft)
  draftTokens.set(draft, t)
  return t
}

/** The ask's own token: the slot's bundle key (a stress never shares a key with a what-if's bundle), plus the committed
 *  draft's identity where the ask's build reads beyond the answer key (higher inflation, alone or in Combined), so a
 *  same-input settle moves those bars' keys and every other bar's stays byte for byte. The page then asks every bar again,
 *  as a Refresh does (`useStress`' one token; a label edit costs a run per bar, never a wrong count) (the whole-file review: a pension's
 *  raise switched to a fixed 3% kept Combined at the old draft's 8 of 10 with no veil; the truth was 7). The one key of a
 *  bar's run: `stressRunFor`'s and `useStress`'s ask and current-view compare. */
export function stressKey(ask: StressAsk, answer: ModelAnswer): string {
  const token = `stress:${canonicalIdentityToken(ask.kind === 'one' ? [ask.choice] : ask.choices)}`
  if (!readsBeyondAnswerKey(ask) || (answer.kind !== 'headline' && answer.kind !== 'date')) return token
  return `${token}|draft:${draftToken(answer.draft)}`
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
  const base = buildTableBase(answer.draft, answer.kind === 'date' ? answer.outcome : undefined, 'entered')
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

/** The request builder for one stress bar: its copy written by the stress writers, judged on the plan's own compiled facts,
 *  through the one core. */
export function stressRunFor(answer: ModelAnswer, liveSeed: number | undefined, ask: StressAsk): StressRun {
  return copyRunFor(
    answer,
    liveSeed,
    stressKey(ask, answer),
    (draft, planOffsetYears, planParams) => {
      const facts = planFacts(planParams, planOffsetYears)
      return ask.kind === 'one' ? applyStress(draft, ask.choice, facts) : applyStresses(draft, ask.choices, facts)
    },
    false,
    // The plan as entered: a count under a rule may not show without its four facts, which no bar has room for (R23).
    false,
  )
}

/** One stress bar's slot: its many-futures lane, made here once. */
export function createStressSlot(lanes: CopySlotLanes = { many: engineRunLane() }): StressSlot {
  return createCopySlot(lanes, stressRunFor)
}
