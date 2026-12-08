/*
 * src/ui/workbench/stressRun.ts — Retirement → Stress Test's runs (Act 6 · RC11; plan docs/plans/6-rightcapital-ui-plan.md,
 * RC11): the request builder for one stress bar over the what-if runner's ONE core (`copyRunFor`), and its slot. No UI,
 * no write path, and nothing saved anywhere: a stress is a copy of the committed plan's draft, written by
 * `src/intake/stress.ts`, never a lever (`WHAT_IF_LEVER_KINDS` is a persisted vocabulary; plan 7.5). A stress the draft
 * can't carry (lower returns: the draft holds no market) hands back an edit of the copy's built params beside its draft,
 * and Combined hands back every such edit composed into one (the engine-stresses plan's KTD1, KTD9); the writer's result
 * IS the core's `DraftCopy`, so the edit rides it as `editParams` and the core applies it before KTD11's check.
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
import { applyStress, applyStresses, planFacts, type StressChoice, type StressPlanFacts, type StressRefusal } from '@intake/stress'
import { canonicalIdentityToken } from '@shared/model'
import type { ModelAnswer } from '@store/memoryModel'
import { engineRunLane } from '@store/runLanes'
import { copyRunFor, createCopySlot, type CopyRun, type CopySlot, type CopySlotLanes } from './whatIfRun'

/** One bar's ask: one stress, or every chosen stress at once (Combined). */
export type StressAsk = { readonly kind: 'one'; readonly choice: StressChoice } | { readonly kind: 'combined'; readonly choices: readonly StressChoice[] }

export type StressRun = CopyRun<StressRefusal>
export type StressSlot = CopySlot<StressAsk, StressRefusal>

/** The ask's own token: the slot's bundle key (a stress never shares a key with a what-if's bundle). */
export function stressKey(ask: StressAsk): string {
  return `stress:${canonicalIdentityToken(ask.kind === 'one' ? [ask.choice] : ask.choices)}`
}

/** The plan's facts for the offer gates (`src/intake/stress.ts`' header), off the answer's own table base: the same base,
 *  the same derivation, the runner's core reads before its writer runs. Null where the answer builds no run (the page then
 *  shows its waiting words, never a bar). */
export function stressPlanFacts(answer: ModelAnswer): StressPlanFacts | null {
  if (answer.kind !== 'headline' && answer.kind !== 'date') return null
  const base = buildTableBase(answer.draft, answer.kind === 'date' ? answer.outcome : undefined)
  return base.kind === 'run' ? planFacts(base.params, base.stopOffsetYears) : null
}

/** The request builder for one stress bar: its copy written by the stress writers, judged on the plan's own compiled facts,
 *  through the one core. */
export function stressRunFor(answer: ModelAnswer, liveSeed: number | undefined, ask: StressAsk): StressRun {
  return copyRunFor(
    answer,
    liveSeed,
    stressKey(ask),
    (draft, planOffsetYears, planParams) => {
      const facts = planFacts(planParams, planOffsetYears)
      return ask.kind === 'one' ? applyStress(draft, ask.choice, facts) : applyStresses(draft, ask.choices, facts)
    },
    false,
  )
}

/** One stress bar's slot: its many-futures lane, made here once. */
export function createStressSlot(lanes: CopySlotLanes = { many: engineRunLane() }): StressSlot {
  return createCopySlot(lanes, stressRunFor)
}
