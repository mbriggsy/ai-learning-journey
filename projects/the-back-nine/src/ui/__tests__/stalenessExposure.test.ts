/**
 * Act-4 · U17 §S4 — the staleness EXPOSURE seam.
 *
 * `staleness.test.ts` proves the BUCKETING law on injected exposures. This file proves the
 * other half: that the injected value is derived from the run's OWN BUILT PARAMS and from
 * nothing else, and that the SHIPPED consumer actually routes through it. Insight 095 — probe
 * the SHIPPED decision path, not a reference path: every arm below runs `exposureForDraft` over
 * a REAL dev seed (the same drafts the app builds), never a hand-shaped params object.
 *
 * THE ARM THAT MATTERS MOST is the AGE/OVERLAY DIVERGENCE: a household whose AGES say "all 65+,
 * Medicare priced" while its BUILT OVERLAY says "no healthcare at all". Insight 080's scar
 * (`healthSheetChrome.ts:1165-1180`) is that an age-keyed predicate equalled the pricing
 * complement right up until a second producer of `healthcareEnabled` shipped, then silently
 * lied. A fixture where the two answers COINCIDE cannot tell an age gate from an overlay gate —
 * so this one is built to make them disagree.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { exposureForDraft } from '../stalenessExposure'
import { DEV_SEEDS } from '../devSeeds'
import { ENGINE_PRICING_LEDGER } from '@engine/pricingVersion'
import { deriveStaleness } from '@store/staleness'
import { scenarioFromDraft } from '../scenarioFromDraft'
import { workingYearTaxReach } from '@engine/dateSearch'
import {
  blendTableReadForRun,
  buildDateInput,
  contributionsPricedForRun,
  dateBaseAcaPriced,
  isDateRoute,
  medicareOnlyPriced,
  missingRequiredFacts,
  yieldTableReadForRun,
  overlayBuiltForRun,
  pricedStateForRun,
  spineAcaPriced,
  spineMedicarePriced,
  survivorMedicalLeanForRun,
  workingYearCostForRun,
  workingYearTaxForRun,
} from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import type { WorkingYearCostV3 } from '@shared/model'

describe('exposureForDraft — the SPINE route (both healthcare reads exact: one builder, the headline run’s own)', () => {
  it('the all-65+ Medicare-only household prices Medicare and NO ACA — the shipped defect’s witness', () => {
    // `retired`: ages 66 + 65, no marketplace quote pair. `buildOverlay` takes the Medicare-only
    // branch (healthcareEnabled with NO enrolledPremium), so the engine's per-year ACA gate
    // (`acaTable && enrolledThisYear > 0 && pre65 > 0`) can never open. One manual-blend account
    // ⇒ the dated ticker table is never read; both retired ⇒ no contribution stream.
    const d = DEV_SEEDS.retired
    expect(isDateRoute(d), 'the witness is spine-route').toBe(false)
    expect(exposureForDraft(d)).toEqual({
      overlayBuilt: 'priced',
      medicare: 'priced',
      aca: 'unpriced',
      contributions: 'unpriced',
      blend: 'unpriced',
      spending: 'unpriced',
      ratedSpending: 'unpriced',
      workingYearTax: 'unpriced',
      stateDeductions: 'unpriced',
      firstYear65: 'unpriced',
      workingYearCost: 'unpriced',
      yieldTable: 'priced', // its required withdrawals can move money into taxable, at the estimate (the yearly yield build's KTD12)
      socialSecurity: 'priced',
      spousalPart: 'unpriced',
      cash: 'priced',
      carriedCheck: 'unpriced',
      lifespans: 'unpriced',
      pricedState: undefined,
    })
  })

  it('the pre-65 marketplace-quoted household prices BOTH families — the naming arm of the witness pair', () => {
    // `health`: both retired at 61 + 59 with an entered quote pair ⇒ `healthcareOn`, a positive
    // escalated `enrolledPremium` stream, and a genuinely moved answer on an ACA rule change.
    const d = DEV_SEEDS.health
    expect(isDateRoute(d)).toBe(false)
    const e = exposureForDraft(d)
    expect(e.medicare).toBe('priced')
    expect(e.aca).toBe('priced')
    expect(e.overlayBuilt).toBe('priced')
  })

  it('reads the PRODUCERS, not a re-derivation: every field agrees with its OWN exported predicate across every spine seed', () => {
    // Source-bind (insights 032/081): the seam's answer is the producer's answer. A copy of the
    // builders' logic under a comment claiming it matches is not a pin.
    const spineSeeds = (Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[]).filter(
      (k) => !isDateRoute(DEV_SEEDS[k]) && missingRequiredFacts(DEV_SEEDS[k]).length === 0,
    )
    expect(spineSeeds.length, 'there ARE spine seeds to sweep').toBeGreaterThan(3)
    for (const k of spineSeeds) {
      const d = DEV_SEEDS[k]
      const e = exposureForDraft(d)
      expect(e.medicare === 'priced', `${k}: medicare`).toBe(spineMedicarePriced(d))
      expect(e.aca === 'priced', `${k}: aca`).toBe(spineAcaPriced(d))
      expect(e.overlayBuilt === 'priced', `${k}: overlayBuilt`).toBe(overlayBuiltForRun(d))
      expect(e.contributions === 'priced', `${k}: contributions`).toBe(contributionsPricedForRun(d))
      expect(e.blend === 'priced', `${k}: blend`).toBe(blendTableReadForRun(d))
      expect(e.spending === 'priced', `${k}: spending`).toBe(survivorMedicalLeanForRun(d))
      expect(e.workingYearTax, `${k}: workingYearTax`).toBe(workingYearTaxForRun(d))
      // A spine run has no living worker and no accumulation construct — it never clamps.
      expect(e.workingYearTax, `${k}: the spine never reaches the working-year floor`).toBe('unpriced')
      expect(e.workingYearCost, `${k}: workingYearCost`).toBe(workingYearCostForRun(d))
      // `buildSpineParams` has no route for the pay check's W — the working-years table goes unread.
      expect(e.workingYearCost, `${k}: the spine never carries W`).toBe('unpriced')
      expect(e.pricedState, `${k}: state`).toBe(pricedStateForRun(d))
      // The structural pair: ACA pricing implies healthcare is on, so 'priced' ACA with an
      // unpriced Medicare read is impossible.
      expect(e.aca === 'priced' && e.medicare !== 'priced', `${k}: impossible pair`).toBe(false)
    }
  })
})

describe('exposureForDraft — a spousal part that turns on its start or on delayed credits (ledger v32)', () => {
  const withBenefits = (key: 'retired' | 'date', a: readonly [number, number], b: readonly [number, number]): ScenarioDraft => {
    const d: ScenarioDraft = DEV_SEEDS[key]
    const set = (i: 0 | 1, [pia, socialSecurityClaimAge]: readonly [number, number]) => ({ ...d.people[i]!, pia, socialSecurityClaimAge })
    return { ...d, people: [set(0, a), set(1, b)] }
  }
  it('is priced on either route where the lower benefit is under half the other’s and starts first, or late', () => {
    for (const key of ['retired', 'date'] as const) {
      expect(exposureForDraft(withBenefits(key, [36_000, 70], [9_600, 62])).spousalPart, `${key}: the other one starts later`).toBe('priced')
      expect(exposureForDraft(withBenefits(key, [14_400, 70], [36_000, 67])).spousalPart, `${key}: delayed credits`).toBe('priced')
      expect(exposureForDraft(withBenefits(key, [36_000, 70], [18_000, 62])).spousalPart, `${key}: exactly half`).toBe('unpriced')
    }
  })
  it('lifespans: someone living under 65 is named, a couple of 65 or older with one at work is hedged, everyone else is proven unmoved', () => {
    const retired = DEV_SEEDS.retired as ScenarioDraft
    const aged = (d: ScenarioDraft, ...ages: number[]) => ({ ...d, people: d.people.map((p, i) => ({ ...p, currentAge: ages[i]!, birthYear: d.startCalendarYear - ages[i]! })) }) as unknown as ScenarioDraft
    const of = (d: ScenarioDraft) => exposureForDraft(d).lifespans
    expect([of(DEV_SEEDS.date as ScenarioDraft), of(DEV_SEEDS.health as ScenarioDraft), of(aged(retired, 70, 68)), of(DEV_SEEDS.date65 as ScenarioDraft)]).toEqual(['priced', 'priced', 'unpriced', 'unknown'])
    expect(of({ ...aged(retired, 70, 60), passed: { personIndex: 1, year: 2025, started: false } }), 'the late one’s age never counts').toBe('unpriced')
  })

  it('no benefit at all is no Social Security', () => {
    expect(exposureForDraft(withBenefits('retired', [0, 67], [0, 67])).socialSecurity).toBe('unpriced')
  })
})

describe('exposureForDraft — a check held back in December that can meet a year pay holds whole (ledger v36)', () => {
  type Person = Partial<ScenarioDraft['people'][number]>
  /** One who claims last with their month in, beside one still working whose month is blank and who claimed at 62. */
  const couple = (key: 'health' | 'date', worker: Person = {}, other: Person = {}): ScenarioDraft => {
    const d: ScenarioDraft = DEV_SEEDS[key]
    const at = d.people.findIndex((p) => key === 'health' || p.workStatus === 'working')
    const year = d.startCalendarYear
    const person = (i: 0 | 1): Person =>
      i === at
        ? { ...d.people[i]!, birthMonth: undefined, currentAge: 62, birthYear: year - 62, pia: 6_000, socialSecurityClaimAge: 62, ...worker }
        : { ...d.people[i]!, birthMonth: 6, currentAge: 63, birthYear: year - 63, pia: 36_000, socialSecurityClaimAge: 65, ...other }
    return { ...d, people: [person(0), person(1)] }
  }
  const readOf = (d: ScenarioDraft) => {
    expect(missingRequiredFacts(d), 'a run is built').toEqual([])
    return exposureForDraft(d).carriedCheck
  }
  it('is priced only where the one still working has a blank month and a spousal part that starts by the other’s month', () => {
    expect(readOf(couple('date'))).toBe('priced')
    expect(readOf(couple('date', { birthMonth: 3 })), 'both months in').toBe('unpriced')
    expect(readOf(couple('date', {}, { birthMonth: undefined })), 'both blank').toBe('unpriced')
    expect(readOf(couple('date', { pia: 18_000 })), 'no spousal part').toBe('unpriced')
    expect(readOf(couple('date', { socialSecurityClaimAge: 67 })), 'the one with the blank month claims last: no late check').toBe('unpriced')
    expect(readOf(couple('date', {}, { socialSecurityClaimAge: 70 })), 'it starts too late for a whole year alone before full retirement age').toBe('unpriced')
    expect(readOf(couple('health')), 'nobody works').toBe('unpriced')
  })
})

describe('exposureForDraft — a spending line at its own rate (gap 4’s leftover (c))', () => {
  it('reads the built run’s rated track on either route: a fixed-dollar or rising line is priced; none is a proof of unpriced', () => {
    expect(exposureForDraft(DEV_SEEDS.datefixed).ratedSpending).toBe('priced')
    expect(exposureForDraft(DEV_SEEDS.daterising).ratedSpending).toBe('priced')
    expect(exposureForDraft(DEV_SEEDS.dip).ratedSpending, 'the same household with no rated line').toBe('unpriced')
    expect(exposureForDraft(DEV_SEEDS.retired).ratedSpending).toBe('unpriced')
  })

  it('a loan is priced too (gap 4’s U6): its fixed payment is divided by the same price path, so the trend table’s edition re-prices it', () => {
    expect(exposureForDraft(DEV_SEEDS.mortgage).ratedSpending).toBe('priced')
    expect(exposureForDraft({ ...DEV_SEEDS.mortgage, loans: [] }).ratedSpending, 'an empty list is no loan').toBe('unpriced')
  })
})

describe('exposureForDraft — what lowers North Carolina’s tax (ledger v34)', () => {
  it('a past loss, giving from an IRA or costs over the standard deduction is priced there, and the line names their state tax; Pennsylvania and a blank card hear nothing of it', () => {
    const { ncloss, nc } = DEV_SEEDS
    expect(exposureForDraft(ncloss).stateDeductions).toBe('priced')
    expect(exposureForDraft({ ...ncloss, retirementState: 'PA' }).stateDeductions).toBe('unpriced')
    expect(exposureForDraft(nc).stateDeductions).toBe('unpriced')
    const row = ENGINE_PRICING_LEDGER.filter((r) => r.reach === 'state-deductions')
    const named = (d: ScenarioDraft) => {
      const built = scenarioFromDraft(d)
      if (!built.ready) throw new Error('[test setup] not ready')
      const day = row[0]!.sinceEpochDay
      return deriveStaleness({ ...built.scenario, savedAt: day - 1 }, day + 1, exposureForDraft(d), { costStale: false, leftOverStale: false }, row).pricing.namedFamilies
    }
    expect(named(ncloss)).toEqual(['tax', 'stateTax', 'medicare'])
    expect(named(nc)).toEqual([])
  })
})

describe('exposureForDraft — THE AGE/OVERLAY DIVERGENCE (insight 080’s scar, made falsifiable)', () => {
  // All-65+ ages, positive spend, IRMAA seed present, and NO accounts / NO income / NO premium —
  // so `missingRequiredFacts` is empty (the spine route needs no account) while `buildOverlay`
  // hits its degenerate early return and builds NO overlay at all. Medicare is priced $0, and —
  // the F2 correction — NO TAX CONSTANT IS CONSUMED EITHER.
  const degenerate: ScenarioDraft = { ...DEV_SEEDS.retired, enteredAccounts: [] }

  it('the fixture genuinely disagrees with itself — ages say Medicare-priced, the built overlay says nothing was priced', () => {
    // Non-vacuity (burned/070): if these two ever agreed, the arm below would prove nothing.
    expect(missingRequiredFacts(degenerate), 'the draft is buildable — the divergence is not a missing-facts artifact').toEqual([])
    expect(medicareOnlyPriced(degenerate), 'the AGE predicate says priced').toBe(true)
    expect(spineMedicarePriced(degenerate), 'the BUILT OVERLAY says unpriced').toBe(false)
  })

  it('the exposure follows the BUILT OVERLAY — a run that priced nothing reads `unpriced` on EVERY axis, tax included', () => {
    // This is the F2 witness: `overlayBuilt` is what silences the FEDERAL tax clock for a
    // household whose recompute is byte-identical under any tax vintage.
    expect(exposureForDraft(degenerate)).toEqual({
      overlayBuilt: 'unpriced',
      medicare: 'unpriced',
      aca: 'unpriced',
      contributions: 'unpriced',
      blend: 'unpriced',
      spending: 'unpriced',
      ratedSpending: 'unpriced',
      workingYearTax: 'unpriced',
      stateDeductions: 'unpriced',
      firstYear65: 'unpriced',
      workingYearCost: 'unpriced',
      yieldTable: 'unpriced', // nothing built, so nothing reads the table
      socialSecurity: 'priced',
      spousalPart: 'unpriced',
      cash: 'unpriced',
      carriedCheck: 'unpriced',
      lifespans: 'unpriced',
      pricedState: undefined,
    })
  })

  it('and the state read follows it too — a draft that SAYS NC but builds no overlay prices no state tax (the closed quiet limitation)', () => {
    const ncDegenerate: ScenarioDraft = { ...degenerate, retirementState: 'NC' }
    expect(ncDegenerate.retirementState, 'the DRAFT field says NC').toBe('NC')
    expect(exposureForDraft(ncDegenerate).pricedState, 'the RUN prices no state').toBeUndefined()
    // …and a household whose run DOES build the overlay reads the code, so the arm is not
    // vacuously "always undefined".
    expect(exposureForDraft(DEV_SEEDS.nc).pricedState).toBe('NC')
  })
})

describe('exposureForDraft — the DATE route', () => {
  it('Medicare is PRICED by construction — `dateSearch` forces `healthcareEnabled` on every candidate, ages notwithstanding', () => {
    // `date65`: a still-working 66-year-old + a retired 65-year-old, NO quote pair. This is the
    // exact population insight 080 names — an age-keyed predicate would have to decide it from
    // ages that say "all 65+", while the sweep prices Medicare on every candidate.
    const d = DEV_SEEDS.date65
    expect(isDateRoute(d)).toBe(true)
    const e = exposureForDraft(d)
    expect(e.medicare).toBe('priced')
    expect(e.aca).toBe('unpriced')
  })

  it('ACA reads UNPRICED (proven) when the base overlay carries no quote stream — window-gating can only shrink, never synthesize', () => {
    // `buildHealthcareStreams` only WINDOW-GATES an entered stream (healthcareStreams.ts:314-321),
    // so with no base stream NO candidate offset can price ACA. FALSE here is exact.
    const d = DEV_SEEDS.date65
    expect(dateBaseAcaPriced(d), 'no candidate could price ACA').toBe(false)
    expect(exposureForDraft(d).aca).toBe('unpriced')
  })

  it('ACA NAMES ITSELF off the base overlay (pilot ruling 2026-07-25): the re-entry gate runs BEFORE any date search, so the base run IS the run this surface describes', () => {
    // `date`: a working 58-year-old with an entered quote pair. Insight 088's trap — a crowned
    // work-to-65+ candidate windowing ACA to zero years — belongs to a surface sitting beside a
    // CROWNED preview. There is no crown at unlock, so the base overlay is this surface's own
    // producer, and reading it as 'unknown' would have delivered the enhanced-subsidy flip (the
    // one event `verify:aca` gates every build on) to pre-65 marketplace planners as a nameless
    // "we can't tell" line where HEAD named it — a silent stale on the most consequential clock.
    const d = DEV_SEEDS.date
    expect(dateBaseAcaPriced(d), 'the base stream is positive').toBe(true)
    const e = exposureForDraft(d)
    expect(e.aca).toBe('priced')
    expect(e.medicare).toBe('priced')
    // The seam emits NO 'unknown' for a buildable draft on either route — that value is now
    // reserved for the unbuildable residual alone (the arm below).
    expect(Object.values(e)).not.toContain('unknown')
  })

  it('the date route’s state read comes from `buildDateInput`’s own overlay, not an `isDateRoute` shortcut', () => {
    expect(exposureForDraft(DEV_SEEDS.datenc).pricedState).toBe(pricedStateForRun(DEV_SEEDS.datenc))
    expect(exposureForDraft(DEV_SEEDS.datenc).pricedState).toBe('NC')
    // The 'elsewhere' arm proves the roster filter is live on this route too (insight 080's
    // exact recurrence: `isDateRoute || …` would falsely price every date-route household).
    expect(exposureForDraft(DEV_SEEDS.elsewhere).pricedState).toBeUndefined()
  })

  it('CONTRIBUTIONS read the BASE overlay, not the forced candidate construct (F3): a date-route household whose accounts all belong to the RETIRED spouse prices no limit', () => {
    // `dateSearch.ts:419` sets `accumulation` on EVERY candidate — so a candidate-level read is a
    // constant `true` and discriminates nothing. What it carries is the BASE overlay's streams,
    // and `buildOverlay` spreads `accumulation` only when some WORKING owner actually
    // contributes. Strip the working owner's contribution dollars and the construct disappears
    // while the route does not: `workingYearsContribute` is the discriminator.
    const contributing = DEV_SEEDS.date
    expect(isDateRoute(contributing)).toBe(true)
    expect(exposureForDraft(contributing).contributions, 'the contributing household is exposed').toBe('priced')
    const idle: ScenarioDraft = {
      ...contributing,
      enteredAccounts: contributing.enteredAccounts.map((a) => {
        const { annualContribution: _c, employerMatchAnnual: _m, hsaEmployerAnnual: _h, ...rest } = a
        return rest
      }),
    }
    expect(isDateRoute(idle), 'still the date route — only the streams are gone').toBe(true)
    expect(missingRequiredFacts(idle), 'and still buildable').toEqual([])
    expect(contributionsPricedForRun(idle), 'no accumulation on the base overlay').toBe(false)
    expect(exposureForDraft(idle).contributions).toBe('unpriced')
  })
})

describe('exposureForDraft — the BLEND read (F5: we CAN tell, so we must)', () => {
  it('a household of MANUAL blends never touches the dated table; one holding a classified ticker does', () => {
    // `retired` holds one no-ticker account with an exact manual blend — `resolveBlend` never
    // reaches `findBlendRow`, so `BLEND_SNAPSHOT_AS_OF` cannot move their answer. `date` holds
    // VTI + VFIFX, which do resolve through the table.
    expect(DEV_SEEDS.retired.enteredAccounts.every((a) => a.ticker === undefined)).toBe(true)
    expect(exposureForDraft(DEV_SEEDS.retired).blend).toBe('unpriced')
    expect(DEV_SEEDS.date.enteredAccounts.some((a) => a.ticker !== undefined)).toBe(true)
    expect(exposureForDraft(DEV_SEEDS.date).blend).toBe('priced')
  })

  it('a list of holdings reads the dated table where a line with dollars does, and only there', () => {
    const holding = (holdings: ScenarioDraft['enteredAccounts'][number]['holdings']): ScenarioDraft => ({
      ...DEV_SEEDS.retired,
      enteredAccounts: DEV_SEEDS.retired.enteredAccounts.map((a) => {
        const { manualBlend: _mix, ...rest } = a
        return { ...rest, holdings }
      }),
      tickerClassifications: { ZZZQX: { kind: 'simple', choice: 'stocks' } },
    })
    expect(blendTableReadForRun(holding([{ kind: 'fund', ticker: 'VTI', valueToday: 1_000 }, { kind: 'cash', valueToday: 500 }]))).toBe(true)
    expect(blendTableReadForRun(holding([{ kind: 'fund', ticker: 'ZZZQX', valueToday: 1_000 }, { kind: 'cash', valueToday: 500 }]))).toBe(false)
    expect(blendTableReadForRun(holding([{ kind: 'fund', ticker: 'VTI', valueToday: 0 }, { kind: 'cash', valueToday: 500 }]))).toBe(false)
  })

  it('a $0 portfolio is inert whatever it holds — `householdStockWeight` returns null and the run takes the documented `?? 0`', () => {
    // Same tickers, no dollars: every row is weighted by zero, so no re-date can move the
    // answer. (Spine route — the date route requires a positive portfolio to build at all.)
    const broke: ScenarioDraft = {
      ...DEV_SEEDS.health,
      enteredAccounts: DEV_SEEDS.health.enteredAccounts.map((a) => ({ ...a, ticker: 'VTI', valueToday: 0 })),
    }
    expect(missingRequiredFacts(broke)).toEqual([])
    expect(blendTableReadForRun(broke)).toBe(false)
    expect(exposureForDraft(broke).blend).toBe('unpriced')
  })
})

describe('exposureForDraft — no run at all', () => {
  it('an UNBUILDABLE draft reads `unknown` on every axis, never `unpriced` — silence must be EARNED by a proof that the run priced nothing', () => {
    // Strip the spend figure: `missingRequiredFacts` non-empty ⇒ every builder returns null.
    // Reading that as 'unpriced' would silence real drift on the strength of no evidence.
    const broken = { ...DEV_SEEDS.retired, annualSpendingReal: undefined } as unknown as ScenarioDraft
    expect(missingRequiredFacts(broken).length).toBeGreaterThan(0)
    expect(exposureForDraft(broken)).toEqual({
      overlayBuilt: 'unknown',
      medicare: 'unknown',
      aca: 'unknown',
      contributions: 'unknown',
      blend: 'unknown',
      spending: 'unknown',
      ratedSpending: 'unknown',
      workingYearTax: 'unknown',
      stateDeductions: 'unknown',
      firstYear65: 'unknown',
      workingYearCost: 'unknown',
      yieldTable: 'unknown',
      socialSecurity: 'unknown',
      spousalPart: 'unknown',
      cash: 'unknown',
      carriedCheck: 'unknown',
      lifespans: 'unknown',
      pricedState: undefined,
    })
    // …and the working-year read's own producer says the same off the missing-facts arm (it is not
    // only the seam's early return that makes it `unknown`).
    expect(workingYearTaxForRun(broken)).toBe('unknown')
    expect(yieldTableReadForRun(broken)).toBe('unknown')
  })
})

describe('exposureForDraft — the yield table’s read (the yearly yield build’s KTD12)', () => {
  // A fully typed form for a brokerage account (every box answered; the codec's shape, U3).
  const FORM = {
    taxYear: 2025,
    ordinaryDividends: 6_000,
    qualifiedDividends: 5_000,
    capitalGainDistributions: 1_000,
    interest: 2_000,
    treasuryInterest: 0,
    taxFreeInterest: 1_500,
    decemberBalance: 400_000,
  } as const

  it('an entered brokerage account with dollars resting on the estimate reads `priced` (`health`: its $900,000 has no form)', () => {
    expect(exposureForDraft(DEV_SEEDS.health).yieldTable).toBe('priced')
    expect(yieldTableReadForRun(DEV_SEEDS.health)).toBe('priced')
  })

  it('every brokerage account typed and nothing that can build taxable money reads `unpriced`; a pre-tax pool under required withdrawals reads `priced` again (its excess takes the estimate)', () => {
    const accounts = DEV_SEEDS.health.enteredAccounts.flatMap((a) =>
      a.kind === 'brokerage' ? [{ ...a, yieldForm: FORM }] : a.kind === 'roth-ira' ? [a] : [],
    )
    const typedOnly: ScenarioDraft = { ...DEV_SEEDS.health, enteredAccounts: accounts }
    expect(missingRequiredFacts(typedOnly), 'still buildable').toEqual([])
    expect(yieldTableReadForRun(typedOnly)).toBe('unpriced')
    expect(exposureForDraft(typedOnly).yieldTable).toBe('unpriced')
    // Income a retired year saves lands in taxable and takes the estimate after that; spent or unanswered, none does.
    expect(yieldTableReadForRun({ ...typedOnly, retiredIncomeLeft: 'saved' })).toBe('priced')
    expect(yieldTableReadForRun({ ...typedOnly, retiredIncomeLeft: 'spent' })).toBe('unpriced')
    // The same household keeping its traditional IRA: required withdrawals can move money into taxable, at the estimate.
    const withPretax: ScenarioDraft = {
      ...DEV_SEEDS.health,
      enteredAccounts: DEV_SEEDS.health.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, yieldForm: FORM } : a)),
    }
    expect(yieldTableReadForRun(withPretax)).toBe('priced')
  })

  it('agrees with its own producer across every spine seed (the seam reads the predicate, never a copy of it)', () => {
    for (const k of Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[]) {
      if (isDateRoute(DEV_SEEDS[k]) || missingRequiredFacts(DEV_SEEDS[k]).length > 0) continue
      expect(exposureForDraft(DEV_SEEDS[k]).yieldTable, k).toBe(yieldTableReadForRun(DEV_SEEDS[k]))
    }
  })
})

// ── THE WORKING-YEAR TAX FLOOR'S REACH (ledger v12, 2026-10-20 — the plan's U5) ──────────────────
// The row-level `reach: 'working-years'` read. U4 MEASURED every date seed at DEV_CRN_SEED on the
// pre-change tree and after, both tiers: ALL EIGHT moved (dip by its conversion + SS; date / atceiling by
// the Medicare draw + SS; date65 / datenc by the Medicare draw, SS and an RMD; dateborder / datesplit /
// datemixed by SS alone — no tax draw (T(0, ss) is $0 there), but its taxable share, now read on the
// pay-inclusive provisional, lifts IRMAA-MAGI). So all eight must read `priced` — a seed reading
// `unpriced` here would be a vault told nothing about a recompute that moved (the silent stale).
describe('exposureForDraft — the working-year tax floor’s reach (ledger v12)', () => {
  const MEASURED_MOVED = ['date', 'dateborder', 'datesplit', 'datemixed', 'dip', 'date65', 'datenc', 'atceiling'] as const
  // The pay check's two W-carrying witnesses (Phase B) read `priced` through the reach walk's W branch
  // (KTD15: a construct carrying W reads `priced` whenever anyone still works — the safe-side over-read),
  // never through a U4 measurement: a W-present run has no pre-floor twin to measure against. Kept
  // apart so the measured list stays a measurement. Since U10 the eight measured seeds carry W too —
  // and a W-carrying run never reaches the floor's per-year walk: `workingYearTaxReachOfRun` reads W
  // FIRST (KTD15) and answers `priced` for any run with a worker. So the seed as shipped proves only the
  // W branch, and this arm went vacuous for what it was written to prove (the whole-file review
  // 2026-10-31, H-D25: a mutant dropping the walk's Social Security channel survived the file — it reds
  // the twin of every SS-alone seed now). U4's measurement is read
  // on its OWN subject instead — each seed with its W stripped (U4 ran before W existed) — and the
  // shipped seed beside it.
  // `datelateleftover` (build 2's U15) joined after W existed, so like the two witnesses before it it is measured
  // on its W-keyed self: a worker under W reads `priced`. So do build 2's three saved witnesses (U9), U11's
  // risen twin, its two (ae) arms, U11 walk 6's retype (R1), the four-bucket twin (council (6)), and the retype after a
  // move (the walk-6 round review's pair).
  const W_KEYED = [
    'stopscouple',
    'stopsone',
    'datetwostops',
    'birthmonth',
    'dateshort',
    'datecoststale',
    'datelateleftover',
    'datesaved',
    'datesavedmoved',
    'datesavedstale',
    'datesavedrisen',
    'datesavedrisenshort',
    'datesavedrisenlater',
    'datesavedtyped',
    'datesavedfourbuckets',
    'datesavedtypedmoved',
    // The whole-window rebuild's two seeds (walk 8's added targets): the pension household and the crowned one.
    'datesavedtypedpension',
    'datesavedtypedcrowned',
    // The tax rider build's walk-8 twins: the near-line household and C on an all-sticky budget.
    'datesavedtypednearline',
    'datesavedtypedsticky',
    // The workbench's U7: the year-by-year table's widest household.
    'tablewidest',
    // Act 6 · RC5: `dip` holding kept what-ifs (the plan list's plant). Kept what-ifs are never an engine input, so it is
    // `dip`'s own household, read through the W branch like the rest here.
    'dipkept',
    // Gap 4's U3: `dip`'s household with a car repeating every five years, read through the W branch.
    'daterepeat',
    // Gap 4's U4: `dip`'s household with a fixed-dollar Home line, and with a Living line up 5 % a year.
    'datefixed',
    'daterising',
    // Gap 5's U3: `dip`'s household with a $250,000 inheritance in 2030, read through the W branch.
    'dateinherit',
    // Gap 4's U12: `dip`'s household paying a joint car loan through 2030, read through the W branch.
    'dateloan',
    // Gap 9's U5: `datesplit`'s household on Guardrails, read through the W branch (a spending rule moves no tax reach).
    'dateguardrails',
    // Gap 9's U7: `datenc`'s household on Guardrails, read through the W branch.
    'datencguardrails',
    // U11's B12: `datesplit`'s household on Floor and Ceiling, read through the W branch.
    'datefloorceiling',
    // Health cover before 65: `date`'s household, Sam with marketplace cover of their own, read through the W branch.
    'datesolo',
  ] as const
  const withoutW = (d: ScenarioDraft): ScenarioDraft => {
    const { workingYearCost: _w, ...rest } = d
    return rest
  }
  /** U4's subject, the run without W, walked by the engine's own reach predicate. The app no longer builds it (W is a
   *  missing fact on the date route, council wf_4e81f0de-84e, so `buildDateInput` returns null without W): it is the
   *  seed's own input with W and the keys that ride only with it taken out, the engine's byte-identical W-absent input
   *  (R18), so the floor's per-year walk is still measured, never only the W branch (H-D25). */
  const reachWithoutW = (d: ScenarioDraft) => {
    const { workingYearCostReal: _w, employerHsaByPerson: _e, workingYearLeftOverSavedReal: _l, ...input } = buildDateInput(d)!
    return workingYearTaxReach(input)
  }

  it('every date seed U4 measured as MOVED reads `priced` — and those eight, with the W-keyed witnesses, ARE the buildable date-route seeds (a new one must be measured before it can join)', () => {
    for (const k of MEASURED_MOVED) {
      // The W check would answer before the walk on the shipped seed, so the twin is U4's own subject.
      expect(DEV_SEEDS[k].workingYearCost, `${k} carries W (U10) — the twin is what strips it`).toBeDefined()
      expect(reachWithoutW(DEV_SEEDS[k]), `${k} without W — U4 measured it MOVED`).toBe('priced')
      // Through the app, the twin owes W, builds no run and reads `unknown`: never a silent `unpriced`.
      expect(missingRequiredFacts(withoutW(DEV_SEEDS[k])), `${k} without W owes W`).toEqual([{ labelKey: 'profileWorkingCostName' }])
      expect(exposureForDraft(withoutW(DEV_SEEDS[k])).workingYearTax, `${k} without W`).toBe('unknown')
    }
    for (const k of [...MEASURED_MOVED, ...W_KEYED]) {
      expect(isDateRoute(DEV_SEEDS[k]), `${k} is a date-route seed`).toBe(true)
      expect(exposureForDraft(DEV_SEEDS[k]).workingYearTax, k).toBe('priced')
    }
    for (const k of W_KEYED) expect(DEV_SEEDS[k].workingYearCost, `${k} carries W`).toBeDefined()
    const buildableDateSeeds = (Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[]).filter(
      (k) => isDateRoute(DEV_SEEDS[k]) && missingRequiredFacts(DEV_SEEDS[k]).length === 0,
    )
    expect([...buildableDateSeeds].sort()).toEqual([...MEASURED_MOVED, ...W_KEYED].sort())
  })

  it('the unbuildable date seed (`datehsas`, an HSA each) reads `unknown` — never a silent `unpriced`', () => {
    expect(isDateRoute(DEV_SEEDS.datehsas)).toBe(true)
    expect(missingRequiredFacts(DEV_SEEDS.datehsas).length).toBeGreaterThan(0)
    expect(exposureForDraft(DEV_SEEDS.datehsas).workingYearTax).toBe('unknown')
  })

  it('a draft the ENGINE refuses inside the walk (a claim age outside 62–70, which no missing-fact names) reads `unknown` — and the seam does not crash the unlock', () => {
    // `runDateSearch` turns this same throw into its calm input-failure; the exposure is undecidable, so
    // it must aggregate, never fall silent and never throw out of `exposureForDraft`.
    const refused: ScenarioDraft = {
      ...DEV_SEEDS.date,
      people: [{ ...DEV_SEEDS.date.people[0]!, socialSecurityClaimAge: 55 }, DEV_SEEDS.date.people[1]!],
    }
    expect(missingRequiredFacts(refused), 'no missing fact names it').toEqual([])
    expect(workingYearTaxForRun(refused)).toBe('unknown')
    expect(exposureForDraft(refused).workingYearTax).toBe('unknown')
  })

  it('the seam reads the PRODUCER: every seed’s field equals `workingYearTaxForRun`, route by route', () => {
    for (const k of Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[]) {
      const d = DEV_SEEDS[k]
      if (missingRequiredFacts(d).length > 0) continue
      expect(exposureForDraft(d).workingYearTax, k).toBe(workingYearTaxForRun(d))
    }
  })

  it('an UNREACHED date-route household: the floor’s own walk reads `unpriced` (both still working, 45 + 47, nothing in a clamped year for the floor to price), and `priced` with a working-year conversion', () => {
    // `date` made young and two-earner: no Social Security for 20 years (a survivor's needs 60), no RMD
    // age, Medicare onset 18+ years out, no conversion — B > 0 in every clamped year, P = 0 in all of them.
    // The floor's own reach is walked on the run without W (`reachWithoutW`): a construct carrying W reads `priced`
    // through KTD15's branch whenever anyone still works, which is what the app's seam reads for every date answer now.
    const base = DEV_SEEDS.date
    // A still-working person carries no retirement age (the save gate refuses one) — Sam's is dropped.
    const { retirementAge: _samRetired, ...sam } = base.people[1]!
    const young: ScenarioDraft = {
      ...base,
      people: [
        { ...base.people[0]!, birthYear: 1981, currentAge: 45 },
        { ...sam, birthYear: 1979, currentAge: 47, workStatus: 'working', earnedIncomeReal: 60_000 },
      ],
    }
    expect(isDateRoute(young)).toBe(true)
    expect(missingRequiredFacts(young), 'buildable').toEqual([])
    expect(reachWithoutW(young)).toBe('unpriced')
    expect(exposureForDraft(young).workingYearTax, 'the app’s seam: W carried, a worker, so KTD15’s branch').toBe('priced')
    // The moved control: a conversion starting in the build year sits inside every Y ≥ 1 working window.
    const converting: ScenarioDraft = { ...young, rothConversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 2 } }
    expect(missingRequiredFacts(converting), 'buildable').toEqual([])
    expect(reachWithoutW(converting)).toBe('priced')
  })
})

// ── THE PAY CHECK'S W (U13's clock read, `workingYearCostForRun`) ─────────────────────────────────
// Does THIS run carry W? The working-years table's only reader is the W-keyed check (KTD1), so this is
// the working-years clock's exposure. The fixtures are built here, not taken from a seed's own W, so
// each arm holds whatever W the seed registry gives a seed (U10 gave `date` its own — the same $84,000).
describe('exposureForDraft — the pay check’s W (the working-years clock’s read)', () => {
  const { workingYearCost: _seedW, ...dateNoW } = DEV_SEEDS.date
  /** `date`'s own W, typed by hand: no budget ⇒ the quote is its $84,000 spending; no retirement
   *  state ⇒ the 'unpriced' reading (KTD5, KTD18). */
  const W: WorkingYearCostV3 = { kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced' }

  it('a date-route draft that answered W reads `priced`; the same draft with W owed builds no run and reads `unknown` (never a silent `unpriced`)', () => {
    expect(isDateRoute(dateNoW)).toBe(true)
    expect(missingRequiredFacts(dateNoW), 'W is owed (council wf_4e81f0de-84e)').toEqual([{ labelKey: 'profileWorkingCostName' }])
    expect(exposureForDraft({ ...dateNoW, workingYearCost: W }).workingYearCost).toBe('priced')
    expect(exposureForDraft(dateNoW).workingYearCost).toBe('unknown')
    // An entered answer is W too — the read keys on presence, never on the kind.
    const entered: WorkingYearCostV3 = { kind: 'entered', amountReal: 90_000, entryPeriod: 'year', stateTaxReading: 'unpriced' }
    expect(exposureForDraft({ ...dateNoW, workingYearCost: entered }).workingYearCost).toBe('priced')
  })

  it('a spine-route draft reads `unpriced` — even one still carrying a W from its working years (the spine never reads W)', () => {
    const retired = DEV_SEEDS.retired
    expect(isDateRoute(retired)).toBe(false)
    expect(exposureForDraft(retired).workingYearCost).toBe('unpriced')
    expect(exposureForDraft({ ...retired, workingYearCost: W }).workingYearCost).toBe('unpriced')
  })

  it('the unbuildable date seed (`datehsas`) reads `unknown`, whatever W it carries — never a silent `unpriced`', () => {
    expect(isDateRoute(DEV_SEEDS.datehsas)).toBe(true)
    expect(missingRequiredFacts(DEV_SEEDS.datehsas).length).toBeGreaterThan(0)
    expect(exposureForDraft(DEV_SEEDS.datehsas).workingYearCost).toBe('unknown')
    expect(exposureForDraft({ ...DEV_SEEDS.datehsas, workingYearCost: W }).workingYearCost).toBe('unknown')
  })

  it('the seam reads the PRODUCER: every buildable seed’s field equals `workingYearCostForRun`, with and without W', () => {
    for (const k of Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[]) {
      const d = DEV_SEEDS[k]
      if (missingRequiredFacts(d).length > 0) continue
      expect(exposureForDraft(d).workingYearCost, k).toBe(workingYearCostForRun(d))
      const withW: ScenarioDraft = { ...d, workingYearCost: W }
      expect(exposureForDraft(withW).workingYearCost, `${k} + W`).toBe(workingYearCostForRun(withW))
    }
  })
})

// ── THE SOURCE-BIND on the CONSUMER (insights 032/081; the idiom is draftFromScenario.test.ts:663)
//
// F6, verbatim: mutating `IntakeApp.tsx`'s third argument to `{ ...exposureForDraft(draft), aca:
// 'priced' }` left EVERY test green. No vitest arm renders the gate's notes through the
// component, and no dev vault moves the ACA stamps (`acaStatus`/`fplGuidelineYear` appear in
// neither `devSeeds.ts`'s doctors nor any e2e spec, `e2e/rc-screens.spec.ts` included), so the whole ACA half of §S4 had
// no end-to-end proof — and the shipped defect would return silently the day the
// `reVerifyEveryBuild` ACA constant flips. Testing `exposureForDraft` proves the FUNCTION is
// right; it proves nothing about whether the component still routes through it unaltered.
describe('the SHIPPED consumer binds to this seam (source-bind, not replication)', () => {
  const src = readFileSync(resolve(__dirname, '../IntakeApp.tsx'), 'utf8')

  it('IntakeApp imports the producer and hands `deriveStaleness` its UNMODIFIED result', () => {
    expect(src, 'the producer is imported, not re-declared').toMatch(
      /import \{[^}]*exposureForDraft[^}]*\} from '\.\/stalenessExposure'/,
    )
    // The exact shipped call, third argument included. A spread-and-override
    // (`{ ...exposureForDraft(…), aca: 'priced' }`) does not match this pattern. The fourth is the
    // named answers object (build 2's KTD9). Its `costStale` is the pay check's KTD21 flag (edited in
    // with it — R18 names this call site): the intake's ONE stale predicate over the SAME hydrated
    // draft, never a literal `false` and never folded into the exposure record. Its `leftOverStale`
    // (build 2's U14) is the moved core's ONE value over the same draft — computed once into
    // `leftOverMoved`, which the gate's left-over sentence reads too, so the fact can never arrive
    // without its sentence (obligation (f)). A literal `false` here would leave every moved answer
    // silent at unlock: this pattern is the arm that reds on it. `plan` is the hydrated draft itself, or, where one of the two
    // has passed, the plan for the one left (`planForOne`): the one draft every read here takes.
    expect(src, 'the report is derived with the seam’s own record').toMatch(
      /deriveStaleness\(\s*withPlanOf\(model, plan\),\s*currentEpochDay\(\),\s*exposureForDraft\(hydrated\.draft\),\s*\{\s*costStale:\s*isWorkingYearCostStale\(plan\),\s*leftOverStale:\s*leftOverMoved\s*!==\s*null,?\s*\},?\s*\)/,
    )
    expect(src, 'the moved core runs ONCE over the hydrated draft, into the one local both reads take').toMatch(
      /const plan = planForOne\(hydrated\.draft\)\s*const leftOverMoved = workingYearLeftOverMoved\(plan\)/,
    )
    expect(src.match(/workingYearLeftOverMoved\(/g), 'never a second call to disagree with the first').toHaveLength(1)
    expect(src, 'the gate’s sentences read that same local').toMatch(
      /workingYearLeftOverMovedText\(leftOverMoved\)[\s\S]{0,80}workingYearLeftOverMovedClause\(leftOverMoved\)/,
    )
    expect(src, 'the stale predicate is the intake’s own, imported — not re-declared').toMatch(
      /import \{[^}]*isWorkingYearCostStale[^}]*\} from '@intake\/workingYearQuote'/,
    )
    expect(src, 'the moved core is the intake’s own, imported — not re-declared').toMatch(
      /import \{[^}]*workingYearLeftOverMoved,[^}]*\} from '@intake\/workingYearLeftOver'/,
    )
  })

  it('and no literal exposure read is hand-written at the call site — the mutant F6 named', () => {
    // Any of these appearing in the component means someone re-typed a decision that belongs to
    // the seam (the class that made the S0 verifier's `+ 3` survive 1096 green tests).
    expect(src, 'never a hand-written exposure literal in the component').not.toMatch(
      /(aca|medicare|overlayBuilt|contributions|blend|spending|ratedSpending|workingYearTax|workingYearCost)\s*:\s*'(priced|unpriced|unknown)'/,
    )
  })
})
