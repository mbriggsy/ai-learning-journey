/**
 * src/store/setupDraft.ts: the setup, kept as it is typed (Briggsy's sit-down, 2026-12-19: he lost everything he had typed
 * when a server stopped). Every card saved in setup is written to this browser at once, with no button to press, until the
 * first Save locks the plan behind the passphrase. Until then the copy is PLAIN, his ruling that day; the first Save deletes
 * it in the transaction that writes the vault (`db.ts` `writeVault` clears the store).
 *
 * KEPT AS AN OBJECT, NEVER AS JSON. A blank slot (`[undefined, 5]`) survives IndexedDB's own copy; JSON turns it into
 * `null`, which the missing-fact check reads as an answer.
 *
 * NEVER OVERWRITE WHAT THIS BUILD CAN'T READ. A record from a newer build, or a damaged one, reads as `unreadable` and
 * stays where it is until the household starts over. A plain-shape check is all that stands here on purpose: the same build
 * was running on this very draft, so a stricter check could only lock a household out of its own entries. The first Save
 * runs the whole decode.
 *
 * ONE TAB KEEPS. Each write carries a fresh token and lands only over the token this tab last read or wrote, so a second
 * tab can't silently drop the first one's cards: it stops (`elsewhere`) and says so.
 */
import { CURRENT_SCHEMA_VERSION, type BudgetLineItem, type RothConversionPlan } from '@shared/model'
import { climbSetupDraft } from '@shared/scenarioCodec'
import { freshStableId, withMissingIds } from '@shared/stableIds'
import { clearSetupRecord, readSetupRecord, serializeVaultWrite, writeSetupRecord, type VaultDb } from './db'
import type { PersonDraft, ScenarioDraft } from './memoryModel'

/** What is kept: the plan so far, the setup step he was on, and whether he had finished setup (the home was open). */
export interface KeptSetup {
  readonly draft: ScenarioDraft
  readonly step: string
  readonly completed: boolean
}

interface SetupRecord extends KeptSetup {
  readonly schemaVersion: number
  readonly token: string
}

export type SetupProbe =
  | { readonly kind: 'none' }
  | { readonly kind: 'kept'; readonly kept: KeptSetup }
  | { readonly kind: 'unreadable' }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Read one raw record: the saved plan's version steps, then the shape every page relies on. Blanks are allowed. */
export function decodeSetupRecord(raw: unknown): Exclude<SetupProbe, { kind: 'none' }> {
  const unreadable = { kind: 'unreadable' } as const
  if (!isObj(raw) || !isObj(raw.draft) || typeof raw.step !== 'string') return unreadable
  const climbed = climbSetupDraft({ ...raw.draft, schemaVersion: raw.schemaVersion })
  if (!climbed.ok) return unreadable
  const { schemaVersion: _label, ...d } = climbed.fields
  const shaped =
    Array.isArray(d.people) &&
    d.people.length === 2 &&
    d.people.every(isObj) &&
    Array.isArray(d.enteredAccounts) &&
    d.enteredAccounts.every(isObj) &&
    Array.isArray(d.incomeStreams) &&
    d.incomeStreams.every(isObj) &&
    isObj(d.tickerClassifications) &&
    isObj(d.health) &&
    Number.isInteger(d.startCalendarYear)
  if (!shaped) return unreadable
  return { kind: 'kept', kept: { draft: withMissingIds(d as unknown as ScenarioDraft), step: raw.step, completed: raw.completed === true } }
}

/** The kept plan as of `year`: a setup begun in December and picked up in January starts this year, and everything stored
 *  as a count from the plan's first year keeps the calendar year he typed:
 *  - each age, worked out again from the birth year;
 *  - a Roth plan's first year (its years already past come off; none left, no plan), in the plan and in a kept what-if;
 *  - the look-back income, [two years back, last year]: last year's becomes the older one, and the new last year is asked;
 *  - where both are retired, a budget line's first and last year. One whose years have passed stays, in the first year: a
 *    cost he typed is never dropped without a word, and counting it leans cautious. A working couple's lines count from
 *    the stop, so they don't move.
 *  The other dated facts hold a calendar year or an age already. */
export function asOfYear(draft: ScenarioDraft, year: number): ScenarioDraft {
  const gap = year - draft.startCalendarYear
  if (gap <= 0) return draft
  const aged = (p: PersonDraft): PersonDraft => (p.birthYear === undefined ? p : { ...p, currentAge: year - p.birthYear })
  const roth = (plan: RothConversionPlan): RothConversionPlan | undefined => {
    const start = plan.startYearOffset - gap
    const years = plan.years + Math.min(0, start)
    return years < 1 ? undefined : { ...plan, startYearOffset: Math.max(0, start), years }
  }
  const { rothConversion, ...rest } = draft
  const converts = rothConversion === undefined ? undefined : roth(rothConversion)
  const { irmaaMagiSeed: lookBack, ...health } = draft.health
  const retired = draft.people.every((p) => p.workStatus === 'retired')
  const sooner = (l: BudgetLineItem): BudgetLineItem => {
    const every = l.everyYears ?? 1
    // A repeating line keeps its own years: the next one still to come, never every year from now.
    const start = l.startYear >= gap ? l.startYear : l.startYear + Math.ceil((gap - l.startYear) / every) * every
    const end = l.endYear === undefined ? undefined : Math.max(0, l.endYear - gap)
    const startYear = end === undefined ? start - gap : Math.min(start - gap, end)
    return { ...l, startYear, ...(end !== undefined ? { endYear: end } : {}) }
  }
  return {
    ...rest,
    startCalendarYear: year,
    people: [aged(draft.people[0]), aged(draft.people[1])],
    health: { ...health, ...(lookBack !== undefined && gap === 1 ? { irmaaMagiSeed: [lookBack[1], undefined] } : {}) },
    ...(converts !== undefined ? { rothConversion: converts } : {}),
    ...(draft.budget !== undefined && retired ? { budget: draft.budget.map(sooner) } : {}),
    ...(draft.keptWhatIfs !== undefined
      ? {
          keptWhatIfs: draft.keptWhatIfs.map((k) => ({
            ...k,
            levers: k.levers.map((l) => {
              if (l.kind !== 'roth' || l.conversion.kind !== 'plan') return l
              const plan = roth(l.conversion.plan)
              return { ...l, conversion: plan === undefined ? { kind: 'none' as const } : { kind: 'plan' as const, plan } }
            }),
          })),
        }
      : {}),
  }
}

/** `idle`: nothing to keep yet. `writing`: the last entry is on its way. `kept`: it is in the browser. `failed`: the browser
 *  refused it (the next entry tries again). `elsewhere`: another tab changed, saved or cleared this plan; this one stops. */
export type KeepStatus = 'idle' | 'writing' | 'kept' | 'failed' | 'elsewhere'

export interface SetupKeeper {
  /** What this browser holds. A kept setup becomes the one this tab writes over. */
  readonly probe: () => Promise<SetupProbe>
  /** Keep `setup` now. Calls made while a write is in flight fold into one write of the newest. */
  readonly keep: (setup: KeptSetup) => void
  /** Delete what is kept ("Start over"). */
  readonly startOver: () => Promise<void>
  /** The token of the record this tab last read or wrote: what the first Save checks, so it never clears another tab's entries. */
  readonly lastToken: () => string | undefined
  readonly getStatus: () => KeepStatus
  readonly subscribe: (listener: () => void) => () => void
}

export function createSetupKeeper(getDb: () => Promise<VaultDb>): SetupKeeper {
  /** The token of the record this tab last read or wrote; undefined while it knows of none. */
  let token: string | undefined
  let next: KeptSetup | null = null
  let draining = false
  let status: KeepStatus = 'idle'
  const listeners = new Set<() => void>()
  const set = (to: KeepStatus): void => {
    if (to === status) return
    status = to
    for (const l of listeners) l()
  }

  const drain = async (): Promise<void> => {
    draining = true
    while (next !== null) {
      const record: SetupRecord = { ...next, schemaVersion: CURRENT_SCHEMA_VERSION, token: freshStableId(new Set()) }
      next = null
      const written = await serializeVaultWrite(async () => {
        const done = await writeSetupRecord(await getDb(), record, token)
        // Taken up inside the queue, so a Save queued right behind this write reads it.
        if (done.ok) token = record.token
        return done
      }).catch(() => ({ ok: false, reason: 'write-failed' }) as const)
      if (written.ok) {
        if (next === null) set('kept')
      } else if (written.reason === 'moved' || written.reason === 'vault-exists') {
        next = null
        set('elsewhere')
      } else if (next === null) {
        set('failed')
      }
    }
    draining = false
  }

  return {
    async probe() {
      const raw = await readSetupRecord(await getDb())
      if (raw === undefined) {
        token = undefined
        return { kind: 'none' }
      }
      const read = decodeSetupRecord(raw)
      // An unreadable record's token is never taken up, so nothing this tab keeps can land over it.
      if (read.kind === 'kept') {
        token = (raw as SetupRecord).token
        set('kept')
      }
      return read
    },
    keep(setup) {
      if (status === 'elsewhere') return
      next = setup
      set('writing')
      if (!draining) void drain()
    },
    async startOver() {
      await serializeVaultWrite(async () => clearSetupRecord(await getDb()))
      token = undefined
      set('idle')
    },
    lastToken: () => token,
    getStatus: () => status,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
