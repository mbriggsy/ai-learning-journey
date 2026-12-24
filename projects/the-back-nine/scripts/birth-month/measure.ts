/** Birth months, measured (lane-birth, 2026-12-23). See README.md beside this file for how to run it. */
import { writeFileSync } from 'node:fs'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { confirmedWorkingYearCost } from '@intake/workingYearQuote'
import { buildCandidateParams, runDateSearch } from '@engine/dateSearch'
import { runEngine } from '@engine/engineProtocol'
import { steadyFuture } from '@engine/simulate'
import type { LedgerYearRow, SimulationParams } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

const ALL = ['claim', 'checks', 'heldBack', 'creditSooner', 'medicare', 'marketplaceAge', 'hold', 'pa']
type Months = readonly [number, number] | undefined
const set = (rules: readonly string[], months: Months): void => {
  ;(globalThis as { __BIRTH?: unknown }).__BIRTH = months === undefined && rules.length === 0 ? undefined : { rules, months: months ?? [] }
}

// ---- Made-up households. Built on two dev seeds' shapes; every figure below is invented. ----
const date = DEV_SEEDS.date as ScenarioDraft
const health = DEV_SEEDS.health as ScenarioDraft
type P = Partial<ScenarioDraft['people'][number]>
const people = (base: ScenarioDraft, a: P, b: P): ScenarioDraft['people'] => {
  const f = (p: ScenarioDraft['people'][number], x: P) => ({ ...p, ...x, birthYear: base.startCalendarYear - x.currentAge! })
  return [f(base.people[0], a), f(base.people[1], b)] as unknown as ScenarioDraft['people']
}
const mix = { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 } as const
const acct = (ownerIndex: 0 | 1, kind: string, valueToday: number, more: object = {}) => ({ id: `a-${ownerIndex}-${kind}`, ownerIndex, kind, valueToday, manualBlend: mix, ...more })
const working = (d: ScenarioDraft): ScenarioDraft => {
  const { workingYearCost: _w, ...rest } = d
  const w = confirmedWorkingYearCost(rest as ScenarioDraft)
  return w === null ? (rest as ScenarioDraft) : { ...(rest as ScenarioDraft), workingYearCost: w }
}
const house: Record<string, () => ScenarioDraft> = {
  // Both working, near the end of work. Full-price marketplace, own claims at 67.
  bothwork: () => working({
    ...date,
    people: people(date, { currentAge: 61, earnedIncomeReal: 120_000, pia: 38_000, socialSecurityClaimAge: 67 }, { currentAge: 60, workStatus: 'working', earnedIncomeReal: 80_000, pia: 28_000, socialSecurityClaimAge: 67 }),
    enteredAccounts: [acct(0, '401k', 950_000, { annualContribution: 20_000, employerMatchAnnual: 5_000 }), acct(1, '401k', 350_000, { annualContribution: 10_000 }), acct(0, 'brokerage', 250_000, { basis: 180_000 })],
    health: { ...date.health, enrolledPremiumMonthlyToday: 2_700, slcspMonthlyToday: 2_700, workingYearInvestmentByPerson: [5_000, 0] },
    annualSpendingReal: 105_000,
  } as unknown as ScenarioDraft),
  // One stopped, one working.
  onework: () => working({
    ...date,
    people: people(date, { currentAge: 60, earnedIncomeReal: 130_000, pia: 36_000, socialSecurityClaimAge: 67 }, { currentAge: 62, workStatus: 'retired', retirementAge: 60, pia: 20_000, socialSecurityClaimAge: 65 }),
    enteredAccounts: [acct(0, '401k', 900_000, { annualContribution: 24_000, employerMatchAnnual: 6_000 }), acct(1, 'traditional-ira', 300_000), acct(0, 'brokerage', 200_000, { basis: 150_000 })],
    health: { ...date.health, enrolledPremiumMonthlyToday: 2_800, slcspMonthlyToday: 2_800, workingYearInvestmentByPerson: [6_000, 0] },
    annualSpendingReal: 92_000,
  } as unknown as ScenarioDraft),
  // Both stopped before 65, on the marketplace, over the discount's income limit.
  market: () => ({
    ...health,
    people: people(health, { currentAge: 63, retirementAge: 62, pia: 34_000, socialSecurityClaimAge: 67 }, { currentAge: 61, retirementAge: 60, pia: 24_000, socialSecurityClaimAge: 67 }),
    enteredAccounts: [acct(0, 'traditional-ira', 1_250_000), acct(1, 'traditional-ira', 350_000), acct(0, 'brokerage', 250_000, { basis: 200_000 })],
    health: { ...health.health, enrolledPremiumMonthlyToday: 2_900, slcspMonthlyToday: 2_900 },
    rothConversion: undefined,
    annualSpendingReal: 96_000,
  } as unknown as ScenarioDraft),
  // The same kind, spending mostly from savings already taxed: under the limit, with the discount.
  discount: () => ({
    ...health,
    people: people(health, { currentAge: 63, retirementAge: 62, pia: 30_000, socialSecurityClaimAge: 67 }, { currentAge: 61, retirementAge: 60, pia: 20_000, socialSecurityClaimAge: 67 }),
    enteredAccounts: [acct(0, 'traditional-ira', 700_000), acct(0, 'brokerage', 900_000, { basis: 820_000 })],
    health: { ...health.health, enrolledPremiumMonthlyToday: 2_900, slcspMonthlyToday: 2_900 },
    rothConversion: undefined,
    drawdownPolicy: 'taxable-first',
    annualSpendingReal: 76_000,
  } as unknown as ScenarioDraft),
  // Both already collecting, both on Medicare.
  collecting: () => ({
    ...(DEV_SEEDS.retired as ScenarioDraft),
    people: people(DEV_SEEDS.retired as ScenarioDraft, { currentAge: 70, retirementAge: 65, pia: 34_000, socialSecurityClaimAge: 67 }, { currentAge: 69, retirementAge: 65, pia: 24_000, socialSecurityClaimAge: 67 }),
    annualSpendingReal: 88_000,
  } as unknown as ScenarioDraft),
  // Claimed at 64 and still working into the full retirement age year: checks held back, then credited.
  heldback: () => working({
    ...date,
    people: people(date, { currentAge: 65, earnedIncomeReal: 115_000, pia: 36_000, socialSecurityClaimAge: 64 }, { currentAge: 66, workStatus: 'retired', retirementAge: 64, pia: 20_000, socialSecurityClaimAge: 66 }),
    enteredAccounts: [acct(0, '401k', 950_000, { annualContribution: 15_000 }), acct(1, 'traditional-ira', 300_000)],
    health: { irmaaMagiSeed: [115_000, 115_000], workingYearInvestmentByPerson: [0, 0], oopMedicalAnnual: 0 },
    annualSpendingReal: 92_000,
  } as unknown as ScenarioDraft),
  // Stopped before 59½, living on other savings until the accounts open.
  early: () => ({
    ...health,
    retirementAccountsHeld: true,
    people: people(health, { currentAge: 58, retirementAge: 57, pia: 32_000, socialSecurityClaimAge: 67 }, { currentAge: 57, retirementAge: 56, pia: 22_000, socialSecurityClaimAge: 67 }),
    enteredAccounts: [acct(0, 'traditional-ira', 1_500_000), acct(1, 'traditional-ira', 450_000), acct(0, 'brokerage', 360_000, { basis: 330_000 })],
    health: { ...health.health, enrolledPremiumMonthlyToday: 2_300, slcspMonthlyToday: 2_300 },
    rothConversion: undefined,
    annualSpendingReal: 84_000,
  } as unknown as ScenarioDraft),
  // (`retirementAccountsHeld` is the app's own 59½ setting.)
  // Pennsylvania, converting $60,000 a year to a Roth from 58.
  paconvert: () => ({
    ...house.early!(),
    // Both 59 in the same year: the engine's Pennsylvania line reads the younger age alone, so two ages would measure that.
    people: people(health, { currentAge: 58, retirementAge: 57, pia: 32_000, socialSecurityClaimAge: 67 }, { currentAge: 58, retirementAge: 56, pia: 22_000, socialSecurityClaimAge: 67 }),
    retirementState: 'PA',
    enteredAccounts: [acct(0, 'traditional-ira', 1_300_000), acct(1, 'traditional-ira', 350_000), acct(0, 'brokerage', 700_000, { basis: 640_000 })],
    rothConversion: { annualAmountReal: 60_000, startYearOffset: 0, years: 6 },
  } as unknown as ScenarioDraft),
  // Both working and well saved, but nearly all of it in retirement accounts: the 59½ line sets the date.
  holdwork: () => working({
    ...date,
    retirementAccountsHeld: true,
    people: people(date, { currentAge: 56, earnedIncomeReal: 160_000, pia: 38_000, socialSecurityClaimAge: 67 }, { currentAge: 56, workStatus: 'working', earnedIncomeReal: 90_000, pia: 28_000, socialSecurityClaimAge: 67 }),
    enteredAccounts: [acct(0, '401k', 2_300_000, { annualContribution: 24_000 }), acct(1, '401k', 900_000, { annualContribution: 15_000 }), acct(0, 'brokerage', 90_000, { basis: 80_000 })],
    health: { ...date.health, enrolledPremiumMonthlyToday: 2_200, slcspMonthlyToday: 2_200, workingYearInvestmentByPerson: [2_000, 0] },
    annualSpendingReal: 90_000,
  } as unknown as ScenarioDraft),
  // `holdwork` with about four months of spending outside the retirement accounts, not a year.
  holdthin: () => working({ ...house.holdwork!(), enteredAccounts: [acct(0, '401k', 2_300_000, { annualContribution: 24_000 }), acct(1, '401k', 900_000, { annualContribution: 15_000 }), acct(0, 'brokerage', 30_000, { basis: 28_000 })] } as unknown as ScenarioDraft),
  // Stopped already; the other savings run dry in the year they turn 59.
  heldshut: () => ({
    ...house.early!(),
    people: people(health, { currentAge: 58, retirementAge: 57, pia: 32_000, socialSecurityClaimAge: 67 }, { currentAge: 58, retirementAge: 56, pia: 22_000, socialSecurityClaimAge: 67 }),
    enteredAccounts: [acct(0, 'traditional-ira', 1_700_000), acct(1, 'traditional-ira', 550_000), acct(0, 'brokerage', 205_000, { basis: 200_000 })],
  } as unknown as ScenarioDraft),
  // `market` on B9's own price list instead of a typed quote (Pennsylvania's average).
  ownprice: () => {
    const { enrolledPremiumMonthlyToday: _e, slcspMonthlyToday: _s, ...h } = house.market!().health
    return { ...house.market!(), retirementState: { '37': 'NC', '12': 'FL' }[(process.env.AREA ?? 'PA').slice(0, 2)] ?? 'PA', health: { ...h, marketplaceArea: process.env.AREA ?? 'PA' } } as unknown as ScenarioDraft
  },
}
for (const k of Object.keys(DEV_SEEDS)) house[`seed:${k}`] = () => DEV_SEEDS[k as keyof typeof DEV_SEEDS] as ScenarioDraft

const PATHS = Number(process.env.PATHS ?? 16_000)
const yearOf = (d: ScenarioDraft, r: LedgerYearRow): number => d.startCalendarYear + r.t
const premiumOf = (r: LedgerYearRow): number => r.premiums.acaNet + r.premiums.medicare + r.premiums.medicareExtras
async function rowsOf(params: SimulationParams, seed: number): Promise<readonly LedgerYearRow[]> {
  const w = await runEngine({ ...params, paths: 1 }, seed, { namedFuture: steadyFuture(params), ledgerRows: true })
  if (w.kind !== 'resolved') throw new Error(`no rows: ${JSON.stringify(w)}`)
  return w.ledgerRows!
}

async function measure(key: string, rules: readonly string[], months: Months, stop: number | undefined, sweep: boolean) {
  set(rules, months)
  const d = house[key]!()
  const isDate = d.people.some((p) => p.workStatus === 'working')
  if (!isDate) {
    const params = buildSpineParams(d)
    if (params === null) throw new Error(`${key}: not ready`)
    const w = await runEngine({ ...params, paths: PATHS }, d.seed!, {})
    if (w.kind !== 'resolved') throw new Error(`${key}: ${JSON.stringify(w)}`)
    return { d, date: undefined, curve: [w.survivalFraction], stop: 0, rows: await rowsOf(params, d.seed!) }
  }
  const input = buildDateInput(d)
  if (input === null) throw new Error(`${key}: not ready`)
  let at = stop
  let curve: number[] = []
  let found: string | undefined
  if (sweep) {
    const o = await runDateSearch(input, d.seed!, { tier: PATHS === 16_000 ? 'final' : 'provisional' })
    if (o.kind !== 'dates') throw new Error(`${key}: ${JSON.stringify(o).slice(0, 300)}`)
    curve = o.lifestyle.curve.map((c) => c.survivalFraction)
    found = o.lifestyle.kind === 'no-date-in-window' ? 'none' : String(d.startCalendarYear + o.lifestyle.offsetYears)
    at ??= o.lifestyle.kind === 'no-date-in-window' ? 10 : o.lifestyle.offsetYears
  } else {
    const w = await runEngine(buildCandidateParams(input, at!, PATHS), d.seed!, {})
    if (w.kind !== 'resolved') throw new Error(`${key}: ${JSON.stringify(w)}`)
    curve[at!] = w.survivalFraction
  }
  return { d, date: found, curve, stop: at!, rows: await rowsOf(buildCandidateParams(input, at!, PATHS), d.seed!) }
}

/** `<household>|<rules, + joined, or "all" or "none">|<month A>,<month B> or "-"|sweep?` */
async function main(): Promise<void> {
  const [out, key, ...cells] = process.argv.slice(2)
  const base = await measure(key!, [], undefined, process.env.STOP === undefined ? undefined : Number(process.env.STOP), true)
  const pct = (x: number | undefined) => (x === undefined ? '-' : (x * 100).toFixed(2))
  const lines = [`# ${key} base date=${base.date ?? '-'} stop+${base.stop} odds=${pct(base.curve[base.date === undefined ? 0 : base.stop])} curve=${base.curve.map(pct).join(' ')}`]
  for (const cell of cells) {
    const [r, m, sweep] = cell.split('|')
    const rules = r === 'all' ? ALL : r === 'none' ? [] : r!.split('+')
    const months = m === '-' ? undefined : (m!.split(',').map(Number) as unknown as Months)
    const now = await measure(key!, rules, months, base.date === undefined ? undefined : base.stop, sweep === 'sweep')
    const oddsAt = base.date === undefined ? 0 : base.stop
    const n = Math.min(base.rows.length, now.rows.length)
    // Worse for the household is minus: less Social Security, more premiums, more tax.
    const diffs = Array.from({ length: n }, (_, i) => {
      const a = base.rows[i]!
      const b = now.rows[i]!
      return { t: a.t, year: yearOf(base.d, a), ss: b.socialSecurity - a.socialSecurity, premium: premiumOf(a) - premiumOf(b), tax: a.taxPaid - b.taxPaid }
    })
    const total = (x: (typeof diffs)[number]) => x.ss + x.premium + x.tax
    const show = (x: (typeof diffs)[number]) => `${x.year} ss ${x.ss.toFixed(0)} premium ${x.premium.toFixed(0)} tax ${x.tax.toFixed(0)}`
    const near = diffs.filter((x) => x.t < 10)
    const worst = near.reduce((w, x) => (total(x) < total(w) ? x : w), near[0]!)
    const best = near.reduce((w, x) => (total(x) > total(w) ? x : w), near[0]!)
    const tens = diffs.filter((x) => Math.abs(x.ss) >= 1 || Math.abs(x.premium) >= 1 || Math.abs(x.tax) >= 100).slice(0, 12)
    lines.push(
      `${r}|${m}: odds ${pct(base.curve[oddsAt])} -> ${pct(now.curve[oddsAt])} (${((now.curve[oddsAt]! - base.curve[oddsAt]!) * 100).toFixed(2)}) date ${base.date ?? '-'} -> ${now.date ?? '-'}; most lost in ten years ${show(worst)}; most gained ${show(best)}${now.rows.length !== base.rows.length ? ` (the steady future lasts ${base.rows.length} then ${now.rows.length} years)` : ''}` +
        (now.curve.filter((x) => x !== undefined).length > 1 ? `; curve ${now.curve.map(pct).join(' ')}` : '') +
        `\n    ${tens.map((x) => `${x.year}[ss ${x.ss.toFixed(0)} pr ${x.premium.toFixed(0)} tx ${x.tax.toFixed(0)}]`).join(' ')}`,
    )
  }
  writeFileSync(out!, `${lines.join('\n')}\n`)
  process.stdout.write(`${lines.join('\n')}\n`)
}
main().catch((e: unknown) => { process.stderr.write(`${e instanceof Error ? e.stack : String(e)}\n`); process.exit(1) })
