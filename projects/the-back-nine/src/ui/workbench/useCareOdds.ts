/**
 * src/ui/workbench/useCareOdds.ts: Health Care's one extra run (long-term care's extras, A): the committed plan with its
 * care cost taken off, on the plan's own futures and at the plan's own stop year, so its count stands beside the plan's.
 * One slot over the shared copy core (`copyRunFor`), as a Stress Test bar is, and the spending as entered on both sides.
 * It asks only while the page shows, on a final answer that counts a care cost, once per answer and seed.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { planCountsCare, withoutCare } from '@intake/longTermCare'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import { engineRunLane } from '@store/runLanes'
import { answerKey } from './tableRun'
import { barRun, slotOnAnswer, type StressBarRun } from './useStress'
import { copyRunFor, createCopySlot, whatIfSlotView, type CopySlotLanes } from './whatIfRun'

const WITHOUT_CARE_KEY = 'without-care'

const createWithoutCareSlot = (lanes: CopySlotLanes) =>
  createCopySlot<null, never>(lanes, (answer, seed) => copyRunFor<never>(answer, seed, WITHOUT_CARE_KEY, (draft) => ({ ok: true, draft: withoutCare(draft) }), false, false))

/** The run without the care cost as the page may show it, or null where nothing asks for one. */
export function useCareOdds({ snapshot, active, lanes }: { readonly snapshot: MemoryModelSnapshot; readonly active: boolean; readonly lanes?: CopySlotLanes }): StressBarRun | null {
  const [slot] = useState(() => createWithoutCareSlot(lanes ?? { many: engineRunLane() }))
  const snap = useSyncExternalStore(slot.subscribe, slot.getSnapshot)
  const { answer } = snapshot
  const seed = snapshot.draft.seed
  const aKey = (answer.kind === 'headline' || answer.kind === 'date') && answer.tier === 'final' && planCountsCare(answer.draft.longTermCareByPerson) ? answerKey(answer) : null
  const lastAsked = useRef<string | null>(null)
  useEffect(() => {
    if (!active || aKey === null) return
    const token = `${aKey}|${String(seed)}`
    if (lastAsked.current === token) return
    lastAsked.current = token
    slot.ask(answer, seed, null)
    // Keyed on the answer's own key: `answer` is that key's value.
  }, [active, aKey, seed, slot])
  if (aKey === null) return null
  return barRun(snap.run.bundleKey === WITHOUT_CARE_KEY ? whatIfSlotView(snap) : null, undefined, aKey, slotOnAnswer(snap.run, aKey))
}
