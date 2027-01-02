/**
 * src/ui/screens/setup/stepperView.ts: the first-run stepper's pure half (Act 6 · RC14; plan
 * docs/plans/6-rightcapital-ui-plan.md, RC14; ref 2.3 and 1.3; `rc-shell/dataentry-03.png` to `-09.png`). Which steps,
 * which cards on each, and Next's check. `Stepper.tsx` draws it and decides nothing.
 *
 * THE SIX STEPS carry the deleted walk's step ids (`intakeStepIds`, `src/intake/steps.ts`, keeps choosing which appear),
 * by the plan's table: Family (names, work, the state), Income (pay, Social Security, other income, investment income
 * while working), Savings (the accounts' deposits), Net Worth (the accounts' balances and mix), Expenses (spending,
 * out-of-pocket, W), Goals (the marketplace quote, coverage while the other works, the look-back income, Medicare's
 * extras, the money picture). The orders that matter hold: the state before spending; spending and out-of-pocket before
 * W; the accounts and every other input before the money picture, which is last (so in setup the Expenses W card opens
 * the W question alone, and the Goals money picture card the whole drawer: the picture reads Goals' coverage and quote).
 * Each card's reads, re-checked against the table: the Social Security drawer reads the birth year (Family), the deposit
 * limits the owner's age (Family), the spending help the state (Family), the out-of-pocket help the accounts (Net Worth),
 * the W quote spending, out-of-pocket and the state (all before it), the Medicare drawer the ages (Family). None reads a
 * later step's card.
 *
 * THE CARDS are Profile's own (`profileView.ts`, RC13), pre-made where B9 has the field: a Salary card per working person
 * and a Social Security card per person (Income), Retirement expenses and out-of-pocket (Expenses), a Retirement card per
 * person (Goals), and on Savings one 401(k) card per working person who owns no account yet, which opens a new account
 * for them (no draft holds it until its Save: a card is a door, never a stored guess). Goals shows a card only where the
 * walk asked its step (the Medicare card where the walk asked the look-back income or the extras).
 *
 * NEXT NEVER STOPS HIM (Briggsy, 2026-12-19: setup forced a made-up answer). A blank waits on the last step's list
 * (`missingBlock`), and a wrong figure is refused in the drawer it is typed in. COMPLETE runs the walk's Continue (`continueCheck`, `src/intake/stepChecks.ts`) over the fields of the step's walk ids
 * (`walkStepFields`), on the store's current draft (insight 036), and names the first refusal's card and drawer, which the
 * stepper opens at it. Two disarms ride the touched set, each what the walk's own session held:
 *  - the spending period: answered this session (the Retirement expenses drawer's Save of a tapped unit) or by the stepper's
 *    provenance (a vault or a dev seed; `IntakeApp`'s), or moot where a budget governs (its lines are yearly figures and
 *    its face asks no unit);
 *  - W's period: always, because the face owns it (ruling 38). No W reaches the draft but through the W drawer's Save,
 *    which ran that gate with the face's own mark, or from a vault or a seed, which passed it before it was saved (the
 *    walk's face marked an entered W's unit answered at mount for the same reason).
 * It runs every step's check in order, so no wrong figure reaches the home (an edit on one step can make another's wrong).
 * A blank does: the plan's pages say what the answer waits for.
 */
import { budgetGoverns } from '@budget/budgetModel'
import { spendsFromFirstStop } from '@intake/laterStop'
import { kindLabel } from '@intake/accountKinds'
import { blockedLeadFor, missingFactLines } from '@intake/missingFacts'
import { isDateRoute, missingRequiredFacts, workingYearLeftOverShownState } from '@intake/intakeMap'
import { WORKING_COST_ANSWER_FIELD, WORKING_COST_FIELD, WORKING_COST_PERIOD_FIELD, type FieldPath } from '@intake/sanity'
import { continueCheck } from '@intake/stepChecks'
import { intakeStepIds, walkStepFields, type StepSectionId } from '@intake/steps'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { copy, slots, type CopyKey } from '../../copy'
import { everyMissingFact, type MissingItem } from '../../missingFactDoors'
import type { BalancesYear } from '../../resultSave'
import { tablePerson } from '../../workbench/tableRun'
import {
  cardIdOf,
  expensesView,
  familyView,
  goalsView,
  incomeView,
  netWorthView,
  savingsView,
  type CardView,
  type CardsPageView,
  type DrawerTarget,
  type NetWorthView,
} from '../profile/profileView'

export type SetupStepId = 'family' | 'income' | 'savings' | 'net-worth' | 'expenses' | 'goals'

export const SETUP_STEPS: readonly SetupStepId[] = ['family', 'income', 'savings', 'net-worth', 'expenses', 'goals']

/** Where each walk step id sits (plan RC14's table). The accounts are one record on two steps: Savings shows their
 *  deposits, Net Worth their balances, and both check the deposits' rules (an account added on Net Worth brings them). */
export const SETUP_STEPS_OF: Readonly<Record<StepSectionId, readonly SetupStepId[]>> = {
  names: ['family'],
  work: ['family'],
  'retirement-state': ['family'],
  income: ['income'],
  'social-security': ['income'],
  'other-income': ['income'],
  'working-income': ['income'],
  accounts: ['savings', 'net-worth'],
  spend: ['expenses'],
  'oop-medical': ['expenses'],
  'working-cost': ['expenses'],
  'health-quote': ['goals'],
  'employer-coverage': ['goals'],
  'irmaa-seed': ['goals'],
  'medicare-extras': ['goals'],
  'working-ledger': ['goals'],
}

/** The walk's step ids this draft has on `step`, in the walk's order. */
export function stepWalkIds(d: ScenarioDraft, step: SetupStepId): readonly StepSectionId[] {
  return intakeStepIds(d).filter((id) => SETUP_STEPS_OF[id].includes(step))
}

/** The fields `step`'s Next checks, in the walk's order. */
export function stepFields(d: ScenarioDraft, step: SetupStepId): readonly FieldPath[] {
  return stepWalkIds(d, step).flatMap((id) => walkStepFields(d, id))
}

/** The spending period's state in this session (`setupPeriod.ts`). */
export interface SetupPeriodRead {
  readonly periodConfirmed: boolean
  readonly spendPeriodAnswered: boolean
}

/** The disarms the walk's session held (the header). */
export function stepTouched(d: ScenarioDraft, period: SetupPeriodRead): ReadonlySet<FieldPath> {
  const touched = new Set<FieldPath>([WORKING_COST_PERIOD_FIELD])
  if (period.spendPeriodAnswered || budgetGoverns(d.budget)) touched.add('spendEntryPeriod')
  return touched
}

/** Where a refusal on `field` is answered: its drawer (and the card it belongs to), or null where no drawer holds it. */
export function targetForField(field: FieldPath): DrawerTarget | null {
  const [head, at, leaf] = field.split('.')
  const i = Number(at)
  if (head === 'people' && (i === 0 || i === 1)) {
    if (leaf === 'birthYear' || leaf === 'retirementAge') return { kind: 'person', index: i }
    if (leaf === 'pia' || leaf === 'socialSecurityClaimAge') return { kind: 'social-security', index: i }
    if (leaf === 'plannedStop') return { kind: 'later-stop' }
  }
  if (field === 'annualSpendingReal' || field === 'spendEntryPeriod') return { kind: 'living' }
  if (head === 'medicareExtrasByPerson') return { kind: 'medicare' }
  if (head === 'enteredAccounts' && Number.isInteger(i)) return { kind: 'account', index: i, facet: 'deposits' }
  if (field === WORKING_COST_FIELD || field === WORKING_COST_ANSWER_FIELD) return { kind: 'working-cost', costOnly: true }
  return null
}

/** A step's check that refused: the step, the first refusal's field, and the drawer (and card) that answers it. */
export interface StepBlock {
  readonly step: SetupStepId
  readonly field: FieldPath
  readonly target: DrawerTarget | null
  readonly card: string | null
}

/** A step's wrong figures, on the store's current draft. Next and the step list never ask (2026-12-19: they always move);
 *  Complete does, and a passed step's ✓ drops on one. */
export function checkStep(model: MemoryModel, step: SetupStepId, period: SetupPeriodRead): StepBlock | null {
  const d = model.getSnapshot().draft
  // A blank never stops him (Briggsy, 2026-12-19): the one rule here that fires on a blank, the working-year cost never
  // answered, is already on the missing list. One he gave that its quote has since moved past is still asked again.
  const fields = stepFields(d, step).filter((f) => f !== WORKING_COST_ANSWER_FIELD || d.workingYearCost !== undefined)
  const { first } = continueCheck(model, { id: step, fields }, stepTouched(d, period), period.periodConfirmed)
  if (first === null) return null
  const target = targetForField(first.field)
  return { step, field: first.field, target, card: target === null ? null : cardIdOf(target) }
}

/** Every step's check from `from` up to (not including) `to`, in order: the first block, or null. Complete passes the
 *  whole run. */
export function checkSteps(model: MemoryModel, from: number, to: number, period: SetupPeriodRead): StepBlock | null {
  for (let i = Math.max(0, from); i < Math.min(to, SETUP_STEPS.length); i += 1) {
    const block = checkStep(model, SETUP_STEPS[i]!, period)
    if (block !== null) return block
  }
  return null
}

// ── The pages ────────────────────────────────────────────────────────────────────────────────────────────────────────

const NAV_LABEL: Readonly<Record<SetupStepId, CopyKey>> = {
  family: 'shellPageFamily',
  income: 'shellPageIncome',
  savings: 'shellPageSavings',
  'net-worth': 'shellPageNetWorth',
  expenses: 'shellPageExpenses',
  goals: 'shellPageGoals',
}

/** The chevron's label ("Family"). */
export const setupNavLabel = (step: SetupStepId): string => copy[NAV_LABEL[step]]
/** The page title ("Step 2 – Income"): the chevron's own word, so a step has one name (his sit-down's note 38). */
export const setupTitle = (step: SetupStepId): string => slots.setupStepTitle(SETUP_STEPS.indexOf(step) + 1, setupNavLabel(step))

export type SetupPage = { readonly kind: 'cards'; readonly view: CardsPageView } | { readonly kind: 'net-worth'; readonly view: NetWorthView }

/** One 401(k) card per working person who owns no account yet: a door to a new account for them (the header). */
function premadeAccounts(d: ScenarioDraft): readonly CardView[] {
  return ([0, 1] as const)
    .filter((i) => d.people[i]?.workStatus === 'working' && i !== d.passed?.personIndex && !d.enteredAccounts.some((a) => a.ownerIndex === i))
    .map((i) => {
      const name = slots.workbenchAccountOf(tablePerson(d, i, 0, 0).possessive, kindLabel('401k'))
      return {
        id: `new-account-${i}`,
        kind: kindLabel('401k'),
        icon: 'savings',
        name: name === '' ? name : name[0]!.toUpperCase() + name.slice(1),
        // Never "Not answered yet": nobody has to use this card, and the step can be done with it left alone (note 35).
        rows: [{ label: copy.accountContributionLabel, value: copy.setupStarterBlank }],
        target: { kind: 'new-account', accountKind: '401k', ownerIndex: i, onSavings: true },
      }
    })
}

/** The cards on Goals the walk asked for (the header). Never the mix that shifts or life insurance (Profile's own, never a first-run question),
 *  and never the two retirement cards: each opens a question he answered on
 *  Income or Family (his sit-down's note 38). Profile keeps them. */
function goalsCards(d: ScenarioDraft, cards: readonly CardView[]): readonly CardView[] {
  const ids = stepWalkIds(d, 'goals')
  const asked = (card: string): boolean =>
    card === 'health'
      ? ids.includes('health-quote') || ids.includes('employer-coverage')
      : card === 'medicare'
        ? ids.includes('irmaa-seed') || ids.includes('medicare-extras')
        : card === 'money-picture'
          ? ids.includes('working-ledger')
          : (card !== 'mix-path' && card !== 'life-insurance' && !card.startsWith('retirement-')) || card === 'retirement-hold'
  return cards.filter((c) => asked(c.id))
}

/** `balances`: the balances' year frame on a re-walk of a saved plan (IntakeApp's `balancesYearFor`), so the Income
 *  step's inheritance or gift cards read R15 as the shell's do; absent before any save. `behind`: the calendar is past the
 *  plan's first year (`netWorthView`). */
export function setupPage(d: ScenarioDraft, step: SetupStepId, balances?: BalancesYear, behind = false): SetupPage {
  switch (step) {
    case 'family': {
      // The heirs are Profile's own card, never a first-run question: no run reads them.
      const base = familyView(d)
      return { kind: 'cards', view: { ...base, cards: base.cards.filter((c) => c.id !== 'heirs'), intro: d.passed === undefined ? copy.setupIntroFamily : base.intro } }
    }
    case 'income':
      return { kind: 'cards', view: { ...incomeView(d, false, balances), intro: copy.setupIntroIncome } }
    case 'savings': {
      const base = savingsView(d, false)
      const premade = premadeAccounts(d)
      const anyWorking = d.people.some((p) => p.workStatus === 'working')
      if (!anyWorking) return { kind: 'cards', view: base }
      return {
        kind: 'cards',
        view: {
          ...base,
          intro: copy.setupIntroSavings,
          cards: [...base.cards, ...premade],
          lines: base.cards.length === 0 && premade.length > 0 ? [copy.setupSavingsPremade] : base.lines,
        },
      }
    }
    case 'net-worth':
      return {
        kind: 'net-worth',
        // The balances drawer only on a saved plan's re-walk, where an account's own drawer can send him to it
        // (`buildAccountSave`). In a setup never saved, each account's own drawer asks its balance.
        view: { ...netWorthView(d, undefined, false, undefined, behind), ...(balances === undefined ? { balances: null } : {}), costsAsk: null, intro: d.people.some((p) => p.workStatus === 'working') ? copy.setupIntroNetWorthAfterSavings : copy.setupIntroNetWorth },
      }
    case 'expenses': {
      const base = expensesView(d)
      return {
        kind: 'cards',
        view: {
          ...base,
          // On a plan for the one left, Expenses' own intro already speaks to one.
          intro: d.passed !== undefined ? base.intro : !isDateRoute(d) ? copy.setupIntroExpenses : spendsFromFirstStop(d) ? copy.setupIntroExpensesFirst : copy.setupIntroExpensesWorking,
          // The W question alone here: the money picture comes last, on Goals (the header).
          cards: base.cards.map((c) => (c.target.kind === 'working-cost' ? { ...c, target: { kind: 'working-cost', costOnly: true } } : c)),
        },
      }
    }
    case 'goals': {
      const base = goalsView(d, false, undefined, true)
      const cards = goalsCards(d, base.cards)
      return { kind: 'cards', view: { ...base, intro: cards.some((c) => c.id === 'medicare') ? copy.setupIntroGoals : copy.setupIntroGoalsTypicalMedicare, cards } }
    }
  }
}

/** The names in the stepper's bar (the shell's own reading: trimmed, the blank left out). */
export const setupNames = (d: ScenarioDraft): readonly string[] => d.people.map((p) => (p.name ?? '').trim()).filter((n) => n !== '')

/** The facts one step still owes, each with the drawer that takes it. */
export interface MissingStep {
  readonly step: SetupStepId
  /** The words over its names; null where the page's own heading already says which step it is. */
  readonly title: string | null
  readonly items: readonly MissingItem[]
}

/** The box under a step's cards: its lead, the names that open a drawer, and the lines after them. */
export interface MissingBlock {
  readonly lead: string
  readonly steps: readonly MissingStep[]
  readonly lines: readonly string[]
}

/** The step each fact the answer can wait for is entered on (`missingRequiredFacts`'s keys, by the walk step that asked
 *  it and plan RC14's table): "Add an account" sits on both account steps, and an account's own facts on Net Worth. */
const FACT_STEPS: Readonly<Record<string, readonly SetupStepId[]>> = {
  workStatusLegend: ['family'],
  birthYearLabel: ['family'],
  sexLegend: ['family'],
  stopAgeLabel: ['family'],
  salaryLabel: ['income'],
  ssAmountLabel: ['income'],
  ssClaimLabel: ['income'],
  workInvestmentLabel: ['income'],
  addAccount: ['savings', 'net-worth'],
  // An account's balance, cost basis and mix are asked on Net Worth alone: the Savings drawer asks only what goes in
  // (his sit-down's note 27), so Savings never owes them.
  accountValueLabel: ['net-worth'],
  accountBasisLabel: ['net-worth'],
  classifierLegend: ['net-worth'],
  // An inherited IRA's facts (U13): it is added on Net Worth only (it takes no deposits), so its facts sit there.
  inheritedBirthdaysLabel: ['net-worth'],
  inheritedBirthHalfLabel: ['net-worth'],
  inheritedBeforeApril1Label: ['net-worth'],
  inheritedFigureLabel: ['net-worth'],
  inheritedDeathYearUntakenLabel: ['net-worth'],
  inheritedEarlierLabel: ['net-worth'],
  inheritedLeftToLabel: ['net-worth'],
  inheritedPaceYearLabel: ['net-worth'],
  // An inheritance or gift (gap 5's U3): it is added on Income (R1), so its year is re-asked there.
  oneTimeYearLabel: ['income'],
  // A home sale (gap 5's U10) lives on Income too (R1).
  oneTimeSaleYearLabel: ['income'],
  profileKindLiving: ['expenses'],
  // W on the date route (council wf_4e81f0de-84e): the Expenses step's working-years card asks it.
  profileWorkingCostName: ['expenses'],
  profileRetirementAgeName: ['income'],
  // The out-of-pocket figure, once there is spending: the Retirement expenses card asks it (a typed $0 is an answer).
  profileMedicalName: ['expenses'],
  enrolledPremiumLabel: ['goals'],
  slcspLabel: ['goals'],
  employerCoverageLegend: ['goals'],
  healthOtherPriceLabel: ['goals'],
  healthCouldJoinLegend: ['goals'],
  healthStoppedIncomeLabel: ['goals'],
  qIrmaaSeedHeading: ['goals'],
}

/** The table's keys: every fact the household can still enter (the test on this table proves it against the source).
 *  Read by the pages' doors, which must cover the same list (`src/ui/missingFactDoors.ts`). */
export const FACT_STEP_KEYS: readonly string[] = Object.keys(FACT_STEPS)

/** The steps a fact sits on; a key this table has not met counts on every step, so a new fact can only take a ✓ away. */
export const factSteps = (labelKey: string): readonly SetupStepId[] => FACT_STEPS[labelKey] ?? SETUP_STEPS

/** Whether `step` still owes a fact the household can enter (the "Still needed" kind; a fact no entry can fix is not the
 *  step's to finish). A step takes its ✓ only when this is false, so a ✓ never stands over "Still needed". */
export function stepOwesFacts(d: ScenarioDraft, step: SetupStepId): boolean {
  return missingRequiredFacts(d).some((m) => (m.kind ?? 'absent') === 'absent' && factSteps(m.labelKey).includes(step))
}

/** Whether B9 can still ask `step` for more once Family is filled in: every later step asks more of someone who works, and
 *  Goals asks by age. Such a step owes nothing yet and is not done either (note 35: with Family skipped, Savings and Net
 *  Worth showed a ✓ over no accounts at all). */
function stepWaitsOnFamily(d: ScenarioDraft, step: SetupStepId): boolean {
  if (step === 'family') return false
  return d.people.some((p) => p.workStatus === undefined) || (step === 'goals' && d.people.some((p) => p.currentAge === undefined))
}

/** How many steps have been worked on when setup opens at `index`: one picked up past the first step was, and Family was
 *  once anything else on it is in. The names alone never count ("Start a new plan" asks them before the first step). */
export function stepsBegun(d: ScenarioDraft, index: number): number {
  const family = d.retirementState !== undefined || d.people.some((p) => p.workStatus !== undefined || p.birthYear !== undefined || p.sex !== undefined)
  return index > 0 || family ? index + 1 : 0
}

/** What setup's drawers open: the working-year cost asks its figure alone here (`targetForField`). */
const setupDoor = (item: MissingItem): MissingItem => (item.door?.kind === 'working-cost' ? { ...item, door: { kind: 'working-cost', costOnly: true } } : item)

/** Every fact still missing, as setup lists it. With both health prices blank, the card's own name stands for the two: its
 *  drawer opens on the county, and shows neither price box until he chooses (note 38). */
function setupFacts(d: ScenarioDraft): readonly MissingItem[] {
  const items = everyMissingFact(missingRequiredFacts(d), d).map(setupDoor)
  if (!items.some((m) => m.key === 'enrolledPremiumLabel') || !items.some((m) => m.key === 'slcspLabel')) return items
  return items.filter((m) => m.key !== 'slcspLabel').map((m) => (m.key === 'enrolledPremiumLabel' ? { ...m, name: copy.profileHealthName } : m))
}

/** A question the answer runs without and reads wrong without. No page's still-needed line names one, because no fact is
 *  missing; so setup asks it, before it calls the step done or says B9 has what it needs. */
interface OpenQuestion {
  readonly step: SetupStepId
  readonly item: MissingItem
  /** What B9 does until it is answered. */
  readonly note: string
}

/** The open questions, in the steps' order: no home state (no state income tax is counted), and nobody working with no
 *  account (nothing saved is counted). */
function openQuestions(d: ScenarioDraft): readonly OpenQuestion[] {
  const open: OpenQuestion[] = []
  if (d.retirementState === undefined) {
    open.push({ step: 'family', item: { id: 'state', key: 'profileKindHomeState', name: copy.profileKindHomeState, door: { kind: 'state' } }, note: copy.setupStateOpenNote })
  }
  if (d.enteredAccounts.length === 0 && d.people.every((p) => p.workStatus === 'retired')) {
    open.push({ step: 'net-worth', item: { id: 'accounts', key: 'addAccount', name: copy.addAccount, door: { kind: 'new-account', accountKind: 'traditional-ira' } }, note: copy.setupAccountsOpenNote })
  }
  return open
}

/** Whether `step` is done: it owes nothing, no question on it is open, and B9 has nothing more to ask it. Its ✓ waits on
 *  this and on its own check (`Stepper.tsx`). */
export const stepFinished = (d: ScenarioDraft, step: SetupStepId): boolean =>
  !stepOwesFacts(d, step) && !stepWaitsOnFamily(d, step) && !openQuestions(d).some((q) => q.step === step)

/** What `step` still owes, in the list's order. */
export function stepMissing(d: ScenarioDraft, step: SetupStepId): readonly MissingItem[] {
  return [
    ...setupFacts(d).filter((m) => factSteps(m.key).includes(step)),
    ...openQuestions(d)
      .filter((q) => q.step === step)
      .map((q) => q.item),
  ]
}

/** The items the stepper opens its own way: the card a check refused (at its refusal), and the left-over question (at the
 *  question, which sits under the whole money picture). */
export const REFUSED_ITEM = 'refused'
export const LEFT_OVER_ITEM = 'left-over'

/** The card a step's check refused, by the name it wears on its page. */
function refusedItem(d: ScenarioDraft, block: StepBlock): MissingItem {
  const page = setupPage(d, block.step)
  const cards = page.kind === 'cards' ? page.view.cards : [...page.view.investment.rows, ...page.view.loans.rows]
  return { id: REFUSED_ITEM, key: 'answerNoSynthesis', name: cards.find((c) => c.id === block.card)?.name ?? setupNavLabel(block.step), door: block.target }
}

/** Items under their steps' titles, in the steps' order. */
const byStep = (items: readonly { readonly step: SetupStepId; readonly item: MissingItem }[]): readonly MissingStep[] =>
  SETUP_STEPS.map((step) => ({ step, title: setupTitle(step), items: items.filter((i) => i.step === step).map((i) => i.item) })).filter((g) => g.items.length > 0)

/** Under any step but the last, once a card on it was saved or he has been past it (note 35): what it still needs, the card
 *  its own check refuses included. With nothing to name but no ✓ either, the reason. Null where the step is done. */
export function stepBlock(d: ScenarioDraft, step: SetupStepId, refusal: StepBlock | null): MissingBlock | null {
  const items = [...stepMissing(d, step), ...(refusal !== null ? [refusedItem(d, refusal)] : [])]
  if (items.length > 0) return { lead: copy.setupStepMissing, steps: [{ step, title: null, items }], lines: [] }
  return stepWaitsOnFamily(d, step) ? { lead: copy.setupMissingMore, steps: [], lines: [] } : null
}

/** Nothing is missing (note 35: the box used to vanish, and nothing said he was done). It says so only while Complete
 *  opens the plan and no question is open; else it names the card or the questions. Money left over with its question
 *  unanswered is his choice, and B9 leans the careful way until he answers, so it is named under that. */
function readyBlock(d: ScenarioDraft, refusal: StepBlock | null): MissingBlock {
  const open = openQuestions(d)
  const notes = open.map((q) => q.note)
  if (refusal !== null) return { lead: copy.answerNoSynthesis, steps: byStep([...open, { step: refusal.step, item: refusedItem(d, refusal) }]), lines: notes }
  if (open.length > 0) return { lead: copy.setupStillOpen, steps: byStep(open), lines: [...notes, copy.setupMissingOpens] }
  if (workingYearLeftOverShownState(d) !== 'absent') return { lead: copy.setupNothingMissing, steps: [], lines: [] }
  const leftOver: MissingItem = {
    id: LEFT_OVER_ITEM,
    key: 'profileRowGoesToSavings',
    name: copy.profileRowGoesToSavings,
    door: { kind: 'working-cost', pictureOnly: true },
  }
  return { lead: copy.setupNothingMissing, steps: [{ step: 'goals', title: copy.setupLeftOverChoice, items: [leftOver] }], lines: [copy.setupLeftOverChoiceNote] }
}

/** What the answer still waits for, on the last step beside Complete (the provisional strip's lines, which left setup;
 *  plan RC14): the lead, then each block with its closing line, the household's still-needed facts first. Where nothing
 *  is missing it says that (`readyBlock`). Complete still opens the plan, whose pages name the same facts (never a wall),
 *  and the box says so only while it is true: `refusal` is the stepper's own first check that refuses, over the whole run (a
 *  step whose check refuses, W's owed after a switch to working, say, keeps Complete on that step). "Until these are in" goes with the
 *  still-needed facts alone, right after them: a fact no entry can fix is never "in", so a withheld-only box promises
 *  no until, and the line never sits after the tool's-limit tail (the review's D2). */
export function missingBlock(d: ScenarioDraft, refusal: StepBlock | null): MissingBlock {
  const missing = missingRequiredFacts(d)
  if (missing.length === 0) return readyBlock(d, refusal)
  const completeOpens = refusal === null
  const { cannotPrice } = missingFactLines(missing, { people: d.people })
  // Each fact once, under the first step that takes it ("Add an account" sits on both account steps).
  const facts = setupFacts(d)
  // The open questions and a refused card join the facts, never a box that holds only what B9 can't count ("You have
  // nothing to add here").
  const steps =
    facts.length === 0
      ? []
      : byStep([
          ...facts.map((item) => ({ step: factSteps(item.key)[0]!, item })),
          ...openQuestions(d),
          ...(refusal !== null ? [{ step: refusal.step, item: refusedItem(d, refusal) }] : []),
        ])
  const opens = completeOpens ? [copy.setupMissingOpens] : []
  const limit = cannotPrice !== null ? [cannotPrice, copy.answerCannotPriceTail] : []
  const unsaid = d.people.some((p) => p.workStatus === undefined)
  return {
    // The strip's keep-going lead ("needs more from you") reads wrong beside Complete; the withheld lead stands as it is.
    lead: blockedLeadFor(missing) === copy.answerWithheldLead ? copy.answerWithheldLead : copy.setupMissingLead,
    steps,
    // What pressing Complete does now sits with the facts he can enter, never after the tool's-limit tail (one line since
    // his sit-down's note 21: it was three loose ones).
    lines:
      steps.length > 0
        ? [...(unsaid ? [copy.setupMissingMore] : []), completeOpens ? copy.setupMissingUntil : copy.answerNoSynthesis, ...limit]
        : [...limit, ...opens],
  }
}
