import { describe, expect, it } from 'vitest'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { buildDateInput, buildSpineParams, buildTableBase, isDateRoute } from '@intake/intakeMap'
import { withoutUnread } from '@intake/heirs'
import { buildSolveRequest } from '@intake/solveDispatch'
import { decodeScenario, encodeScenario } from '@shared/scenarioCodec'
import { draftIdentityKey, type DatesOutcome, type ScenarioDraft } from '@store/memoryModel'
import { AGED_PLANTS, DEV_SEEDS, GATE_DAY } from '../devSeeds'
import { draftFromScenario } from '../draftFromScenario'
import { scenarioFromDraft } from '../scenarioFromDraft'
import { exposureForDraft } from '../stalenessExposure'
import { tableRequestsOn } from '../workbench/tableRun'

/**
 * What past months cost, the accounts he deleted, his notes, the heirs and what a home is worth to net worth (his own, and a sale's next one) reach no run: on every dev seed and every aged plant, the run's input, the ranking's
 * request, both year tables' requests and the staleness read are the same bytes with those fields and without. No engine
 * runs here: these are the inputs.
 */
const BOTH: Pick<ScenarioDraft, 'planNotes' | 'deletedAccounts' | 'homeKept' | 'heirs' | 'pastSpending'> = {
  planNotes: 'Pay stub of March.',
  homeKept: { worthReal: 350_000, asOf: 20_810 },
  heirs: [{ id: 'heir-1', name: 'Riley', sharePercent: 60 }, { id: 'heir-2', sharePercent: 40 }],
  deletedAccounts: [{ name: 'Old job', kind: '401k', deletedOn: 20_800, balances: [{ asOf: 20_445, valueToday: 88_000 }] }],
  pastSpending: { categories: [{ n: 1, name: 'Lawn care' }, { n: 2, name: 'Medical', medical: true }], months: [{ month: '2026-11', finished: true, spent: [[1, 90], [2, 45_000]] }] },
}

const withNextHome = (d: ScenarioDraft): ScenarioDraft =>
  d.oneTimeInflows === undefined ? d : { ...d, oneTimeInflows: d.oneTimeInflows.map((i) => (i.kind === 'homeSale' ? { ...i, nextHomeReal: 412_345 } : i)) }

const drafts: [string, ScenarioDraft][] = Object.entries(DEV_SEEDS)
// No seed holds a home sold once everyone still living is in a care home.
drafts.push([
  'care-sale',
  {
    ...DEV_SEEDS.retired,
    longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 120_000, years: 3 }, { kind: 'nursing-home', yearlyCost: 120_000, years: 3 }],
    careHomeChanges: { homeSale: { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true } },
  },
])
for (const [key, plant] of Object.entries(AGED_PLANTS)) {
  const day = plant!.viewDay ?? GATE_DAY
  const base = scenarioFromDraft(DEV_SEEDS[plant!.base])
  if (!base.ready) throw new Error(key)
  const round = decodeScenario(encodeScenario(plant!.doctor({ ...base.scenario, savedAt: day }, day)))
  if (!round.ok) throw new Error(key)
  const opened = draftFromScenario(round.scenario as Parameters<typeof draftFromScenario>[0])
  if (!opened.ok) throw new Error(key)
  drafts.push([key, opened.draft])
}

/** A made-up date answer, so a couple still working has the stop year its requests need. */
const dated = (seed: number): DatesOutcome => {
  const track = { kind: 'confirmed-date', offsetYears: 3, grade: {}, nonMonotoneOffsets: [], curve: [] }
  return { kind: 'dates', tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed, lifestyle: track, floor: track, band: { offsetYears: 3, track: 'lifestyle' } } as unknown as DatesOutcome
}

function inputsOf(d: ScenarioDraft) {
  const outcome = isDateRoute(d) ? dated(d.seed!) : undefined
  const solve = buildSolveRequest({ ...d, chosenGoal: d.chosenGoal ?? 'leave-more' }, GATE_DAY, outcome)
  const tables = (['entered', 'headline'] as const).map((which) => {
    const base = buildTableBase(d, outcome, which)
    return base.kind === 'run' ? [base, tableRequestsOn(d, base, d)] : base
  })
  return { run: JSON.stringify(isDateRoute(d) ? buildDateInput(d) : buildSpineParams(d)), solve: JSON.stringify(solve), tables: JSON.stringify(tables), exposure: JSON.stringify(exposureForDraft(d)) }
}

describe('the deleted accounts, the notes and the past months reach no run', () => {
  it('every seed and plant builds the same inputs with them and without; $1 more in an account moves them, so the check can fail', () => {
    const moved = { run: 0, solve: 0, tables: 0 }
    for (const [key, d] of drafts) {
      const plain = inputsOf(d)
      expect(inputsOf(withNextHome({ ...d, ...BOTH })), key).toEqual(plain)
      // Nor the key of a run on the side: the draft less the heirs, the home figures and the past months is the draft (`withoutUnread`).
      expect(draftIdentityKey(withoutUnread(withNextHome({ ...d, homeKept: BOTH.homeKept!, heirs: BOTH.heirs!, pastSpending: BOTH.pastSpending! }))), key).toBe(draftIdentityKey(d))
      const [first, ...rest] = d.enteredAccounts
      if (first?.valueToday === undefined) continue
      const dollar = inputsOf({ ...d, enteredAccounts: [{ ...first, valueToday: first.valueToday + 1 }, ...rest] })
      for (const k of ['run', 'solve', 'tables'] as const) if (dollar[k] !== plain[k]) moved[k] += 1
    }
    expect(drafts.length).toBeGreaterThan(90)
    expect(drafts.some(([, d]) => withNextHome(d) !== d && JSON.stringify(withNextHome(d)) !== JSON.stringify(d)), 'a dated sale is among them').toBe(true)
    for (const [k, n] of Object.entries(moved)) expect(n, k).toBeGreaterThan(80)
  })
})
