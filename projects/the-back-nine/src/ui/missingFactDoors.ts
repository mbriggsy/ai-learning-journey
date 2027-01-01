/**
 * src/ui/missingFactDoors.ts: the "Still needed" line with a door on each name (the register's *The still-needed line
 * names a fact and opens no door to it…*, council `wf_4e81f0de-84e`'s filing). Where a plan owes a fact its pages print
 * "Still needed: Expenses while you work" and no answer; this gives each name the drawer that fact is typed in,
 * so the line says where as well as what. Every page that prints the line draws it (`screens/MissingFactLines.tsx`):
 * Snapshot's ring card, Probability, Cash Flows' answer box, and the waiting words of Health Care, Stress Test, Social
 * Security, Tax → Calibration and Tax Strategies' held Find (`PageWords`).
 *
 * A SECOND PRODUCER OVER THE SAME FACTS, never a change to the first. The words are `missingFactLines`' own (the unlock
 * gate, the first-run stepper and the shell's failure page print the line as plain text from that one), and the names here are
 * the same producer's (`missingFactNames`: deduped, three, then "N more"), so the doors can never list a name the plain
 * line does not, or in another order (insight 111). `stillNeededText` joins them back, and the test holds it equal to
 * the plain line.
 *
 * A NAME AND ITS DOOR ARE ONE ITEM (insight 100): a name is a button only where a drawer opens for it.
 * - A read-only tab opens no drawer, so its names stay plain (the register entry's NEGATIVE).
 * - A fact the tool cannot carry (`kind: 'unrepresentable'`) has no drawer that answers it. It is never in this line at
 *   all: it sits in the "B9 can’t count this yet" line, which stays plain.
 * - A fact this table has not met gets no door, so a new fact reads as plain text until it is given one (the census
 *   test names it).
 *
 * WHERE EACH DOOR LANDS (insight 206: a door is read by where it lands) is the drawer whose form holds that exact field.
 * Two people can owe one name ("Birth year"); the line prints it once, and its door opens the first of them. Answer
 * that, and the name stays for the second and opens theirs; so the button's spoken name says whose it is while more than
 * one record owes it ("Birth year (Alex)", `label`), and a listener hears the target change. A fact of an account or a
 * one-time item names its record by
 * its place in the live draft's own list, the list this line is drawn from on the same render (insight 201: an address
 * is good only in the list it was read from), and an account's door carries its stable id too, which wins when the
 * shell opens it (`liveDoor`).
 */
import type { MissingFact } from '@intake/intakeMap'
import { blockedLeadFor, factOwnerName, missingFactLines, missingFactName, missingFactNames } from '@intake/missingFacts'
import { storedPerson } from '@intake/planForOne'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots, type CopyKey } from './copy'
import { oneTimeTargetOf, type DrawerTarget } from './screens/profile/profileView'
import { enteredAccountName } from './workbench/tableRun'

type DoorOf = (fact: MissingFact, d: ScenarioDraft) => DrawerTarget | null

const accountAt = (index: number | undefined, d: ScenarioDraft): DrawerTarget | null => {
  const account = index === undefined ? undefined : d.enteredAccounts[index]
  if (index === undefined || account === undefined) return null
  return { kind: 'account', index: d.forOne?.accountFrom[index] ?? index, facet: 'holdings', ...(account.id !== undefined ? { accountId: account.id } : {}) }
}

const person: DoorOf = (f, d) => (f.personIndex === undefined ? null : { kind: 'person', index: storedPerson(d, f.personIndex) })
const socialSecurity: DoorOf = (f, d) => (f.personIndex === undefined ? null : { kind: 'social-security', index: storedPerson(d, f.personIndex) })
const account: DoorOf = (f, d) => accountAt(f.accountIndex, d)
const health: DoorOf = () => ({ kind: 'health' })
const oneTime: DoorOf = (f, d) => {
  const item = f.oneTimeIndex === undefined ? undefined : d.oneTimeInflows?.[f.oneTimeIndex]
  return f.oneTimeIndex === undefined || item === undefined ? null : oneTimeTargetOf(item, d.forOne?.oneTimeFrom[f.oneTimeIndex] ?? f.oneTimeIndex)
}

/** "Add an account" is owed when a working household's balances add to nothing: no account, or accounts that hold $0.
 *  The door does what its words say in both cases (insight 206): a NEW account for the first person still working (the
 *  first-run stepper's pre-made card: a 401(k), and the drawer's own "Kind of account" box changes it). It never opens
 *  an entered account, whose drawer carries Delete, under the word "add" (the review's finding 3). */
const newAccount: DoorOf = (_f, d) => {
  const at = d.people.findIndex((p, i) => p.workStatus === 'working' && i !== d.passed?.personIndex)
  const worker = at < 0 ? at : storedPerson(d, at)
  return { kind: 'new-account', accountKind: '401k', ...(worker === 0 || worker === 1 ? { ownerIndex: worker } : {}) }
}

/** No drawer answers this fact, so its name stays plain words (the review's finding 4). An inherited IRA's last year of
 *  withdrawals is set in the Action Items tray, never in the account's drawer, whose form holds no box for it. */
const noDrawer: DoorOf = () => null

/** The drawer each still-needed fact is typed in, by the fact's name key (`missingRequiredFacts`' keys of the kind the
 *  household can enter; `stepperView.ts`'s `FACT_STEPS` holds the same keys by step, and the test holds the two lists
 *  equal). */
const FACT_DOORS: Readonly<Partial<Record<CopyKey, DoorOf>>> = {
  workStatusLegend: person,
  birthYearLabel: person,
  sexLegend: person,
  stopAgeLabel: person,
  salaryLabel: (f, d) => (f.personIndex === undefined ? null : { kind: 'salary', index: storedPerson(d, f.personIndex) }),
  ssAmountLabel: socialSecurity,
  ssClaimLabel: socialSecurity,
  workInvestmentLabel: (f, d) => (f.personIndex === undefined ? null : { kind: 'work-invest', index: storedPerson(d, f.personIndex) }),
  addAccount: newAccount,
  accountValueLabel: account,
  accountBasisLabel: account,
  classifierLegend: account,
  inheritedBirthdaysLabel: account,
  inheritedBirthHalfLabel: account,
  inheritedBeforeApril1Label: account,
  inheritedFigureLabel: account,
  inheritedDeathYearUntakenLabel: account,
  inheritedEarlierLabel: account,
  inheritedLeftToLabel: account,
  inheritedPaceYearLabel: noDrawer,
  oneTimeYearLabel: oneTime,
  oneTimeSaleYearLabel: oneTime,
  profileKindLiving: () => ({ kind: 'living' }),
  // The card Profile → Expenses opens for it (the money picture rides inside; the stepper's cost-only form is setup's).
  profileWorkingCostName: () => ({ kind: 'working-cost' }),
  profileRetirementAgeName: () => ({ kind: 'later-stop' }),
  // A budget's out-of-pocket figure: Profile → Expenses' own card for it.
  profileMedicalName: () => ({ kind: 'living', section: 'medical' }),
  enrolledPremiumLabel: health,
  slcspLabel: health,
  employerCoverageLegend: health,
  healthOtherPriceLabel: health,
  healthCouldJoinLegend: health,
  healthStoppedIncomeLabel: health,
  qIrmaaSeedHeading: () => ({ kind: 'medicare', section: 'income' }),
}

/** The name keys this table has met (each with a door, or `noDrawer` on purpose). Exported for the census test. */
export const FACT_DOOR_KEYS: readonly string[] = Object.keys(FACT_DOORS)

/** One name in the still-needed line: its words, the fact's key, and the drawer it opens (null: plain text). */
export interface FactDoor {
  readonly key: CopyKey
  readonly name: string
  readonly door: DrawerTarget | null
  /** The button's spoken name where more than one record owes this name: the name and whose ("Birth year (Alex)",
   *  "Cost basis (Sam’s brokerage account)"). It starts with the printed words. Absent where one record owes it. */
  readonly label?: string
}

/** The still-needed line in parts: "Still needed:", each shown name, and "N more" where the line caps. */
export interface FactDoorLine {
  readonly lead: string
  readonly names: readonly FactDoor[]
  readonly more?: string
}

/** What a page prints where an answer would be while a fact is owed. */
export interface MissingFactsView {
  /** The lead over the lines (`blockedLeadFor`). */
  readonly lead: string
  /** "Still needed: …" as plain text (`missingFactLines`), null where nothing is the household's to enter. */
  readonly stillNeeded: string | null
  /** "B9 can’t count this yet: …", null where the tool can carry every answer. Never a door. */
  readonly cannotPrice: string | null
  /** The still-needed line again with its doors. Absent where no name opens a drawer: the page prints the plain line. */
  readonly doors?: FactDoorLine
}

/** A page's words where it has no answer to read (Health Care, Stress Test, Social Security, Tax → Calibration, Tax
 *  Strategies' held Find). `missing` rides only where those words are the pinned fallback's naming facts (still needed,
 *  outside what the tool can price, or both): the page then draws the missing-facts view in the words' place, with a
 *  door on each name a drawer answers (none on a read-only tab), and `words` stays the same sentence as one string
 *  (what a held Find speaks). */
export interface PageWords {
  readonly words: string
  readonly missing?: MissingFactsView
}

/** The separator between two names, the plain line's own. */
export const FACT_NAME_SEPARATOR = ' · '

/** A door line read back as one string: the plain line's words, by construction (the test holds them equal). */
export function stillNeededText(line: FactDoorLine): string {
  return `${line.lead} ${[...line.names.map((n) => n.name), ...(line.more !== undefined ? [line.more] : [])].join(FACT_NAME_SEPARATOR)}`
}

/**
 * The missing facts of `draft` as a page prints them. `facts` is `missingRequiredFacts(draft)`, passed in by the caller
 * that already read it (one read per page), and `draft` is the LIVE draft the doors open on.
 */
export function missingFactsView(facts: readonly MissingFact[], draft: ScenarioDraft, readOnly: boolean): MissingFactsView {
  const { stillNeeded, cannotPrice } = missingFactLines(facts)
  const base = { lead: blockedLeadFor(facts), stillNeeded, cannotPrice }
  if (readOnly || stillNeeded === null) return base
  const absent = facts.filter((m) => (m.kind ?? 'absent') === 'absent')
  const { shown, more } = missingFactNames(absent)
  const names = shown.map((name): FactDoor => {
    // The first fact of that name: the line prints a name once, however many people or accounts owe it.
    const owing = absent.filter((m) => missingFactName(m) === name)
    const fact = owing[0]!
    const door = FACT_DOORS[fact.labelKey]?.(fact, draft) ?? null
    const entered = fact.accountIndex === undefined ? undefined : draft.enteredAccounts[fact.accountIndex]
    const whose = entered !== undefined ? enteredAccountName(draft, entered) : fact.personIndex !== undefined ? factOwnerName(draft.people, fact.personIndex) : undefined
    return { key: fact.labelKey, name, door, ...(door !== null && owing.length > 1 && whose !== undefined ? { label: slots.missingFactOf(name, whose) } : {}) }
  })
  if (names.every((n) => n.door === null)) return base
  return { ...base, doors: { lead: copy.answerStillNeeded, names, ...(more > 0 ? { more: slots.factsMore(more) } : {}) } }
}

/** One missing fact in setup's full list: its name, with whose it is (a person's or an account's), and its drawer. */
export interface MissingItem {
  readonly id: string
  readonly key: CopyKey
  readonly name: string
  readonly door: DrawerTarget | null
}

/** EVERY fact still needed, one item each and no cap (setup's last step lists them all, 2026-12-19). Two people or two
 *  accounts that owe the same fact are two items, each opening its own drawer. */
export function everyMissingFact(facts: readonly MissingFact[], draft: ScenarioDraft): readonly MissingItem[] {
  const absent = facts.filter((m) => (m.kind ?? 'absent') === 'absent')
  const items = new Map<string, MissingItem>()
  for (const fact of absent) {
    const entered = fact.accountIndex === undefined ? undefined : draft.enteredAccounts[fact.accountIndex]
    const whose = entered !== undefined ? enteredAccountName(draft, entered) : fact.personIndex !== undefined ? factOwnerName(draft.people, fact.personIndex) : undefined
    const id = [fact.labelKey, fact.personIndex ?? '', fact.accountIndex ?? '', fact.oneTimeIndex ?? ''].join('.')
    items.set(id, {
      id,
      key: fact.labelKey,
      name: whose !== undefined ? slots.missingFactOf(missingFactName(fact), whose) : missingFactName(fact),
      door: FACT_DOORS[fact.labelKey]?.(fact, draft) ?? null,
    })
  }
  return [...items.values()]
}
