/**
 * THE VERSION-15 MINT (the separate-stops build's U4, `docs/plans/features/separate-stops-build-spec.md`; insight 150), in
 * `mint-v4.mts`' shape.
 *
 * What a version-15 build wrote is a fact about code no longer in the tree, so these bytes were minted BY one: a
 * `git archive` of `5c463e7fb`, the last build that writes version 15, run from inside that archive through its own
 * `devSeeds`, `scenarioFromDraft` and codec. Never run it from today's tree: today's mint writes a later version, and a
 * fixture minted by today's code agrees with today's code by construction.
 *
 * Re-derive (from the repo root):
 *   1. git archive --format=tar 5c463e7fb projects/the-back-nine | tar -xf - -C <an empty folder>
 *   2. in that copy's `projects/the-back-nine`: pnpm install --offline --frozen-lockfile
 *   3. from inside it: ./node_modules/.bin/tsx <this file> <out-dir>
 * `savedAt` (and the record's `mintedAt`) read the wall clock, and each run mints its own ids where a draft has none. The
 * committed bytes were minted on 2026-12-18.
 *
 * The two households:
 *  · scenario-v15-date.json: `dateguardrails`, a working couple with a spending style.
 *  · scenario-v15-maximal.json: `mint-v4.mts`' maximal retired couple with every field versions 5 to 15 added.
 */
import { mkdirSync, writeFileSync } from 'node:fs'

const ROOT = process.cwd().split(String.fromCharCode(92)).join('/') + '/src'
const [outDir] = process.argv.slice(2)
if (!outDir) throw new Error('usage: tsx mint-v15.mts <out-dir>')
mkdirSync(outDir, { recursive: true })

const { DEV_SEEDS, doctorRecordHolds } = await import(`file:///${ROOT}/ui/devSeeds.ts`)
const { scenarioFromDraft, currentEpochDay } = await import(`file:///${ROOT}/ui/scenarioFromDraft.ts`)
const { draftFromScenario } = await import(`file:///${ROOT}/ui/draftFromScenario.ts`)
const { encodeScenario, decodeScenario } = await import(`file:///${ROOT}/shared/scenarioCodec.ts`)
const { FIRST_UNAMBIGUOUS_SAVE_DAY } = await import(`file:///${ROOT}/engine/pricingVersion.ts`)

type Plan = Record<string, unknown>

/** This build's save path: the draft through `scenarioFromDraft`, nothing dropped. */
function save(draft: unknown, what: string): Plan {
  const saved = scenarioFromDraft(draft)
  if (!saved.ready) throw new Error(`${what}: the mint refused the draft: ${saved.detail}`)
  if (saved.droppedAtoms.length) throw new Error(`${what}: the mint dropped ${saved.droppedAtoms.join(', ')}`)
  return saved.scenario as Plan
}

/** A plan holding a saved recommendation, the way `?vault=rec` mints it, then re-saved through the real save path. */
function withRecord(base: Plan, what: string): Plan {
  const floored = { ...base, savedAt: Math.max((base.savedAt as number | undefined) ?? FIRST_UNAMBIGUOUS_SAVE_DAY, FIRST_UNAMBIGUOUS_SAVE_DAY) }
  const hydrated = draftFromScenario(doctorRecordHolds(floored, currentEpochDay()))
  if (!hydrated.ok) throw new Error(`${what}: the doctored plan does not hydrate: ${hydrated.detail}`)
  const resaved = save(hydrated.draft, what)
  if (resaved.savedRecommendation === undefined) throw new Error(`${what}: the record did not survive the save`)
  return resaved
}

function write(name: string, plan: Plan): void {
  const bytes: Uint8Array = encodeScenario(plan)
  const back = decodeScenario(bytes)
  if (!back.ok) throw new Error(`${name}: this build's codec refused its own mint: ${JSON.stringify(back)}`)
  if (back.droppedAtoms.length) throw new Error(`${name}: this build's codec dropped ${back.droppedAtoms.join(', ')}`)
  const version = (back.scenario as Plan).schemaVersion
  if (version !== 15) throw new Error(`${name}: minted version ${String(version)}, not 15: not a version-15 build`)
  writeFileSync(`${outDir}/${name}`, bytes)
  console.log(JSON.stringify({ file: name, bytes: bytes.length, schemaVersion: version, keys: Object.keys(back.scenario as Plan) }))
}

// 1. A working couple with a spending style.
write('scenario-v15-date.json', save(DEV_SEEDS.dateguardrails, 'dateguardrails'))

// 2. The maximal plan. Made up throughout; the codec judges only the shapes.
const budget = DEV_SEEDS.budget as Plan & { enteredAccounts: Plan[]; health: Plan; budget: Plan[] }
const blend = { kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 }
const fixedLine = { id: 'line-loan', category: 'housing', label: 'A fixed bill', annualAmountReal: 6_000, tier: 'essentials', startYear: 1, endYear: 12, growthRate: 0 }
const maximal = {
  ...budget,
  enteredAccounts: [
    ...budget.enteredAccounts,
    { ownerIndex: 1, kind: '401k', valueToday: 50_000, manualBlend: blend },
    { ownerIndex: 0, kind: '403b', valueToday: 40_000, manualBlend: blend },
    { ownerIndex: 1, kind: 'roth-401k', valueToday: 30_000, manualBlend: blend },
    {
      id: 'acct-brokerage', ownerIndex: 0, kind: 'brokerage', valueToday: 60_000, basis: 41_000, ticker: 'ZQXS',
      yieldForm: { taxYear: 2025, ordinaryDividends: 900, qualifiedDividends: 700, capitalGainDistributions: 100, interest: 200, treasuryInterest: 40, taxFreeInterest: 150, decemberBalance: 58_000 },
    },
    { ownerIndex: 1, kind: 'hsa', valueToday: 12_000, ticker: 'ZQXE' },
    {
      id: 'acct-inherited', ownerIndex: 0, kind: 'inherited-ira', valueToday: 100_000, manualBlend: blend,
      inherited: {
        ownerBirthYear: 1945, ownerDeathYear: 2023, askedYear: 2026,
        askedFigure: { kind: 'custodian', figure: 5_000, decemberBalance: 100_000 },
        takenInAskedYear: 0, earlierWithdrawals: [], leftTo: 'other-member', pace: { kind: 'law-minimum' },
      },
    },
  ],
  tickerClassifications: { ZQXS: { kind: 'simple', choice: 'stocks' }, ZQXE: { kind: 'exact', stockPct: 50, bondPct: 40, cashPct: 10 } },
  incomeStreams: [
    { ownerIndex: 0, annualRealToday: 14_000, startAge: 60, colaMode: 'real-flat', survivorPct: 0.5, type: 'pension', taxableFraction: 1 },
    { ownerIndex: 1, annualRealToday: 9_000, startAge: 60, endAge: 80, colaMode: 'nominal-flat', survivorPct: 1, type: 'rental', taxableFraction: 0.8 },
    { ownerIndex: 1, annualRealToday: 6_000, startAge: 60, endAge: 70, colaMode: 'nominal-flat', survivorPct: 0, type: 'alimony', executedAfter2018: false, modifiedAdoptsPost2018Rules: false },
    { ownerIndex: 0, annualRealToday: 5_000, startAge: 70, colaMode: 'fixed-pct', colaPct: 0.02, survivorPct: 1, type: 'annuity', qualified: true },
    { ownerIndex: 1, annualRealToday: 4_000, startAge: 68, colaMode: 'nominal-flat', survivorPct: 0.5, type: 'annuity', qualified: false, exclusionFraction: 0.4 },
  ],
  budget: [...budget.budget, { id: 'line-car', category: 'transportation', label: 'A new car', annualAmountReal: 40_000, tier: 'essentials', startYear: 3, everyYears: 5 }, fixedLine],
  health: { ...budget.health, workingYearInvestmentByPerson: [0, 0], employerPlanCoversRetiredMember: false },
  medicareExtrasByPerson: [{ kind: 'entered', monthly: 180 }, { kind: 'unanswered' }],
  rothConversion: { line: 'marketplace-limit', startYearOffset: 0, years: 6 },
  drawdownPolicy: 'custom',
  drawdownOrder: ['roth', 'pretax', 'taxable'],
  enhancedSubsidies: true,
  retirementState: 'PA',
  heirBracket: 0.32,
  workingYearCost: { kind: 'entered', amountReal: 70_000, entryPeriod: 'year', stateTaxReading: 'class-based', keptOverQuoteReal: 65_600 },
  workingYearLeftOver: { kind: 'saved', quotedReal: 16_985 },
  oneTimeInflows: [
    { id: 'oti-estate', kind: 'gift', name: 'An estate', year: 2031, amountReal: 200_000, heirIndex: 1, leftTo: 'someone-else' },
    { id: 'oti-house', kind: 'homeSale', name: 'Selling the house', year: 2034, amountReal: 300_000, soldForReal: 900_000, paidDollars: 300_000, mainHome: true },
  ],
  loans: [{ id: 'loan-home', name: 'Mortgage', owner: 'both', balance: 300_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 1_798.65, payoffYear: 2036 }],
  spendingStyle: { style: 'guardrails', cutBeforeAge: 78, raiseBeforeAge: 82, cutTriggerShare: 0.25, raiseTriggerShare: 0.15, cutSize: 0.08, raiseSize: 0.12, skipInflationAfterLoss: false, startingRate: 0.045 },
  holdFigureReal: 30_000,
  keptWhatIfs: [
    {
      id: 'wi-every', name: 'Every kind',
      levers: [
        { kind: 'stop-year', calendarYear: 2031 },
        { kind: 'spending', op: 'replace', line: { ...fixedLine, annualAmountReal: 7_000 } },
        { kind: 'mix', stockPct: 50, bondPct: 40, cashPct: 10 },
        { kind: 'roth', conversion: { kind: 'plan', plan: { line: 'medicare-2', startYearOffset: 2, years: 4 } } },
        { kind: 'withdrawal-order', policy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'] },
        { kind: 'claim-age', personIndex: 0, claimAge: 70 },
        { kind: 'aca-subsidy', enhanced: false },
        { kind: 'inherited-pace', accountId: 'acct-inherited', pace: { kind: 'even-to-year', lastYear: 2030 } },
        { kind: 'one-time-inflow', itemId: 'oti-estate', op: 'leave-out' },
        { kind: 'spending-style', choice: { kind: 'rule', rule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } },
      ],
    },
    { id: 'wi-plain', name: 'The plan itself', levers: [] },
  ],
}
write('scenario-v15-maximal.json', withRecord(save(maximal, 'maximal'), 'maximal'))
