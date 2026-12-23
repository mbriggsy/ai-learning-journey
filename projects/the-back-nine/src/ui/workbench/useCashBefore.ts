/**
 * src/ui/workbench/useCashBefore.ts: asks for the plan's answer with its cash grown as bonds (`cashBefore.ts`), once per
 * final answer, only while the page that shows it is open, and holds it for the session, so coming back asks nothing. A
 * search a newer run stopped is asked again when the next answer settles. Never saved.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { SimulationResult } from '@shared/model'
import type { MemoryModel, MemoryModelSnapshot } from '@store/memoryModel'
import { engineRunLane, type EngineRunRequest, type Lane } from '@store/runLanes'
import { cashBeforeAsk, cashBeforeView, type CashBeforeGot, type CashBeforeView } from './cashBefore'

export function useCashBefore(model: Pick<MemoryModel, 'searchDateBeside'>, snapshot: MemoryModelSnapshot, open: boolean, laneProp?: Lane<EngineRunRequest, SimulationResult>): CashBeforeView | null {
  const lane = useMemo(() => laneProp ?? engineRunLane(), [laneProp])
  const { answer, draft, refiguring } = snapshot
  const settled = !refiguring && (answer.kind === 'date' || answer.kind === 'headline') && answer.tier === 'final'
  const ask = useMemo(() => (open && settled ? cashBeforeAsk(answer) : null), [open, settled, answer])
  const [got, setGot] = useState<CashBeforeGot | null>(null)
  const asked = useRef<string | null>(null)
  // A stopped search is forgotten; the count makes the effect look again, at the answer that stands then.
  const [stopped, setStopped] = useState(0)
  const key = ask?.key ?? null
  useEffect(() => {
    if (ask === null || asked.current === ask.key || got?.key === ask.key) return
    asked.current = ask.key
    const land = (next: CashBeforeGot | null): void => {
      // A newer answer's ask has taken this one's place.
      if (asked.current !== ask.key) return
      asked.current = null
      if (next === null) setStopped((n) => n + 1)
      else setGot(next)
    }
    if (ask.kind === 'date') {
      void model.searchDateBeside(ask.input, ask.seed).then((r) => land(r.kind === 'stopped' ? null : r.kind === 'dates' ? { key: ask.key, kind: 'date', outcome: r.outcome } : { key: ask.key, kind: 'failed' }))
    } else {
      void lane.request({ params: ask.params, seed: ask.seed }).then((r) => land(r.kind === 'superseded' ? null : r.kind === 'ok' ? { key: ask.key, kind: 'odds', result: r.value } : { key: ask.key, kind: 'failed' }))
    }
    // One ask per answer: `ask` is `key`'s.
  }, [key, stopped, got, model, lane])
  return useMemo(() => (open ? cashBeforeView(draft, answer, settled, got) : null), [open, draft, answer, settled, got])
}
