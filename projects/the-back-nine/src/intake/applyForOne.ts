/**
 * src/intake/applyForOne.ts: writing back to the stored plan of two from the plan for the one left (`planForOne.ts`). Two
 * writers: a card's Save that makes the couple's figures one person's, and the what-if's Apply, whose levers speak of the plan
 * for one (its person 0, its stepped-down spending) and are written on the stored plan. With no mark each is what it was.
 */
import { PASSED_CARDS, type CoupleFiguresV49, type PassedCard, type SetWithdrawal, type WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { countedLoss } from './lossCarryover'
import { planForOne } from './planForOne'
import { applyBundle, type AppliedBundle } from './whatIf'

/** The fields each card's Save can replace, as the couple's plan held them: what Undo puts back (`src/shared/passed.ts`). */
const COUPLE_FIGURES: { readonly [K in PassedCard]: (d: ScenarioDraft) => NonNullable<CoupleFiguresV49[K]> } = {
  retirement: (d) => ({
    ...pick(d, ['annualSpendingReal', 'spendEntryPeriod', 'budget', 'holdFigureReal', 'survivorSpendingRatio']),
    ...pick(d.health, ['oopMedicalAnnual']),
  }),
  working: (d) => pick(d, ['workingYearCost', 'workingYearLeftOver', 'workingYearCostStarted']),
  deductions: (d) => pick(d, ['lossCarryover', 'taxDeductions']),
  // The draft's covers can hold a person not yet answered; a saved plan's can't, and neither can what Undo puts back.
  health: (d) => pick(d.health, ['enrolledPremiumMonthlyToday', 'slcspMonthlyToday', 'marketplaceQuoteYear', 'preMedicareCoverByPerson']) as NonNullable<CoupleFiguresV49['health']>,
}

function pick<T extends object, K extends keyof T>(from: T, keys: readonly K[]): Pick<T, K> {
  return Object.fromEntries(keys.flatMap((k) => (from[k] === undefined ? [] : [[k, from[k]]]))) as Pick<T, K>
}

/** Is this card's figure still the couple's, on a plan where one of them has passed? */
export const stillForTwo = (d: Pick<ScenarioDraft, 'passed'>, card: PassedCard): boolean => d.passed !== undefined && d.passed.savedSince?.[card] === undefined

/** `after`, a card's Save on `before`, now one person's figures: the first such Save keeps the couple's own beside the mark.
 *  Counts with nothing changed too, since the same figure can be right for one. With no mark, `after` itself. */
export function savedForOne(before: ScenarioDraft, after: ScenarioDraft, card: PassedCard): ScenarioDraft {
  if (after.passed === undefined || !stillForTwo(after, card)) return after
  const since = { ...after.passed.savedSince, [card]: COUPLE_FIGURES[card](before) }
  // One order whatever was saved first, so two plans with the same cards saved read alike.
  const ordered = Object.fromEntries(PASSED_CARDS.flatMap((c) => (since[c] === undefined ? [] : [[c, since[c]]]))) as CoupleFiguresV49
  return { ...after, passed: { ...after.passed, savedSince: ordered } }
}

/** The stored plan with the spending the plan for one runs on, as its card's Save would leave it. */
function spendingSavedForOne(typed: ScenarioDraft): ScenarioDraft {
  if (!stillForTwo(typed, 'retirement')) return typed
  const { annualSpendingReal, budget, holdFigureReal } = planForOne(typed)
  const figures = { ...(annualSpendingReal !== undefined ? { annualSpendingReal } : {}), ...(budget !== undefined ? { budget } : {}), ...(holdFigureReal !== undefined ? { holdFigureReal } : {}) }
  return savedForOne(typed, { ...typed, ...figures }, 'retirement')
}

/** One lever of the plan for one, on the stored plan: the same thing, named by its place there. */
function onStoredPlan(lever: WhatIfLeverV6, typed: ScenarioDraft, left: 0 | 1): WhatIfLeverV6 {
  switch (lever.kind) {
    case 'claim-age':
      return { ...lever, personIndex: left }
    case 'new-income':
      return { ...lever, stream: { ...lever.stream, ownerIndex: left } }
    case 'new-account':
      return { ...lever, account: { ...lever.account, ownerIndex: left } }
    case 'new-loan':
      return { ...lever, loan: { ...lever.loan, owner: left === 0 ? 'first' : 'second' } }
    case 'set-withdrawals': {
      // The late one's own are not in the plan for one, and stay as he typed them.
      const lates = (typed.setWithdrawals ?? []).filter((w) => w.pot === 'pretax' && w.personIndex !== left)
      const { choice } = lever
      const list: readonly SetWithdrawal[] = choice.kind === 'none' ? [] : choice.list.map((w) => (w.pot === 'pretax' ? { ...w, personIndex: left } : w))
      return list.length + lates.length === 0 ? lever : { ...lever, choice: { kind: 'list', list: [...list, ...lates] } }
    }
    // Named by an id, or the household's: the same on both plans.
    case 'spending':
    case 'deposits':
    case 'mix':
    case 'roth':
    case 'withdrawal-order':
    case 'aca-subsidy':
    case 'inherited-pace':
    case 'one-time-inflow':
    case 'spending-style':
    case 'stock-fall':
    case 'stop-year':
    case 'later-stop':
    case 'loan':
    case 'new-purchase':
      return lever
  }
}

/** Apply on the stored plan: `applyBundle` itself with no mark; else the bundle in the stored plan's own places, over spending
 *  already one person's where a lever moves it. */
export function applyToStored(typed: ScenarioDraft, bundle: readonly WhatIfLeverV6[], balancesYear: number, crownedOffsetYears?: number): AppliedBundle {
  if (typed.passed === undefined) return applyBundle(typed, bundle, balancesYear, crownedOffsetYears)
  const left = typed.passed.personIndex === 0 ? 1 : 0
  const base = bundle.some((l) => l.kind === 'spending') ? spendingSavedForOne(typed) : typed
  return applyBundle(base, bundle.map((l) => onStoredPlan(l, typed, left)), balancesYear, crownedOffsetYears)
}

/** The stored plan with the figures a card opens on where they are not the couple's: half the past loss and one person's share of
 *  the giving, and no price or cover that was for the two of them. The plan itself where the card needs none. */
export function cardOpenedForOne(d: ScenarioDraft, card: PassedCard): ScenarioDraft {
  if (!stillForTwo(d, card) || card === 'retirement' || card === 'working') return d
  const plan = planForOne(d)
  if (card === 'deductions') {
    // A loss for another year counts for nobody, so nothing halves it: it stays as typed.
    return { ...d, ...(plan.lossCarryover !== undefined && countedLoss(d) !== undefined ? { lossCarryover: plan.lossCarryover } : {}), ...(plan.taxDeductions !== undefined ? { taxDeductions: plan.taxDeductions } : {}) }
  }
  const left = plan.forOne!.leftIndex
  const { enrolledPremiumMonthlyToday, slcspMonthlyToday, preMedicareCoverByPerson, ...rest } = d.health
  const cover = plan.health.preMedicareCoverByPerson?.[0]
  const prices = plan.forOne!.priceWasForTwo ? {} : { ...(enrolledPremiumMonthlyToday !== undefined ? { enrolledPremiumMonthlyToday } : {}), ...(slcspMonthlyToday !== undefined ? { slcspMonthlyToday } : {}) }
  const covers = preMedicareCoverByPerson === undefined ? {} : { preMedicareCoverByPerson: preMedicareCoverByPerson.map((c, i) => (i === left ? (cover ?? { kind: 'marketplace' as const }) : c)) }
  return { ...d, health: { ...rest, ...prices, ...covers } }
}

/** A card's own builder, made to write one person's figures where one of the two has passed: it builds on what the card showed,
 *  and the couple's figures go beside the mark. With no mark it is `build` itself. */
export const savingForOne =
  <R extends { readonly ok: false } | { readonly ok: true; readonly draft: ScenarioDraft }>(card: PassedCard, build: (d: ScenarioDraft) => R) =>
  (d: ScenarioDraft): R => {
    const built = build(cardOpenedForOne(d, card))
    return built.ok ? { ...built, draft: savedForOne(d, (built as { readonly draft: ScenarioDraft }).draft, card) } : built
  }
