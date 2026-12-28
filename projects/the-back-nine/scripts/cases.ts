import { DEV_SEEDS } from '@ui/devSeeds'
import { confirmedWorkingYearCost } from '@intake/workingYearQuote'
import { buildDateInput, buildSpineParams, edCoverInputs, healthcarePriced } from '@intake/intakeMap'
import { missingRequiredFacts, workingYearLeftOverLive } from '@intake/intakeMap'
import { buildCandidateParams } from '@engine/dateSearch'
const S: any = DEV_SEEDS
const withW = (d: any): any => ({ ...d, workingYearCost: confirmedWorkingYearCost(d)! })
const base = S.dateborder
const person = (name: string, sex: string, age: number, pay: number, pia: number, stopped?: number): any => ({
  name, sex, birthYear: 2026 - age, currentAge: age, pia, socialSecurityClaimAge: 67, earnedIncomeReal: pay,
  ...(stopped === undefined ? { workStatus: 'working' } : { workStatus: 'retired', retirementAge: stopped }),
})
const { workingYearCost: _w, ...plain } = base
// deposits: about 16% of pay into each worker's own 401(k), plus a match of 4%; none where dep is 0.
const couple = (people: any[], savings: number, o: { ratio?: number; dep?: number; quote?: number; oop?: number } = {}): any => {
  const { ratio = 0.75, dep = 1, quote = 2_300, oop = 6_000 } = o
  const mix = { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }
  const c = (i: number): any => people[i].workStatus === 'working' && dep > 0 ? { annualContribution: Math.min(24_500, Math.round(people[i].earnedIncomeReal * 0.16 * dep)), employerMatchAnnual: Math.round(people[i].earnedIncomeReal * 0.04 * dep) } : {}
  const works = people.some((p) => p.workStatus === 'working')
  const stopped = works && people.some((p) => p.workStatus !== 'working')
  const d: any = { ...plain, people, annualSpendingReal: 96_000, spendEntryPeriod: 'year', survivorSpendingRatio: ratio,
    enteredAccounts: [
      { id: 'a0', ownerIndex: 0, kind: '401k', valueToday: savings * 0.45, manualBlend: mix, ...c(0) },
      { id: 'a1', ownerIndex: 1, kind: '401k', valueToday: savings * 0.35, manualBlend: mix, ...c(1) },
      { id: 'a2', ownerIndex: 1, kind: 'roth-ira', valueToday: savings * 0.2, manualBlend: mix },
    ],
    health: { oopMedicalAnnual: oop, enrolledPremiumMonthlyToday: quote, slcspMonthlyToday: quote, ...(works ? { workingYearInvestmentByPerson: [0, 0] } : {}), ...(stopped ? { employerPlanCoversRetiredMember: true } : {}) } }
  return works ? withW(d) : d
}
const life = (d: any, who: boolean[], amount = 500_000, end = 65): any => ({ ...d, lifeInsuranceByPerson: who.map((x) => x ? { amount, ends: 'age', endsAtAge: end, paysOther: true } : null) })
const K = Number(process.env.SAV ?? 0)
const M = K || 1_700_000, Y = K || 1_900_000
const evenP = [person('A', 'male', 60, 90_000, 30_000), person('B', 'female', 56, 90_000, 30_000)]
const oneP = [person('A', 'male', 60, 150_000, 38_000), person('B', 'female', 56, 0, 18_000, 54)]
const y1P = [person('A', 'male', 52, 150_000, 38_000), person('B', 'female', 50, 0, 18_000, 48)]
const y2P = [person('A', 'male', 52, 90_000, 30_000), person('B', 'female', 50, 90_000, 30_000)]
const even = couple(evenP, M), oneW = couple(oneP, M)
const fourM = couple([person('A', 'male', 60, 144_000, 38_000), person('B', 'female', 56, 36_000, 18_000)], M)
const fourF = couple([person('A', 'male', 60, 36_000, 18_000), person('B', 'female', 56, 144_000, 38_000)], M)
const young1 = couple(y1P, Y, { quote: 1_750 }), young2 = couple(y2P, Y, { quote: 1_750 })
const both62 = couple([person('A', 'male', 62, 0, 30_000, 61), person('B', 'female', 62, 0, 30_000, 61)], K || 2_200_000)
const saved = (d: any): any => { const x = workingYearLeftOverLive(d); if (x === null || x <= 0) throw new Error(`no left over: ${x}`); return { ...d, workingYearLeftOver: { kind: 'saved', quotedReal: x } } }
const shortP = [person('A', 'male', 60, 90_000, 30_000), person('B', 'female', 56, 0, 18_000, 54)]
export const CASES: Record<string, any> = {}
const ALL = (): Record<string, any> => ({
  oopOneSaved8: saved(couple(oneP, M, { oop: 8_000 })), oopOneSaved16: saved(couple(oneP, M, { oop: 16_000 })), oopOneShort8: couple(shortP, 2_000_000, { oop: 8_000, dep: 0 }), oopOneShort16: couple(shortP, 2_000_000, { oop: 16_000, dep: 0 }),
  oopEvenSaved8: saved(couple(evenP, M, { oop: 8_000 })), oopYoungSaved8: saved(couple(y1P, Y, { quote: 1_750, oop: 8_000 })),
})
if (process.argv[2]?.includes('oop')) Object.assign(CASES, ALL())
Object.assign(CASES, {
  even, fourM, fourF, oneW, young1, young2, both62,
  date: S.date, date65: S.date65, datetwostops: S.datetwostops, dateloan: S.dateloan, retired: S.retired, healthgap: S.healthgap,
  evenFull: couple(evenP, M, { ratio: 1 }), oneWFull: couple(oneP, M, { ratio: 1 }), young1Full: couple(y1P, Y, { quote: 1_750, ratio: 1 }), evenNoDep: couple(evenP, M, { dep: 0 }),
  evenLife: life(even, [true, true]), fourMLife: life(fourM, [true, true]), fourFLife: life(fourF, [true, true]), oneWLife: life(oneW, [true, false]),
  young1Life: life(young1, [true, false]), dateLife: life(S.date, [true, false]), both62Life: life(both62, [true, true]),
  datesplit: S.datesplit, datemixed: S.datemixed,
})
for (const r of [0.8, 0.85, 0.9, 1]) for (const k of ['even', 'fourM', 'fourF', 'oneW', 'young1', 'date', 'dateloan']) CASES[`${k}@${r * 100}`] = { ...CASES[k], survivorSpendingRatio: r }
for (const k of ['oneW', 'fourM', 'date']) CASES[`${k}Life@100`] = { ...CASES[`${k}Life`], survivorSpendingRatio: 1 }
export { missingRequiredFacts }
export const isDate = (k: string): boolean => CASES[k].people.some((p: any) => p.workStatus === 'working')
export function paramsFor(k: string, y: number, paths: number): any {
  const d = CASES[k]
  if (isDate(k)) {
    const input: any = buildDateInput(d)
    if (input === null) throw new Error(`${k}: no input: ${JSON.stringify(missingRequiredFacts(d))}`)
    input._edCover = healthcarePriced(d) ? edCoverInputs(d, input.params.maxHorizonYears) : null
    return buildCandidateParams(input, y, paths)
  }
  const p: any = buildSpineParams(d)
  if (p === null) throw new Error(`${k}: no params: ${JSON.stringify(missingRequiredFacts(d))}`)
  const o = p.overlay
  return { ...p, paths, _ed: { entered: { enrolledPremium: o.enrolledPremium, slcsp: o.slcsp, ...(o.oopMedical ? { oopMedical: o.oopMedical } : {}) }, cover: healthcarePriced(d) ? edCoverInputs(d, p.maxHorizonYears) : null, people: p.people.map((q: any) => ({ currentAge: q.currentAge, retireOffset: Math.min(0, q.retirementAge - q.currentAge), coverOffset: Math.min(0, q.retirementAge - q.currentAge) })) } }
}
