/**
 * src/ui/screens/retirement/agesView.ts: the Every age tab's words and figures (`agesSearch.ts`'s result). Pure. Every count
 * is of the plan's own futures at the full count, every lifetime total the steady market's, and nothing here is worked out
 * that the search did not give it.
 */
import type { ScenarioDraft } from '@store/memoryModel'
import { SS_CLAIM_MAX } from '@intake/sanity'
import { copy, slots } from '../../copy'
import { formatDeltaDollar } from '../../money'
import { lastingPer100 } from '../../runOutShare'
import type { TableMeta } from '../../workbench/tableRun'
import { agePairs, type AgePairs, type Ages, type AgesResult, type AgesShown } from './agesSearch'
import { claimPeople, runNotes, snapToGrain, stopLine } from './socialSecurityView'
import type { AgesSearchState } from './useAgesSearch'

export interface AgesTable {
  readonly heads: readonly { readonly name: string; readonly ages: string }[]
  readonly rows: readonly { readonly label: string; readonly cells: readonly string[] }[]
}

export type AgesView =
  /** No age left to choose between, so no tab and no button. */
  | { readonly kind: 'none' }
  /** B9 can't search this plan yet, and why. */
  | { readonly kind: 'words'; readonly lines: readonly string[] }
  | { readonly kind: 'offer'; readonly lines: readonly string[]; readonly failed: boolean }
  | { readonly kind: 'running'; readonly line: string; readonly short: string; readonly done: number; readonly of: number }
  | {
      readonly kind: 'result'
      readonly hero: string
      readonly lines: readonly string[]
      readonly table: AgesTable
      /** About the search. */
      readonly notes: readonly string[]
      /** About the plan's own run, as the page's other tabs say it. */
      readonly planNotes: readonly string[]
      /** The same notes for his window, where the answer is one frame: what B9 did not try, what the count leaves out and what
       *  a figure can't be read without stay in sight, and the rest is the closed row's paragraphs. Every note above is in one
       *  of the two, the spending style's split between them. */
      readonly wide: { readonly inSight: readonly string[]; readonly counted: readonly (readonly string[])[] }
      /** The pair to try, or null where the plan's own ages stand. */
      readonly found: Ages | null
    }

const upper = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

const bothChoose = (p: Pick<AgePairs, 'choices'>): boolean => p.choices.filter((c) => c.length > 1).length > 1

export interface AgesViewInput {
  readonly draft: ScenarioDraft
  readonly state: AgesSearchState
  /** The plan's own table run's facts: its stop year and spending track. */
  readonly meta: TableMeta
  readonly planClockYears: number
  readonly stateClause: string | null
  readonly ruleClause: string | null
  /** The style's line with its scope alone (`planRuleScopeAlone`), for the paragraph in sight. */
  readonly ruleAlone: string | null
  /** The rest of that line (why the search leaves the style out), for the closed row under it: the scope is said once. */
  readonly ruleReason: string | null
  /** That style's name where Summary's odds are read with it: this table's never are, and the lines that point there say so. */
  readonly summaryStyle?: string | null
  /** A finger is the main pointer (`coarsePointer`): the search has fewer workers there, and the offer says how long. */
  readonly touch: boolean
}

export function agesView({ draft, state, meta, planClockYears, stateClause, ruleClause, ruleAlone, ruleReason, summaryStyle = null, touch }: AgesViewInput): AgesView {
  const pairs = agePairs(draft, planClockYears)
  if (pairs.kind === 'none') return { kind: 'none' }
  const people = claimPeople(draft)
  if (pairs.kind === 'plan-left-out') {
    const [spouse, other] = [people[pairs.personIndex]!, people[1 - pairs.personIndex]!]
    const at = spouse.currentAge + (other.planAge - other.currentAge)
    return { kind: 'words', lines: [slots.claimsSearchBlocked(spouse.words, other.words.mid, other.words.you, at > SS_CLAIM_MAX ? null : at)] }
  }
  const inPairs = bothChoose(pairs)
  if (state.kind === 'unavailable') return { kind: 'words', lines: [copy.claimsSearchUnavailable] }
  if (state.kind === 'waiting') return { kind: 'words', lines: [copy.claimsSearchWaiting] }
  if (state.kind === 'idle' || state.kind === 'failed') {
    const failed = state.kind === 'failed'
    return { kind: 'offer', failed, lines: failed ? [copy.claimsSearchFailed] : [slots.claimsSearchOffer(pairs.pairs.length, inPairs), touch ? copy.claimsSearchTimeTouch : copy.claimsSearchTime] }
  }
  if (state.kind === 'running') {
    const { stage, done } = state.progress
    const of = state.progress.of === 0 ? pairs.pairs.length : state.progress.of
    const line = stage === 'first-look' ? slots.claimsSearchLooking(done, of, inPairs) : slots.claimsSearchCounting(done, of, inPairs)
    return { kind: 'running', line, short: slots.claimsSearchShort(done, of), done, of }
  }
  return resultView(state.result, { draft, state, meta, planClockYears, stateClause, ruleClause, ruleAlone, ruleReason, summaryStyle, touch })
}

function resultView(r: AgesResult, input: AgesViewInput): AgesView {
  const people = claimPeople(input.draft)
  const choosers = people.filter((p) => r.choices[p.index]!.length > 1)
  const inPairs = bothChoose(r)
  /** The ages of those with a choice, as a sentence says them. */
  const agesSaid = (ages: Ages): string => choosers.map((p) => slots.claimsPersonAt(p.words.mid, ages[p.index]!)).join(', ')
  const agesWords = (ages: Ages): string => upper(agesSaid(ages))
  const shown: { readonly name: string; readonly s: AgesShown }[] = [
    ...(r.found !== null ? [{ name: copy.claimsStrategySearched, s: r.found }] : []),
    { name: copy.claimsStrategyPlan, s: r.plan },
    ...(r.mostPaid !== null ? [{ name: copy.claimsSearchMostPaid, s: r.mostPaid }] : []),
  ]
  const money = (v: number): string => slots.claimsFigure(formatDeltaDollar(v))
  const table: AgesTable = {
    heads: shown.map(({ name, s }) => ({ name, ages: agesWords(s.ages) })),
    rows: [
      { label: copy.claimsSearchRowFutures, cells: shown.map(({ s }) => slots.claimsSearchOf100(lastingPer100(r.paths - s.lasting, r.paths))) },
      { label: slots.claimsInSteady(copy.claimsSearchRowLifetime), cells: shown.map(({ s }) => (s.lifetime === null ? copy.claimsNoTotal : money(s.lifetime))) },
      ...people.flatMap((p) => (r.plan.alone.length === 0 ? [] : [{ label: slots.claimsSearchRowAlone(p.words.mid, p.words.you), cells: shown.map(({ s }) => money(snapToGrain(s.alone[p.index]!))) }])),
    ],
  }
  const lines: string[] = []
  if (r.found === null) {
    lines.push(r.aheadOnce ? copy.claimsSearchAheadOnce : slots.claimsSearchStands(r.tried, inPairs))
    if (r.mostPaidIs === 'plan') lines.push(copy.claimsSearchPaysMost)
  } else {
    if (r.topAges !== null) lines.push(slots.claimsSearchFoundTraded(agesSaid(r.topAges)))
    else lines.push(slots.claimsSearchFound(r.tried, inPairs))
    lines.push(slots.claimsSearchGain(Math.round(((r.found.lasting - r.plan.lasting) / r.paths) * 1_000)))
    if (r.mostPaidIs === 'found') lines.push(copy.claimsSearchPaysMost)
  }
  const ranges = choosers.map((p) => slots.claimsSearchRange(p.words.mid, r.choices[p.index]![0]!))
  const leftOut = ((l): readonly string[] => {
    if (l === null) return []
    const [spouse, other] = [people[l.personIndex]!.words, people[1 - l.personIndex]!.words]
    return [slots.claimsSearchLeftOut(l.pairs, spouse.mid, spouse.you, other.mid, other.you)]
  })(r.leftOut)
  const tried = slots.claimsSearchTried(r.tried, ranges, inPairs)
  const twoSets = slots.claimsSearchTwoSets(r.paths.toLocaleString('en-US'))
  const summaryStyle = input.summaryStyle ?? null
  const counted = [twoSets, ...(summaryStyle !== null ? [slots.claimsSearchWithoutHere(summaryStyle)] : []), ...(r.working ? [] : [copy.claimsSearchFewerBars])]
  // The first column is the pair the words beside the table speak of: where another prints more futures, the note on the two counts says why.
  const per100 = shown.map(({ s }) => lastingPer100(r.paths - s.lasting, r.paths))
  const disagrees = per100.some((n) => n > per100[0]!)
  const reading = [
    ...(input.meta.track === 'floor' ? [summaryStyle !== null ? copy.claimsSearchFullSpendingToo : copy.claimsSearchFullSpending] : []),
    ...(shown.some(({ s }) => s.lifetime === null) ? [copy.claimsSearchNoTotalNote] : []),
    ...(r.plan.alone.length > 0 ? [copy.claimsSearchAloneNote] : []),
  ]
  const state = input.stateClause !== null ? [input.stateClause] : []
  const rule = input.ruleClause !== null ? [input.ruleClause] : []
  // The floor track's own note is about the year figures' essentials pass, which this table's counts don't use.
  const runs = runNotes({ ...input.meta, track: 'full' }, input.planClockYears, people)
  // Every count is for one stop year: in sight where that year is not the plan's own date.
  const stop = stopLine(input.meta)
  const stopShown = stop !== null && !stop.isDate ? [stop.line] : []
  const wide = {
    inSight: [...(disagrees ? [twoSets] : []), ...reading, ...leftOut, ...stopShown, ...state, ...(input.ruleAlone !== null ? [input.ruleAlone] : [])],
    counted: [[tried, ...counted.filter((l) => !(disagrees && l === twoSets)), copy.claimsSearchRestStays], [...runs.filter((l) => !stopShown.includes(l)), ...(input.ruleReason !== null ? [input.ruleReason] : [])]],
  }
  return { kind: 'result', hero: r.found === null ? copy.claimsSearchHeroStands : agesWords(r.found.ages), lines, table, notes: [tried, ...leftOut, ...counted, ...reading, copy.claimsSearchRestStays], planNotes: [...runs, ...state, ...rule], wide, found: r.found?.ages ?? null }
}
