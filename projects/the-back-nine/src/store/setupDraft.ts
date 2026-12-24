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
import { depositStepIn, depositsAsOfYear } from '@shared/depositSteps'
import { CURRENT_SCHEMA_VERSION, rothPlanOf, rothStretches, type BudgetLineItem, type RothConversionPlan, type WhatIfLeverV6 } from '@shared/model'
import { livingOf } from '@shared/passed'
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

/** Whether a budget line's years count from the plan's first year: only where everyone living is retired. While
 *  anyone works they count from the last stop, and a move of the first year leaves them alone. */
const linesCountFromFirstYear = (draft: Pick<ScenarioDraft, 'people' | 'passed'>): boolean => livingOf<PersonDraft>(draft).every((p) => p.workStatus === 'retired')

/** A line's next year still to come, `gap` years on, counted from the OLD first year. A repeating line keeps its own
 *  years: the next one due, never every year from now. */
const nextDue = (l: BudgetLineItem, gap: number): number => {
  const every = l.everyYears ?? 1
  return l.startYear >= gap ? l.startYear : l.startYear + Math.ceil((gap - l.startYear) / every) * every
}

/** The budget lines whose years have all passed by `year` (a retired couple's alone: the others count from the stop).
 *  `asOfYear` keeps each one, in the new first year; whoever moves a plan names them, so he can delete a cost that is done. */
export function linesPassedBy(draft: ScenarioDraft, year: number): readonly BudgetLineItem[] {
  const gap = year - draft.startCalendarYear
  if (gap <= 0 || draft.budget === undefined || !linesCountFromFirstYear(draft)) return []
  return draft.budget.filter((l) => l.endYear !== undefined && nextDue(l, gap) > l.endYear)
}

/** Whether a deposits lever's years have all passed by `year`: it holds up to its account's first dated change. */
const depositTryPassed = (l: WhatIfLeverV6, accounts: ScenarioDraft['enteredAccounts'], year: number): boolean =>
  l.kind === 'deposits' && accounts.some((a) => a.id === l.accountId && depositStepIn(a, year) !== undefined)

/** The accounts whose dated deposit change a move to `year` makes today's deposit (`depositsAsOfYear`): whoever moves the plan
 *  says so. */
export const depositChangesReachedBy = (draft: ScenarioDraft, year: number): ScenarioDraft['enteredAccounts'] =>
  year <= draft.startCalendarYear ? [] : draft.enteredAccounts.filter((a) => depositStepIn(a, year) !== undefined && a.ownerIndex !== draft.passed?.personIndex && draft.people[a.ownerIndex]?.workStatus === 'working')

/** The kept what-ifs a move to `year` takes a deposit change out of ({@link leversAsOfYear}), by name: whoever moves the plan
 *  says so. */
export const keptDepositsPassedBy = (draft: ScenarioDraft, year: number): readonly string[] =>
  year <= draft.startCalendarYear ? [] : (draft.keptWhatIfs ?? []).filter((k) => k.levers.some((l) => depositTryPassed(l, draft.enteredAccounts, year))).map((k) => k.name)

/** A Roth plan `gap` years on: each stretch's calendar years as he typed them, those already past taken off. A stretch with
 *  none left goes; no stretch left, no plan. */
const rothPlanOn = (plan: RothConversionPlan, gap: number): RothConversionPlan | undefined =>
  rothPlanOf(
    rothStretches(plan).flatMap((s) => {
      const start = s.startYearOffset - gap
      const years = s.years + Math.min(0, start)
      return years < 1 ? [] : [{ ...s, startYearOffset: Math.max(0, start), years }]
    }),
  )

/** A retired couple's budget line `gap` years on: the calendar years he typed. */
const lineOn = <L extends BudgetLineItem>(l: L, gap: number): L => {
  const due = nextDue(l, gap)
  if (l.endYear === undefined) return { ...l, startYear: due - gap }
  // Its years have passed: kept, in the first year alone.
  if (due > l.endYear) return { ...l, startYear: 0, endYear: 0 }
  return { ...l, startYear: due - gap, endYear: l.endYear - gap }
}

/** A what-if's levers as the plan moves from `from`'s first year to `year`: the one rule for the kept what-ifs on the plan
 *  ({@link asOfYear}) and for the one open in the tray (`useWhatIf.ts`), so the two can't differ. The SAME list where the
 *  first year does not rise. `from` is the plan BEFORE the move, its accounts' dated deposit changes not yet taken off. */
export function leversAsOfYear(levers: readonly WhatIfLeverV6[], from: Pick<ScenarioDraft, 'startCalendarYear' | 'people' | 'passed' | 'enteredAccounts'>, year: number): readonly WhatIfLeverV6[] {
  const gap = year - from.startCalendarYear
  if (gap <= 0) return levers
  const retired = linesCountFromFirstYear(from)
  // A deposit he tried holds up to the account's first dated change. Once the plan starts at or past that year, the years it was
  // for have passed: kept, it would take the change's own place, a planned stop's included.
  return levers.filter((l) => !depositTryPassed(l, from.enteredAccounts, year)).map((l): WhatIfLeverV6 => {
    switch (l.kind) {
      case 'roth': {
        if (l.conversion.kind !== 'plan') return l
        const plan = rothPlanOn(l.conversion.plan, gap)
        return { ...l, conversion: plan === undefined ? { kind: 'none' } : { kind: 'plan', plan } }
      }
      case 'spending':
        return retired && (l.op === 'add' || l.op === 'replace') ? { ...l, line: lineOn(l.line, gap) } : l
      // A calendar year, an age, an id, a count from the first stop or no date at all: nothing counts from the first year.
      case 'stop-year':
      case 'deposits':
      case 'mix':
      case 'withdrawal-order':
      case 'claim-age':
      case 'aca-subsidy':
      case 'inherited-pace':
      case 'one-time-inflow':
      case 'spending-style':
      case 'stock-fall':
      case 'later-stop':
      case 'new-income':
      case 'new-account':
      case 'loan':
      case 'new-loan':
      case 'new-purchase':
      case 'set-withdrawals':
        return l
    }
  })
}

/** The plan as of `year`: a setup begun in December and picked up in January starts this year, and so does a saved plan
 *  he updates in a later year (the balances drawer). Both go through `movedToYear` (`src/ui/planMove.ts`), which writes the
 *  spending total a moved budget needs: nothing else in the app calls this. Everything stored as a
 *  count from the plan's first year keeps the calendar year he typed:
 *  - each age, worked out again from the birth year;
 *  - a Roth plan's first year (its years already past come off; none left, no plan), in the plan and in a kept what-if;
 *  - the look-back income, [two years back, last year]: last year's becomes the older one, alone in its list (a blank second
 *    figure would become null, which no save holds), and the new last year is asked. With last year's blank, or with nobody 64 or
 *    older to ask it for (`missingRequiredFacts`), the list goes;
 *  - health prices he typed, the marketplace's and any other plan's before Medicare: they were for the old first year, so that
 *    year is written beside them (`health.marketplaceQuoteYear`) and `marketplaceFigures.ts` works out the new year's from them.
 *    A year already there stays: it is the year he typed them for;
 *  - where both are retired, a budget line's first and last year, in the plan and in a kept what-if's line. One whose years
 *    have passed stays, in the first year: a cost he typed is never dropped without a word, and counting it leans cautious
 *    (`linesPassedBy` names them). A working couple's lines count from the stop, so they don't move.
 *  - an account's dated deposit changes: the last one reached becomes today's deposits, and the ones passed go.
 *  The saved recommendation goes: it was worked out for the old first year, and its Roth years count from that year.
 *  The other dated facts hold a calendar year or an age already (a purchase's years, one behind the new first year charging
 *  nothing; a loan's own month too, one that starts later included:
 *  its payments fall in the same calendar years, `loanSchedule`), and every dollar stays as he entered it. */
export function asOfYear(draft: ScenarioDraft, year: number): ScenarioDraft {
  const gap = year - draft.startCalendarYear
  if (gap <= 0) return draft
  const aged = (p: PersonDraft): PersonDraft => (p.birthYear === undefined ? p : { ...p, currentAge: year - p.birthYear })
  const { rothConversion, savedRecommendation: _forTheOldYear, ...rest } = draft
  // The couple's figures a card saved for one replaced (schema version 49) move as they would have on the plan.
  const since = draft.passed?.savedSince
  const heldLines = since?.retirement?.budget
  const heldPrices = since?.health
  const heldTyped = heldPrices !== undefined && heldPrices.marketplaceQuoteYear === undefined && (heldPrices.enrolledPremiumMonthlyToday !== undefined || heldPrices.slcspMonthlyToday !== undefined || heldPrices.preMedicareCoverByPerson?.some((c) => c.premiumMonthlyToday !== undefined) === true)
  const passed =
    draft.passed === undefined || since === undefined
      ? draft.passed
      : {
          ...draft.passed,
          savedSince: {
            ...since,
            ...(heldLines !== undefined && draft.people.every((p) => p.workStatus === 'retired') ? { retirement: { ...since.retirement, budget: heldLines.map((l) => lineOn(l, gap)) } } : {}),
            ...(heldTyped ? { health: { ...heldPrices, marketplaceQuoteYear: draft.startCalendarYear } } : {}),
          },
        }
  const converts = rothConversion === undefined ? undefined : rothPlanOn(rothConversion, gap)
  const { irmaaMagiSeed: lookBack, ...health } = draft.health
  const typedPrice =
    health.enrolledPremiumMonthlyToday !== undefined ||
    health.slcspMonthlyToday !== undefined ||
    health.preMedicareCoverByPerson?.some((c) => c.premiumMonthlyToday !== undefined) === true
  // A setup and a saved plan always hold both people; a plan for one is a run's alone and never moves.
  const people = draft.people.map((p: PersonDraft) => aged(p)) as unknown as ScenarioDraft['people']
  const lookBackAsked = livingOf<PersonDraft>({ ...draft, people }).some((p) => p.currentAge !== undefined && p.currentAge >= 64)
  const lastYears = gap === 1 && lookBackAsked ? lookBack?.[1] : undefined
  return {
    ...rest,
    startCalendarYear: year,
    people,
    ...(passed !== undefined ? { passed } : {}),
    ...(draft.enteredAccounts.some((a) => depositStepIn(a, year) !== undefined) ? { enteredAccounts: draft.enteredAccounts.map((a) => depositsAsOfYear(a, year)) } : {}),
    health: {
      ...health,
      ...(typedPrice && health.marketplaceQuoteYear === undefined ? { marketplaceQuoteYear: draft.startCalendarYear } : {}),
      ...(lastYears !== undefined ? { irmaaMagiSeed: [lastYears] } : {}),
    },
    ...(converts !== undefined ? { rothConversion: converts } : {}),
    ...(draft.budget !== undefined && linesCountFromFirstYear(draft) ? { budget: draft.budget.map((l) => lineOn(l, gap)) } : {}),
    ...(draft.keptWhatIfs !== undefined ? { keptWhatIfs: draft.keptWhatIfs.map((k) => ({ ...k, levers: leversAsOfYear(k.levers, draft, year) })) } : {}),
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
