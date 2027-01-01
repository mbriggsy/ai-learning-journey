import { describe, expect, it } from 'vitest'
import { accountField, personField, validateDraft } from '@intake/sanity'
import { fieldErrorText } from '@intake/fieldErrors'
import { typedStopsFor } from '@intake/laterStop'
import { applyBundle } from '@intake/whatIf'
import { draftIdentityKey, type ScenarioDraft } from '@store/memoryModel'
import type { WhatIfLeverV6 } from '@shared/model'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { refusalWords } from '../../../../workbench/railChrome'
import { profileStore } from '../../__tests__/profileStore'
import { accountFormFromDraft, buildAccountEdit, deleteAccount, forgetDeletedAccount, ownAccountField } from '../accountFields'
import { accountName } from '../../../investment/investmentView'
import { saveEdit } from '../drawerSave'
import { birthYearMoves, buildPerson, ownPersonField, personFormFrom } from '../familyFields'
import { buildSocialSecurity, ownSocialSecurityField, socialSecurityFormFrom } from '../incomeFields'
import { buildOtherIncome, otherIncomeFormFrom } from '../otherIncomeFields'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * The drawer frame's Save (Act 6 · RC13a; `drawerSave.ts`), on the real store: every check the walk's Continue runs for
 * the drawer's fields refuses here and shows under the field; a fact this edit breaks on another card refuses too
 * (insight 158: a drawer has no later Continue); nothing refused reaches the store and no recompute is sent; a pass is
 * one store commit and one recompute; a Save with nothing changed moves nothing.
 */

const working = DEV_SEEDS.date // Alex, 58, working: a 401(k) taking $20,000 a year and an $8,000 match
const retired = DEV_SEEDS.retired

describe('a refused Save reaches nothing', () => {
  it('a yearly Social Security figure typed into the monthly box (the 12× misentry): refused under its field, the store untouched, no recompute', () => {
    const { model, recompute } = profileStore(retired)
    const before = model.getSnapshot().draft
    const seed = socialSecurityFormFrom(before, 0)
    const res = saveEdit(model, (d) => buildSocialSecurity(d, 0, seed, { ...seed, monthly: 30_000 }), ownSocialSecurityField(0))
    expect(res.saved).toBe(false)
    if (res.saved) return
    expect(res.check.fields.monthly).toBe(copy.errPiaCeiling)
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
  })

  it('a claim age outside the claim window: refused under its field', () => {
    const { model } = profileStore(retired)
    const seed = socialSecurityFormFrom(model.getSnapshot().draft, 1)
    const res = saveEdit(model, (d) => buildSocialSecurity(d, 1, seed, { ...seed, claimAge: 72 }), ownSocialSecurityField(1))
    expect(res.saved || res.check.fields.claimAge).toBe(copy.errSsClaimWindow)
  })

  // The drawer asked for a year until 2026-12-19, and refused one typed with no birth year. An age needs none.
  it('a claim age typed with no birth year saves as typed', () => {
    const { birthYear: _b, currentAge: _a, socialSecurityClaimAge: _c, ...sam } = retired.people[1]!
    const noBirth: ScenarioDraft = { ...retired, people: [retired.people[0], sam] }
    const { model } = profileStore(noBirth)
    const seed = socialSecurityFormFrom(noBirth, 1)
    const res = saveEdit(model, (d) => buildSocialSecurity(d, 1, seed, { ...seed, claimAge: 67 }), ownSocialSecurityField(1))
    expect(res.saved).toBe(true)
    expect(model.getSnapshot().draft.people[1]!.socialSecurityClaimAge).toBe(67)
  })

  it('a birth year not yet come, and a retired person’s stop age in the future: each under its own field', () => {
    const { model } = profileStore(retired)
    const seed = personFormFrom(model.getSnapshot().draft, 0)
    const future = saveEdit(model, (d) => buildPerson(d, 0, seed, { ...seed, birthYear: 2031 }), ownPersonField(0))
    expect(future.saved || future.check.fields.birthYear).toBe(copy.errBirthYearFuture)
    const stop = saveEdit(model, (d) => buildPerson(d, 0, seed, { ...seed, retirementAge: 70 }), ownPersonField(0))
    expect(stop.saved || stop.check.fields.retirementAge).toBe(copy.errStopAgeInFuture)
  })

  it('a stop age reached since a plan’s first year: the plan has to move first, and an age not reached yet keeps its own words', () => {
    const { model } = profileStore(retired)
    const d = model.getSnapshot().draft
    const seed = personFormFrom(d, 0)
    const refusal = (retirementAge: number, thisYear: number) => {
      const res = saveEdit(model, (x) => buildPerson(x, 0, seed, { ...seed, retirementAge }, thisYear), ownPersonField(0))
      return res.saved ? null : res.check.fields.retirementAge
    }
    const first = d.startCalendarYear
    const next = first - d.people[0].birthYear! + 1
    expect(refusal(next, first + 1)).toBe(slots.passedYearMoveFirst(first, first + 1))
    expect(refusal(next + 1, first + 1)).toBe(copy.errStopAgeInFuture)
    expect(refusal(next, first)).toBe(copy.errStopAgeInFuture)
  })

  // A setup left open over New Year has no way to say "my balances are the same": the Save moves it, as its pick-up would.
  it('in the first-run setup that age moves the plan to the new year with it, and one not reached yet is still refused', () => {
    const { model } = profileStore(retired)
    const d = model.getSnapshot().draft
    const first = d.startCalendarYear
    const next = first - d.people[0].birthYear! + 1
    const seed = personFormFrom(d, 0)
    const save = (retirementAge: number) => saveEdit(model, (x) => buildPerson(x, 0, seed, { ...seed, retirementAge }, first + 1, 'first-setup'), ownPersonField(0))
    const later = save(next + 1)
    expect(later.saved || later.check.fields.retirementAge).toBe(copy.errStopAgeInFuture)
    expect(model.getSnapshot().draft.startCalendarYear).toBe(first)
    expect(save(next).saved).toBe(true)
    const now = model.getSnapshot().draft
    expect([now.startCalendarYear, now.people[0].currentAge, now.people[0].retirementAge]).toEqual([first + 1, next, next])
    expect(now.enteredAccounts.map((a) => a.valueToday)).toEqual(d.enteredAccounts.map((a) => a.valueToday))
  })

  it('a saved plan walked again from Settings never moves there: its balances have to be entered', () => {
    const { model } = profileStore(retired)
    const first = retired.startCalendarYear
    const seed = personFormFrom(retired, 0)
    const res = saveEdit(model, (x) => buildPerson(x, 0, seed, { ...seed, retirementAge: first - retired.people[0].birthYear! + 1 }, first + 1, 'setup-again'), ownPersonField(0))
    expect(res.saved || res.check.fields.retirementAge).toBe(slots.passedYearMoveFirst(first, first + 1, true))
    expect(model.getSnapshot().draft.startCalendarYear).toBe(first)
  })

  it('in setup the plan moves before the edit: lines that count from the stop keep their years as the last worker stops', () => {
    const line = { id: 'trip', category: 'other', label: 'Trips', annualAmountReal: 9_000, tier: 'discretionary', startYear: 2, endYear: 3 } as const
    const couple: ScenarioDraft = { ...DEV_SEEDS.date, budget: [line], people: DEV_SEEDS.date.people.map((p, k) => (k === 0 ? p : { ...p, workStatus: 'retired', earnedIncomeReal: 0, retirementAge: 55 })) as unknown as ScenarioDraft['people'] }
    const first = couple.startCalendarYear
    const seed = personFormFrom(couple, 0)
    const built = buildPerson(couple, 0, seed, { ...seed, workStatus: 'retired', retirementAge: first + 1 - couple.people[0].birthYear! }, first + 1, 'first-setup')
    expect(built.ok, JSON.stringify(built)).toBe(true)
    if (built.ok) expect([built.draft.startCalendarYear, built.draft.budget![0]!.startYear, built.draft.budget![0]!.endYear]).toEqual([first + 1, 2, 3])
  })

  it('two accounts of one owner over the shared limit: refused exactly as the walk’s accounts step refuses them (the same rule, the same words)', () => {
    const { model, recompute } = profileStore(working)
    const before = model.getSnapshot().draft
    // A 403(b) for Alex taking $15,000: under the limit alone (so the entry form's own Add-time check passes it), over it
    // beside the 401(k)'s $20,000.
    const seed = accountFormFromDraft(before, { kind: '403b', ownerIndex: 0 })
    const form = { ...seed, valueToday: 50_000, annualContribution: 15_000, legs: { stock: '60', bond: '40', cash: '0' } }
    const res = saveEdit(model, (d) => buildAccountEdit(d, 'new', seed, form), ownAccountField(before.enteredAccounts.length))
    expect(res.saved).toBe(false)
    if (res.saved) return
    // The walk's Continue on the accounts step: the same draft, its accounts' deposit fields touched.
    const walkDraft: ScenarioDraft = { ...before, enteredAccounts: [...before.enteredAccounts, { kind: '403b', ownerIndex: 0, valueToday: 50_000, annualContribution: 15_000 }] }
    const touched = new Set(walkDraft.enteredAccounts.flatMap((_, i) => [accountField(i, 'annualContribution'), accountField(i, 'employerMatchAnnual')]))
    const walk = validateDraft(walkDraft, touched, { periodConfirmed: true }).find((v) => v.field === accountField(2, 'annualContribution'))
    expect(walk, '[test setup] the walk refuses the pair').toBeDefined()
    expect(res.check.fields.deposit).toBe(fieldErrorText(walk!))
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
  })

  it('a birth year that drops a person’s catch-up puts their deposits over the limit on another card: refused, and named there (insight 158)', () => {
    const big: ScenarioDraft = { ...working, enteredAccounts: [{ ...working.enteredAccounts[0]!, annualContribution: 30_000, employerMatchAnnual: 0 }, working.enteredAccounts[1]!] }
    const { model } = profileStore(big)
    expect(validateDraft(big, new Set([accountField(0, 'annualContribution')]), {}), '[test setup] legal at 58').toEqual([])
    const seed = personFormFrom(big, 0)
    const res = saveEdit(model, (d) => buildPerson(d, 0, seed, { ...seed, birthYear: 1980 }), ownPersonField(0))
    expect(res.saved).toBe(false)
    if (res.saved) return
    expect(res.check.fields).toEqual({})
    expect(res.check.elsewhere).toHaveLength(1)
    expect(res.check.elsewhere[0]).toMatch(/^Not saved\. This change causes a problem with Alex’s 401\(k\)\. That is over the legal limit of \$/)
    expect(model.getSnapshot().draft).toBe(big)
  })
})

describe('a stop they typed by age, on a birth year corrected', () => {
  // Made up: both still work, and each typed an age. Sam's is 59, two years out on a plan that starts in 2026.
  const seed = DEV_SEEDS.datetwostops
  const typed: ScenarioDraft = { ...seed, people: seed.people.map((p, i) => ({ ...p, plannedStop: { age: p.currentAge! + [6, 2][i]! } })) as unknown as ScenarioDraft['people'] }
  const born = (year: number) => {
    const { model } = profileStore(typed)
    const form = personFormFrom(typed, 1)
    return { model, res: saveEdit(model, (d) => buildPerson(d, 1, form, { ...form, birthYear: year }), ownPersonField(1)) }
  }

  it('saves where the stop is now before the plan’s first year, and the plan runs as stopped that January (the typed ages’ T6 and T7)', () => {
    const was = typed.people[1]!.birthYear!
    const { model, res } = born(was - 4)
    expect(res, JSON.stringify(res)).toEqual({ saved: true, moved: true })
    expect(model.getSnapshot().draft.people[1]).toMatchObject({ birthYear: was - 4, plannedStop: typed.people[1]!.plannedStop })
    expect(typedStopsFor(model.getSnapshot().draft)).toMatchObject({ firstStop: 0, passed: [1] })
  })
})

describe('a passed Save', () => {
  it('is one store commit and one recompute; the field lands where the walk writes it', () => {
    const { model, recompute } = profileStore(retired)
    const seed = socialSecurityFormFrom(model.getSnapshot().draft, 0)
    const res = saveEdit(model, (d) => buildSocialSecurity(d, 0, seed, { ...seed, monthly: 2_600 }), ownSocialSecurityField(0))
    expect(res).toEqual({ saved: true, moved: true })
    expect(model.getSnapshot().draft.people[0].pia).toBe(31_200)
    expect(recompute).toHaveBeenCalledTimes(1)
  })

  it('with nothing changed moves nothing and sends no recompute', () => {
    const { model, recompute } = profileStore(working)
    const before = model.getSnapshot().draft
    const seed = accountFormFromDraft(before, { index: 0 })
    const res = saveEdit(model, (d) => buildAccountEdit(d, 0, seed, seed), ownAccountField(0))
    expect(res).toEqual({ saved: true, moved: false })
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
  })

  it('a Social Security figure the box only shows rounded is never written back rounded', () => {
    const odd: ScenarioDraft = { ...retired, people: [{ ...retired.people[0], pia: 25_001 }, retired.people[1]!] }
    const { model } = profileStore(odd)
    const seed = socialSecurityFormFrom(odd, 0)
    const res = saveEdit(model, (d) => buildSocialSecurity(d, 0, seed, { ...seed, claimAge: 68 }), ownSocialSecurityField(0))
    expect(res.saved).toBe(true)
    expect(model.getSnapshot().draft.people[0].pia).toBe(25_001)
    expect(model.getSnapshot().draft.people[0].socialSecurityClaimAge).toBe(68)
  })
})

describe('delete', () => {
  const MARCH = Date.UTC(2026, 2, 20) / 86_400_000
  const dated = (over: Partial<(typeof working.enteredAccounts)[number]>): ScenarioDraft => ({ ...working, enteredAccounts: [{ ...working.enteredAccounts[0]!, ...over }, ...working.enteredAccounts.slice(1)] })

  it('an account that held a balance in an earlier month is kept for the history, with every dated balance and the name the screens showed', () => {
    const before = dated({ valueToday: 91_000, balanceAsOf: MARCH - 5, pastBalances: [{ asOf: MARCH - 60, valueToday: 88_000 }] })
    const after = deleteAccount(before, 0, MARCH)
    expect(after.enteredAccounts).toEqual(before.enteredAccounts.slice(1))
    expect(after.deletedAccounts).toEqual([
      { name: accountName(before, before.enteredAccounts[0]!), kind: before.enteredAccounts[0]!.kind, deletedOn: MARCH, balances: [{ asOf: MARCH - 60, valueToday: 88_000 }, { asOf: MARCH - 5, valueToday: 91_000 }] },
    ])
    const { valueToday: _v, balanceAsOf: _b, ...bare } = before.enteredAccounts[1] ?? before.enteredAccounts[0]!
    const twice = deleteAccount({ ...after, enteredAccounts: [{ ...bare, name: 'Second', valueToday: 5, balanceAsOf: MARCH - 40 }] }, 0, MARCH + 1)
    expect(twice.deletedAccounts!.map((a) => a.name)).toEqual([after.deletedAccounts![0]!.name, 'Second'])
    // History's own Delete: by place, and the last one takes the key with it.
    const one = forgetDeletedAccount(twice, 0)
    expect(one.deletedAccounts!.map((a) => a.name)).toEqual(['Second'])
    expect('deletedAccounts' in forgetDeletedAccount(one, 0)).toBe(false)
  })

  it('one entered and deleted in the same month, or with no dated balance, leaves nothing behind', () => {
    for (const over of [{ valueToday: 91_000, balanceAsOf: MARCH - 19 }, { valueToday: 91_000 }]) {
      expect('deletedAccounts' in deleteAccount(dated(over), 0, MARCH), JSON.stringify(over)).toBe(false)
    }
  })

  it('an account a kept what-if changes: the what-if is then refused by name, never aimed at another account', () => {
    const lever = { kind: 'deposits', accountId: working.enteredAccounts[0]!.id!, annualContribution: 10_000 } as unknown as WhatIfLeverV6
    expect(applyBundle(working, [lever], BALANCES_YEAR).ok, '[test setup] the what-if runs while the account stands').toBe(true)
    const after = deleteAccount(working, 0, 20_810)
    const applied = applyBundle(after, [lever], BALANCES_YEAR)
    expect(applied.ok).toBe(false)
    if (applied.ok) return
    expect(applied.refusal).toEqual({ kind: 'account-gone', accountId: 'acct-0-401k' })
    expect(refusalWords(applied.refusal, after.startCalendarYear)).toBe(copy.workbenchRailRefusedAccountGone)
  })
})

describe('the person drawer writes as the walk’s work step writes', () => {
  it('to working: the stop age cleared and the pay re-opened; to retired: the pay zeroed and the stop age kept', () => {
    const seed = personFormFrom(retired, 1)
    const toWorking = buildPerson(retired, 1, seed, { ...seed, workStatus: 'working' })
    expect(toWorking.ok && toWorking.draft.people[1]!).toMatchObject({ workStatus: 'working', retirementAge: undefined, earnedIncomeReal: undefined })
    const wSeed = personFormFrom(working, 0)
    const toRetired = buildPerson(working, 0, wSeed, { ...wSeed, workStatus: 'retired', retirementAge: 57 })
    expect(toRetired.ok && toRetired.draft.people[0]).toMatchObject({ workStatus: 'retired', retirementAge: 57, earnedIncomeReal: 0 })
  })

  // Milestone 3's review, X5: a retired person's investment-income slot holds the forced $0, never an answer.
  it('to working: the investment income while working is re-asked (the forced retired $0 cleared), the other slot kept', () => {
    const start: ScenarioDraft = { ...retired, health: { ...retired.health, workingYearInvestmentByPerson: [0, 0] } }
    const seed = personFormFrom(start, 1)
    const toWorking = buildPerson(start, 1, seed, { ...seed, workStatus: 'working' })
    expect(toWorking.ok && toWorking.draft.health.workingYearInvestmentByPerson).toEqual([0, undefined])
  })

  // Milestone 3's review, round 2: a birth year moved rewrites the birth year and the age it derives, nothing else (the
  // typed claim age and stream ages are ages; the draft does not say whether the year was meant), and the drawer names
  // what the move would shift before Save (`birthYearMoves`).
  describe('a birth year moved from one known year to another', () => {
    const sam = retired.people[1]! // born 1961, 65, Social Security at 67
    const y = retired.startCalendarYear
    const withStreams: ScenarioDraft = {
      ...retired,
      incomeStreams: [
        { ownerIndex: 1, annualRealToday: 12_000, startAge: 66, colaMode: 'real-flat', survivorPct: 0.5, type: 'pension' }, // starts next year
        { ownerIndex: 1, annualRealToday: 6_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0, type: 'annuity', qualified: true }, // paying now
        { ownerIndex: 1, annualRealToday: 3_000, startAge: 60, endAge: 65, colaMode: 'real-flat', survivorPct: 0, type: 'rental' }, // its last year
        { ownerIndex: 1, annualRealToday: 2_000, startAge: 55, endAge: 64, colaMode: 'real-flat', survivorPct: 0, type: 'other' }, // ended last year
        { ownerIndex: 0, annualRealToday: 5_000, startAge: 66, colaMode: 'real-flat', survivorPct: 0, type: 'other' }, // Alex's: never Sam's move
      ],
    }
    const moved = (d: ScenarioDraft, to: number): ScenarioDraft => {
      const seed = personFormFrom(d, 1)
      const built = buildPerson(d, 1, seed, { ...seed, birthYear: to })
      if (!built.ok) throw new Error('[test setup] refused')
      return built.draft
    }

    it('A → B → A leaves the draft byte-identical; B differs from A in the birth year and the age alone', () => {
      expect(sam.birthYear, '[test setup]').toBe(1961)
      const b = moved(withStreams, 1960)
      expect(b).toEqual({ ...withStreams, people: [withStreams.people[0], { ...sam, birthYear: 1960, currentAge: y - 1960 }] })
      expect(JSON.stringify(moved(b, 1961))).toBe(JSON.stringify(withStreams))
    })

    it('a tray-chosen claim age stays the age it was (never 69 or 71 under a birth-year fix)', () => {
      const at70: ScenarioDraft = { ...retired, people: [retired.people[0], { ...sam, socialSecurityClaimAge: 70 }] }
      expect(moved(at70, 1960).people[1]!.socialSecurityClaimAge).toBe(70)
      expect(moved(at70, 1962).people[1]!.socialSecurityClaimAge).toBe(70)
    })

    it('the notice names the claim year and each stream whose "paying now" flips, in the card’s own name', () => {
      const seed = personFormFrom(withStreams, 1)
      // A year younger (64): the annuity started at 65 would start later; the stream ended at 64 pays again; the pension
      // (later either way) and the rental (paying either way) do not flip.
      expect(birthYearMoves(withStreams, 1, seed, { ...seed, birthYear: 1962 })).toEqual([
        slots.profileMoveClaimYear('Sam’s Social Security', 1962 + 67, 1961 + 67, 67),
        'With this birth year, Sam’s annuity starts in 2027. B9 counts none before then.',
        slots.profileMovePaysAgain('Sam’s other', 64),
      ])
      // A year older (66): the pension would pay now; the rental (last paying at 65) would have ended.
      expect(birthYearMoves(withStreams, 1, seed, { ...seed, birthYear: 1960 })).toEqual([
        slots.profileMoveClaimYear('Sam’s Social Security', 1960 + 67, 1961 + 67, 67),
        // 66 and 65 are ages of the plan's first year: Sam can still be 65 today, so neither line says "now" or "ended".
        'With this birth year, Sam’s pension starts in 2026, not 2027.',
        'With this birth year, Sam’s rental pays through age 65. B9 counts none from 2026.',
      ])
      // Two years older (67): both are past at any date of that year.
      expect(birthYearMoves(withStreams, 1, seed, { ...seed, birthYear: 1959 }).slice(1)).toEqual([slots.profileMovePaysNow('Sam’s pension', 1961 + 66), slots.profileMoveEnded('Sam’s rental', 65)])
      // Ten years younger (55): the one paid from 55 to 64 starts at that year's birthday, and one of a single year ends there too.
      expect(birthYearMoves(withStreams, 1, seed, { ...seed, birthYear: 1971 })).toContain('With this birth year, Sam’s other pays in 2026 and after, through age 64.')
      const one = { ...withStreams, incomeStreams: [{ ...withStreams.incomeStreams[3]!, startAge: 55, endAge: 55 }] }
      expect(birthYearMoves(one, 1, seed, { ...seed, birthYear: 1971 })).toContain('With this birth year, Sam’s other pays in 2026, through age 55.')
    })

    it('no notice when nothing moves: the same year, an unknown year on either side, or no claim age and no flip', () => {
      const seed = personFormFrom(withStreams, 1)
      expect(birthYearMoves(withStreams, 1, seed, seed)).toEqual([])
      expect(birthYearMoves(withStreams, 1, seed, { ...seed, birthYear: undefined })).toEqual([])
      expect(birthYearMoves(withStreams, 1, { ...seed, birthYear: undefined }, seed)).toEqual([])
      const { socialSecurityClaimAge: _c, ...noClaim } = sam
      const quiet: ScenarioDraft = { ...withStreams, people: [withStreams.people[0], noClaim], incomeStreams: [withStreams.incomeStreams[4]!] }
      const q = personFormFrom(quiet, 1)
      expect(birthYearMoves(quiet, 1, q, { ...q, birthYear: 1950 })).toEqual([])
    })
  })

  it('premiums taken from someone’s pay before tax go when they start or stop working; the other’s stay, on a finished card or a started one', () => {
    const w = { kind: 'entered', amountReal: 94_800, entryPeriod: 'month', stateTaxReading: 'unpriced', premiumsReal: 10_800 } as const
    const flip = (d: ScenarioDraft, i: 0 | 1) => {
      const seed = personFormFrom(d, i)
      const out = buildPerson(d, i, seed, { ...seed, workStatus: 'retired', retirementAge: d.people[i]!.currentAge })
      if (!out.ok) throw new Error('[test] refused')
      return out.draft
    }
    const both: ScenarioDraft = { ...DEV_SEEDS.datetwostops, workingYearCost: { ...w, pretaxPremiumsByPerson: [6_000, 1_200] } }
    expect(flip(both, 0).workingYearCost).toStrictEqual({ ...w, pretaxPremiumsByPerson: [0, 1_200] })
    expect(flip({ ...both, workingYearCost: { ...w, pretaxPremiumsByPerson: [6_000, 0] } }, 0).workingYearCost, 'none left: no field').toStrictEqual(w)
    const { workingYearCost: _w, ...rest } = both
    const half = { entryPeriod: 'month', premiumsReal: 10_800, pretaxPremiumsByPerson: [0, 1_200] } as const
    expect(flip({ ...rest, workingYearCostStarted: half }, 1).workingYearCostStarted).toStrictEqual({ entryPeriod: 'month', premiumsReal: 10_800 })
  })

  it('the rule fields it owns are its own; another person’s are not', () => {
    expect(ownPersonField(0)(personField(0, 'birthYear'))).toBe('birthYear')
    expect(ownPersonField(0)(personField(1, 'birthYear'))).toBeNull()
  })
})

describe('the income drawer', () => {
  it('a new stream goes on the list’s end; one the walk refuses (no survivor share) names the field', () => {
    const seed = otherIncomeFormFrom(retired, { type: 'pension' })
    const missing = buildOtherIncome(retired, 'new', seed, { ...seed, annualRealToday: 12_000, receivingNow: true, colaMode: 'real-flat' })
    expect(missing).toEqual({ ok: false, fields: { survivorPct: copy.errIncomeSurvivorRequired } })
    const ok = buildOtherIncome(retired, 'new', seed, { ...seed, annualRealToday: 12_000, receivingNow: true, colaMode: 'real-flat', survivorPct: 0.5 })
    expect(ok.ok && ok.draft.incomeStreams).toEqual([{ ownerIndex: 0, annualRealToday: 12_000, amountPeriod: 'month', startAge: 66, colaMode: 'real-flat', survivorPct: 0.5, type: 'pension' }])
    expect(ok.ok && draftIdentityKey({ ...ok.draft, incomeStreams: [] }) === draftIdentityKey(retired)).toBe(true)
  })
})
