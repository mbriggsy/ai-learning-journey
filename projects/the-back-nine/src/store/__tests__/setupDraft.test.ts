/**
 * The kept setup (`setupDraft.ts`, 2026-12-19) against the real store layer on fake-indexeddb. What he typed must come back,
 * blanks as blanks; the first Save must leave no plain copy; and nothing may write over entries it can't read or didn't write.
 */
import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { CURRENT_SCHEMA_VERSION, SETUP_DRAFT_KEY, VAULT_STORE_NAME, type RothConversionStretch } from '@shared/model'
import { missingRequiredFacts } from '@intake/intakeMap'
import { loadVault, openVaultDb, readSetupRecord, writeVault, type VaultDb } from '../db'
import { createMemoryModel, type ScenarioDraft } from '../memoryModel'
import type { EngineClient } from '../engineClient'
import { asOfYear, createSetupKeeper, decodeSetupRecord, depositChangesReachedBy, keptDepositsPassedBy, leversAsOfYear, linesPassedBy, payChangesReachedBy, type SetupKeeper } from '../setupDraft'
import { DEV_SEEDS } from '../../ui/devSeeds'

let db: VaultDb
beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory()
  db = await openVaultDb()
})

const blank = createMemoryModel({
  client: { engine: {}, reset: () => {}, runningInWorker: true } as unknown as EngineClient,
  builders: { buildSpineParams: () => null, buildDateInput: () => null },
  startCalendarYear: 2026,
}).getSnapshot().draft

/** A made-up household, half typed: the second person is blank, and the first slot of a per-person list is a hole. */
const half: ScenarioDraft = {
  ...blank,
  people: [{ name: 'Pat', birthYear: 1970, currentAge: 56, workStatus: 'working' }, { workStatus: 'working' }],
  health: { workingYearInvestmentByPerson: [undefined, 500] },
}

const settled = (k: SetupKeeper) =>
  new Promise<void>((resolve) => {
    const done = () => k.getStatus() !== 'writing' && (off(), resolve())
    const off = k.subscribe(done)
    done()
  })
const tab = () => createSetupKeeper(async () => db)
const bytes = (n: number) => new Uint8Array([n])
const VAULT = {
  model: { iv: bytes(1), ciphertext: bytes(2) },
  passphraseWrap: { salt: bytes(3), iv: bytes(4), wrappedDataKey: bytes(5) },
  recoveryWrap: { salt: bytes(6), iv: bytes(7), wrappedDataKey: bytes(8) },
}

describe('what he typed comes back', () => {
  it('a half-typed plan reopens as it was, at its step, with every blank still missing', async () => {
    const a = tab()
    a.keep({ draft: half, step: 'income', completed: false })
    await settled(a)
    expect(a.getStatus()).toBe('kept')
    const read = await tab().probe()
    if (read.kind !== 'kept') throw new Error(`expected the kept setup, got ${read.kind}`)
    expect(read.kept).toEqual({ draft: half, step: 'income', completed: false })
    // The hole must still read as a missing fact: JSON would have made it null, which counts as answered.
    expect(read.kept.draft.health.workingYearInvestmentByPerson![0]).toBeUndefined()
    expect(missingRequiredFacts(read.kept.draft)).toEqual(missingRequiredFacts(half))
    expect((await loadVault(db)).kind, 'a kept setup never reads as a vault').toBe('no-vault')
  })

  it('entries made while a write is on its way are all kept: the newest wins', async () => {
    const a = tab()
    for (const step of ['family', 'income', 'savings']) a.keep({ draft: half, step, completed: false })
    await settled(a)
    const read = await tab().probe()
    expect(read.kind === 'kept' && read.kept.step).toBe('savings')
  })

  it('a refused write says so, and the next entry tries again', async () => {
    let up = false
    const a = createSetupKeeper(async () => {
      if (!up) throw new Error('storage refused')
      return db
    })
    a.keep({ draft: half, step: 'family', completed: false })
    await settled(a)
    expect(a.getStatus()).toBe('failed')
    up = true
    a.keep({ draft: half, step: 'income', completed: false })
    await settled(a)
    expect(a.getStatus()).toBe('kept')
  })

  it('picked up after New Year: the plan starts that year and the ages follow the birth years', () => {
    const next = asOfYear(half, 2027)
    expect([next.startCalendarYear, next.people[0].currentAge, next.people[1]!.currentAge]).toEqual([2027, 57, undefined])
    expect(asOfYear(half, 2026)).toBe(half)
  })

  it('an account’s later deposits at a move: the year before one keeps them all; its year makes it today’s; past it, the ones passed go', () => {
    const account = { id: 'a', ownerIndex: 0, kind: '401k', annualContribution: 10_000, employerMatchAnnual: 4_000, depositPeriod: 'month' } as const
    const steps = [{ fromYear: 2030, annualContribution: 6_000 }, { fromYear: 2033, annualContribution: 9_000, employerMatchAnnual: 3_000 }] as const
    const plan: ScenarioDraft = {
      ...half,
      enteredAccounts: [{ ...account, depositSteps: steps }],
      keptWhatIfs: [{ id: 'k', name: 'Save more', levers: [{ kind: 'deposits', accountId: 'a', annualContribution: 20_000 }] }],
    }
    const { employerMatchAnnual: _gone, ...noMatch } = account
    const before = asOfYear(plan, 2029)
    expect(before.enteredAccounts).toStrictEqual(plan.enteredAccounts)
    expect(before.keptWhatIfs![0]!.levers).toHaveLength(1)
    expect(keptDepositsPassedBy(plan, 2029)).toEqual([])
    expect(depositChangesReachedBy(plan, 2029)).toEqual([])
    for (const year of [2030, 2032]) {
      const next = asOfYear(plan, year)
      expect(next.enteredAccounts, 'no match in the change means none').toStrictEqual([{ ...noMatch, annualContribution: 6_000, depositSteps: [steps[1]] }])
      expect(next.keptWhatIfs![0]!.levers, 'the deposit he tried held only until 2030').toEqual([])
      expect(keptDepositsPassedBy(plan, year)).toEqual(['Save more'])
      expect(depositChangesReachedBy(plan, year).map((a) => a.id)).toEqual(['a'])
    }
    expect(asOfYear(plan, 2033).enteredAccounts).toStrictEqual([{ ...account, annualContribution: 9_000, employerMatchAnnual: 3_000 }])
  })

  it('changes of pay at a move: the year before one keeps them all; its year makes it today’s; past it, the ones passed go, with the birth year still blank too', () => {
    const steps = [{ fromYear: 2030, payReal: 60_000 }, { fromYear: 2033, payReal: 90_000 }] as const
    const [first, second] = DEV_SEEDS.dip!.people
    const person = { ...first, payPeriod: 'month' } as const
    const plan: ScenarioDraft = { ...DEV_SEEDS.dip!, people: [{ ...person, paySteps: steps }, second!] }
    const at = (year: number) => asOfYear(plan, year).people[0]
    const aged = (year: number) => ({ ...person, currentAge: year - person.birthYear! })
    expect(at(2029)).toStrictEqual({ ...aged(2029), paySteps: steps })
    expect(payChangesReachedBy(plan, 2029)).toEqual([])
    for (const year of [2030, 2032]) {
      expect(at(year)).toStrictEqual({ ...aged(year), earnedIncomeReal: 60_000, paySteps: [steps[1]] })
      expect(payChangesReachedBy(plan, year)).toEqual([0])
    }
    expect(at(2034), 'no empty list is left').toStrictEqual({ ...aged(2034), earnedIncomeReal: 90_000 })
    const unborn: ScenarioDraft = { ...half, people: [{ workStatus: 'working', earnedIncomeReal: 50_000, paySteps: steps }, half.people[1]!] }
    expect(asOfYear(unborn, 2031).people[0]).toStrictEqual({ workStatus: 'working', earnedIncomeReal: 60_000, paySteps: [steps[1]] })
    expect(payChangesReachedBy({ ...plan, passed: { personIndex: 0, year: 2029 } as unknown as NonNullable<ScenarioDraft['passed']> }, 2030), 'never said of the one who passed').toEqual([])
  })

  it('after New Year every year he typed is still the year he typed: the Roth plan, the look-back income, a retired couple’s lines', () => {
    const line = { category: 'housing', label: '', annualAmountReal: 1_000, tier: 'essentials' } as const
    const retired: ScenarioDraft = {
      ...blank,
      people: [{ workStatus: 'retired', birthYear: 1960, currentAge: 66 }, { workStatus: 'retired' }],
      health: { irmaaMagiSeed: [120_000, 110_000] }, // typed in 2026, for 2024 and 2025
      rothConversion: { annualAmountReal: 20_000, startYearOffset: 2, years: 5 }, // 2028 to 2032
      budget: [
        { ...line, startYear: 5, endYear: 8 }, // 2031 to 2034
        { ...line, startYear: 0 }, // for life
        { ...line, startYear: 0, everyYears: 4 }, // 2026, 2030, 2034…
        { ...line, startYear: 0, endYear: 0 }, // 2026 alone
      ],
    }
    const next = asOfYear(retired, 2027)
    expect(next.rothConversion).toEqual({ annualAmountReal: 20_000, startYearOffset: 1, years: 5 })
    expect(next.health.irmaaMagiSeed, '2025 is now two years back; 2026 is asked').toStrictEqual([110_000])
    expect(next.budget!.map((l) => [l.startYear, l.endYear])).toEqual([
      [4, 7],
      [0, undefined],
      [3, undefined],
      [0, 0], // passed, kept in the first year and never dropped
    ])
    // A plan already under way keeps the years it has left, and one whose years have all passed goes.
    // Several stretches: each keeps its calendar years, and one whose years have all passed goes.
    const list = (a: RothConversionStretch, b: RothConversionStretch) => asOfYear({ ...retired, rothConversion: { stretches: [a, b] } }, 2028).rothConversion
    const later = { line: 'bracket-22' as const, startYearOffset: 5, years: 4 }
    expect(list({ annualAmountReal: 20_000, startYearOffset: 1, years: 3 }, later)).toEqual({ stretches: [{ annualAmountReal: 20_000, startYearOffset: 0, years: 2 }, { ...later, startYearOffset: 3 }] })
    expect(list({ annualAmountReal: 20_000, startYearOffset: 0, years: 2 }, later), 'one left is a plan of one stretch').toEqual({ ...later, startYearOffset: 3 })
    const under = (years: number) => asOfYear({ ...retired, rothConversion: { annualAmountReal: 20_000, startYearOffset: 0, years } }, 2027).rothConversion
    expect(under(3)).toEqual({ annualAmountReal: 20_000, startYearOffset: 0, years: 2 })
    expect(under(1)).toBeUndefined()
    // A working couple's lines count from the stop, so they stay.
    expect(asOfYear({ ...retired, people: half.people }, 2027).budget).toEqual(retired.budget)
    // A loss carried into 2026 keeps its year: a 2027 plan counts none of it, and its card asks for the newer one.
    const loss = { amount: 24_000, year: 2026 }
    expect(asOfYear({ ...retired, lossCarryover: loss }, 2027).lossCarryover).toEqual(loss)
    // Nobody is 64 or older, so nothing asks for the look-back income: so what is left of it goes.
    const young: ScenarioDraft = { ...retired, people: [{ workStatus: 'retired', birthYear: 1970, currentAge: 56 }, { workStatus: 'retired' }] }
    expect(asOfYear(young, 2027).health.irmaaMagiSeed).toBeUndefined()
    // The year he left blank is not a figure to carry: nothing stays, and no list with a hole in it.
    for (const seed of [[120_000], [120_000, undefined]]) expect('irmaaMagiSeed' in asOfYear({ ...retired, health: { irmaaMagiSeed: seed } }, 2027).health).toBe(false)
    expect(asOfYear(retired, 2028).health.irmaaMagiSeed, 'two years on, both figures are for other years').toBeUndefined()
  })

  it('a saved plan moved a year on: a kept what-if’s line moves with the plan’s lines, a finished repeat gains no charge, the old recommendation goes', () => {
    const line = { category: 'housing', label: '', annualAmountReal: 1_000, tier: 'essentials' } as const
    const saved: ScenarioDraft = {
      ...blank,
      people: [{ workStatus: 'retired' }, { workStatus: 'retired' }],
      budget: [
        { ...line, label: 'roof', startYear: 0, endYear: 0 }, // 2026 alone: passed
        { ...line, label: 'car', startYear: 0, endYear: 2, everyYears: 4 }, // due 2026, then 2030, but it ends in 2028: passed
        { ...line, label: 'trip', startYear: 1, endYear: 3 }, // 2027 to 2029
      ],
      keptWhatIfs: [
        {
          id: 'k1',
          name: 'A bigger trip',
          levers: [
            { kind: 'spending', op: 'add', line: { ...line, id: 'l9', startYear: 5, endYear: 8 } }, // 2031 to 2034
            { kind: 'spending', op: 'total', annualSpendingReal: 90_000 },
            { kind: 'stop-year', calendarYear: 2030 },
          ],
        },
      ],
      savedRecommendation: {} as NonNullable<ScenarioDraft['savedRecommendation']>,
    }
    expect(linesPassedBy(saved, 2027).map((l) => l.label)).toEqual(['roof', 'car'])
    expect(linesPassedBy(saved, 2026), 'the same year: nothing has passed').toEqual([])
    const next = asOfYear(saved, 2027)
    expect(next.budget!.map((l) => [l.startYear, l.endYear])).toEqual([
      [0, 0],
      [0, 0], // kept in the first year like any passed line, never charged in a year it was not due
      [0, 2],
    ])
    expect(next.keptWhatIfs![0]!.levers).toEqual([
      { kind: 'spending', op: 'add', line: { ...line, id: 'l9', startYear: 4, endYear: 7 } },
      { kind: 'spending', op: 'total', annualSpendingReal: 90_000 },
      { kind: 'stop-year', calendarYear: 2030 },
    ])
    expect(leversAsOfYear(saved.keptWhatIfs![0]!.levers, saved, 2027), 'the one rule, as the tray’s own what-if moves by it').toEqual(next.keptWhatIfs![0]!.levers)
    expect(leversAsOfYear(saved.keptWhatIfs![0]!.levers, saved, 2026), 'no move, no change').toBe(saved.keptWhatIfs![0]!.levers)
    expect('savedRecommendation' in next, 'worked out for 2026: its Roth years count from that year').toBe(false)
    // While one of them works, lines count from the stop: the plan's and the what-if's both stay.
    const working = asOfYear({ ...saved, people: half.people }, 2027)
    expect(working.budget).toEqual(saved.budget)
    expect(working.keptWhatIfs).toEqual(saved.keptWhatIfs)
    expect(linesPassedBy({ ...saved, people: half.people }, 2027)).toEqual([])
  })
})

describe('the first Save locks it', () => {
  it('writing the vault deletes the plain copy, and a late entry can’t put one back', async () => {
    const a = tab()
    a.keep({ draft: half, step: 'goals', completed: true })
    await settled(a)
    expect(await readSetupRecord(db), '[non-vacuity] a plain copy was there').toBeDefined()
    expect((await writeVault(db, VAULT)).ok).toBe(true)
    expect(await readSetupRecord(db)).toBeUndefined()
    a.keep({ draft: half, step: 'goals', completed: true })
    await settled(a)
    expect(a.getStatus()).toBe('elsewhere')
    expect(await readSetupRecord(db)).toBeUndefined()
    expect((await loadVault(db)).kind).toBe('vault')
  })
})

describe('nothing writes over entries it didn’t write or can’t read', () => {
  it('two tabs: the second to write stops and says so, and the first one’s entries stand', async () => {
    const a = tab()
    a.keep({ draft: half, step: 'family', completed: false })
    await settled(a)
    const b = tab()
    await b.probe()
    a.keep({ draft: half, step: 'income', completed: false })
    await settled(a)
    b.keep({ draft: blank, step: 'family', completed: false })
    await settled(b)
    expect(b.getStatus()).toBe('elsewhere')
    const read = await tab().probe()
    expect(read.kind === 'kept' && read.kept).toEqual({ draft: half, step: 'income', completed: false })
  })

  it('a setup from a newer build, or a damaged one, is named and left alone until he starts over', async () => {
    for (const raw of [
      { schemaVersion: CURRENT_SCHEMA_VERSION + 1, token: 't', step: 'income', completed: false, draft: half },
      { schemaVersion: CURRENT_SCHEMA_VERSION, token: 't', step: 'income', completed: false, draft: { ...half, people: 'x' } },
    ]) {
      await db.put(VAULT_STORE_NAME, raw, SETUP_DRAFT_KEY)
      const a = tab()
      expect(await a.probe()).toEqual({ kind: 'unreadable' })
      a.keep({ draft: blank, step: 'family', completed: false })
      await settled(a)
      expect(a.getStatus()).toBe('elsewhere')
      expect(await readSetupRecord(db)).toEqual(raw)
      const b = tab()
      await b.startOver()
      b.keep({ draft: half, step: 'family', completed: false })
      await settled(b)
      expect(b.getStatus()).toBe('kept')
      await b.startOver()
    }
  })

  // His sit-down's note 27: an account added on Savings is kept with its deposits and no balance until Net Worth asks it.
  it('a kept setup holding an account with no balance yet opens with its deposits, and still owes that balance', () => {
    const owing: ScenarioDraft = {
      ...half,
      enteredAccounts: [{ id: 'a1', ownerIndex: 0, kind: '401k', annualContribution: 12_000, employerMatchAnnual: 3_000 }],
    }
    const read = decodeSetupRecord({ schemaVersion: CURRENT_SCHEMA_VERSION, token: 't', step: 'savings', completed: false, draft: owing })
    expect(read).toEqual({ kind: 'kept', kept: { draft: owing, step: 'savings', completed: false } })
    if (read.kind !== 'kept') throw new Error('kept')
    expect(read.kept.draft.enteredAccounts[0]!.valueToday).toBeUndefined()
    expect(missingRequiredFacts(read.kept.draft)).toContainEqual({ labelKey: 'accountValueLabel', personIndex: 0, accountIndex: 0 })
  })

  it('a setup kept at an older label climbs the saved plan’s own steps', () => {
    const read = decodeSetupRecord({ schemaVersion: 14, token: 't', step: 'income', completed: false, draft: half })
    expect(read).toEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    // The same step refuses a field its label could not have written, so this is the plan's ladder and not a relabel.
    const refused = decodeSetupRecord({ schemaVersion: 14, token: 't', step: 'income', completed: false, draft: { ...half, spendingStyle: { kind: 'guardrails' } } })
    expect(refused.kind).toBe('unreadable')
  })

  // The account build: a setup half-typed before it (version 16) must open in it, and one typed in it keeps what it added.
  it('a half-typed setup kept at version 16 opens as it was; a name or holdings opens only under the version that writes them', () => {
    const account = { id: 'acct-a', ownerIndex: 0, kind: 'brokerage', valueToday: 50_000 } as const
    const typed: ScenarioDraft = { ...half, enteredAccounts: [{ ...account, ticker: 'VTI' }] }
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'net-worth', completed: false, draft })
    expect(read(16, typed)).toEqual({ kind: 'kept', kept: { draft: typed, step: 'net-worth', completed: false } })
    for (const added of [{ name: 'Joint' }, { holdings: [{ kind: 'cash', valueToday: 50_000 }] }]) {
      const draft = { ...half, enteredAccounts: [{ ...account, ...added }] }
      expect(read(17, draft).kind, JSON.stringify(added)).toBe('kept')
      expect(read(16, draft).kind, JSON.stringify(added)).toBe('unreadable')
    }
  })

  // Note 8: his entries may sit at version 17 with one cost basis typed for a listed account. It must come back as typed.
  it('a half-typed setup kept at version 17 opens with its lines and its typed cost basis; a line’s own basis opens only under version 18', () => {
    const account = { id: 'acct-a', ownerIndex: 0, kind: 'brokerage', valueToday: 50_000, basis: 31_000 } as const
    const lines = [{ kind: 'fund', ticker: 'VTI', valueToday: 45_000 }, { kind: 'cash', valueToday: 5_000 }] as const
    const typed: ScenarioDraft = { ...half, enteredAccounts: [{ ...account, name: 'Joint', holdings: lines }] }
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'net-worth', completed: false, draft })
    expect(read(17, typed)).toEqual({ kind: 'kept', kept: { draft: typed, step: 'net-worth', completed: false } })
    const own = { ...half, enteredAccounts: [{ ...account, holdings: [{ ...lines[0], basis: 26_000 }, lines[1]] }] }
    expect(read(18, own).kind).toBe('kept')
    expect(read(17, own).kind).toBe('unreadable')
  })

  // U21: his entries sit at version 18, with a cost basis on each line and a single stock among them.
  it('a half-typed setup kept at version 18 opens with every line and its own cost basis', () => {
    const typed: ScenarioDraft = {
      ...half,
      enteredAccounts: [
        {
          id: 'acct-a',
          ownerIndex: 0,
          kind: 'brokerage',
          name: 'Joint',
          valueToday: 50_000,
          basis: 31_000,
          holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 35_000, basis: 20_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 10_000, basis: 6_000 }, { kind: 'cash', valueToday: 5_000 }],
        },
      ],
      tickerClassifications: { ZZZQX: { kind: 'simple', choice: 'stocks' } },
    }
    expect(decodeSetupRecord({ schemaVersion: 18, token: 't', step: 'net-worth', completed: false, draft: typed })).toEqual({ kind: 'kept', kept: { draft: typed, step: 'net-worth', completed: false } })
  })

  // Notes 17 and 19: his entries sit at version 19, with yearly deposits, a budget line by the month (added inside 19) and
  // a working year's cost. Every one must come back as typed, and neither new field may be read into them.
  it('a half-typed setup kept at version 19 opens as typed; deposits by the month and premiums apart open only under version 20', () => {
    const account = { id: 'acct-a', ownerIndex: 0, kind: 'brokerage', name: 'Joint', valueToday: 50_000, basis: 31_000, annualContribution: 6_000 } as const
    const typed: ScenarioDraft = {
      ...half,
      enteredAccounts: [account],
      budget: [{ id: 'line-a', category: 'food', label: 'Groceries', annualAmountReal: 12_000, amountPeriod: 'month', tier: 'essentials', startYear: 0 }],
      workingYearCost: { kind: 'entered', amountReal: 84_000, entryPeriod: 'month', stateTaxReading: 'unpriced' },
    }
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'expenses', completed: false, draft })
    expect(read(19, typed)).toStrictEqual({ kind: 'kept', kept: { draft: typed, step: 'expenses', completed: false } })
    for (const added of [
      { ...typed, enteredAccounts: [{ ...account, depositPeriod: 'month' }] },
      { ...typed, workingYearCost: { ...typed.workingYearCost, premiumsReal: 10_800 } },
    ]) {
      expect(read(20, added).kind).toBe('kept')
      expect(read(19, added).kind).toBe('unreadable')
    }
  })

  // Note 26: his entries sit at version 20, the marketplace prices typed or still blank. Both must come back as they were, and
  // a county may not be read into them.
  it('a half-typed setup kept at version 20 opens as typed, its prices typed or blank; a picked county opens only under version 21', () => {
    const typed: ScenarioDraft = { ...half, retirementState: 'NC', health: { enrolledPremiumMonthlyToday: 1_500, slcspMonthlyToday: 1_400 } }
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'goals', completed: false, draft })
    for (const draft of [typed, { ...typed, health: {} }]) expect(read(20, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'goals', completed: false } })
    const picked = { ...typed, health: { marketplaceArea: '37119' } }
    expect(read(21, picked)).toStrictEqual({ kind: 'kept', kept: { draft: picked, step: 'goals', completed: false } })
    expect(read(20, picked).kind).toBe('unreadable')
  })

  // Note 30: his entries sit at version 21, the working year one figure in two parts or not answered. Both must come back as
  // they were, with no list read into them.
  it('a half-typed setup kept at version 21 opens as typed; a working year line by line opens only under version 22', () => {
    const cost = { kind: 'entered', amountReal: 94_800, entryPeriod: 'month', stateTaxReading: 'agi-derived', premiumsReal: 10_800 } as const
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'expenses', completed: false, draft })
    const typed: ScenarioDraft = { ...half, workingYearCost: cost }
    for (const draft of [half, typed]) expect(read(21, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'expenses', completed: false } })
    const listed = { ...half, workingYearCost: { ...cost, itemized: { lines: [{ category: 'food', label: '', annualAmountReal: 78_000 }], medicalReal: 6_000 } } }
    expect(read(22, listed)).toStrictEqual({ kind: 'kept', kept: { draft: listed, step: 'expenses', completed: false } })
    expect(read(21, listed).kind).toBe('unreadable')
  })

  // Note 34: the working years' card half filled, added inside version 23. The kept setup carries it as typed, and beside a
  // finished answer (a copy from before the field finished the card) it still opens.
  it('a working year not finished comes back as typed through the keeper, still owed; beside a finished answer it opens too', async () => {
    const typed: ScenarioDraft = { ...half, workingYearCostStarted: { entryPeriod: 'month', lines: [{ category: 'food', label: 'Groceries', annualAmountReal: 13_000 }] } }
    const a = tab()
    a.keep({ draft: typed, step: 'expenses', completed: false })
    await settled(a)
    const read = await tab().probe()
    expect(read).toStrictEqual({ kind: 'kept', kept: { draft: typed, step: 'expenses', completed: false } })
    expect(missingRequiredFacts(typed).map((m) => m.labelKey)).toContain('profileWorkingCostName')
    const both: ScenarioDraft = { ...typed, workingYearCost: { kind: 'entered', amountReal: 94_800, entryPeriod: 'month', stateTaxReading: 'agi-derived', premiumsReal: 10_800 } }
    expect(decodeSetupRecord({ schemaVersion: 23, token: 't', step: 'expenses', completed: false, draft: both })).toStrictEqual({ kind: 'kept', kept: { draft: both, step: 'expenses', completed: false } })
    expect(missingRequiredFacts(both).map((m) => m.labelKey)).not.toContain('profileWorkingCostName')
  })

  // Note 37: his entries sit at version 22 with nobody asked who works longer. They must come back as they were, never read
  // as his answer; "neither of us" opens only under version 23.
  it('a half-typed setup kept at version 22 opens as typed, with no answer read into it; "neither of us works longer" opens only under version 23', () => {
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    expect(read(22, half)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    const answered = { ...half, stopTogether: true }
    expect(read(23, answered)).toStrictEqual({ kind: 'kept', kept: { draft: answered, step: 'income', completed: false } })
    expect(read(22, answered).kind).toBe('unreadable')
  })

  // His setup sits at 23 today, half typed: it must cross the 23 to 24 step untouched. An income's id opens only under 24.
  it('a half-typed setup kept at version 23 opens as typed, a half-filled income list included; an income’s id opens only under version 24', () => {
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const pension = { ownerIndex: 0, type: 'pension', annualRealToday: 12_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0, name: 'Harbor pension', amountPeriod: 'month' }
    for (const draft of [half, { ...half, stopTogether: true, incomeStreams: [pension] }]) {
      expect(read(23, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
    }
    const withId = { ...half, incomeStreams: [{ ...pension, id: 'income-1' }] }
    expect(read(24, withId)).toStrictEqual({ kind: 'kept', kept: { draft: withId, step: 'income', completed: false } })
    expect(read(23, withId).kind).toBe('unreadable')
  })

  // Build 1: a setup kept at version 23 or 24 holds no long-term care card. It comes back as it was; a care cost
  // opens only under version 25.
  it('a half-typed setup kept at version 23 or 24 opens as typed; a long-term care cost opens only under version 25', () => {
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'goals', completed: false, draft })
    for (const label of [23, 24]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'goals', completed: false } })
    const withCare = { ...half, longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }] }
    expect(read(25, withCare)).toStrictEqual({ kind: 'kept', kept: { draft: withCare, step: 'goals', completed: false } })
    for (const label of [23, 24]) expect(read(label, withCare).kind, String(label)).toBe('unreadable')
  })

  // The shifting mix build: a setup kept at 23, 24 or 25 crosses with every entry as typed; the new field opens only under 26.
  it('a half-typed setup kept at version 23, 24 or 25 opens as typed; a mix that shifts opens only under version 26', () => {
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const withCare = { ...half, longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }] }
    for (const [label, draft] of [[23, half], [24, half], [25, half], [25, withCare]] as const) {
      expect(read(label, draft), String(label)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
    }
    const shifting = { ...half, mixPath: { stockPct: 40, bondPct: 45, cashPct: 15, byYear: 2041 } }
    expect(read(26, shifting)).toStrictEqual({ kind: 'kept', kept: { draft: shifting, step: 'income', completed: false } })
    for (const label of [23, 24, 25]) expect(read(label, shifting).kind, String(label)).toBe('unreadable')
  })

  it('a half-typed setup with a long-term care box opens only under version 34', () => {
    const boxed = { ...half, longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 120_000, years: 3 }, { kind: 'none' }], careHomeChanges: { stopsLiving: true } }
    const read = (schemaVersion: number) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft: boxed })
    expect(read(34)).toStrictEqual({ kind: 'kept', kept: { draft: boxed, step: 'income', completed: false } })
    for (const label of [25, 26, 27, 28, 29, 30, 31, 32, 33]) expect(read(label).kind, String(label)).toBe('unreadable')
  })

  it('a half-typed setup with a life insurance policy opens only under version 41', () => {
    const insured = { ...half, lifeInsuranceByPerson: [{ amount: 500_000, ends: 'never', paysOther: true }, null] }
    const read = (schemaVersion: number) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft: insured })
    expect(read(41)).toStrictEqual({ kind: 'kept', kept: { draft: insured, step: 'income', completed: false } })
    for (const label of [25, 35, 37, 40]) expect(read(label).kind, String(label)).toBe('unreadable')
  })

  it('a half-typed setup kept at version 23 to 40 opens as typed, an owed balance still owed and never $0', () => {
    const owed = { ...half, enteredAccounts: [{ id: 'acct-1', ownerIndex: 0, kind: 'roth-ira', annualContribution: 1_000 }] }
    for (const label of [23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]) for (const draft of [half, owed]) {
      expect(decodeSetupRecord({ schemaVersion: label, token: 't', step: 'savings', completed: false, draft }), String(label)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'savings', completed: false } })
    }
  })

  it('a half-typed setup with a home’s worth, or a sale’s next home, opens only under version 40', () => {
    const sale = { id: 'sale-1', kind: 'homeSale', name: 'House', year: half.startCalendarYear + 3, amountReal: 1, soldForReal: 2, paidDollars: 0, mainHome: true, nextHomeReal: 1 }
    for (const draft of [{ ...half, homeKept: { worthReal: 0, asOf: 20_900 } }, { ...half, oneTimeInflows: [sale] }]) {
      const read = (schemaVersion: number) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
      expect(read(40)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
      expect(read(39).kind).toBe('unreadable')
    }
  })

  it('a setup that holds his own rates opens only under version 48', () => {
    const draft = { ...half, ownRates: { stockPct: 7 } }
    const read = (schemaVersion: number) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    expect(read(48)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
    expect(read(47).kind).toBe('unreadable')
  })

  it('a half-typed setup that holds a cost, or an IRA deposit not deducted, opens only under version 50', () => {
    const ira = { id: 'acct-1', ownerIndex: 0, kind: 'traditional-ira', annualContribution: 1_000, depositDeducted: false }
    for (const draft of [{ ...half, investingCostPct: 0 }, { ...half, enteredAccounts: [ira] }]) {
      const read = (schemaVersion: number) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
      expect(read(50)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
      expect(read(49).kind).toBe('unreadable')
    }
  })

  it('a half-typed setup that holds a Social Security cut, notes and a deleted account opens as typed; each opens only from its own version', () => {
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const cut = { ...half, socialSecurityCutPct: 20 }
    const all = { ...cut, planNotes: 'Pay stub of March.', deletedAccounts: [{ name: 'Old job', kind: '401k', deletedOn: 20_900, balances: [{ asOf: 20_810, valueToday: 5 }] }] }
    for (const [label, draft] of [[31, cut], [32, cut], [32, all]] as const) {
      expect(read(label, draft), String(label)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
    }
    expect([read(30, cut).kind, read(31, all).kind]).toEqual(['unreadable', 'unreadable'])
  })

  // The yearly update: marketplace prices he typed are for the year he typed them in, and `marketplaceFigures` works the new
  // year's out from them. B9's own prices follow by themselves, so a plan with none typed gets no year.
  it('moved to a later year, prices he typed keep their amounts and get the year they were for; a year already there stays', () => {
    const prices: ScenarioDraft = { ...half, health: { ...half.health, slcspMonthlyToday: 1_400 } }
    const next = asOfYear(prices, 2027)
    expect(next.health).toMatchObject({ slcspMonthlyToday: 1_400, marketplaceQuoteYear: half.startCalendarYear })
    expect(asOfYear(next, 2028).health.marketplaceQuoteYear).toBe(half.startCalendarYear)
    expect(asOfYear(prices, half.startCalendarYear)).toBe(prices)
    const { enrolledPremiumMonthlyToday: _p, slcspMonthlyToday: _b, ...untyped } = half.health
    expect('marketplaceQuoteYear' in asOfYear({ ...half, health: { ...untyped, marketplaceArea: '37119' } }, 2027).health).toBe(false)
    // The price of a plan off the marketplace is dated the same way, on its own too; one still owed is not a price.
    const covers = (premiumMonthlyToday?: number): ScenarioDraft => ({
      ...half,
      health: { ...untyped, preMedicareCoverByPerson: [{ kind: 'former-employer', ...(premiumMonthlyToday !== undefined ? { premiumMonthlyToday } : {}) }, { kind: 'marketplace' }] },
    })
    expect(asOfYear(covers(420), 2027).health).toEqual({ ...covers(420).health, marketplaceQuoteYear: half.startCalendarYear })
    expect(asOfYear(covers(), 2027).health).toEqual(covers().health)
  })

  // The yearly update: a kept setup's balances sit at version 23 to 28 with no day on them, some not entered yet. They must come
  // back as they were, with no day made up; a day, or a past balance, opens only under version 29.
  it('a half-typed setup kept at version 23 to 28 opens as entered, its balances undated and its blanks blank; a balance’s day opens only under version 29', () => {
    const account = { id: 'acct-a', ownerIndex: 0, kind: 'brokerage', name: 'Joint', valueToday: 50_000, basis: 31_000 } as const
    const owed = { id: 'acct-b', ownerIndex: 1, kind: '401k', annualContribution: 6_000 } as const
    const entered: ScenarioDraft = { ...half, enteredAccounts: [account, owed] }
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'net-worth', completed: false, draft })
    for (const draft of [entered, half, { ...half, enteredAccounts: [] }]) {
      for (const label of [23, 24, 25, 26, 27, 28]) expect(read(label, draft), String(label)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'net-worth', completed: false } })
    }
    for (const added of [{ balanceAsOf: 20_810 }, { pastBalances: [{ asOf: 20_445, valueToday: 48_000 }] }]) {
      const dated = { ...entered, enteredAccounts: [{ ...account, ...added }, owed] }
      expect(read(29, dated)).toStrictEqual({ kind: 'kept', kept: { draft: dated, step: 'net-worth', completed: false } })
      expect(read(28, dated).kind).toBe('unreadable')
    }
  })

  // The spending-by-year build: a setup kept before version 30 holds no purchase and no answer about when Retirement
  // expenses start. It comes back as it was; either opens only under version 30.
  it('a half-typed setup kept at version 23 to 29 opens as typed; a purchase, or when Retirement expenses start, opens only under version 30', () => {
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'goals', completed: false, draft })
    const later = { ...half, laterStop: { personIndex: 1, years: 3, coversBoth: true } }
    for (const label of [23, 24, 25, 26, 27, 28, 29]) for (const draft of [half, later]) expect(read(label, draft), String(label)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'goals', completed: false } })
    for (const draft of [
      { ...half, purchases: [{ id: 'p1', name: 'New car', year: 2031, amount: 40_000 }] },
      { ...later, laterStop: { ...later.laterStop, spendingStarts: 'first-stop' } },
    ]) {
      expect(read(30, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'goals', completed: false } })
      for (const label of [23, 24, 25, 26, 27, 28, 29]) expect(read(label, draft).kind, String(label)).toBe('unreadable')
    }
  })

  // The net worth history and the notes page: a setup kept at 31 crosses with every entry as typed.
  it('a half-typed setup kept at version 35 opens as entered, with no birth month made up; a birth month opens only under version 36', () => {
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'family', completed: false, draft })
    expect(read(35, half)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'family', completed: false } })
    const dated: ScenarioDraft = { ...half, people: [{ ...half.people[0], birthMonth: 6 }, half.people[1]!] }
    expect(read(36, dated)).toStrictEqual({ kind: 'kept', kept: { draft: dated, step: 'family', completed: false } })
    expect(read(35, dated).kind).toBe('unreadable')
    // The move to a later year keeps the month beside the year it belongs to.
    expect(asOfYear(dated, half.startCalendarYear + 1).people[0].birthMonth).toBe(6)
  })

  it('a half-typed setup kept at version 31 opens as entered, its blanks blank; a deleted account or his notes open only under version 32', () => {
    const entered: ScenarioDraft = {
      ...half,
      enteredAccounts: [
        { id: 'acct-a', ownerIndex: 0, kind: 'brokerage', valueToday: 50_000, balanceAsOf: 20_810, pastBalances: [{ asOf: 20_445, valueToday: 48_000 }] },
        { id: 'acct-b', ownerIndex: 1, kind: '401k', annualContribution: 6_000 },
      ],
    }
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'net-worth', completed: false, draft })
    for (const draft of [entered, half]) expect(read(31, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'net-worth', completed: false } })
    for (const added of [{ planNotes: 'Pay stub of March.' }, { deletedAccounts: [{ name: 'Old job', kind: '401k', deletedOn: 20_900, balances: [{ asOf: 20_810, valueToday: 5 }] }] }]) {
      const draft = { ...entered, ...added }
      expect(read(32, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'net-worth', completed: false } })
      expect(read(31, draft).kind).toBe('unreadable')
    }
  })

  // Income a year no one works does not spend: every shape before its own opens as typed; the answer opens only under its own.
  it('a half-typed setup kept at any version from 23 opens as typed; where left over income goes opens only under its own', () => {
    const answered: ScenarioDraft = { ...half, retiredIncomeLeft: 'saved' }
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const own = 33
    const before = Array.from({ length: own - 23 }, (_, i) => 23 + i)
    for (const label of [...before, own]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    expect(read(own, answered)).toStrictEqual({ kind: 'kept', kept: { draft: answered, step: 'income', completed: false } })
    for (const label of before) expect(read(label, answered).kind, String(label)).toBe('unreadable')
  })

  // A purchase as a what-if: a setup never saved can hold a kept what-if.
  it('a half-typed setup whose kept what-if adds a purchase opens as typed, only under version 35; moved to a later year, the purchase keeps its calendar year', () => {
    const levers = [{ kind: 'new-purchase', purchase: { id: 'p-boat', name: 'Boat', year: 2030, amount: 25_000, everyYears: 5 } }] as const
    const draft: ScenarioDraft = { ...half, keptWhatIfs: [{ id: 'k1', name: 'A boat', levers }] }
    const read = (schemaVersion: number) => decodeSetupRecord({ schemaVersion, token: 't', step: 'goals', completed: false, draft })
    expect(read(35)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'goals', completed: false } })
    expect(read(34).kind).toBe('unreadable')
    expect(asOfYear(draft, 2028).keptWhatIfs![0]!.levers).toEqual(levers)
  })

  // Lane tax-b5: every shape before its own opens as typed; the loss opens only under its own.
  it('a half-typed setup kept at any version from 23 opens as typed; a loss carried over opens only under version 37', () => {
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const withLoss = { ...half, lossCarryover: { amount: 24_000, year: 2026 } }
    for (const label of [23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    expect(read(37, withLoss)).toStrictEqual({ kind: 'kept', kept: { draft: withLoss, step: 'income', completed: false } })
    for (const label of [23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36]) expect(read(label, withLoss).kind, String(label)).toBe('unreadable')
  })

  it('a half-typed setup kept at any version from 23 opens as typed at 38; several stretches of Roth conversions open only under their own', () => {
    const several: ScenarioDraft = { ...half, rothConversion: { stretches: [{ annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, { line: 'bracket-22', startYearOffset: 5, years: 4 }] } }
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const own = 38
    const before = Array.from({ length: own - 23 }, (_, i) => 23 + i)
    for (const label of [...before, own]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    expect(read(own, several)).toStrictEqual({ kind: 'kept', kept: { draft: several, step: 'income', completed: false } })
    for (const label of before) expect(read(label, several).kind, String(label)).toBe('unreadable')
  })

  // Health cover before 65: "a plan they buy themselves" was an answer at every older label (B9 just couldn't price it), so
  // it crosses as typed. The three new answers open only under 39, a picked plan whose price is still blank among them.
  it('a half-typed setup kept at any version from 23 opens as typed at 39, cover of their own included; each person’s cover, half filled or whole, opens only under version 39', () => {
    const before = Array.from({ length: 39 - 23 }, (_, i) => 23 + i)
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'goals', completed: false, draft })
    const kept = (draft: unknown) => ({ kind: 'kept', kept: { draft, step: 'goals', completed: false } })
    const own: ScenarioDraft = { ...half, health: { enrolledPremiumMonthlyToday: 1_500, employerPlanCoversRetiredMember: false } }
    for (const label of [...before, 39]) for (const draft of [half, own]) expect(read(label, draft), String(label)).toStrictEqual(kept(draft))
    for (const added of [
      { preMedicareCoverByPerson: [{ kind: 'cobra' }, { kind: 'marketplace' }] },
      { preMedicareCoverByPerson: [{ kind: 'cobra', premiumMonthlyToday: 950 }, { kind: 'former-employer', premiumMonthlyToday: 0 }] },
      { couldJoinPlanAtWork: false },
      { stoppedInvestmentIncome: 0 },
    ]) {
      const draft = { ...own, health: { ...own.health, ...added } }
      expect(read(39, draft), JSON.stringify(added)).toStrictEqual(kept(draft))
      for (const label of before) expect(read(label, draft).kind, `${label} ${JSON.stringify(added)}`).toBe('unreadable')
    }
  })

  it('a half-typed setup kept at any version from 23 opens as typed; what they may deduct, half answered, opens from 42, and an account’s later deposits only under 45', () => {
    const deducting: ScenarioDraft = { ...half, taxDeductions: { propertyTax: { amount: 9_000 }, medical: true } }
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const own = 42
    const before = Array.from({ length: own - 23 }, (_, i) => 23 + i)
    for (const label of [...before, own]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    expect(read(own, deducting)).toStrictEqual({ kind: 'kept', kept: { draft: deducting, step: 'income', completed: false } })
    for (const label of before) expect(read(label, deducting).kind, String(label)).toBe('unreadable')
    const steps: ScenarioDraft = { ...deducting, enteredAccounts: [{ id: 'a', ownerIndex: 0, kind: '401k', depositSteps: [{ fromYear: 2030, annualContribution: 6_000 }] }] }
    expect(read(45, steps)).toStrictEqual({ kind: 'kept', kept: { draft: steps, step: 'income', completed: false } })
    for (const label of [...before, own, 43, 44]) expect(read(label, steps).kind, String(label)).toBe('unreadable')
  })

  // Health premiums taken from pay before tax: a half-filled working year and a finished one.
  it('a half-typed setup kept at any version from 23 opens as typed at 43; premiums taken before tax open only under version 43, and the yearly move keeps them', () => {
    const before = Array.from({ length: 43 - 23 }, (_, i) => 23 + i)
    const read = (schemaVersion: number, draft: unknown) => decodeSetupRecord({ schemaVersion, token: 't', step: 'expenses', completed: false, draft })
    const kept = (draft: unknown) => ({ kind: 'kept', kept: { draft, step: 'expenses', completed: false } })
    const started: ScenarioDraft = { ...half, workingYearCostStarted: { entryPeriod: 'month', premiumsReal: 10_800 } }
    for (const label of [...before, 43]) for (const draft of [half, started]) expect(read(label, draft), String(label)).toStrictEqual(kept(draft))
    const parts: ScenarioDraft[] = [
      { ...half, workingYearCostStarted: { entryPeriod: 'month', premiumsReal: 10_800, pretaxPremiumsByPerson: [6_000, 0] } },
      { ...half, workingYearCost: { kind: 'entered', amountReal: 94_800, entryPeriod: 'month', stateTaxReading: 'unpriced', premiumsReal: 10_800, pretaxPremiumsByPerson: [6_000, 0] } },
    ]
    for (const draft of parts) {
      expect(read(43, draft)).toStrictEqual(kept(draft))
      for (const label of before) expect(read(label, draft).kind, String(label)).toBe('unreadable')
      const moved = asOfYear(draft, draft.startCalendarYear + 1)
      expect([moved.workingYearCost, moved.workingYearCostStarted]).toStrictEqual([draft.workingYearCost, draft.workingYearCostStarted])
    }
  })

  it('a half-typed setup kept at any version from 23 opens as typed at 44; heirs open only under their own', () => {
    const withHeirs: ScenarioDraft = { ...half, heirs: [{ id: 'heir-1', name: 'Riley' }] }
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'family', completed: false, draft })
    const own = 44
    const before = Array.from({ length: own - 23 }, (_, i) => 23 + i)
    for (const label of [...before, own]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'family', completed: false } })
    expect(read(own, withHeirs)).toStrictEqual({ kind: 'kept', kept: { draft: withHeirs, step: 'family', completed: false } })
    for (const label of before) expect(read(label, withHeirs).kind, String(label)).toBe('unreadable')
  })

  it('a half-typed setup kept at any version from 23 opens as typed at 46; past months open only under their own', () => {
    const spent: ScenarioDraft = { ...half, pastSpending: { categories: [{ n: 1, name: 'Lawn care' }], months: [{ month: '2026-11', spent: [[1, 90]] }] } }
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const own = 46
    const before = Array.from({ length: own - 23 }, (_, i) => 23 + i)
    for (const label of [...before, own]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    expect(read(own, spent)).toStrictEqual({ kind: 'kept', kept: { draft: spent, step: 'income', completed: false } })
    for (const label of before) expect(read(label, spent).kind, String(label)).toBe('unreadable')
  })

  it('a half-typed setup kept at any version from 23 opens as typed at 47; a set withdrawal, on the plan or in a kept what-if, opens only under its own', () => {
    const list = [{ pot: 'roth', amountReal: 20_000, firstYear: 2031, years: 5 }] as const
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const own = 47
    const before = Array.from({ length: own - 23 }, (_, i) => 23 + i)
    for (const label of [...before, own]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    for (const added of [{ setWithdrawals: list }, { keptWhatIfs: [{ id: 'k', name: 'Set', levers: [{ kind: 'set-withdrawals', choice: { kind: 'list', list } }] }] }] as const) {
      const draft: ScenarioDraft = { ...half, ...added }
      expect(read(own, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
      for (const label of before) expect(read(label, draft).kind, String(label)).toBe('unreadable')
    }
  })

  it('a half-typed setup kept at any version from 23 opens as typed at 51; a home sale’s yearly cost opens only under its own', () => {
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const own = 51
    const before = Array.from({ length: own - 23 }, (_, i) => 23 + i)
    for (const label of [...before, own]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    const draft: ScenarioDraft = { ...half, purchases: [{ id: 'p1', name: 'Costs of this home', year: 2026, amount: 24_000, everyYears: 1, throughYear: 2031, saleId: 's1', saleSide: 'before' }] }
    expect(read(own, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
    for (const label of before) expect(read(label, draft).kind, String(label)).toBe('unreadable')
  })

  it('a half-typed setup kept at any version from 23 opens as typed at 52; a change of pay opens only under its own, with today’s pay still blank', () => {
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const own = 52
    const before = Array.from({ length: own - 23 }, (_, i) => 23 + i)
    for (const label of [...before, own]) expect(read(label, half), String(label)).toStrictEqual({ kind: 'kept', kept: { draft: half, step: 'income', completed: false } })
    const { earnedIncomeReal: _blank, ...person } = half.people[0]
    const draft: ScenarioDraft = { ...half, people: [{ ...person, paySteps: [{ fromYear: 2028, payReal: 60_000 }] }, half.people[1]!] }
    expect(read(own, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
    for (const label of before) expect(read(label, draft).kind, String(label)).toBe('unreadable')
  })
  it.each([{ age: 64 }, { year: 2030, month: 1 }])('a planned stop, %o, opens only under version 53, with today’s pay still blank', (plannedStop) => {
    const read = (schemaVersion: number, draft: ScenarioDraft) => decodeSetupRecord({ schemaVersion, token: 't', step: 'income', completed: false, draft })
    const { earnedIncomeReal: _blank, ...person } = half.people[0]
    const draft: ScenarioDraft = { ...half, people: [{ ...person, plannedStop }, half.people[1]!] }
    expect(read(53, half).kind).toBe('kept')
    expect(read(53, draft)).toStrictEqual({ kind: 'kept', kept: { draft, step: 'income', completed: false } })
    for (const label of [23, 45, 51, 52]) expect(read(label, draft).kind, String(label)).toBe('unreadable')
  })
})
