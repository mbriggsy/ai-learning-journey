/**
 * src/ui/screens/estate/estateView.ts: Estate → Flowchart, composed (RightCapital's Estate → Flow; docs/plans/features/
 * estate-flowchart.md). PURE. What the one left has when the first of them passes, and what each heir gets when the second does.
 *
 * Every balance is the run's: savings, homes and loans are `netWorthYears`' (Cash Flows → Net worth's own figures), and the kinds
 * of account are the row's. This file picks the two years, sets each kind beside its total, and splits by share. One future's
 * parts add up, so the page shows the steady or the rough market and never a median.
 *
 * THE CALM-BUT-WRONG RISKS: a total read as money after tax (it is before the heirs' tax, and says so); a $0 where B9 does not
 * know (it says "Not known" and why); a loan taken off with no home to set against it; and one step's total read as becoming the
 * next one's (a line between them says what the years do).
 */
import { workingYearBottomLine } from '@engine/moneyGrain'
import { isInheritedAccount } from '@intake/inheritedIra'
import { holdsHomeFigure, loansUnpaidFrom, netWorthYears, planHomes, type PlanHome } from '@intake/netWorth'
import { heirWeights } from '@shared/heirs'
import type { EnteredAccount, Heir, LedgerYearRow } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { TWO_MARKET_ITEMS } from '../../workbench/marketWords'
import { answerOnEssentials, careSaleTOf, priceFrameOfMeta, type TableMeta, type TablePerson, type TableView } from '../../workbench/tableRun'
import { lifespansLine } from '../../workbench/yearTableChrome'
import { heirName, shareWords } from '../profile/drawers/heirsFields'
import type { DrawerTarget } from '../profile/profileView'
import { roughCaption, type RoughYears } from '../retirement/analysisRuns'
import { stateBody, stopLine, type CfBody, type RunRows } from '../retirement/cashFlowsView'

export interface EstateLine {
  readonly id: string
  readonly label: string
  readonly figure: string
  /** The dollars the figure prints, null where it is not known; a loan is below $0. */
  readonly value: number | null
}

/** One box: its lines add to its total. */
export interface EstateBox {
  readonly title: string
  readonly lines: readonly EstateLine[]
  readonly total: EstateLine
}

export interface EstateStep {
  readonly id: 'first' | 'second'
  /** Who passes, for the head over the box: one name, or both. */
  readonly who: readonly string[]
  readonly year: number
  readonly heading: string
  readonly box: EstateBox
  /** Inherited IRAs that go to someone else: in no total here. */
  readonly elsewhere: readonly EstateLine[]
}

export interface EstateHeir {
  readonly id: string
  readonly name: string
  readonly share: string
  readonly total: string
  readonly totalValue: number | null
  /** "~$249,000 of it is pre-tax or HSA money"; null where none is, or the total is not known. */
  readonly taxed: string | null
  readonly taxedValue: number
}

export interface EstateDoor {
  readonly label: string
  readonly target: DrawerTarget
}

export type EstateView =
  | { readonly kind: 'words'; readonly tone: 'status' | 'alert'; readonly words: string; readonly market: EstateMarket }
  | {
      readonly kind: 'flow'
      readonly market: EstateMarket
      readonly updating: string | null
      /** Over the chart: which future, then its lifespans. */
      readonly lines: readonly string[]
      /** The year the money ran out, said before any figure; null where it lasts. */
      readonly ranOut: string | null
      /** Null where both pass in one year. */
      readonly first: EstateStep | null
      readonly between: string | null
      readonly second: EstateStep
      readonly heirs: readonly EstateHeir[]
      /** With no heir entered: the words, and the door to the card. */
      readonly noHeirs: { readonly words: string; readonly door: EstateDoor | null } | null
      /** Where no home is entered. */
      readonly homeAsk: { readonly words: string; readonly door: EstateDoor | null } | null
      /** Why a figure above is not known, or leans one way. */
      readonly why: readonly string[]
      /** What an heir pays on each kind. */
      readonly kinds: readonly { readonly label: string; readonly words: string }[]
      readonly notes: readonly string[]
    }

export interface EstateMarket {
  readonly label: string
  readonly items: readonly { readonly value: TableView; readonly label: string }[]
  readonly value: TableView
}

export interface EstateInput {
  readonly rows: RunRows
  readonly market: TableView
  /** The committed answer's own draft: the homes, the loans and the accounts of the rows shown. */
  readonly draft: ScenarioDraft
  /** The live plan's heirs: a new share shows at once, with no run. */
  readonly heirs: readonly Heir[]
  readonly roughYears: RoughYears
  readonly wallCalendarYear: number
  readonly readOnly: boolean
  readonly cutLine: string | null
  /** The spending style's own line, where the plan has one: these rows are read without it. */
  readonly ruleClause: string | null
}

const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const about = (v: number): string => (v < 0 ? `(~$${grouped.format(-v)})` : `~$${grouped.format(v)}`)

/** `total` whole dollars by weight: each share rounded down, then the dollars left over one each in list order. */
export function splitDollars(total: number, weights: readonly number[]): number[] {
  const all = weights.reduce((s, w) => s + w, 0)
  const parts = weights.map((w) => Math.floor((total * w) / all))
  let left = total - parts.reduce((s, p) => s + p, 0)
  for (let i = 0; left > 0; i = (i + 1) % parts.length, left--) parts[i]! += 1
  return parts
}

/** A part of a split total by the same weights, never above an heir's own total: the dollars left over go, in list order, to an
 *  heir with room. */
export function splitWithin(part: number, weights: readonly number[], totals: readonly number[]): number[] {
  const all = weights.reduce((s, w) => s + w, 0)
  const parts = weights.map((w, i) => Math.min(totals[i]!, Math.floor((part * w) / all)))
  let left = part - parts.reduce((s, p) => s + p, 0)
  while (left > 0) {
    const before = left
    for (let i = 0; i < parts.length && left > 0; i++) {
      if (parts[i]! >= totals[i]!) continue
      parts[i]! += 1
      left -= 1
    }
    if (left === before) break
  }
  return parts
}

interface Kind {
  readonly id: string
  readonly label: string
  readonly dollars: number
  /** An heir pays income tax on it. */
  readonly taxed: boolean
  /** It goes to someone else at this step. */
  readonly away: boolean
}

/** The year's savings by kind, each a whole dollar, adding to `total`: rounded down, the dollars left over to the largest. */
function savingsKinds(row: LedgerYearRow, total: number, meta: TableMeta, split: { readonly gone: number; readonly left: number } | null, away: readonly boolean[]): Kind[] {
  const by = row.pretaxEndByPerson
  const pretax =
    split === null || by === undefined
      ? [{ id: 'pretax', label: copy.workbenchSourcePretax, raw: row.end.pretax }]
      : [
          { id: 'pretax-gone', label: slots.estatePretaxNow(meta.people[split.gone]!.pronoun, meta.people[split.left]!.pronoun), raw: by[split.gone]! },
          { id: 'pretax-left', label: slots.estatePretaxAlready(meta.people[split.left]!.pronoun), raw: by[split.left]! },
        ]
  const raw = [
    { id: 'taxable', label: copy.workbenchSourceTaxable, raw: row.end.taxable, taxed: false, away: false },
    ...pretax.map((p) => ({ ...p, taxed: true, away: false })),
    { id: 'roth', label: copy.workbenchSourceRoth, raw: row.end.roth, taxed: false, away: false },
    { id: 'hsa', label: copy.workbenchSourceHsa, raw: row.end.hsa, taxed: true, away: false },
    ...(row.inherited ?? []).map((e, k) => ({ id: `inherited-${k}`, label: meta.inherited[k]?.label ?? copy.workbenchSourcePretax, raw: e.end, taxed: true, away: away[k] === true })),
  ]
  const floors = raw.map((k) => workingYearBottomLine(k.raw))
  const left = total - floors.reduce((s, f) => s + f, 0)
  const largest = floors.indexOf(Math.max(...floors))
  return raw.map((k, i) => ({ id: k.id, label: k.label, dollars: floors[i]! + (i === largest ? left : 0), taxed: k.taxed, away: k.away })).filter((k) => k.dollars >= 1)
}

/** Each inherited IRA of the run beside its entered account, so its holder and where it goes are the household's own answer. */
function inheritedAccounts(draft: ScenarioDraft, meta: TableMeta): readonly (EnteredAccount | undefined)[] {
  const entered = draft.enteredAccounts.filter(isInheritedAccount)
  return meta.inherited.map((inh, k) => (inh.accountId === undefined ? entered[k] : entered.find((a) => a.id === inh.accountId)))
}

/** The last sim year each of them is alive: the engine's own lifespan rule, which every row's `alive` follows. */
const lastYear = (p: TablePerson): number => p.lastAge - p.currentAge

const passes = (p: TablePerson): string => slots.estatePasses(p.mid, p.you)

export function estateView(input: EstateInput): EstateView {
  const { draft, readOnly } = input
  const market: EstateMarket = { label: copy.workbenchViewLegend, items: TWO_MARKET_ITEMS, value: input.market }
  if (input.rows.kind !== 'ready') {
    const body = stateBody(input.rows) as Extract<CfBody, { kind: 'state' }>
    return { kind: 'words', tone: body.tone, words: body.words, market }
  }
  const { rows, after, meta, updating } = input.rows
  const start = meta.startCalendarYear
  // On a plan for the one left there is one step, theirs: the shape of a couple who pass together.
  const solo = meta.people.length === 1
  const [a, b] = [meta.people[0]!, meta.people[1] ?? meta.people[0]!]
  const ends = [lastYear(a), lastYear(b)]
  const together = ends[0] === ends[1]
  const gone = ends[0]! <= ends[1]! ? 0 : 1
  const left = solo ? 0 : gone === 0 ? 1 : 0
  const [t1, t2] = [ends[gone]!, ends[left]!]
  const survivor = meta.people[left]!

  // ── The years: the run's rows, then every year after its money ran out ──
  const ranOutRow = rows.find((r) => r.ranOut)
  const lastT = rows.at(-1)?.t ?? -1
  const homes = planHomes(draft, draft.oneTimeInflows ?? [], careSaleTOf(draft, meta), ranOutRow?.t ?? null)
  const loans = draft.loans ?? []
  const years = netWorthYears(rows, after, Array.from({ length: Math.max(0, t2 - lastT) }, (_, k) => lastT + 1 + k), homes, loans, start, priceFrameOfMeta(meta))
  const at = (t: number) => {
    const y = years.find((x) => x.t === t)
    if (y === undefined) throw new Error(`[estateView] no year at t=${t}`)
    return y
  }
  const rowAt = (t: number): LedgerYearRow | undefined => rows.find((r) => r.t === t)

  // Money shut until 59½ when the rest ran out is still theirs: the run closes it at $0, so nothing from that year on is known.
  const heldFrom = rows.find((r) => r.heldAtRunOut !== undefined)?.t ?? null
  const isHeld = (t: number): boolean => heldFrom !== null && t >= heldFrom
  const savingsAt = (t: number): number | null => (isHeld(t) ? null : at(t).savings)

  // ── Homes and loans: a loan comes off only where every home it could belong to is counted ──
  const homeKnown = holdsHomeFigure(draft)
  const unansweredNext = (t: number): readonly PlanHome[] => homes.filter((h) => h.next?.worthReal === null && h.soldT !== null && h.soldT <= t)
  const loansOff = (t: number): boolean => homeKnown && unansweredNext(t).length === 0

  const accounts = inheritedAccounts(draft, meta)
  const goesAway = accounts.map((x) => x?.inherited?.leftTo === 'someone-else')

  const step = (id: 'first' | 'second', t: number): { readonly step: EstateStep; readonly total: number | null; readonly taxed: number; readonly loansOwed: number | null } => {
    const y = at(t)
    const savings = savingsAt(t)
    const row = rowAt(t)
    const first = id === 'first'
    // At the first step only an account the first of them holds leaves; at the second, any still here.
    const away = goesAway.map((x, k) => x && (!first || accounts[k]!.ownerIndex === gone))
    const kinds = savings === null || savings === 0 || row === undefined ? [] : savingsKinds(row, savings, meta, first ? { gone, left } : null, away)
    const mine = kinds.filter((k) => !k.away)
    const lines: EstateLine[] = mine.map((k) => ({ id: k.id, label: k.label, figure: about(k.dollars), value: k.dollars }))
    if (savings === null) lines.push({ id: 'savings', label: copy.netWorthSavings, figure: copy.estateNotKnown, value: null })
    else if (kinds.length === 0) lines.push({ id: 'savings', label: copy.netWorthSavings, figure: about(savings), value: savings })
    if (y.homesTotal > 0) {
      const count = [...y.homes, ...y.nextHomes].filter((h) => h > 0).length
      lines.push({ id: 'homes', label: count > 1 ? copy.netWorthHomes : copy.netWorthColHome, figure: `$${grouped.format(y.homesTotal)}`, value: y.homesTotal })
    }
    const off = loansOff(t)
    if (off && (y.loansTotal === null || y.loansTotal > 0))
      lines.push({ id: 'loans', label: copy.estateLoans, figure: y.loansTotal === null ? copy.estateNotKnown : about(-y.loansTotal), value: y.loansTotal === null ? null : -y.loansTotal })
    if (first && payout !== null && payout.dollars > 0) lines.push({ id: 'payout', label: slots.estatePayout(payout.name, start + t + 1), figure: about(payout.dollars), value: payout.dollars })
    const total = lines.some((l) => l.value === null) ? null : lines.reduce((s, l) => s + l.value!, 0)
    return {
      total,
      taxed: mine.reduce((s, k) => s + (k.taxed ? k.dollars : 0), 0),
      loansOwed: y.loansTotal,
      step: {
        id,
        who: first ? [meta.people[gone]!.label] : together ? meta.people.map((p) => p.label) : [survivor.label],
        year: start + t,
        heading: first ? slots.estateHeading(passes(meta.people[gone]!), start + t) : solo ? slots.estateHeading(passes(survivor), start + t) : together ? slots.estateHeadingBoth(start + t) : slots.estateHeading(slots.estateThen(passes(survivor)), start + t),
        box: {
          // Below $0 the total is a debt, and no heir gets one.
          title: first ? slots.estateSurvivorHas(survivor.mid, survivor.you) : total !== null && total < 0 ? copy.estateWhatIsLeft : copy.estateHeirsGet,
          lines,
          total: { id: 'total', label: copy.estateTotal, figure: total === null ? copy.estateNotKnown : about(total), value: total },
        },
        elsewhere: kinds.filter((k) => k.away).map((k) => ({ id: k.id, label: k.label, figure: about(k.dollars), value: k.dollars })),
      },
    }
  }

  // ── Life insurance: the first death's, landing the year after it ──
  const lifeAt = (meta.oneTime ?? []).findIndex((i) => i.kind === 'lifeInsurance' && i.neverDue !== true)
  const payout = together || lifeAt === -1 ? null : { name: meta.oneTime![lifeAt]!.name, dollars: workingYearBottomLine(rowAt(t1 + 1)?.oneTimeInByItem?.[lifeAt] ?? 0) }

  const one = together ? null : step('first', t1)
  const two = step('second', t2)

  // ── The heirs ──
  const toHeirs = two.total === null ? null : Math.max(0, two.total)
  const weights = heirWeights(input.heirs)
  const totals = toHeirs === null || input.heirs.length === 0 ? null : splitDollars(toHeirs, weights)
  const taxed = totals === null ? null : splitWithin(Math.min(two.taxed, toHeirs!), weights, totals)
  const heirs = input.heirs.map((h, i): EstateHeir => ({
    id: h.id,
    name: heirName(h, i),
    share: shareWords(h, input.heirs.length),
    total: totals === null ? copy.estateNotKnown : about(totals[i]!),
    totalValue: totals?.[i] ?? null,
    taxed: taxed === null || taxed[i]! < 1 ? null : slots.estateHeirTaxed(about(taxed[i]!)),
    taxedValue: taxed?.[i] ?? 0,
  }))

  // An HSA's money the run stops counting when the rest runs out: still theirs, so no sentence says they have none.
  const hsaLeft = after !== null && 'years' in after && after.years[0] !== undefined && after.years[0].kind !== 'retired' ? (after.years[0].hsaLeft ?? 0) : 0

  // ── The years between ──
  const ranOutT = ranOutRow?.t ?? null
  const between =
    one === null
      ? null
      : ranOutT !== null && ranOutT <= t1
        ? heldFrom !== null || hsaLeft >= 1
          ? slots.estateBetweenYears(survivor.mid, survivor.you, t2 - t1)
          : slots.estateBetweenNone(survivor.mid, survivor.you, t2 - t1)
        : ranOutT !== null
          ? slots.estateBetweenRunsOut(survivor.mid, survivor.you, t2 - t1, start + ranOutT)
          : slots.estateBetween(survivor.mid, survivor.you, t2 - t1)

  // ── Why a figure is not known, or leans ──
  const shown = [...(one === null ? [] : [{ t: t1, s: one }]), { t: t2, s: two }]
  const unpaidT = loansUnpaidFrom(rows, after, undefined, { homes, loans, startCalendarYear: start })
  const blankLoans = shown.filter(({ s }) => s.loansOwed === null)
  const next = unansweredNext(t2)
  const saleName = (h: PlanHome): string => h.name ?? copy.careSaleName
  const why = [
    ...(shown.some(({ t }) => isHeld(t)) ? [slots.estateHeld(start + heldFrom!)] : []),
    ...(blankLoans.length > 0 ? [unpaidT !== null && blankLoans.some(({ t }) => t >= unpaidT) ? slots.estateLoansUnpaid(start + unpaidT) : copy.estateLoansUnread] : []),
    ...shown.flatMap(({ t, s }) => (!loansOff(t) && s.loansOwed !== null && s.loansOwed > 0 ? [slots.estateLoansNotOff(start + t, grouped.format(s.loansOwed))] : [])),
    ...(two.total !== null && two.total < 0 ? [copy.estateBelowZero] : []),
    ...next.map((h) => slots.estateNextMissing(start + h.soldT!)),
    // Each home, everything a reader would trip over (`netWorthTab.ts`' own cases).
    ...homes.flatMap((h) => [
      ...(h.boughtAfter !== undefined ? [slots.netWorthBoughtAfter(saleName(h), start + h.fromT, h.boughtAfter)] : []),
      ...(h.saleLeftOut ? [slots.netWorthSaleLeftOut(saleName(h), h.kind === 'care' ? start + careSaleTOf(draft, meta)! : draft.oneTimeInflows!.find((i) => i.id === h.id)!.year)] : []),
      ...(h.kind === 'care' && h.soldT === null && !h.saleLeftOut ? [h.noCare === true ? copy.netWorthNoCareOne : meta.people.length === 1 ? copy.netWorthCareNeverOne : copy.netWorthCareNever] : []),
      ...(h.unplaced !== undefined && h.soldT !== null && h.soldT <= t2
        ? [slots.estateUnplaced(start + h.soldT, saleName(h), grouped.format(h.unplaced), h.kind === 'care', shown.some(({ t }) => t < h.soldT!))]
        : []),
    ]),
    ...(homeKnown && draft.homeKept === undefined ? [copy.netWorthOtherHome] : []),
    ...(payout !== null && payout.dollars < 1 && ranOutT !== null && ranOutT <= t1 + 1 ? [slots.estatePayoutLeftOut(payout.name)] : []),
    ...(hsaLeft >= 1 && ranOutT !== null ? [slots.afterRunOutHsaNote(grouped.format(Math.round(hsaLeft)))] : []),
  ]

  const has = (ids: (id: string) => boolean): boolean => two.step.box.lines.some((l) => ids(l.id) && (l.value ?? 0) > 0)
  const kinds = [
    ...(has((id) => id.startsWith('pretax') || id.startsWith('inherited')) ? [{ label: copy.workbenchSourcePretax, words: copy.estateTaxPretax }] : []),
    ...(has((id) => id === 'hsa') ? [{ label: copy.workbenchSourceHsa, words: copy.estateTaxHsa }] : []),
    ...(has((id) => id === 'roth') ? [{ label: copy.workbenchSourceRoth, words: copy.estateTaxRoth }] : []),
    ...(has((id) => id === 'taxable') ? [{ label: copy.workbenchSourceTaxable, words: solo ? copy.estateTaxTaxableOne : copy.estateTaxTaxable }] : []),
  ]
  const ownsLoans = shown.some(({ s }) => s.step.box.lines.some((l) => l.id === 'loans' && l.value !== null))
  const policies = draft.forOne?.ownPolicy === true || (draft.lifeInsuranceByPerson ?? []).some((p) => p != null)
  // What a purchase or a new loan buys is in no total here, though the loan comes off.
  const buysLater = meta.buysThings === true || loans.some((l) => l.startsThen === true)
  const floor = meta.track === 'floor' ? slots.mapsFloorTrack(answerOnEssentials(meta)) : ''

  return {
    kind: 'flow',
    market,
    updating: updating ? copy.mapsUpdating : null,
    lines: [input.market === 'steady' ? copy.workbenchSteadyWhatFile : roughCaption([{ name: copy.workbenchRailPlanLabel, meta }], input.roughYears, 'page'), lifespansLine(meta.people)],
    ranOut: ranOutT === null ? null : slots.netWorthRanOut(start + ranOutT, shown.some(({ t }) => t >= ranOutT && at(t).homesTotal > 0)),
    first: one?.step ?? null,
    between,
    second: two.step,
    heirs,
    noHeirs: heirs.length > 0 ? null : { words: readOnly ? copy.estateNoHeirsReadOnly : copy.estateNoHeirs, door: readOnly ? null : { label: copy.estateNoHeirsDoor, target: { kind: 'heirs' } } },
    homeAsk: homeKnown ? null : { words: readOnly ? copy.estateHomeAskReadOnly : copy.estateHomeAsk, door: readOnly ? null : { label: copy.netWorthAskDoor, target: { kind: 'home-kept' } } },
    why,
    kinds,
    notes: [
      copy.estateLeavesOut,
      copy.estateOwnForms,
      ...(one === null ? [] : [slots.estateAllToOne(survivor.mid, goesAway.some(Boolean))]),
      copy.estateBeforeTax,
      ...(shown.every(({ t }) => loansOff(t)) ? [copy.estateLoansOnly] : []),
      copy.estateLeavesOutThings,
      ...(buysLater ? [copy.estateLeavesOutBought, ...(homes.some((h) => (h.next?.worthReal ?? 0) > 0) ? [copy.nextHomeCounted] : [])] : []),
      ...(two.taxed > 0 && ownsLoans ? [copy.estateLoansFirst] : []),
      ...(policies ? [solo ? copy.estateLifeOne : copy.estateLifeFirstOnly] : []),
      ...(one?.step.elsewhere.length || two.step.elsewhere.length ? [copy.estateElsewhereWhy] : []),
      ...(shown.some(({ s }) => s.step.box.lines.some((l) => l.id === 'taxable')) ? [copy.investBucketTaxableHolds] : []),
      copy.workbenchApproxNote,
      copy.estateYearEnd,
      ...[stopLine(meta, copy.workbenchRailPlanLabel, null, true), floor, input.wallCalendarYear > start ? slots.mapsAged(start) : '', input.cutLine ?? '', input.ruleClause ?? ''].filter((l) => l !== ''),
    ],
  }
}
