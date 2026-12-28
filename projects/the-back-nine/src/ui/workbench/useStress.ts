/**
 * src/ui/workbench/useStress.ts — Retirement → Stress Test's runs and its tray's state (Act 6 · RC11): a hook with no JSX,
 * made once by the shell, so the bars and the tray's edits survive a page move. One slot per bar (`stressRun.ts`), made
 * here once.
 *
 * TWO SETTINGS, AS PROBABILITY'S TRAY (RC4b, "nothing runs until Refresh"): `pending` is what the tray holds; `committed` is
 * what the bars ran. A slider or the Edit drawer touches `pending` only; Refresh commits it and asks every bar at once.
 *
 * NEVER A SKIP ON "LOOKS THE SAME" (insight 159): a Refresh always asks, even when the sizes ended where they started (a
 * run in flight may have read the middle). The bars ask on their own only when something MOVED since their last ask: a
 * new committed answer, a new seed, a Refresh, or the page first shown (the token below), and only while the page shows
 * (a final-tier run per bar on a working plan is not spent on a page nobody is reading). A page left and come back to
 * with nothing moved keeps the bars it ran.
 *
 * THE LAST LANDED COUNT: while a bar's run is in flight it keeps its last landed count under the chart's "Loading…" (ref
 * 2.13's refresh frame), never a blank and never a count from another bar. The count is kept WITH THE ASK IT RAN
 * (`heldFor`): a sized stress's held count prints the size it ran at, never the new size's label over the old count,
 * and Combined keeps a count only for the same set of stresses (another set's count is another bar's: a Refresh that
 * turned five of seven off showed all seven's "3 of 10" beside two bars, and the pair's "8 of 10" beside all seven on
 * the way back), and only while every bar beside it still shows the size Combined ran (`heldCombinedFits`: the singles
 * land first, each at its new size, and Combined last).
 *
 * A WHAT-IF ON THE PAGE (`on`): every bar's ask carries it, one more slot runs it with no stress (`unstressed`), and the
 * offers, facts and bases are its own. A count held under "Loading…" is held for the same what-if alone: another plan's bars
 * are never shown under this one's name. The tray's sizes are the page's, whichever plan it stresses.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { isSizedStress, SIZED_STRESS_IDS, STRESS_IDS, STRESS_RANGES, stressOffer, type SizedStressId, type StressBases, type StressChoice, type StressId, type StressPlanFacts, type StressRefusal } from '@intake/stress'
import { canonicalIdentityToken } from '@shared/model'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import type { CopySlotLanes, CopySlotView, RunnerRefusal, StyledHalf, WhatIfReading } from './whatIfRun'
import { styledHalfOf, whatIfSlotView } from './whatIfRun'
import { createStressSlot, stressKey, stressSubject, styleToken, type StressAsk, type StressedWhatIf, type StressRun, type StressRunRefusal, type StressSlot, type StressSubject } from './stressRun'
import { answerKey } from './tableRun'

/** A bar of the chart that runs: each stress, and Combined. */
export type StressBarId = StressId | 'combined'
export const STRESS_BAR_IDS: readonly StressBarId[] = [...STRESS_IDS, 'combined']
/** A slot of the page: each bar's, and the stressed what-if's own run. */
export type StressSlotId = StressBarId | 'unstressed'
const STRESS_SLOT_IDS: readonly StressSlotId[] = ['unstressed', ...STRESS_BAR_IDS]

/** What the tray holds: which stresses are on (the Edit drawer) and each sized stress's size. */
export interface StressSettings {
  readonly on: Readonly<Record<StressId, boolean>>
  readonly size: Readonly<Record<SizedStressId, number>>
}

const byId = <K extends string, V>(ids: readonly K[], value: (id: K) => V): Record<K, V> => Object.fromEntries(ids.map((id) => [id, value(id)])) as Record<K, V>

/** Every stress on, each at its starting size. */
export const START_SETTINGS: StressSettings = {
  on: byId(STRESS_IDS, () => true),
  size: byId(SIZED_STRESS_IDS, (id) => STRESS_RANGES[id].start),
}

/** The stresses a plan offers: each id, and its refusal by name where it has nothing to act on. */
export type StressOffers = Readonly<Record<StressId, StressRefusal | null>>

/** Every stress's offer on the plan: its draft, and its facts as compiled (`stressPlanFacts`). */
export function stressOffers(draft: Parameters<typeof stressOffer>[0], facts: StressPlanFacts): StressOffers {
  return byId(STRESS_IDS, (id) => stressOffer(draft, id, facts))
}

/** The chosen stresses (on and offered), in the page's order. */
export function chosenStresses(settings: StressSettings, offers: StressOffers): readonly StressChoice[] {
  const out: StressChoice[] = []
  for (const id of STRESS_IDS) {
    if (!settings.on[id] || offers[id] !== null) continue
    out.push(isSizedStress(id) ? { id, size: settings.size[id] } : { id })
  }
  return out
}

/** Each bar's ask: one per chosen stress, and Combined where two or more are chosen (with one, Combined IS that bar), on
 *  your plan or on the what-if handed in. */
export function stressAsks(chosen: readonly StressChoice[], on?: StressedWhatIf): ReadonlyMap<StressBarId, StressAsk> {
  const where = on === undefined ? {} : { on }
  const asks = new Map<StressBarId, StressAsk>(chosen.map((c) => [c.id, { kind: 'one', choice: c, ...where }]))
  if (chosen.length >= 2) asks.set('combined', { kind: 'combined', choices: chosen, ...where })
  return asks
}

/** Which plan an ask stresses: a what-if by its bundle alone (an edit of the plan under it keeps the held counts). */
const planOfAsk = (ask: StressAsk): string => (ask.on === undefined ? '' : canonicalIdentityToken(ask.on.bundle))

/** A bar's last landed count as a run in flight may show it: the count, and the size it ran at (a sized stress). */
export interface HeldCount {
  readonly held: WhatIfReading
  readonly heldStyled?: StyledHalf
  readonly heldSize?: number
}

/** A bar's last landing: its count, the same run read with the style where the bars read one, and that style. */
export interface LandedCount {
  readonly reading: WhatIfReading
  readonly ask: StressAsk
  readonly styled?: StyledHalf
  readonly style?: string | null
}

/**
 * The landed count a bar may hold under "Loading…" while `ask` runs: its own last landing, told with the size it ran at;
 * for Combined, only a landing on the SAME stresses. Their sizes may differ from the new ask's: while each single beside
 * it still prints the size Combined ran, the held row is one earlier run, whole; `heldCombinedFits` drops Combined's
 * count once one of them shows another size. None where the bar never landed, or landed on another spending style
 * (`style`, `styleToken`): its counts and its cost would stand under this one's name.
 */
export function heldFor(ask: StressAsk, landed: LandedCount | undefined, style: string | null = null): HeldCount | undefined {
  if (landed === undefined || planOfAsk(landed.ask) !== planOfAsk(ask) || (landed.style ?? null) !== style) return undefined
  const styled = landed.styled === undefined ? {} : { heldStyled: landed.styled }
  if (ask.kind === 'combined') {
    const ids = (a: StressAsk): string => (a.kind === 'combined' ? a.choices.map((c) => c.id).join('|') : '')
    return ids(landed.ask) === ids(ask) ? { held: landed.reading, ...styled } : undefined
  }
  const ran = landed.ask.kind === 'one' ? landed.ask.choice : undefined
  return { held: landed.reading, ...styled, ...(ran !== undefined && 'size' in ran ? { heldSize: ran.size } : {}) }
}

/**
 * Whether Combined's held count still belongs beside the bars the page shows: every stress it ran (`ran`) shows no count
 * yet, or a count at the size Combined ran it at (held at that size, or landed on an ask of that size). The lanes share
 * one engine worker and the singles are asked first, so on a slider's Refresh Social Security lands "40% less: 8 of 10"
 * while Combined's run, the last, is still to come: its held count was the 20% run's (the adversary, 2026-12-10).
 */
export function heldCombinedFits(ran: readonly StressChoice[], bars: ReadonlyMap<StressBarId, StressBarRun>, asks: { readonly get: (id: StressBarId) => StressAsk | undefined }): boolean {
  return ran.every((c) => {
    const size = 'size' in c ? c.size : undefined
    const run = bars.get(c.id)
    if (run?.kind === 'loading') return run.held === undefined || run.heldSize === size
    if (run?.kind !== 'ready') return true
    const ask = asks.get(c.id)
    return (ask?.kind === 'one' && 'size' in ask.choice ? ask.choice.size : undefined) === size
  })
}

/** One bar's run as the page may show it. `reading` is the count without a spending style, always; `styled`, where the run
 *  carried one, the same run read both ways. */
export type StressBarRun =
  | { readonly kind: 'ready'; readonly reading: WhatIfReading; readonly styled?: StyledHalf; readonly updating: boolean }
  /** In flight: the bar's last landed count, where it has one, and the size that count ran at (a sized stress). */
  | { readonly kind: 'loading'; readonly held?: WhatIfReading; readonly heldStyled?: StyledHalf; readonly heldSize?: number }
  | { readonly kind: 'error' }
  | { readonly kind: 'refused'; readonly refusal: StressRunRefusal | RunnerRefusal }
  | { readonly kind: 'withheld' }
  | { readonly kind: 'answer-error' }

/**
 * Whether a slot's state was built on the committed answer (`aKey`, its `answerKey`). The slot learns of a new answer
 * only at its next ask (an effect, after paint), so on the first frame back on the page after the answer moved, its
 * state is still the older answer's. A run's state names its answer; a refusal's and a withheld base's key starts with
 * it. A state built on a failed or incomplete answer names none, and this hook never asks on one (it asks only where
 * the answer offers stresses), so such a state is always an older answer's. A state still waiting for a final answer
 * shows only parts, each judged by its own key.
 */
export function slotOnAnswer(run: StressRun, aKey: string): boolean {
  if (run.kind === 'run') return run.answerKey === aKey
  if (run.kind === 'refused' || run.kind === 'withheld') return run.key.startsWith(`${aKey}|`)
  return run.kind === 'waiting'
}

/** A bar's run from its slot's view on its own ask (null: the slot holds another ask, or none yet). `answerKey` is the
 *  committed answer's (`answerKey`): a reading landed on another answer is updating, never current. The slot learns of a
 *  new answer only at its next ask (an effect, after paint), so on a return to the page after the answer moved its view
 *  still reads current on the first frame; the key catches it. `onAnswer` (`slotOnAnswer`) catches the same frame for
 *  what carries no reading: an older answer's refusal, withheld base or failed run is not this answer's to show, so the
 *  bar waits under its held count for its own ask ((d) of the whole-file review leftovers: it flashed the older
 *  answer's failure words for a frame). */
export function barRun(view: CopySlotView<StressRunRefusal> | null, held: HeldCount | undefined, answerKey: string, onAnswer: boolean): StressBarRun {
  const loading: StressBarRun = { kind: 'loading', ...held }
  if (view === null) return loading
  if (!onAnswer && (view.kind !== 'shown' || view.many.kind === 'error')) return loading
  if (view.kind === 'refused') return { kind: 'refused', refusal: view.refusal }
  if (view.kind === 'withheld') return { kind: 'withheld' }
  if (view.kind === 'answer-error') return { kind: 'answer-error' }
  const m = view.many
  if (m.kind === 'loading') return loading
  if (m.kind === 'error') return { kind: 'error' }
  const styled = styledHalfOf({ entered: m.value.whatIf, extras: m.value.extras, ruled: m.value.ruled })
  return { kind: 'ready', reading: m.value.whatIf, ...(styled !== null ? { styled } : {}), updating: m.updating || m.answerKey !== answerKey }
}

export interface Stress {
  readonly committed: StressSettings
  readonly pending: StressSettings
  readonly setPending: (next: StressSettings) => void
  /** Commit the pending settings and ask every bar (always, insight 159). */
  readonly refresh: () => void
  /** The tray back to every stress on at its starting size (it runs at the next Refresh). */
  readonly reset: () => void
  /** The stresses the committed answer's plan offers (null where it builds no run: no answer yet, or its table base is
   *  withheld, where the page shows its waiting words). */
  readonly offers: StressOffers | null
  /** The committed answer's plan as compiled (`stressPlanFacts`; null exactly where `offers` is): the tray reads higher
   *  taxes' reach off it. */
  readonly facts: StressPlanFacts | null
  /** What each size is a share of, in the committed answer's own figures (`StressBases`; null exactly where `offers` is):
   *  the tray prints it under each sized row. */
  readonly bases: StressBases | null
  /** Each asked bar's run, by bar (a bar the committed settings do not ask is absent). */
  readonly bars: ReadonlyMap<StressBarId, StressBarRun>
  /** What the bars stress, as compiled: your plan, or the what-if, with its refusal by name. */
  readonly subject: StressSubject
  /** The stressed what-if's own run with no stress, what its bars are held against; null on your plan (its reading is the
   *  answer's own, `planReadingFor`) and where the what-if builds no run. */
  readonly unstressed: StressBarRun | null
}

type StressSlotSnapshot = ReturnType<StressSlot['getSnapshot']>

/** Every bar's slot as one store: one subscription however many bars the table holds (the hooks' order never moves), and
 *  one snapshot that stays the same object until a slot's own snapshot moves. */
function barsStore(slots: ReadonlyMap<StressSlotId, StressSlot>) {
  let last: ReadonlyMap<StressSlotId, StressSlotSnapshot> | null = null
  return {
    subscribe: (onChange: () => void) => {
      const offs = [...slots.values()].map((s) => s.subscribe(onChange))
      return () => offs.forEach((off) => off())
    },
    getSnapshot: (): ReadonlyMap<StressSlotId, StressSlotSnapshot> => {
      const next = [...slots].map(([id, s]) => [id, s.getSnapshot()] as const)
      if (last === null || next.some(([id, snap]) => last!.get(id) !== snap)) last = new Map(next)
      return last
    },
  }
}

export function useStress({
  snapshot,
  active,
  lanes,
  on,
}: {
  readonly snapshot: MemoryModelSnapshot
  readonly active: boolean
  readonly lanes?: Partial<Record<StressSlotId, CopySlotLanes>>
  /** The what-if to stress (one object until it moves); absent, your plan. */
  readonly on?: StressedWhatIf
}): Stress {
  const [slots] = useState(() => new Map<StressSlotId, StressSlot>(STRESS_SLOT_IDS.map((id) => [id, createStressSlot(lanes?.[id])])))
  const [store] = useState(() => barsStore(slots))
  const snaps = useSyncExternalStore(store.subscribe, store.getSnapshot)

  const [committed, setCommitted] = useState<StressSettings>(START_SETTINGS)
  const [pending, setPendingState] = useState<StressSettings>(START_SETTINGS)
  const pendingRef = useRef(pending)
  const setPending = useCallback((next: StressSettings) => {
    pendingRef.current = next
    setPendingState(next)
  }, [])
  const [refreshes, setRefreshes] = useState(0)
  const refresh = useCallback(() => {
    setCommitted(pendingRef.current)
    setRefreshes((n) => n + 1)
  }, [])
  const reset = useCallback(() => setPending(START_SETTINGS), [setPending])

  const answer = snapshot.answer
  // The offers read the plan as compiled (the market drops: its stocks and its stop offset), off the same table base the
  // runner's core builds for every bar, once per answer.
  const subject = useMemo(() => stressSubject(answer, on), [answer, on])
  const plan = subject.kind === 'run' ? subject : null
  const facts = plan?.facts ?? null
  const offers = useMemo(() => (plan === null ? null : stressOffers(plan.draft, plan.facts)), [plan])
  const asks = useMemo(() => {
    if (offers === null) return new Map<StressSlotId, StressAsk>()
    const bars = stressAsks(chosenStresses(committed, offers), on)
    return on === undefined ? new Map<StressSlotId, StressAsk>(bars) : new Map<StressSlotId, StressAsk>([['unstressed', { kind: 'unstressed', on }], ...bars])
  }, [committed, offers, on])
  const aKey = answer.kind === 'headline' || answer.kind === 'date' ? answerKey(answer) : answer.kind
  const seed = snapshot.draft.seed
  const asksKey = canonicalIdentityToken([...asks].map(([id, ask]) => [id, stressKey(ask, answer)]))
  // The last ask's token: the bars ask again only when one of its parts moved (never because the sizes look alike).
  const lastAsked = useRef<string | null>(null)
  useEffect(() => {
    if (!active) return
    const token = `${aKey}|${String(seed)}|${asksKey}|${refreshes}`
    if (lastAsked.current === token) return
    lastAsked.current = token
    for (const [id, ask] of asks) slots.get(id)!.ask(answer, seed, ask)
    // Keyed on the token's parts: `answer` and `asks` are those keys' values.
  }, [active, aKey, seed, asksKey, refreshes, slots])

  // Each bar's last landed count (derived during render: the newest current reading on its own ask).
  const [landed, setLanded] = useState<ReadonlyMap<StressSlotId, LandedCount & { readonly key: string }>>(() => new Map())
  const style = on === undefined ? styleToken(answer) : null
  const bars = new Map<StressBarId, StressBarRun>()
  let unstressed: StressBarRun | null = null
  let nextLanded: Map<StressSlotId, LandedCount & { readonly key: string }> | null = null
  for (const [id, ask] of asks) {
    const snap = snaps.get(id)!
    const view = snap.run.bundleKey === stressKey(ask, answer) ? whatIfSlotView(snap) : null
    const run = barRun(view, heldFor(ask, landed.get(id), style), aKey, slotOnAnswer(snap.run, aKey))
    if (id === 'unstressed') unstressed = run
    else bars.set(id, run)
    const many = snap.many
    if (run.kind === 'ready' && !run.updating && many?.kind === 'ok' && landed.get(id)?.key !== many.key) {
      nextLanded ??= new Map(landed)
      nextLanded.set(id, { key: many.key, reading: run.reading, ...(run.styled !== undefined ? { styled: run.styled } : {}), ask, style })
    }
  }
  if (nextLanded !== null) setLanded(nextLanded)
  // Combined's held count leaves once a bar beside it shows a size it did not run (every single's run is in `bars` now).
  const combinedRun = bars.get('combined')
  const combinedRan = landed.get('combined')?.ask
  if (combinedRun?.kind === 'loading' && combinedRun.held !== undefined && combinedRan?.kind === 'combined' && !heldCombinedFits(combinedRan.choices, bars, asks)) bars.set('combined', { kind: 'loading' })

  return { committed, pending, setPending, refresh, reset, offers, facts, bases: plan?.bases ?? null, bars, subject, unstressed }
}
