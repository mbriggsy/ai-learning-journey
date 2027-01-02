/**
 * src/intake/planForOne.ts: the plan for the one of a couple who is left (`docs/plans/features/one-person-pages.md`). ONE
 * function turns the stored plan of two, marked by `passed`, into the plan every run and every results page reads: one person,
 * and the late one's Social Security record beside them. Profile and Save keep the stored plan.
 *
 * With no mark it returns the draft it was handed, the very same object, so an unmarked plan is untouched to the byte. A plan
 * already for one comes back as it is, so a builder may call it on either. Marked, it is memoised by the draft object: a page
 * and a run that ask twice hold one plan.
 *
 * FIGURES TYPED FOR TWO are stepped down here, until their card is saved again, by the rules a couple's own run steps them
 * down with after a first death: the engine takes no survivor share on a run of one person, so nothing is taken twice.
 */
import { delayedRetirementCredit, fraMonthsForBirthYear } from '@engine/constants'
import { budgetlessSurvivorSpending, workingYearCostForYear } from '@engine/simulate'
import { compileBudget, budgetDraftPatch } from '@budget/budgetToSpending'
import { isSurvivorSticky } from '@budget/budgetModel'
import type { IncomeStream, KeptWhatIfV6, LateSpouseParams, LongTermCareEntryV25, OneTimeInflow, PassedRecordV49, SetWithdrawal, WorkingYearCostV3 } from '@shared/model'
import { undoPassed, type ForOne } from '@shared/passed'
import type { PairDraft, PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { coverKindOf, needsMarketplacePrice, onAskedQuote } from './marketplaceFigures'
import { careHomeSaleOf, inCareHome } from './longTermCare'
import { laterJobNow, withoutDeposits } from './laterStop'
import { workingYearCostStaleness } from './workingYearQuote'

/** Social Security's first age for a benefit of one's own. */
const FIRST_OWN_AGE = 62
const FIRST_SURVIVOR_AGE = 60

const made = new WeakMap<ScenarioDraft, ScenarioDraft>()

export function planForOne(d: ScenarioDraft): ScenarioDraft {
  if (d.passed === undefined || d.people.length !== 2) return d
  const held = made.get(d)
  if (held !== undefined) return held
  const plan = compose(d as PairDraft, d.passed)
  made.set(d, plan)
  return plan
}

/** A saved plan's own stamps and record, over the people, the lines and the answers a run reads: for the readers that judge the
 *  saved plan against today (`staleness.ts`). The scenario itself where nobody has passed. */
export function withPlanOf<S extends object>(scenario: S, plan: ScenarioDraft): S {
  if (plan.forOne === undefined) return scenario
  const { people, budget, annualSpendingReal, medicareExtrasByPerson, health, enteredAccounts, incomeStreams, filing } = plan
  return { ...scenario, people, budget, annualSpendingReal, medicareExtrasByPerson, health, enteredAccounts, incomeStreams, filing }
}

/** Where a person of `d` stands in the stored plan: the same place, unless `d` is a plan for one. */
export const storedPerson = (d: Pick<ScenarioDraft, 'forOne'>, i: number): 0 | 1 =>
  (d.forOne === undefined ? i : i === 0 ? d.forOne.leftIndex : d.forOne.lateIndex) as 0 | 1

/** The what-ifs this plan can run: made for as many people as it has. The others are kept, and can be deleted. */
export const runnableWhatIfs = (d: Pick<ScenarioDraft, 'people' | 'passed' | 'keptWhatIfs'>): readonly KeptWhatIfV6[] | undefined => {
  const forOne = d.people.length === 1 || d.passed !== undefined
  return d.keptWhatIfs?.some((k) => (k.madeForOne === true) !== forOne) ? d.keptWhatIfs.filter((k) => (k.madeForOne === true) === forOne) : d.keptWhatIfs
}

/** The late one's record as the engine takes it. A start age above the age they reached was a plan, not a fact: the card asks for
 *  the real one, and where another card has broken it since, the run takes the lowest. Someone born before 1943 gets no credit past full retirement age (B9 doesn't hold theirs): both read lower, never a
 *  refused plan. */
function recordOf(late: PersonDraft, left: PersonDraft, passed: PassedRecordV49): Pick<ForOne, 'record' | 'owed'> {
  const owed: ForOne['owed'][number][] = []
  if (late.birthYear === undefined) owed.push('birthYear')
  if (late.pia === undefined) owed.push('pia')
  if (passed.started && passed.startedAge === undefined && late.socialSecurityClaimAge === undefined) owed.push('socialSecurityClaimAge')
  if (owed.length > 0) return { owed, record: undefined }
  const birthYear = late.birthYear!
  const reached = passed.year - birthYear
  const saidAge = passed.startedAge ?? late.socialSecurityClaimAge!
  let startedAge = !passed.started || reached < FIRST_OWN_AGE ? undefined : saidAge <= reached ? saidAge : FIRST_OWN_AGE
  const fullAge = Math.floor(fraMonthsForBirthYear(birthYear, 'retirement') / 12)
  if (birthYear < delayedRetirementCredit.value.bornFromYear && (startedAge ?? Math.min(reached - 1, delayedRetirementCredit.value.throughAge)) * 12 > fraMonthsForBirthYear(birthYear, 'retirement')) {
    startedAge = fullAge
  }
  const start = passed.survivorStartAge
  const record: LateSpouseParams = {
    pia: late.pia!,
    ...(startedAge !== undefined ? { startedAge } : {}),
    birthYear,
    ...(late.birthMonth !== undefined ? { birthMonth: late.birthMonth } : {}),
    passedYear: passed.year,
    ...(start !== undefined ? { survivorStartAge: Math.max(start, FIRST_SURVIVOR_AGE, left.birthYear === undefined ? 0 : passed.year - left.birthYear - 1) } : {}),
  }
  return { owed, record }
}

/** A figure for two as one person's share of it, on B9's own rule: medical whole, the rest at the share. */
const stepped = (d: ScenarioDraft, dollars: number): number => budgetlessSurvivorSpending(dollars, d.survivorSpendingRatio, d.health.oopMedicalAnnual)

/** Retirement expenses for one: the figure, or each line but the ones one person still pays whole. */
function spendingForOne(d: ScenarioDraft): Pick<ScenarioDraft, 'annualSpendingReal' | 'budget' | 'holdFigureReal'> {
  if (d.budget !== undefined) {
    const lines = d.budget.map((l) => (isSurvivorSticky(l) ? l : { ...l, annualAmountReal: l.annualAmountReal * d.survivorSpendingRatio }))
    return budgetDraftPatch(lines, d.health.oopMedicalAnnual)
  }
  return {
    ...(d.annualSpendingReal !== undefined ? { annualSpendingReal: stepped(d, d.annualSpendingReal) } : {}),
    ...(d.holdFigureReal !== undefined ? { holdFigureReal: stepped(d, d.holdFigureReal) } : {}),
  }
}

/** What a working year costs one person: the total by the engine's own rule for a year after a death, and its parts brought to
 *  add up to it (medical whole, the lines and the premiums by one factor). An answer of "yes" to B9's own figure becomes a
 *  figure, so a quote for one never reads as a quote that moved. */
function workingCostForOne(d: ScenarioDraft, w: WorkingYearCostV3, step: boolean, left: 0 | 1): WorkingYearCostV3 {
  const was = w.kind === 'entered' ? w.amountReal : w.quotedReal
  const medical = w.kind === 'entered' ? (w.itemized?.medicalReal ?? 0) : 0
  const total = step
    ? workingYearCostForYear(
        {
          ...(d.budget !== undefined ? { budget: compileBudget(d.budget, d.health.oopMedicalAnnual, 1, () => [1]) } : {}),
          ...(d.budget === undefined && d.health.oopMedicalAnnual !== undefined ? { survivorOopMedicalReal: d.health.oopMedicalAnnual } : {}),
          survivorSpendingRatio: d.survivorSpendingRatio,
        },
        was,
        false,
      )
    : was
  if (w.kind !== 'entered') return { kind: 'entered', amountReal: total, entryPeriod: 'year', stateTaxReading: w.stateTaxReading }
  // Parts that can't hold the medical whole are left out: the total alone is what the engine reads.
  const factor = was - medical > 0 && total >= medical ? (total - medical) / (was - medical) : undefined
  const { keptOverQuoteReal: _kept, premiumsReal, pretaxPremiumsByPerson, itemized, ...bare } = w
  return {
    ...bare,
    amountReal: total,
    ...(factor !== undefined && premiumsReal !== undefined ? { premiumsReal: premiumsReal * factor } : {}),
    ...(factor !== undefined && premiumsReal !== undefined && pretaxPremiumsByPerson !== undefined ? { pretaxPremiumsByPerson: [(pretaxPremiumsByPerson[left] ?? 0) * factor] } : {}),
    ...(factor !== undefined && itemized !== undefined
      ? { itemized: { ...itemized, lines: itemized.lines.map((l) => ({ ...l, annualAmountReal: l.annualAmountReal * factor })) } }
      : {}),
  }
}

/** Was a marketplace price typed for a group the late one was in: the group it is asked for now, or, for an earlier year's
 *  price, whoever was under 65 in that year. */
function pricedForLate(d: PairDraft, late: 0 | 1): boolean {
  const { enrolledPremiumMonthlyToday, slcspMonthlyToday, marketplaceQuoteYear } = d.health
  if (enrolledPremiumMonthlyToday === undefined && slcspMonthlyToday === undefined) return false
  if (onAskedQuote(d, late)) return true
  const birthYear = d.people[late].birthYear
  return marketplaceQuoteYear !== undefined && birthYear !== undefined && marketplaceQuoteYear - birthYear < 65 && needsMarketplacePrice(coverKindOf(d.health, late))
}

function healthForOne(d: PairDraft, left: 0 | 1, late: 0 | 1, savedSince: boolean): { readonly health: ScenarioDraft['health']; readonly priceWasForTwo: boolean } {
  const {
    workingYearInvestmentByPerson: invest,
    preMedicareCoverByPerson: covers,
    employerPlanCoversRetiredMember: covered,
    couldJoinPlanAtWork: _join,
    stoppedInvestmentIncome: stopped,
    ...rest
  } = d.health
  const priceWasForTwo = !savedSince && pricedForLate(d, late)
  const { enrolledPremiumMonthlyToday: _enrolled, slcspMonthlyToday: _slcsp, marketplaceQuoteYear, ...unpriced } = rest
  // COBRA or a former employer's plan of someone who had stopped may be from the late one's job (B9 never asked whose), so it is
  // asked again; one entered as cover of their own, beside a plan at work that left them out, is theirs.
  const maybeLateJob = !savedSince && d.people[left].workStatus === 'retired' && covered !== false
  const kind = coverKindOf(d.health, left)
  const cover = covers?.[left]
  const keepsCover = cover !== undefined && !(maybeLateJob && (kind === 'cobra' || kind === 'former-employer'))
  const own = invest?.[left]
  const lates = (invest?.[late] ?? 0) + (d.people[late].workStatus === 'retired' ? (stopped ?? 0) : 0)
  return {
    priceWasForTwo,
    health: {
      // The year is another plan's price's too, so it goes only with the prices when nothing else is dated by it.
      ...(priceWasForTwo ? { ...unpriced, ...(marketplaceQuoteYear !== undefined && keepsCover && cover.premiumMonthlyToday !== undefined ? { marketplaceQuoteYear } : {}) } : rest),
      // The late one's money outside these accounts is the one left's now, and so is the tax on what it pays.
      ...(invest !== undefined ? { workingYearInvestmentByPerson: [own === undefined ? undefined : own + lates] } : {}),
      ...(keepsCover ? { preMedicareCoverByPerson: [cover] } : {}),
    },
  }
}

/** Other income for one: the one left's own, and the share of the late one's that goes on, at the ages of the one left in the
 *  same calendar years. */
function incomeForOne(s: IncomeStream, late: 0 | 1, gap: number): IncomeStream | null {
  if (s.ownerIndex !== late) return { ...s, ownerIndex: 0 }
  if (!(s.annualRealToday * s.survivorPct > 0)) return null
  return { ...s, ownerIndex: 0, annualRealToday: s.annualRealToday * s.survivorPct, startAge: s.startAge + gap, ...(s.endAge !== undefined ? { endAge: s.endAge + gap } : {}) }
}

/** One-time money for one: a gift to the late one that went to someone else is gone; every other one arrives. */
function oneTimeForOne(item: OneTimeInflow, late: 0 | 1): OneTimeInflow | null {
  if (item.kind !== 'gift') return item
  if (item.heirIndex === late && item.leftTo === 'someone-else') return null
  const { heirIndex: _heir, leftTo: _to, ...rest } = item
  return rest
}

const kept = <T, U>(list: readonly T[], f: (x: T) => U | null): { readonly items: readonly U[]; readonly from: readonly number[] } => {
  const pairs = list.flatMap((x, i) => {
    const y = f(x)
    return y === null ? [] : [{ y, i }]
  })
  return { items: pairs.map((p) => p.y), from: pairs.map((p) => p.i) }
}

/** The law counts four years in a care home against the couple's larger home sale amount (`src/engine/longTermCare.ts`). */
const longInCareHome = (entry: LongTermCareEntryV25 | undefined): boolean => inCareHome(entry) && entry !== undefined && entry.kind !== 'none' && entry.years >= 4

const nameOf = (p: PersonDraft): string | undefined => {
  const name = p.name?.trim()
  return name === undefined || name === '' ? undefined : name
}

function compose(d: PairDraft, passed: PassedRecordV49): ScenarioDraft {
  const late = (passed.personIndex === 0 ? 0 : 1) as 0 | 1
  const left = (1 - late) as 0 | 1
  const lateOne = d.people[late]
  const { name: _named, ...leftOne } = d.people[left]
  const since = passed.savedSince ?? {}
  const forTwo = { retirement: since.retirement === undefined, working: since.working === undefined, deductions: since.deductions === undefined, health: since.health === undefined }
  const gap = lateOne.birthYear === undefined || leftOne.birthYear === undefined ? 0 : lateOne.birthYear - leftOne.birthYear

  const accounts = kept(d.enteredAccounts, (a) => {
    if (a.ownerIndex !== late) return { ...a, ownerIndex: 0 }
    // An inherited IRA he said goes to someone else has gone to them; into the late one's others nothing goes any more.
    return a.inherited?.leftTo === 'someone-else' ? null : { ...withoutDeposits(a), ownerIndex: 0 }
  })
  const incomes = kept(d.incomeStreams, (s) => incomeForOne(s, late, gap))
  const oneTime = kept(d.oneTimeInflows ?? [], (o) => oneTimeForOne(o, late))
  const withdrawals = d.setWithdrawals?.flatMap((w): readonly SetWithdrawal[] => (w.pot !== 'pretax' ? [w] : w.personIndex === left ? [{ ...w, personIndex: 0 }] : []))
  const care = d.longTermCareByPerson?.[left]
  const extras = d.medicareExtrasByPerson?.[left]
  const { health, priceWasForTwo } = healthForOne(d, left, late, !forTwo.health)
  const works = leftOne.workStatus !== 'retired'
  // A figure that no longer matches B9's own carries no left over on the couple's plan, and carries none here.
  // Until its own card is saved for one, it is held against the couple's other figures, not against ones since saved for one.
  // Where the first stop they entered had come, the one left is on the later job: the run reads it off this (`runAfterFirstStop`).
  const job = laterJobNow(d, left)
  const staleCost = works && d.workingYearCost !== undefined && workingYearCostStaleness(since.working === undefined ? undoPassed(d) : d) !== null

  const {
    passed: _mark,
    laterStop: _later,
    stopTogether: _together,
    lifeInsuranceByPerson: policies,
    longTermCareByPerson: _care,
    medicareExtrasByPerson: _extras,
    setWithdrawals: _set,
    oneTimeInflows: _oneTime,
    workingYearCost,
    workingYearCostStarted: _started,
    workingYearLeftOver,
    lossCarryover,
    taxDeductions,
    keptWhatIfs,
    loans,
    ...rest
  } = d
  const whatIfs = keptWhatIfs?.filter((k) => k.madeForOne === true)
  const giving = taxDeductions?.giving
  const homeNotSold = inCareHome(care) ? undefined : careHomeSaleOf(d)
  return {
    ...rest,
    people: [leftOne],
    ...(job !== undefined ? { laterStop: { ...job, personIndex: 0 as const } } : {}),
    filing: 'single' as const,
    enteredAccounts: accounts.items,
    incomeStreams: incomes.items,
    health,
    ...(forTwo.retirement ? spendingForOne(d) : {}),
    ...(works && workingYearCost !== undefined ? { workingYearCost: workingCostForOne(forTwo.working ? undoPassed(d) : d, workingYearCost, forTwo.working, left) } : {}),
    ...(works && workingYearLeftOver !== undefined && !staleCost ? { workingYearLeftOver } : {}),
    ...(oneTime.items.length > 0 ? { oneTimeInflows: oneTime.items } : {}),
    ...(loans !== undefined ? { loans: loans.map((l) => ({ ...l, owner: 'first' as const })) } : {}),
    ...(withdrawals !== undefined && withdrawals.length > 0 ? { setWithdrawals: withdrawals } : {}),
    ...(care !== undefined ? { longTermCareByPerson: [care] } : {}),
    ...(extras !== undefined ? { medicareExtrasByPerson: [extras] } : {}),
    // Half of a joint loss is the late one's, and theirs ends with the year they passed (IRS Pub. 550).
    ...(lossCarryover !== undefined ? { lossCarryover: forTwo.deductions ? { ...lossCarryover, amount: lossCarryover.amount / 2 } : lossCarryover } : {}),
    ...(taxDeductions !== undefined
      ? { taxDeductions: forTwo.deductions && giving !== undefined ? { ...taxDeductions, giving: { ...giving, amount: giving.amount * d.survivorSpendingRatio } } : taxDeductions }
      : {}),
    ...(whatIfs !== undefined && whatIfs.length > 0 ? { keptWhatIfs: whatIfs } : {}),
    forOne: {
      leftIndex: left,
      lateIndex: late,
      lateName: nameOf(lateOne),
      leftName: nameOf(d.people[left]),
      year: passed.year,
      ...recordOf(lateOne, leftOne, passed),
      lateSetWithdrawal: d.setWithdrawals?.some((w) => w.pot === 'pretax' && w.personIndex === late) === true,
      lateIds: [...(loans ?? []).flatMap((l) => (l.owner === (late === 0 ? 'first' : 'second') ? [l.id] : [])), ...[...d.enteredAccounts, ...d.incomeStreams].flatMap((x) => (x.ownerIndex === late && x.id !== undefined ? [x.id] : []))],
      accountFrom: accounts.from,
      incomeFrom: incomes.from,
      oneTimeFrom: oneTime.from,
      forTwo,
      ownPolicy: (policies?.[left] ?? null) !== null,
      lateLongInCare: longInCareHome(d.longTermCareByPerson?.[late]),
      ...(homeNotSold !== undefined ? { homeNotSold } : {}),
      priceWasForTwo,
    },
  }
}
