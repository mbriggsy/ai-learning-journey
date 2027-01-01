/**
 * src/ui/screens/retirement/ActionItemsTray.tsx: Probability's Action Items tray (plan docs/plans/6-rightcapital-ui-
 * plan.md, RC4, "The Action Items tray"; ref 2.8; `rc-analysis/action-items__cleanshot-2024-10-28-at-15-44-44-copy.png`,
 * `FRAME_action-items-drawer-add-new-items-goals-menu.png`, `FRAME_new-action-item-green-dot-row.png`). Draws
 * `trayView.ts`'s view in the kit's `Tray` and decides nothing: every row, mark and commit rule is the composer's.
 *
 * EXPLICIT REFRESH: a control writes the PENDING bundle only (`useWhatIf`'s `setLever`), so no figure anywhere moves
 * while the tray is edited; Refresh commits the whole bundle once and starts one run. A typed box commits on blur or
 * Enter, so a press of Refresh or Apply that blurs a box reads the figure the blur committed (the presses read the
 * hook's refs, insights 036 and 149). Neither button is ever `disabled`: a disabled button takes no focus, so the box
 * would never blur and the typed figure would be lost; Apply is `aria-disabled` and its handler re-checks at the press.
 * A box holding text it could not read (the kit marks it `data-typed-refused` and says why beneath it) stops both
 * presses, as it stops a drawer's Save (Act 6 · RC14): its last good figure is not what it shows, so no what-if runs on
 * it and Apply writes none of it.
 *
 * NOTHING MOVES UNDER A FINGER (insights 035, 149): each row's "Back to the plan" keeps its room when the row is not
 * pulled (invisible and inert), so a commit that pulls a row moves nothing below it.
 *
 * The Edit drawer ("Add or hide rows") chooses the rows that show, and its "Add a row" opens the drawer of
 * a purchase, a new income, a new account (only where someone works: it takes deposits alone) or a spending line (a budget household
 * only: a line needs a budget to sit in). A record added only in this what-if wears the green "+" dot with words, and its
 * name is a link back to its drawer.
 */
import { createContext, Fragment, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Plus, Undo2 } from 'lucide-react'
import type { ScenarioDraft } from '@store/memoryModel'
import { canonicalIdentityToken, type BudgetTier, type ConversionLine, type DrawdownPolicy, type InheritedPace, type LoanRecord, type PurchaseRecord, type WhatIfAccountV24, type WhatIfBudgetLineV6, type WhatIfIncomeStreamV24, type WhatIfLeverKind, type WhatIfLeverV6 } from '@shared/model'
import { freshStableId, idsInUse } from '@shared/stableIds'
import { WINDOW_YEARS_MAX } from '@budget/budgetModel'
import { bothWork, firstStopSpendingWords, laterStopSaved } from '@intake/laterStop'
import { lineErrorWords } from '@intake/budgetForm'
import { hasOtherCover } from '@intake/intakeMap'
import type { LoanChange } from '@intake/loanSchedule'
import { formatMoney, formatMoneyCents } from '@intake/moneyFormat'
import { AddMenu, type AddMenuEntry, Button, Checkbox, Drawer, DrawerFields, MoneyInput, Select, Slider, Tray, TrayColumn, TrayRefresh, TrayRow, TraySection, WholeInput, cn } from '../../kit'
import { copy, slots } from '../../copy'
import type { BandPlanClockAnchor } from '../../bandAnnotations'
import { leverTarget, type RailOffers } from '../../workbench/railChrome'
import type { WhatIf } from '../../workbench/useWhatIf'
import { tablePerson } from '../../workbench/tableRun'
import { firstToStop } from '../profile/profileView'
import { TrayAccountDrawer, TrayIncomeDrawer, TrayLoanDrawer, TrayPurchaseDrawer } from './TrayRecordDrawers'
import {
  acaCommit,
  addedAccountWords,
  addedIncomeWords,
  addedLoanWords,
  addedPurchaseWords,
  loanChangeWords,
  loanCommit,
  bucketWords,
  claimCommit,
  depositCommit,
  employerCommit,
  lineAmountLine,
  lineCommit,
  addedLineWords,
  drawerLine,
  mixCommit,
  moveBucket,
  oneTimeCommit,
  stockFallCommit,
  orderCommit,
  paceCommit,
  policyHelp,
  policyLabel,
  nextSetForm,
  nextStretchForm,
  setFormNotes,
  setFormOf,
  setsCommit,
  rothFieldsFor,
  rothFormsFor,
  rothStretchesCommit,
  stopCommit,
  stopsCommit,
  stopsFormFrom,
  stopsLater,
  stopsMove,
  styleCommit,
  totalCommit,
  trayApply,
  trayView,
  withoutHidden,
  awaitingWithoutHidden,
  type OneTimeChoice,
  type StockFallChoice,
  type RothFields,
  type RothMode,
  type RothStretchForm,
  type SetForm,
  type StopsForm,
  type StyleChoice,
  type TrayRowView,
} from './trayView'
import type { CopayHelp } from '../../stateTaxDisclosure'
import type { DiscountEnds, TrayInput } from './trayView'
import type { CommittedPlanRows } from '../../rothLinePlan'

export interface TrayFocus {
  readonly lever: WhatIfLeverKind
  /** Changes per ask, so the same row can be asked for twice. */
  readonly n: number
}

export interface ActionItemsTrayProps {
  /** It stands over a page in future dollars, and its boxes take today's: said at its top. */
  readonly overFutureDollars?: boolean
  readonly id: string
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly whatIf: WhatIf
  /** The committed answer's draft (the draft every what-if is applied to). */
  readonly draft: ScenarioDraft
  /** The year the balances on screen are as of (the Shell's one `oneTimeSaveYear`): the pending bundle's and Apply's
   *  `applyBundle` clock. */
  readonly balancesYear: number
  readonly offers: RailOffers
  /** The left side's name ("New what-if", "Recommended"): the edited column's head. */
  readonly editedLabel: string
  readonly anchor: BandPlanClockAnchor
  /** The date route's crowned lifestyle offset (the Roth row's notes describe that run). */
  readonly crownedOffset?: number
  /** The committed answer's rows (gap 6's KTD11): the Roth row names the years a line plan fills to its line. */
  readonly committedRows?: CommittedPlanRows | null
  /** Where those rows stop work apart from the stop row's year (`TrayInput.committedStop`). */
  readonly committedStop?: TrayInput['committedStop']
  /** The date route's offset the what-if's own run is built at (`whatIfRun.planRunOffset`, gap 6's U7). */
  readonly runOffset?: number
  /** Whether a conversion could cost help with copays and deductibles (`copayHelpReach` over the runs without one). */
  readonly copayHelp?: CopayHelp
  /** The years the plan's own conversions end the marketplace discount (`discountEndsReach` over the same runs). */
  readonly discountEnds?: DiscountEnds | null
  readonly wallCalendarYear: number
  readonly readOnly: boolean
  /** The left half's reading is worked out on the committed answer (Apply's gate). */
  readonly current: boolean
  /** The saved recommendation's action in words, while the left picker shows it (the tray then edits nothing). */
  readonly recommendation?: string
  /** That the recommendation reads lower than your plan with the household's spending style (`pickReadsLower`), where it
   *  does: said beside Apply. */
  readonly readsLower?: string
  /** What Recommended does to the year work stops (`pickDateWords`), with someone still working. */
  readonly dateNote?: string
  /** The rows the Edit drawer hid, and its write. */
  readonly hidden: ReadonlySet<string>
  readonly onHidden: (hidden: ReadonlySet<string>) => void
  /** Lowered deposits waiting for the employer's figure (D7), and their write. */
  readonly awaiting: ReadonlyMap<string, number>
  readonly onAwaiting: (awaiting: ReadonlyMap<string, number>) => void
  /** A facts-page link or an assumption row asked for this lever's row: focus it. */
  readonly focus?: TrayFocus
  /** The shell's one live region. */
  readonly announce: (text: string) => void
}

const WIDE_BOX = 'w-32'
const NARROW_BOX = 'w-24'
/** The pace picker's width (U17): its cell's room up to 13rem, never under the picker's own floor; its choices wrap
 *  inside it. */
const PACE_BOX = 'w-full max-w-52'
/** The Roth row's line picker (gap 6's U7): its cell's room up to 18rem, never under the picker's own floor; a Medicare
 *  line's choice is the longest ("The fourth Medicare surcharge line (above it, …)") and wraps inside it. */
const LINE_BOX = 'w-full max-w-72'
/** The spending style picker (gap 9's U6): its cell's room up to 15rem, never under the picker's own floor, so its
 *  longest choice ("Keeps pace with inflation") sits on one line at his window and wraps inside the box at the 1088 seam
 *  instead of widening the shared control column for every row (insight 180's 2026-11-27 extension). */
const STYLE_BOX = 'w-full max-w-60'

/** A single stock's choices in words (U21). */
const STOCK_FALL_LABEL: Readonly<Record<StockFallChoice, string>> = { none: copy.trayStockNone, half: copy.trayStockHalf, zero: copy.trayStockZero }
/** The tray's short slider (ref 2.8's is about 140 px at RightCapital's wider tray; the row's name needs the room). */
const SLIDER = 'w-24'

/** A row's own way back, drawn whether or not the row is pulled so a pull moves nothing (unpulled: unseen, inert). */
function Back({ label, pulled, onBack }: { readonly label: string; readonly pulled: boolean; readonly onBack: () => void }) {
  return (
    <Button
      variant="quiet"
      size="sm"
      icon={<Undo2 size={16} strokeWidth={1.5} aria-hidden="true" />}
      aria-label={slots.workbenchRailBackName(label)}
      inert={!pulled}
      className={pulled ? undefined : 'invisible'}
      onClick={onBack}
    >
      {copy.trayBack}
    </Button>
  )
}

/** Every row's words for a choice it holds and has not made a lever (a blank or refused year, a mix off 100), by row id.
 *  Written in the same call as the row's own state, so a press whose blur makes a row wait finds it in the same task:
 *  WebKit's click never focuses the button, so the blur and the press share one task and no render lands between them
 *  (insight 149). A stamp drawn by React would be missing there, and Refresh or Apply would run or write the row's
 *  earlier lever under it (gap 3's review, round 2). */
const HeldWords = createContext<Map<string, string> | null>(null)

/** A row's held words: its state for the drawing, and the tray's map for the press, written together; a row that
 *  unmounts (an epoch remount, a Reset, an Edit hiding it) takes its entry with it. */
function useHeldWords(key: string): readonly [string | undefined, (words: string | undefined) => void] {
  const held = useContext(HeldWords)
  const [words, setWords] = useState<string | undefined>(undefined)
  useEffect(() => () => void held?.delete(key), [held, key])
  const set = useCallback(
    (w: string | undefined) => {
      if (w === undefined) held?.delete(key)
      else held?.set(key, w)
      setWords(w)
    },
    [held, key],
  )
  return [words, set] as const
}

export function ActionItemsTray(props: ActionItemsTrayProps) {
  const { id, open, onOpenChange, whatIf, draft, balancesYear, offers, editedLabel, anchor, crownedOffset, runOffset, committedRows, wallCalendarYear, readOnly, current, recommendation, readsLower, dateNote, hidden, onHidden, awaiting, focus, announce } = props
  const held = useRef(new Map<string, string>()).current
  // A lowered deposit waiting for the employer's figure is held too (it is no lever until that figure is given). Its map
  // is the Shell's, so the press reads this mirror, written in the same call as the hand-off.
  const awaitingNow = useRef(awaiting)
  awaitingNow.current = awaiting
  const onAwaiting = (next: ReadonlyMap<string, number>) => {
    awaitingNow.current = next
    props.onAwaiting(next)
  }
  const view = trayView({
    draft,
    balancesYear,
    offers,
    pending: whatIf.pending,
    committed: whatIf.own,
    hidden,
    awaitingEmployer: awaiting,
    anchor,
    ...(crownedOffset !== undefined ? { crownedOffset } : {}),
    committedRows: committedRows ?? null,
    ...(props.committedStop !== undefined ? { committedStop: props.committedStop } : {}),
    ...(runOffset !== undefined ? { runOffset } : {}),
    ...(props.copayHelp !== undefined ? { copayHelp: props.copayHelp } : {}),
    ...(props.discountEnds !== undefined ? { discountEnds: props.discountEnds } : {}),
  })
  const apply = trayApply({ draft, balancesYear, committed: recommendation !== undefined ? whatIf.shown : whatIf.own, pendingDiffers: recommendation === undefined && view.pendingDiffers, current, readOnly, ...(readsLower !== undefined ? { readsLower } : {}), ...(dateNote !== undefined ? { dateNote } : {}) })
  // What Apply last said, held for the state it was said in: a write's words for the bundle shown after it and the edits
  // typed since (none), so the first edit typed after an Apply takes "Applied" away and the line says it waits for
  // Refresh (round 3 of the milestone-1 review: "Your plan now holds these changes" stood beside an edit the plan did
  // not hold); a refusal's for the bundle shown, the edits typed and Apply's own state together, so "waits until this
  // what-if is worked out" goes when the run lands and "waits for Refresh" when Back undoes the edit (an aria-disabled
  // Apply still takes a press). A writer's refusal over an open Apply stays until one of them moves. The state is read on
  // the render after the press (`key: null` until then): a write's reset of the bundles, and a figure the press's own
  // blur committed, have both landed by then, and the press's render saw neither (insight 036).
  const [said, setSaid] = useState<{ readonly words: string; readonly applied: boolean; readonly key: string | null } | null>(null)
  const editsKey = `${whatIf.shownKey}|${canonicalIdentityToken(whatIf.pending)}`
  const stateKey = (applied: boolean) => (applied ? editsKey : `${editsKey}|${apply.kind}`)
  if (said !== null && said.key === null) setSaid({ ...said, key: stateKey(said.applied) })
  // Said once: the words go when their state moves on, so a later return to the same bundle (a Reset back to the empty
  // one after a write) never brings back "Applied" for a write that press did not make.
  const saidStands = said !== null && (said.key === null || said.key === stateKey(said.applied))
  if (said !== null && !saidStands) setSaid(null)
  const saidNow = saidStands ? said.words : null
  const [editOpen, setEditOpen] = useState(false)
  const [line, setLine] = useState<{ readonly open: boolean; readonly editing?: WhatIfBudgetLineV6 }>({ open: false })
  const [income, setIncome] = useState<{ readonly open: boolean; readonly editing?: WhatIfIncomeStreamV24 }>({ open: false })
  const [account, setAccount] = useState<{ readonly open: boolean; readonly editing?: WhatIfAccountV24 }>({ open: false })
  const [loan, setLoan] = useState<{ readonly open: boolean; readonly editing?: LoanRecord }>({ open: false })
  const [purchase, setPurchase] = useState<{ readonly open: boolean; readonly editing?: PurchaseRecord }>({ open: false })
  const applyId = useId()

  // A focus ask: open at the lever's first row and bring focus to its first control (the panel mounts on open, so the
  // row is looked for over a few frames).
  useEffect(() => {
    if (focus === undefined) return
    let frames = 0
    let raf = 0
    // (Until RC18 a door inside the closing assumption panel waited here for its sheet to hand focus back first; the
    // doors that come here now are Settings' rows and Health Care's tray, page buttons with no sheet to close.)
    const look = () => {
      // The lever's first row that holds a control: a group's own row (Social Security's, the pace's) holds none.
      const rows = document.querySelectorAll<HTMLElement>(`#${CSS.escape(id)} [data-tray-group="${focus.lever}"]`)
      for (const row of rows) {
        const target = row.querySelector<HTMLElement>('input, [role="combobox"], [role="slider"], button:not([inert])')
        if (target === null) continue
        target.focus()
        if (typeof row.scrollIntoView === 'function') row.scrollIntoView({ block: 'center' })
        return
      }
      if (++frames < 240) raf = requestAnimationFrame(look)
    }
    raf = requestAnimationFrame(look)
    return () => cancelAnimationFrame(raf)
  }, [focus, id])

  /** Blur the box under focus (its commit, or its refusal, lands first), then whether any tray box holds text it could
   *  not read (the kit's `data-typed-refused`, written in the blur's own task), any row holds a choice it has not made a
   *  lever (`HeldWords`), or a lowered deposit waits for the employer's figure: Refresh and Apply stop while one does,
   *  and focus goes to it once its words are drawn, so the press is never a dead button (the kit Drawer's rule). */
  const refusedBoxHeld = (): boolean => {
    const tray = document.getElementById(id)
    const active = document.activeElement
    if (active instanceof HTMLElement && tray?.contains(active) === true) active.blur()
    const blocked = tray?.querySelector('[data-typed-refused]') != null || held.size > 0 || awaitingNow.current.size > 0
    if (blocked) {
      requestAnimationFrame(() => {
        const box = document.querySelector<HTMLElement>(`#${CSS.escape(id)} [data-typed-refused]`)
        const row = box === null ? document.querySelector<HTMLElement>(`#${CSS.escape(id)} [data-tray-waiting]`)?.closest<HTMLElement>('[data-tray-row]') : null
        const target = box ?? row?.querySelector<HTMLElement>('input, [role="combobox"], [role="slider"], button:not([inert])') ?? null
        if (target === null) return
        target.focus()
        if (typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'center' })
      })
    }
    return blocked
  }

  const set = whatIf.setLever
  const rows = (list: readonly TrayRowView[]) => list.map((row) => <Row key={`${row.id}|${whatIf.epoch}`} row={row} {...{ set, draft, anchor, wallCalendarYear, awaiting, onAwaiting, pending: whatIf.pending, onOpenLine: (l: WhatIfBudgetLineV6) => setLine({ open: true, editing: l }), onOpenIncome: (s: WhatIfIncomeStreamV24) => setIncome({ open: true, editing: s }), onOpenAccount: (a: WhatIfAccountV24) => setAccount({ open: true, editing: a }), onOpenLoan: (l: LoanRecord) => setLoan({ open: true, editing: l }), onOpenPurchase: (p: PurchaseRecord) => setPurchase({ open: true, editing: p }) }} />)

  // One line of words beside the footer's buttons: what Apply last said, else that the tray's edits wait for Refresh,
  // else why Apply is shut (or the note an open Apply carries).
  const words = saidNow ?? (recommendation === undefined && view.pendingDiffers ? copy.trayPending : (apply.words ?? null))
  const footer = (
    <div className="flex flex-col gap-4">
      {view.refusal !== undefined ? (
        <p role="alert" className="text-body text-stone-900" data-tray-refusal="">
          {view.refusal}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <p id={applyId} className="min-w-0 flex-1 basis-64 text-label text-stone-600" data-tray-words="">
          {words ?? ''}
        </p>
        {recommendation === undefined ? (
          <>
            <Button variant="quiet" icon={<Undo2 size={18} strokeWidth={1.5} aria-hidden="true" />} onClick={whatIf.reset}>
              {copy.trayReset}
            </Button>
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              {copy.trayEdit}
            </Button>
            {/* Refresh leads only while an edit waits for it (the rules line group's (d)): once the run has landed, a filled
                Refresh beside an outlined Apply named the wrong next step. A press that ran lands on the page's answer
                (the kit's `TrayRefresh`); one stopped at a box stays here, where the reason is said. A bundle the
                writers refuse lands too: the page's what-if half prints the refusal's own words in the reading's place
                (`probabilityView.ts`' `sideState`), and this render's alert is no gate (a figure the press's own blur
                committed can make or clear a refusal a frame later, insight 036). */}
            <TrayRefresh
              variant={view.pendingDiffers ? 'primary' : 'secondary'}
              onRefresh={() => {
                if (refusedBoxHeld()) return false
                whatIf.refresh()
                return true
              }}
            >
              {copy.trayRefresh}
            </TrayRefresh>
          </>
        ) : null}
        {apply.kind !== 'hidden' ? (
          <Button
            variant="secondary"
            aria-disabled={apply.kind !== 'open'}
            aria-describedby={words !== null ? applyId : undefined}
            className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
            onClick={() => {
              if (refusedBoxHeld()) return
              const { words: w, applied } = whatIf.apply()
              setSaid({ words: w, applied, key: null })
              announce(w)
            }}
          >
            {copy.workbenchRailApply}
          </Button>
        ) : null}
      </div>
    </div>
  )

  return (
    <HeldWords.Provider value={held}>
      <Tray id={id} open={open} onOpenChange={onOpenChange} title={copy.trayHandle} closeLabel={copy.trayClose} footer={footer}>
        {props.overFutureDollars === true ? (
          <p className="col-span-full text-label text-stone-600" data-tray-dollars="">
            {copy.displayTrayToday}
          </p>
        ) : null}
        {recommendation !== undefined ? (
          <div className="col-span-full flex flex-col items-start gap-3 laptop:col-span-2" data-tray-recommendation="">
            <p className="text-body text-stone-900">{recommendation}</p>
            <p className="text-label text-stone-600">{copy.workbenchRailRecShowing}</p>
            <Button variant="quiet" onClick={() => whatIf.setMode('own')}>
              {copy.workbenchRailRecLeave}
            </Button>
          </div>
        ) : (
          <>
            <TrayColumn editedLabel={editedLabel} comparedLabel={copy.probabilityPlanTitle}>
              {view.left.map((s) => (
                <TraySection key={s.id} title={s.title}>
                  {rows(s.rows)}
                  {s.notes.map((note) => (
                    <p key={note} className="col-span-full pt-2 text-label text-stone-600 wide:pl-4">
                      {note}
                    </p>
                  ))}
                </TraySection>
              ))}
            </TrayColumn>
            <TrayColumn editedLabel={editedLabel} comparedLabel={copy.probabilityPlanTitle}>
              {view.right.map((s) => (
                <TraySection key={s.id} title={s.title}>
                  {rows(s.rows)}
                  {s.notes.map((note) => (
                    <p key={note} className="col-span-full pt-2 text-label text-stone-600 wide:pl-4">
                      {note}
                    </p>
                  ))}
                </TraySection>
              ))}
            </TrayColumn>
          </>
        )}
      </Tray>
      <EditDrawer
        open={editOpen}
        onOpenChange={setEditOpen}
        sections={view.editSections}
        hidden={hidden}
        // The new record's drawer replaces the Edit drawer (one modal at a time, RightCapital's "opens its data-entry
        // drawer at once"): the checklist's unsaved ticks go with it.
        adds={[
          { id: 'goals', label: copy.traySectionGoals, items: [{ id: 'new-purchase', label: copy.trayAddPurchase, onSelect: () => (setEditOpen(false), setPurchase({ open: true })) }] },
          { id: 'income', label: copy.traySectionIncome, items: [{ id: 'new-income', label: copy.trayAddIncome, onSelect: () => (setEditOpen(false), setIncome({ open: true })) }] },
          ...(view.canAddAccount ? [{ id: 'savings', label: copy.traySectionSavings, items: [{ id: 'new-account', label: copy.trayAddAccount, onSelect: () => (setEditOpen(false), setAccount({ open: true })) }] }] : []),
          ...(view.canAddLine ? [{ id: 'expenses', label: copy.traySectionExpenses, items: [{ id: 'line', label: copy.trayEditAddLine, onSelect: () => (setEditOpen(false), setLine({ open: true })) }] }] : []),
          { id: 'loans', label: copy.profileNetWorthLoans, items: [{ id: 'new-loan', label: copy.trayAddLoan, onSelect: () => (setEditOpen(false), setLoan({ open: true })) }] },
        ]}
        onSave={(next) => {
          onHidden(next)
          whatIf.setPending(withoutHidden(whatIf.pending, next))
          const stillAwaiting = awaitingWithoutHidden(awaiting, next)
          if (stillAwaiting !== awaiting) onAwaiting(stillAwaiting)
        }}
      />
      <LineDrawer
        key={`${line.editing?.id ?? 'new'}|${String(line.open)}`}
        open={line.open}
        editing={line.editing}
        draft={draft}
        pending={whatIf.pending}
        onClose={() => setLine({ open: false })}
        onSave={(l) => set(`spending:line:${l.id}`, { kind: 'spending', op: 'add', line: l })}
        onDelete={(l) => set(`spending:line:${l.id}`, null)}
      />
      <TrayIncomeDrawer
        key={`income|${income.editing?.id ?? 'new'}|${String(income.open)}`}
        open={income.open}
        editing={income.editing}
        draft={draft}
        pending={whatIf.pending}
        onClose={() => setIncome({ open: false })}
        onSave={(stream) => set(`new-income:${stream.id}`, { kind: 'new-income', stream })}
        onDelete={(s) => set(`new-income:${s.id}`, null)}
      />
      <TrayAccountDrawer
        key={`account|${account.editing?.id ?? 'new'}|${String(account.open)}`}
        open={account.open}
        editing={account.editing}
        draft={draft}
        balancesYear={balancesYear}
        pending={whatIf.pending}
        onClose={() => setAccount({ open: false })}
        onSave={(a) => set(`new-account:${a.id}`, { kind: 'new-account', account: a })}
        onDelete={(a) => set(`new-account:${a.id}`, null)}
      />
      <TrayLoanDrawer
        key={`loan|${loan.editing?.id ?? 'new'}|${String(loan.open)}`}
        open={loan.open}
        editing={loan.editing}
        draft={draft}
        pending={whatIf.pending}
        balancesYear={balancesYear}
        onClose={() => setLoan({ open: false })}
        onSave={(l) => set(`new-loan:${l.id}`, { kind: 'new-loan', loan: l })}
        onDelete={(l) => set(`new-loan:${l.id}`, null)}
      />
      <TrayPurchaseDrawer
        key={`purchase|${purchase.editing?.id ?? 'new'}|${String(purchase.open)}`}
        open={purchase.open}
        editing={purchase.editing}
        draft={draft}
        pending={whatIf.pending}
        onClose={() => setPurchase({ open: false })}
        onSave={(p) => set(`new-purchase:${p.id}`, { kind: 'new-purchase', purchase: p })}
        onDelete={(p) => set(`new-purchase:${p.id}`, null)}
      />
    </HeldWords.Provider>
  )
}

// ── One row ──────────────────────────────────────────────────────────────────────────────────────────────────────────

interface RowProps {
  readonly row: TrayRowView
  readonly set: WhatIf['setLever']
  readonly draft: ScenarioDraft
  readonly anchor: BandPlanClockAnchor
  readonly wallCalendarYear: number
  readonly pending: readonly WhatIfLeverV6[]
  readonly awaiting: ReadonlyMap<string, number>
  readonly onAwaiting: (awaiting: ReadonlyMap<string, number>) => void
  readonly onOpenLine: (line: WhatIfBudgetLineV6) => void
  readonly onOpenIncome: (stream: WhatIfIncomeStreamV24) => void
  readonly onOpenAccount: (account: WhatIfAccountV24) => void
  readonly onOpenLoan: (loan: LoanRecord) => void
  readonly onOpenPurchase: (purchase: PurchaseRecord) => void
}

const TIERS: readonly { readonly value: BudgetTier; readonly label: string }[] = [
  { value: 'essentials', label: copy.budgetTierEssentials },
  { value: 'discretionary', label: copy.budgetTierDiscretionary },
]
const LINE_CHOICES: readonly { readonly value: BudgetTier | 'out'; readonly label: string }[] = [...TIERS, { value: 'out', label: copy.trayLineOut }]

function Notes({ notes, error, refusal }: { readonly notes: readonly string[]; readonly error?: string | undefined; readonly refusal?: string | undefined }) {
  if (notes.length === 0 && error === undefined && refusal === undefined) return undefined
  return (
    <>
      {refusal !== undefined ? (
        // The pending bundle's own refusal said on its row (gap 6's KTD12: a line plan with no year of its line): announced
        // like the footer's refusal, but never a held choice (Refresh still runs and shows the refusal; Apply refuses).
        <p role="alert" className="text-stone-900" data-tray-row-refusal="">
          {refusal}
        </p>
      ) : null}
      {notes.map((n) => (
        <p key={n}>{n}</p>
      ))}
      {error !== undefined ? (
        // A row's words for what it holds and has not made a lever (a blank or refused year, a mix off 100): Refresh
        // and Apply stop on it (`refusedBoxHeld`), else they would run or write the row's earlier lever under it.
        <p role="alert" className="text-stone-900" data-tray-waiting="">
          {error}
        </p>
      ) : null}
    </>
  )
}

function Row({ row, set, draft, anchor, wallCalendarYear, pending, awaiting, onAwaiting, onOpenLine, onOpenIncome, onOpenAccount, onOpenLoan, onOpenPurchase }: RowProps) {
  const [error, setError] = useHeldWords(row.id)
  const c = row.control
  const back = (onBack: () => void) => <Back label={row.label} pulled={row.changed} onBack={onBack} />
  const lever = pending.find((l) => leverTarget(l) === row.id)
  const common = { rowId: row.id, group: row.lever, label: row.label, compared: row.compared, ...(row.indent === true ? { indent: true } : {}) }
  const notes = (extra?: string) => <Notes notes={row.notes} error={extra ?? error} />
  const withNotes = (n: ReactNode) => (n === undefined ? {} : { notes: n })

  switch (c.kind) {
    case 'stop': {
      // A cleared box or Back takes the refusal with the lever, as the claim row's do: a refusal left standing under the
      // plan's year would hold Refresh and Apply for the whole tray (gap 3's review, round 2).
      const commit = (y: number | undefined) => {
        if (y === undefined) {
          setError(undefined)
          return set('stop-year', null)
        }
        if (y < c.min || y > c.max) return setError(slots.workbenchRailRefusedStopWindow(c.min, c.max))
        setError(undefined)
        set('stop-year', stopCommit(Number(row.compared), y))
      }
      return (
        <TrayRow
          back={back(() => {
            setError(undefined)
            set('stop-year', null)
          })}
          {...common}
          {...withNotes(notes())}
          control={
            <>
              <Slider label={row.label} value={c.value} min={c.min} max={c.max} onValueChange={(y) => commit(y)} className={SLIDER} />
              <WholeInput label={row.label} hideLabel value={c.value} changed={row.changed} invalidMessage={copy.trayInvalidWhole} onCommit={commit} className={NARROW_BOX} />
            </>
          }
        />
      )
    }
    case 'stops':
      return <StopRows row={row} control={c} set={set} draft={draft} />
    case 'loan':
      return <LoanRows row={row} control={c} set={set} wallCalendarYear={wallCalendarYear} firstYear={draft.startCalendarYear} />
    case 'loan-gone':
      return <TrayRow back={back(() => set(row.id, null))} {...common} control={<span className="text-body text-stone-900 tabular-nums">{loanChangeWords(c.change)}</span>} />
    case 'added-income':
    case 'added-account':
    case 'added-loan':
    case 'added-purchase':
      return (
        <TrayRow
          back={back(() => set(row.id, null))}
          {...common}
          label={
            <button
              type="button"
              className="cursor-pointer text-left text-body text-blue-ink underline underline-offset-2"
              onClick={() => (c.kind === 'added-income' ? onOpenIncome(c.stream) : c.kind === 'added-account' ? onOpenAccount(c.account) : c.kind === 'added-loan' ? onOpenLoan(c.loan) : onOpenPurchase(c.purchase))}
              data-tray-line-link=""
            >
              {row.label}
            </button>
          }
          {...(row.added !== undefined ? { added: row.added } : {})}
          {...withNotes(notes())}
          // Held to a measure: the control column is as wide as its widest control, and this sentence on one line left every
          // label in the column 90 px.
          control={<span className="text-body text-stone-900 tabular-nums wide:max-w-52">{c.kind === 'added-income' ? addedIncomeWords(draft, c.stream) : c.kind === 'added-account' ? addedAccountWords(c.account) : c.kind === 'added-loan' ? addedLoanWords(c.loan) : addedPurchaseWords(draft, c.purchase)}</span>}
        />
      )
    case 'deposit': {
      const id = row.id
      const label = slots.workbenchRailDepositLabel(c.offer.name)
      const without = () => {
        const next = new Map(awaiting)
        next.delete(c.offer.accountId)
        return next
      }
      return (
        <TrayRow
          back={back(() => {
                onAwaiting(without())
                set(id, null)
              })}
          {...common}
          {...withNotes(notes())}
          control={
            <>
              <MoneyInput
                label={label}
                hideLabel
                value={c.value}
                changed={row.changed}
                invalidMessage={copy.errBudgetAmountNonFinite}
                className={WIDE_BOX}
                onCommit={(v) => {
                  const out = depositCommit(c.offer, lever, v)
                  const next = without()
                  if (out.awaiting !== undefined) next.set(c.offer.accountId, out.awaiting)
                  onAwaiting(next)
                  set(id, out.lever)
                }}
              />
            </>
          }
        />
      )
    }
    case 'employer': {
      const id = `deposits:${c.offer.accountId}`
      return (
        <TrayRow
          {...common}
          // Waiting for the employer's figure, the lowered deposit is no lever: its words are the row's held words, so
          // Refresh and Apply stop on it (the tray reads the awaiting map) instead of running or writing the rest
          // without it (gap 3's review, round 2).
          {...withNotes(notes(c.value === undefined ? copy.workbenchRailEmployerWaiting : undefined))}
          control={
            <MoneyInput
              label={row.label}
              hideLabel
              value={c.value}
              changed={row.changed}
              invalidMessage={copy.errBudgetAmountNonFinite}
              className={WIDE_BOX}
              onCommit={(v) => {
                const next = employerCommit(c.offer, c.deposit, v)
                if (next === null) return
                const m = new Map(awaiting)
                m.delete(c.offer.accountId)
                onAwaiting(m)
                set(id, next)
              }}
            />
          }
        />
      )
    }
    case 'total':
      return (
        <TrayRow
          back={back(() => set('spending:total', null))}
          {...common}
          {...withNotes(notes())}
          control={
            <>
              <MoneyInput
                label={copy.workbenchRailSpendTotalLabel}
                hideLabel
                value={c.value}
                changed={row.changed}
                invalidMessage={copy.errBudgetAmountNonFinite}
                className={WIDE_BOX}
                onCommit={(v) => set('spending:total', totalCommit(c.plan, v))}
              />
            </>
          }
        />
      )
    case 'line': {
      const name = row.label
      const write = (next: WhatIfBudgetLineV6) => set(row.id, lineCommit(c.line, next))
      return (
        <TrayRow
          back={back(() => set(row.id, null))}
          {...common}
          {...withNotes(notes())}
          control={
            <>
              {/* Left out, the box stays (locked) so nothing in the row moves under the press. */}
              <MoneyInput
                label={c.line.everyYears !== undefined ? slots.workbenchRailLineAmountEvery(name, c.line.everyYears) : slots.workbenchRailLineAmount(name)}
                hideLabel
                value={c.shown.annualAmountReal}
                readOnly={c.removed}
                changed={lever?.kind === 'spending' && lever.op === 'replace' && lever.line.annualAmountReal !== c.line.annualAmountReal}
                invalidMessage={copy.errBudgetAmountNonFinite}
                className={WIDE_BOX}
                onCommit={(v) => write(lineAmountLine(c.line, c.shown, v ?? c.line.annualAmountReal))}
              />
              {/* The line's kind, or taken out of this what-if: one picker, so the row holds two controls at the tray's width. */}
              <Select<BudgetTier | 'out'>
                label={slots.workbenchRailLineTier(name)}
                hideLabel
                items={LINE_CHOICES}
                value={c.removed ? 'out' : c.shown.tier}
                changed={c.removed || c.shown.tier !== c.line.tier}
                onValueChange={(choice) =>
                  choice === 'out' ? set(row.id, { kind: 'spending', op: 'remove', lineId: c.line.id }) : write({ ...(c.removed ? c.line : c.shown), tier: choice })
                }
                className="min-w-0"
              />
            </>
          }
        />
      )
    }
    case 'added':
      return (
        <TrayRow
          back={back(() => set(row.id, null))}
          {...common}
          label={
            <button type="button" className="cursor-pointer text-left text-body text-blue-ink underline underline-offset-2" onClick={() => onOpenLine(c.line)} data-tray-line-link="">
              {row.label}
            </button>
          }
          {...(row.added !== undefined ? { added: row.added } : {})}
          {...withNotes(notes())}
          control={
            <>
              <span className="text-body text-stone-900 tabular-nums">{addedLineWords(c.line)}</span>
            </>
          }
        />
      )
    case 'claim': {
      const commit = (age: number | undefined) => {
        if (age === undefined) {
          setError(undefined)
          return set(row.id, null)
        }
        const out = claimCommit(c.offer, age)
        if ('error' in out) return setError(out.error)
        setError(undefined)
        set(row.id, out.lever)
      }
      return (
        <TrayRow
          back={back(() => {
                setError(undefined)
                set(row.id, null)
              })}
          {...common}
          {...withNotes(notes())}
          control={
            <>
              <Slider label={slots.workbenchRailClaimLabel(c.offer.possessive)} value={c.value} min={c.min} max={c.max} onValueChange={(a) => commit(a)} className={SLIDER} />
              <WholeInput label={slots.workbenchRailClaimLabel(c.offer.possessive)} hideLabel value={c.value} changed={row.changed} invalidMessage={copy.trayInvalidWhole} onCommit={commit} className={NARROW_BOX} />
            </>
          }
        />
      )
    }
    case 'order': {
      const planOrder = { policy: draft.drawdownPolicy, order: draft.drawdownOrder }
      const send = (p: DrawdownPolicy, o: typeof c.order) => set('withdrawal-order', orderCommit(planOrder, p, o))
      return (
        <>
          <TrayRow
          back={back(() => set('withdrawal-order', null))}
            {...common}
            {...withNotes(notes())}
            control={
              <>
                <Select<DrawdownPolicy>
                  label={row.label}
                  hideLabel
                  items={c.offered.map((p) => ({ value: p, label: policyLabel(p), detail: policyHelp(p) }))}
                  value={c.policy}
                  changed={row.changed}
                  onValueChange={(p) => send(p, c.order)}
                  className="min-w-0"
                />
              </>
            }
          />
          {c.policy === 'custom'
            ? c.order.map((key, i) => (
                <TrayRow
                  key={key}
                  rowId={`withdrawal-order:${key}`}
                  group="withdrawal-order"
                  indent
                  label={`${i + 1}. ${bucketWords(key)}`}
                  compared=""
                  control={
                    <>
                      <Button variant="neutral" size="sm" aria-label={`${copy.leverOrderMoveUp}: ${bucketWords(key)}`} aria-disabled={i === 0} onClick={() => send('custom', moveBucket(c.order, key, -1))}>
                        <span aria-hidden="true">{copy.leverOrderUpGlyph}</span>
                      </Button>
                      <Button
                        variant="neutral"
                        size="sm"
                        aria-label={`${copy.leverOrderMoveDown}: ${bucketWords(key)}`}
                        aria-disabled={i === c.order.length - 1}
                        onClick={() => send('custom', moveBucket(c.order, key, 1))}
                      >
                        <span aria-hidden="true">{copy.leverOrderDownGlyph}</span>
                      </Button>
                    </>
                  }
                />
              ))
            : null}
        </>
      )
    }
    case 'roth':
      return <RothRows row={row} plan={c.plan} held={c.held} choices={c.choices} set={set} draft={draft} anchor={anchor} wallCalendarYear={wallCalendarYear} common={common} back={back} />
    case 'sets':
      return <SetRows row={row} control={c} set={set} draft={draft} wallCalendarYear={wallCalendarYear} common={common} back={back} />
    case 'mix':
      return <MixRows row={row} held={c.held} set={set} common={common} back={back} />
    case 'group':
      return <TrayRow {...common} {...(row.notes.length > 0 ? { notes: <Notes notes={row.notes} /> } : {})} control={null} />
    case 'pace':
      return <PaceRows row={row} offer={c.offer} value={c.value} set={set} common={common} back={back} start={draft.startCalendarYear} anchor={anchor} wallCalendarYear={wallCalendarYear} />
    case 'one-time':
      return <OneTimeRows row={row} control={c} set={set} common={common} back={back} />
    case 'style':
      // The spending style (gap 9's U6, R18): a rule the plan can't build yet is left out of the list (KTD14; the kit has
      // no disabled option) and the row's notes line says where its figure is asked. Its shown choice wraps, never cut.
      return (
        <TrayRow
          back={back(() => set('spending-style', null))}
          {...common}
          {...withNotes(notes())}
          control={
            <>
              <Select<StyleChoice>
                label={row.label}
                hideLabel
                items={c.choices}
                value={c.value}
                changed={row.changed}
                onValueChange={(v) => set('spending-style', styleCommit(c.plan, v))}
                className={STYLE_BOX}
              />
            </>
          }
        />
      )
    case 'stock-fall':
      return (
        <TrayRow
          {...(c.choices.length > 1 ? { back: back(() => set(row.id, null)) } : {})}
          {...common}
          {...withNotes(notes())}
          control={
            // Nothing to pick (its cost basis is still owed): the plan's own value as text, and the note says what is missing.
            c.choices.length === 1 ? (
              <span className="text-body text-stone-900">{STOCK_FALL_LABEL[c.value]}</span>
            ) : (
              <Select<StockFallChoice>
                label={row.label}
                hideLabel
                items={c.choices.map((to) => ({ value: to, label: STOCK_FALL_LABEL[to] }))}
                value={c.value}
                changed={row.changed}
                onValueChange={(to) => set(row.id, stockFallCommit(c.offer.ticker, to))}
                className={PACE_BOX}
              />
            )
          }
        />
      )
    case 'aca':
      return (
        <TrayRow
          back={back(() => set('aca-subsidy', null))}
          {...common}
          {...withNotes(notes())}
          control={
            <>
              <Select<'enhanced' | 'reverted'>
                label={row.label}
                hideLabel
                items={[
                  { value: 'reverted', label: copy.leverHealthRegimeReverted },
                  { value: 'enhanced', label: copy.leverHealthRegimeEnhanced },
                ]}
                value={c.value ? 'enhanced' : 'reverted'}
                changed={row.changed}
                onValueChange={(v) => set('aca-subsidy', acaCommit(c.plan, v === 'enhanced'))}
                className="min-w-0"
              />
            </>
          }
        />
      )
  }
}

type Common = { readonly rowId: string; readonly group: string; readonly label: string; readonly compared: string; readonly indent?: boolean }

function RothRows({
  row,
  plan,
  held,
  choices,
  set,
  draft,
  anchor,
  wallCalendarYear,
  common,
  back,
}: {
  readonly row: TrayRowView
  readonly plan: Extract<TrayRowView['control'], { kind: 'roth' }>['plan']
  readonly held: Extract<TrayRowView['control'], { kind: 'roth' }>['held']
  readonly choices: Extract<TrayRowView['control'], { kind: 'roth' }>['choices']
  readonly set: WhatIf['setLever']
  readonly draft: ScenarioDraft
  readonly anchor: BandPlanClockAnchor
  readonly wallCalendarYear: number
  readonly common: Common
  readonly back: (onBack: () => void) => ReactNode
}) {
  // Each stretch keeps its own key, so deleting one never moves another's typed text into its boxes.
  const nextKey = useRef(0)
  const keyed = (forms: readonly RothStretchForm[]): readonly KeyedStretch[] => forms.map((f) => ({ ...f, key: nextKey.current++ }))
  const seed = (h: typeof held, p: typeof plan) => rothFormsFor(h, p, draft.startCalendarYear, wallCalendarYear)
  const [stretches, setDrawn] = useState<readonly KeyedStretch[]>(() => keyed(seed(held, plan)))
  // The newest list, read by each press: a box's blur and the press that caused it can share one task, with no render between
  // them (insight 149), and the press would then write the list without the figure just typed.
  const latest = useRef(stretches)
  const setStretches = (next: readonly KeyedStretch[]) => {
    latest.current = next
    setDrawn(next)
  }
  // The window a first stretch opens with, kept while the row reads None.
  const spareOf = (forms: readonly RothStretchForm[]): RothFields => forms[0]?.fields ?? rothFieldsFor(undefined, undefined, draft.startCalendarYear, wallCalendarYear)
  const [spare, setSpare] = useState<RothFields>(() => spareOf(stretches))
  // The row's box offers other choices beside several stretches than beside one, and a Select whose shown choice leaves its
  // list falls back to the first one ("None") and says so. So a list that crosses between the two takes a new box, unless the
  // box itself was the press (it keeps focus, and None is on both lists).
  const [box, setBox] = useState(0)
  const redraw = (next: readonly KeyedStretch[]) => {
    if (next.length > 1 !== latest.current.length > 1) setBox((n) => n + 1)
    setStretches(next)
  }
  const [wait, setWait] = useHeldWords(row.id)
  // As the pace row's: after an Apply the plan's own conversion moves once the refigured answer lands; re-seed then, but
  // only a row still showing the plan it was seeded from, so a choice made while the answer was being refigured stays.
  const planKey = JSON.stringify(plan ?? null)
  const [seen, setSeen] = useState({ key: planKey, plan })
  if (seen.key !== planKey) {
    const untouched = JSON.stringify(stretches.map(({ mode, fields }) => ({ mode, fields }))) === JSON.stringify(seed(held, seen.plan))
    setSeen({ key: planKey, plan })
    if (untouched) {
      const forms = seed(held, plan)
      redraw(keyed(forms))
      setSpare(spareOf(forms))
      setWait(undefined)
    }
  }
  const send = (next: readonly KeyedStretch[]) => {
    setStretches(next)
    if (next[0] !== undefined) setSpare(next[0].fields)
    const out = rothStretchesCommit(plan, next, draft.startCalendarYear, anchor, wallCalendarYear)
    if (out.kind === 'wait') {
      setWait(out.words)
      return
    }
    setWait(undefined)
    set('roth', out.lever)
  }
  const press = (next: readonly KeyedStretch[]) => {
    redraw(next)
    send(next)
  }
  const several = stretches.length > 1
  const planForms = seed(undefined, plan)
  const kinds = [
    { value: 'amount' as const, label: copy.workbenchRailRothAmount },
    // Gap 6's U7: a fill to a line, where the run has a line to offer (or the row already holds one).
    ...(choices.length > 0 || stretches.some((s) => s.mode === 'line') ? [{ value: 'line' as const, label: copy.workbenchRailRothFill }] : []),
  ]
  const boxes = (s: KeyedStretch, i: number) => {
    const id = (key: keyof RothFields) => (several ? `roth:${i + 1}:${key}` : `roth:${key}`)
    // With several, each box names its stretch to a screen reader: the labels repeat.
    const named = (label: string) => (several ? `${slots.trayRothStretch(i + 1)}, ${label}` : label)
    const field = <K extends keyof RothFields>(key: K) => (v: RothFields[K]) => send(latest.current.map((x) => (x.key === s.key ? { ...x, fields: { ...x.fields, [key]: v } } : x)))
    const fieldRow = (key: keyof RothFields, label: string, input: ReactNode) => <TrayRow rowId={id(key)} group="roth" indent label={label} compared="" control={input} />
    return (
      <>
        {s.mode === 'line'
          ? fieldRow(
              'line',
              copy.trayRothLineLabel,
              // Sized to its cell up to a max, never a fixed width: a fixed width is its column's floor (insight 180's
              // landmine, the 1088 seam).
              <Select<ConversionLine>
                label={named(copy.trayRothLineLabel)}
                hideLabel
                items={choices}
                value={s.fields.line ?? null}
                placeholder={copy.profileChoose}
                changed={row.changed}
                onValueChange={(l) => field('line')(l)}
                className={LINE_BOX}
              />,
            )
          : fieldRow('amount', copy.leverRothAmountLabel, <MoneyInput label={named(copy.leverRothAmountLabel)} hideLabel value={s.fields.amount} changed={row.changed} invalidMessage={copy.errBudgetAmountNonFinite} onCommit={field('amount')} className={WIDE_BOX} />)}
        {fieldRow('startYear', copy.leverRothStartLabel, <WholeInput label={named(copy.leverRothStartLabel)} hideLabel value={s.fields.startYear} changed={row.changed} invalidMessage={copy.trayInvalidWhole} onCommit={field('startYear')} className={NARROW_BOX} />)}
        {fieldRow('years', copy.leverRothYearsLabel, <WholeInput label={named(copy.leverRothYearsLabel)} hideLabel value={s.fields.years} changed={row.changed} invalidMessage={copy.trayInvalidWhole} onCommit={field('years')} className={NARROW_BOX} />)}
      </>
    )
  }
  const setKind = (key: number, mode: RothStretchForm['mode']) => send(latest.current.map((x) => (x.key === key ? { ...x, mode } : x)))
  return (
    <>
      <TrayRow
        back={back(() => {
          redraw(keyed(planForms))
          setSpare(spareOf(planForms))
          setWait(undefined)
          set('roth', null)
        })}
        {...common}
        {...(wait !== undefined || row.notes.length > 0 || row.refusal !== undefined ? { notes: <Notes notes={row.notes} error={wait} refusal={row.refusal} /> } : {})}
        control={
          <Select<RothMode | 'several'>
            key={box}
            label={row.label}
            hideLabel
            items={[
              { value: 'none', label: copy.workbenchRailRothNone },
              // Several stretches each choose their own kind in their own row.
              ...(several ? [{ value: 'several' as const, label: slots.trayRothInStretches(stretches.length) }] : kinds),
            ]}
            value={several ? 'several' : (stretches[0]?.mode ?? 'none')}
            changed={row.changed}
            onValueChange={(m) => {
              if (m === 'none') send([])
              else if (m === 'several') return
              else if (stretches[0] !== undefined) setKind(stretches[0].key, m)
              else send(keyed([{ mode: m, fields: spare }]))
            }}
            className="min-w-0"
          />
        }
      />
      {stretches.map((s, i) => (
        <Fragment key={s.key}>
          {several ? (
            <TrayRow
              rowId={`roth:${i + 1}`}
              group="roth"
              label={slots.trayRothStretch(i + 1)}
              indent
              compared=""
              control={<Select<RothStretchForm['mode']> label={slots.trayRothStretch(i + 1)} hideLabel items={kinds} value={s.mode} changed={row.changed} onValueChange={(m) => setKind(s.key, m)} className="min-w-0" />}
              back={
                <Button variant="quiet" size="sm" aria-label={slots.trayRothDeleteStretch(i + 1)} onClick={() => {
                  press(latest.current.filter((x) => x.key !== s.key))
                  // The pressed button goes with its stretch: focus stays in the row.
                  document.querySelector<HTMLElement>('[data-tray-row="roth:add"] button')?.focus()
                }}>
                  {copy.trayRothDelete}
                </Button>
              }
            />
          ) : null}
          {boxes(s, i)}
        </Fragment>
      ))}
      {stretches.length > 0 ? (
        <TrayRow
          rowId="roth:add"
          group="roth"
          indent
          label=""
          compared=""
          control={
            <Button variant="quiet" size="sm" icon={<Plus size={16} strokeWidth={1.5} aria-hidden="true" />} onClick={() => press([...latest.current, ...keyed([nextStretchForm(latest.current, wallCalendarYear)])])}>
              {copy.trayRothAddStretch}
            </Button>
          }
        />
      ) : null}
    </>
  )
}

/** The set withdrawals: each one's source and three boxes, with Delete, and one Add. What the row holds and has not made a lever
 *  waits in words, so Refresh and Apply stop on it (`setsCommit`). */
function SetRows({
  row,
  control,
  set,
  draft,
  wallCalendarYear,
  common,
  back,
}: {
  readonly row: TrayRowView
  readonly control: Extract<TrayRowView['control'], { kind: 'sets' }>
  readonly set: WhatIf['setLever']
  readonly draft: ScenarioDraft
  readonly wallCalendarYear: number
  readonly common: Common
  readonly back: (onBack: () => void) => ReactNode
}) {
  const { plan, held, sources } = control
  // Each keeps its own key, so deleting one never moves another's typed text into its boxes.
  const nextKey = useRef(0)
  const keyed = (list: readonly SetForm[]): readonly KeyedSet[] => list.map((f) => ({ ...f, key: nextKey.current++ }))
  const [forms, setDrawn] = useState<readonly KeyedSet[]>(() => keyed((held ?? plan).map(setFormOf)))
  // The newest list, read by each press (insight 149, as `RothRows`).
  const latest = useRef(forms)
  const redraw = (next: readonly KeyedSet[]) => {
    latest.current = next
    setDrawn(next)
  }
  const [wait, setWait] = useHeldWords(row.id)
  // After an Apply the plan's own list moves once the refigured answer lands: re-seed a row still showing the old plan.
  const planKey = JSON.stringify(plan)
  const [seen, setSeen] = useState(planKey)
  if (seen !== planKey) {
    const untouched = JSON.stringify(forms.map(({ key: _key, ...f }) => f)) === JSON.stringify((JSON.parse(seen) as typeof plan).map(setFormOf))
    setSeen(planKey)
    if (untouched) {
      redraw(keyed((held ?? plan).map(setFormOf)))
      setWait(undefined)
    }
  }
  const send = (next: readonly KeyedSet[]) => {
    redraw(next)
    const out = setsCommit(draft, next, wallCalendarYear)
    setWait(out.kind === 'wait' ? out.words : undefined)
    if (out.kind === 'lever') set('set-withdrawals', out.lever)
  }
  const add = () => send([...latest.current, ...keyed([nextSetForm(draft, latest.current, sources, wallCalendarYear)])])
  return (
    <>
      <TrayRow
        back={back(() => {
          redraw(keyed(plan.map(setFormOf)))
          setWait(undefined)
          set('set-withdrawals', null)
        })}
        {...common}
        {...(wait !== undefined || row.notes.length > 0 ? { notes: <Notes notes={row.notes} error={wait} /> } : {})}
        control={
          <Button variant="quiet" size="sm" icon={<Plus size={16} strokeWidth={1.5} aria-hidden="true" />} onClick={add}>
            {copy.traySetAdd}
          </Button>
        }
      />
      {forms.map((f, i) => {
        const id = `set-withdrawals:${i + 1}`
        // Each box names its withdrawal to a screen reader: the labels repeat.
        const named = (label: string) => `${slots.traySetNth(i + 1)}, ${label}`
        const field = <K extends keyof SetForm>(key: K) => (v: SetForm[K]) => send(latest.current.map((x) => (x.key === f.key ? { ...x, [key]: v } : x)))
        const box = (key: string, label: string, input: ReactNode) => <TrayRow rowId={`${id}:${key}`} group="set-withdrawals" indent label={label} compared="" control={input} />
        return (
          <Fragment key={f.key}>
            <TrayRow
              rowId={id}
              group="set-withdrawals"
              indent
              label={slots.traySetNth(i + 1)}
              compared=""
              notes={<Notes notes={setFormNotes(draft, f)} />}
              control={<Select<string> label={named(copy.traySetSource)} hideLabel items={sources} value={f.source} changed={row.changed} onValueChange={field('source')} className={LINE_BOX} />}
              back={
                <Button variant="quiet" size="sm" aria-label={slots.traySetDelete(i + 1)} onClick={() => {
                  send(latest.current.filter((x) => x.key !== f.key))
                  // The pressed button goes with its row: focus stays in the group.
                  document.querySelector<HTMLElement>('[data-tray-row="set-withdrawals"] button')?.focus()
                }}>
                  {copy.trayRothDelete}
                </Button>
              }
            />
            {box('amount', copy.leverRothAmountLabel, <MoneyInput label={named(copy.leverRothAmountLabel)} hideLabel value={f.amount} changed={row.changed} invalidMessage={copy.errBudgetAmountNonFinite} onCommit={field('amount')} className={WIDE_BOX} />)}
            {box('firstYear', copy.leverRothStartLabel, <WholeInput label={named(copy.leverRothStartLabel)} hideLabel value={f.firstYear} changed={row.changed} invalidMessage={copy.trayInvalidWhole} onCommit={field('firstYear')} className={NARROW_BOX} />)}
            {box('years', copy.leverRothYearsLabel, <WholeInput label={named(copy.leverRothYearsLabel)} hideLabel value={f.years} changed={row.changed} invalidMessage={copy.trayInvalidWhole} onCommit={field('years')} className={NARROW_BOX} />)}
          </Fragment>
        )
      })}
    </>
  )
}
type KeyedSet = SetForm & { readonly key: number }

/** One stretch's boxes with the row's own key for them. */
type KeyedStretch = RothStretchForm & { readonly key: number }

/** One of the plan's loans: a higher payment and an earlier payoff year, two boxes over one lever. A figure that can't run
 *  is held here with its words, so Refresh and Apply stop on it; a blank box is the plan's own figure (`loanCommit`). */
function LoanRows({ row, control, set, wallCalendarYear, firstYear }: { readonly row: TrayRowView; readonly control: Extract<TrayRowView['control'], { kind: 'loan' }>; readonly set: WhatIf['setLever']; readonly wallCalendarYear: number; readonly firstYear: number }) {
  const { loan, plan } = control
  const [change, setChange] = useState<LoanChange>(control.change)
  const [wait, setWait] = useHeldWords(row.id)
  const [waitOn, setWaitOn] = useState<'payment' | 'year'>('payment')
  const send = (next: LoanChange) => {
    setChange(next)
    const out = loanCommit(loan, next, wallCalendarYear, firstYear)
    if (out.kind === 'wait') {
      setWaitOn(out.on)
      setWait(out.words)
      return
    }
    setWait(undefined)
    // The boxes hold what the lever holds: a figure the plan already has is no change, so its way back goes with it.
    setChange(out.lever?.kind === 'loan' ? { monthlyPayment: out.lever.monthlyPayment, payoffYear: out.lever.payoffYear } : {})
    set(row.id, out.lever)
  }
  const paymentName = slots.trayLoanPaymentOf(loan.name)
  const yearName = slots.trayLoanYearOf(loan.name)
  // The plan's own figure typed back is no change.
  const setPayment = (v: number | undefined) => send({ ...change, monthlyPayment: v === loan.monthlyPayment ? undefined : v })
  const setYear = (v: number | undefined) => send({ ...change, payoffYear: v === loan.payoffYear ? undefined : v })
  const errorOn = (on: typeof waitOn) => (waitOn === on ? wait : undefined)
  return (
    <>
      <TrayRow
        rowId={row.id}
        group={row.lever}
        label={paymentName}
        compared={slots.trayLoanMonthly(formatMoneyCents(plan.monthlyPayment))}
        back={<Back label={paymentName} pulled={change.monthlyPayment !== undefined} onBack={() => setPayment(undefined)} />}
        {...(errorOn('payment') !== undefined ? { notes: <Notes notes={[]} error={errorOn('payment')} /> } : {})}
        control={<MoneyInput cents label={paymentName} hideLabel value={change.monthlyPayment ?? loan.monthlyPayment} changed={change.monthlyPayment !== undefined} invalidMessage={copy.errBudgetAmountNonFinite} className={WIDE_BOX} onCommit={setPayment} />}
      />
      <TrayRow
        rowId={`${row.id}:year`}
        group={row.lever}
        indent
        label={copy.trayLoanEarly}
        compared={plan.payoffYear === undefined ? copy.workbenchRailRothNone : String(plan.payoffYear)}
        back={<Back label={yearName} pulled={change.payoffYear !== undefined} onBack={() => setYear(undefined)} />}
        // What the change does, while the boxes hold a lever and not a figure still refused.
        {...(wait === undefined && row.notes.length === 0 ? {} : { notes: <Notes notes={wait === undefined ? row.notes : []} error={errorOn('year')} /> })}
        control={<WholeInput label={yearName} hideLabel value={change.payoffYear ?? loan.payoffYear} changed={change.payoffYear !== undefined} invalidMessage={copy.trayInvalidWhole} className={NARROW_BOX} onCommit={setYear} />}
      />
    </>
  )
}

/** A stop year for each of two people who both work, and, for the one who stops later, that job, its pay and its cover. The
 *  whole choice is held here while a part of it is unanswered (no lever can hold half of it), with the row's held words
 *  stopping Refresh and Apply meanwhile, as the pace row holds its rule. `trayView.ts`' `stopsCommit` turns it into the two
 *  levers. */
function StopRows({ row, control, set, draft }: { readonly row: TrayRowView; readonly control: Extract<TrayRowView['control'], { kind: 'stops' }>; readonly set: WhatIf['setLever']; readonly draft: ScenarioDraft }) {
  const { offer } = control
  const payHelpId = useId()
  const [form, setForm] = useState<StopsForm>(control.value)
  const [wait, setWait] = useHeldWords(row.id)
  const [waitOn, setWaitOn] = useState<0 | 1 | 'job' | 'pay' | 'covers'>(0)
  // Your plan's own years move once a refigured answer lands, after an Apply's remount: the rows take what the levers now
  // mean beside it, unless a choice is still half made.
  const planKey = canonicalIdentityToken([offer.planYear, offer.planLater ?? null])
  const [seen, setSeen] = useState(planKey)
  if (seen !== planKey) {
    setSeen(planKey)
    if (wait === undefined) setForm(control.value)
  }
  const plan = stopsFormFrom(offer.planYear, offer.planLater)
  const send = (next: StopsForm) => {
    setForm(next)
    const out = stopsCommit(offer, next)
    if (out.kind === 'wait') {
      setWaitOn(out.on)
      setWait(out.words)
      return
    }
    setWait(undefined)
    set('stop-year', out.stop)
    set('later-stop', out.later)
  }
  const later = stopsLater(form)
  // The what-if still holds a lever that now says what your plan does (its date moved to the year tried): the way back stays
  // live on both rows, or nothing on screen could take it off and open Apply.
  const settled = stopsCommit(offer, form)
  const idle = row.changed && settled.kind === 'levers' && settled.stop === null && settled.later === null
  // The first stop alone can be the stale one, beside a later stop that still says something. Its way back sends the same
  // years again, which drops that lever and keeps the later stop: your plan's own year for that person can be another one,
  // where your plan has the other of them stop first.
  const staleStop = control.holdsStop && settled.kind === 'levers' && settled.stop === null
  // Your plan's own answers stand beside these only where they are of the same person.
  const planOwn = later !== undefined && plan.who === later ? plan : undefined
  const error = (on: typeof waitOn) => (wait !== undefined && waitOn === on ? { notes: <Notes notes={[]} error={wait} /> } : {})
  const mine = { group: row.lever } as const
  const jobItems = [
    { value: 'same', label: copy.laterStopJobSame },
    { value: 'smaller', label: copy.laterStopJobSmaller },
  ] as const
  const coverItems = [
    { value: 'yes', label: copy.laterStopCoversYes },
    { value: 'no', label: copy.laterStopCoversNo },
  ] as const
  const spendItems = [
    { value: 'first-stop', label: copy.laterStopSpendFirst },
    { value: 'second-stop', label: copy.laterStopSpendSecond },
  ] as const
  const labelOf = <T extends string>(items: readonly { readonly value: T; readonly label: string }[], v: T | undefined) => items.find((i) => i.value === v)?.label ?? ''
  const yesNo = (v: boolean | undefined) => (v === undefined ? undefined : v ? 'yes' : 'no')
  const planBack = (label: string, moved: boolean, next: StopsForm) => (planOwn === undefined ? {} : { back: <Back label={label} pulled={moved} onBack={() => send(next)} /> })
  return (
    <>
      {([0, 1] as const).map((i) => {
        const p = tablePerson(draft, i, 0, 0)
        const label = slots.trayStopPerson(p.label, p.you)
        const moved = form.years[i] !== plan.years[i]
        const move = (y: number | undefined) => send(stopsMove(offer, form, i, y ?? plan.years[i]))
        return (
          <TrayRow
            key={i}
            rowId={`stop-year:${i}`}
            {...mine}
            label={label}
            compared={String(plan.years[i])}
            back={<Back label={label} pulled={moved || idle || (staleStop && i !== later)} onBack={() => (staleStop && later !== undefined && i !== later ? send(form) : move(undefined))} />}
            {...error(i)}
            control={
              <>
                {/* The slider spans the first stop's window; the later of the two can be typed past it, and the slider then
                    stands at its end. */}
                <Slider label={label} value={Math.max(offer.min, Math.min(form.years[i], offer.max))} min={offer.min} max={offer.max} onValueChange={move} className={SLIDER} />
                <WholeInput label={label} hideLabel value={form.years[i]} changed={moved} invalidMessage={copy.trayInvalidWhole} onCommit={move} className={NARROW_BOX} />
              </>
            }
          />
        )
      })}
      {later !== undefined ? (
        <>
          <TrayRow
            rowId="stop-year:job"
            {...mine}
            indent
            label={copy.laterStopJobLegend}
            compared={planOwn === undefined ? '' : labelOf(jobItems, planOwn.job)}
            {...planBack(copy.laterStopJobLegend, form.job !== planOwn?.job, { ...form, job: planOwn?.job, pay: planOwn?.pay })}
            {...error('job')}
            control={
              <Select<'same' | 'smaller'>
                label={copy.laterStopJobLegend}
                hideLabel
                items={jobItems}
                value={form.job ?? null}
                placeholder={copy.profileChoose}
                changed={form.job !== undefined && form.job !== planOwn?.job}
                onValueChange={(job) => send({ ...form, job })}
                className={PACE_BOX}
              />
            }
          />
          {form.job === 'smaller' ? (
            <TrayRow
              rowId="stop-year:pay"
              {...mine}
              indent
              label={copy.trayStopsPay}
              compared={planOwn?.pay === undefined ? '' : slots.trayDollars(formatMoney(planOwn.pay))}
              {...(planOwn?.pay === undefined ? {} : planBack(copy.laterStopPayLabel, form.pay !== planOwn.pay, { ...form, pay: planOwn.pay }))}
              notes={
                <>
                  <p id={payHelpId}>{copy.trayStopsPayHelp}</p>
                  <Notes notes={[]} error={waitOn === 'pay' ? wait : undefined} />
                </>
              }
              control={
                <MoneyInput
                  label={copy.laterStopPayLabel}
                  hideLabel
                  describedByIds={payHelpId}
                  value={form.pay}
                  changed={form.pay !== undefined && form.pay !== planOwn?.pay}
                  invalidMessage={copy.errBudgetAmountNonFinite}
                  className={WIDE_BOX}
                  onCommit={(pay) => send({ ...form, pay })}
                />
              }
            />
          ) : null}
          <TrayRow
            rowId="stop-year:covers"
            {...mine}
            indent
            label={copy.laterStopRowCovers}
            compared={planOwn === undefined ? '' : labelOf(coverItems, yesNo(planOwn.covers))}
            {...planBack(copy.laterStopRowCovers, form.covers !== planOwn?.covers, { ...form, covers: planOwn?.covers })}
            {...error('covers')}
            control={
              <Select<'yes' | 'no'>
                label={copy.laterStopRowCovers}
                hideLabel
                items={coverItems}
                value={yesNo(form.covers) ?? null}
                placeholder={copy.profileChoose}
                changed={form.covers !== undefined && form.covers !== planOwn?.covers}
                onValueChange={(v) => send({ ...form, covers: v === 'yes' })}
                className={PACE_BOX}
              />
            }
          />
          <TrayRow
            rowId="stop-year:spending"
            {...mine}
            indent
            label={copy.laterStopRowSpend}
            compared={offer.planLater !== undefined && plan.spending === undefined ? copy.profileNotAnswered : labelOf(spendItems, plan.spending)}
            {...(offer.planLater === undefined ? {} : { back: <Back label={copy.laterStopRowSpend} pulled={form.spending !== plan.spending} onBack={() => send({ ...form, spending: plan.spending })} /> })}
            notes={form.spending === 'second-stop' ? undefined : <p>{form.spending === undefined ? copy.laterStopSpendBlank : firstStopSpendingWords(draft, form.covers)}</p>}
            control={
              <Select<'first-stop' | 'second-stop'>
                label={copy.laterStopRowSpend}
                hideLabel
                items={spendItems}
                value={form.spending ?? null}
                placeholder={copy.profileChoose}
                changed={form.spending !== undefined && form.spending !== plan.spending}
                onValueChange={(spending) => send({ ...form, spending })}
                className={PACE_BOX}
              />
            }
          />
        </>
      ) : null}
      <div className="col-span-full flex flex-col gap-1 text-label text-stone-600 wide:pl-4">
        {[...(later !== undefined && form.covers === false ? [slots.laterStopCoversNoNote(firstToStop(draft, later), form.spending === 'first-stop', hasOtherCover(draft))] : []), ...(wait === undefined ? row.notes : row.notes.slice(1))].map((n) => (
          <p key={n}>{n}</p>
        ))}
      </div>
    </>
  )
}

/** An inherited IRA's pace (U17): the rule, and for "ending in a chosen year" an indented year row. The rule is held here
 *  while its year is blank or refused, as the Roth row holds its mode: no lever until the year reads (`paceCommit`). */
function PaceRows({
  row,
  offer,
  value,
  set,
  common,
  back,
  start,
  anchor,
  wallCalendarYear,
}: {
  readonly row: TrayRowView
  readonly offer: Extract<TrayRowView['control'], { kind: 'pace' }>['offer']
  readonly value: InheritedPace
  readonly set: WhatIf['setLever']
  readonly common: Common
  readonly back: (onBack: () => void) => ReactNode
  readonly start: number
  readonly anchor: BandPlanClockAnchor
  readonly wallCalendarYear: number
}) {
  const yearOf = (p: InheritedPace) => (p.kind === 'even-to-year' ? p.lastYear : undefined)
  const [kind, setKind] = useState<InheritedPace['kind']>(value.kind)
  const [year, setYear] = useState<number | undefined>(yearOf(value))
  const [wait, setWait] = useHeldWords(row.id)
  // The plan's own pace moves after an Apply only once the refigured answer lands, after the rows remounted on the old
  // one (the row key's epoch bumps at once): re-seed then, or the picker keeps the old rule, marked changed. Only a row
  // still showing the plan it was seeded from re-seeds: a rule picked while the answer was being refigured stays.
  const planKey = `${offer.plan.kind}|${yearOf(offer.plan) ?? ''}`
  const [seen, setSeen] = useState({ key: planKey, kind: offer.plan.kind, year: yearOf(offer.plan) })
  if (seen.key !== planKey) {
    const untouched = kind === seen.kind && year === seen.year
    setSeen({ key: planKey, kind: offer.plan.kind, year: yearOf(offer.plan) })
    if (untouched) {
      setKind(value.kind)
      setYear(yearOf(value))
      setWait(undefined)
    }
  }
  const send = (k: InheritedPace['kind'], y: number | undefined) => {
    const out = paceCommit(offer, k, y, start, anchor, wallCalendarYear)
    if (out.kind === 'wait') {
      setWait(out.words)
      return
    }
    setWait(undefined)
    set(row.id, out.lever)
  }
  return (
    <>
      <TrayRow
        back={back(() => {
          setKind(offer.plan.kind)
          setYear(yearOf(offer.plan))
          setWait(undefined)
          set(row.id, null)
        })}
        {...common}
        {...(wait !== undefined || row.notes.length > 0 ? { notes: <Notes notes={row.notes} error={wait} /> } : {})}
        control={
          <>
            <Select<InheritedPace['kind']>
              label={row.label}
              hideLabel
              items={[
                { value: 'law-minimum', label: copy.trayPaceLawMinimum },
                { value: 'even', label: slots.trayPaceEven(offer.lastYear) },
                { value: 'even-to-year', label: copy.trayPaceChosen },
              ]}
              value={kind}
              changed={row.changed || kind !== offer.plan.kind}
              onValueChange={(k) => {
                setKind(k)
                send(k, year)
              }}
              // Its longest choice wraps inside the box: grown to its words, the box widened the tray's shared control
              // column until the names beside it broke inside a word ("Roth conversion / s" at 1440 px).
              className={PACE_BOX}
            />
          </>
        }
      />
      {kind === 'even-to-year' ? (
        <TrayRow
          rowId={`${row.id}:year`}
          group="inherited-pace"
          indent
          label={copy.trayPaceYear}
          compared=""
          control={
            <WholeInput
              label={slots.trayPaceYearOf(offer.name)}
              hideLabel
              value={year}
              changed={row.changed}
              invalidMessage={copy.trayInvalidWhole}
              className={NARROW_BOX}
              onCommit={(y) => {
                setYear(y)
                send('even-to-year', y)
              }}
            />
          }
        />
      ) : null}
    </>
  )
}

/** An inheritance, gift or home sale (the one-time what-if plan's KTD7): a picker of the row's choices (the plan's year as
 *  plain text when it has none to offer), and for "A different year" an indented year row. The choice is held here while
 *  its year is blank or refused, as the pace row holds its rule: no lever until the year reads (`oneTimeCommit`), and the
 *  row's held words stop Refresh and Apply meanwhile. */
function OneTimeRows({
  row,
  control,
  set,
  common,
  back,
}: {
  readonly row: TrayRowView
  readonly control: Extract<TrayRowView['control'], { kind: 'one-time' }>
  readonly set: WhatIf['setLever']
  readonly common: Common
  readonly back: (onBack: () => void) => ReactNode
}) {
  const { offer, choices } = control
  const [choice, setChoice] = useState<OneTimeChoice>(control.value)
  const [year, setYear] = useState<number | undefined>(control.year)
  const [wait, setWait] = useHeldWords(row.id)
  // As the pace row's: after an Apply that moved this item, its plan year moves once the refigured answer lands, after the
  // rows remounted on the old one; a row still on "as planned" takes the new year, so a later "A different year" opens on it.
  const [seenYear, setSeenYear] = useState(offer.planYear)
  if (seenYear !== offer.planYear) {
    setSeenYear(offer.planYear)
    if (choice === 'planned') setYear(offer.planYear)
  }
  const send = (c: OneTimeChoice, y: number | undefined) => {
    const out = oneTimeCommit(offer, c, y)
    if (out.kind === 'wait') {
      setWait(out.words)
      return
    }
    setWait(undefined)
    set(row.id, out.lever)
  }
  const notes = wait !== undefined || row.notes.length > 0 ? { notes: <Notes notes={row.notes} error={wait} /> } : {}
  // While a move is chosen the lines ride under the year box, the item's last row: the box stays beside its picker, and a
  // refused year's words sit under the box that holds it.
  const moving = choice === 'moved'
  // No choice to offer (R9, R13): the plan's year as text, and the row's note says why and where to change it.
  if (choices.length === 1) {
    return <TrayRow {...common} {...notes} control={<span className="text-body text-stone-900 tabular-nums">{offer.planYear}</span>} />
  }
  const label = (c: OneTimeChoice): string => (c === 'planned' ? slots.trayOneTimePlanned(offer.planYear) : c === 'out' ? copy.trayOneTimeOut : copy.trayOneTimeOther)
  return (
    <>
      <TrayRow
        back={back(() => {
          setChoice('planned')
          setYear(offer.planYear)
          setWait(undefined)
          set(row.id, null)
        })}
        {...common}
        {...(moving ? {} : notes)}
        control={
          <Select<OneTimeChoice>
            label={row.label}
            hideLabel
            items={choices.map((c) => ({ value: c, label: label(c) }))}
            value={choice}
            changed={row.changed || choice !== 'planned'}
            onValueChange={(c) => {
              setChoice(c)
              send(c, year)
            }}
            // Its choices wrap inside the box, as the pace picker's do: grown to its words, a box widens the tray's shared
            // control column until the names beside it break inside a word (`docs/landmines.md`, the tray control bullet).
            className={PACE_BOX}
          />
        }
      />
      {moving ? (
        <TrayRow
          rowId={`${row.id}:year`}
          group="one-time-inflow"
          indent
          label={copy.trayOneTimeYear}
          compared=""
          {...notes}
          control={
            // A held move on a row whose move is shut (a kept move on a gift now flagged at its own year, or on a sale now
            // in question): its year as text, never a box offering years the arm refuses; Back or another choice replaces it.
            offer.move ? (
              <WholeInput
                label={slots.trayOneTimeYearOf(offer.name)}
                hideLabel
                value={year}
                changed={row.changed}
                invalidMessage={copy.trayInvalidWhole}
                className={NARROW_BOX}
                onCommit={(y) => {
                  setYear(y)
                  send('moved', y)
                }}
              />
            ) : (
              <span className="text-body text-stone-900 tabular-nums">{year}</span>
            )
          }
        />
      ) : null}
    </>
  )
}

function MixRows({
  row,
  held,
  set,
  common,
  back,
}: {
  readonly row: TrayRowView
  readonly held: Extract<TrayRowView['control'], { kind: 'mix' }>['held']
  readonly set: WhatIf['setLever']
  readonly common: Common
  readonly back: (onBack: () => void) => ReactNode
}) {
  const [parts, setParts] = useState<{ stock?: number; bond?: number; cash?: number }>(held ?? {})
  const [error, setError] = useHeldWords(row.id)
  const commit = (next: typeof parts) => {
    setParts(next)
    const out = mixCommit(next, held !== undefined)
    setError(out.error)
    if (out.lever !== undefined) set('mix', out.lever)
  }
  const part = (key: 'stock' | 'bond' | 'cash', label: string) => (
    <TrayRow
      rowId={`mix:${key}`}
      group="mix"
      indent
      label={label}
      compared=""
      control={
        <WholeInput
          label={label}
          hideLabel
          suffix="%"
          value={parts[key]}
          changed={row.changed}
          invalidMessage={copy.trayInvalidWhole}
          className={NARROW_BOX}
          onCommit={(v) => commit({ ...parts, [key]: v })}
        />
      }
    />
  )
  return (
    <>
      <TrayRow
        {...common}
        notes={<Notes notes={row.notes} error={error} />}
        control={null}
        back={back(() => {
          setParts({})
          setError(undefined)
          set('mix', null)
        })}
      />
      {part('stock', copy.workbenchRailMixStocks)}
      {part('bond', copy.workbenchRailMixBonds)}
      {part('cash', copy.workbenchRailMixCash)}
    </>
  )
}

// ── The Edit drawer ──────────────────────────────────────────────────────────────────────────────────────────────────

function EditDrawer({
  open,
  onOpenChange,
  sections,
  hidden,
  adds,
  onSave,
}: {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly sections: ReturnType<typeof trayView>['editSections']
  readonly hidden: ReadonlySet<string>
  /** "Add new items": what this what-if can add, by section. */
  readonly adds: readonly AddMenuEntry[]
  readonly onSave: (hidden: ReadonlySet<string>) => void
}) {
  const [draftHidden, setDraftHidden] = useState<ReadonlySet<string>>(hidden)
  // Each opening starts from the rows shown now.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setDraftHidden(hidden)
  }
  const all = sections.flatMap((s) => s.items.map((i) => i.id))
  const allShown = all.every((i) => !draftHidden.has(i))
  const toggle = (itemId: string, show: boolean) => {
    const next = new Set(draftHidden)
    if (show) next.delete(itemId)
    else next.add(itemId)
    setDraftHidden(next)
  }
  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={copy.trayEditTitle}
      closeLabel={copy.profileDrawerClose}
      cancelLabel={copy.trayCancel}
      saveLabel={copy.traySave}
      onSave={() => onSave(draftHidden)}
    >
      <div className="flex flex-col gap-6" data-tray-edit="">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-intro text-stone-900">{copy.trayEditSections}</h3>
          <Checkbox label={copy.trayEditSelectAll} checked={allShown} onCheckedChange={(c) => setDraftHidden(c ? new Set() : new Set(all))} />
        </div>
        <DrawerFields>
          {sections.map((s) => (
            <fieldset key={s.title} className="flex flex-col gap-2">
              <legend className="pb-2 text-body font-semibold text-stone-900">{s.title}</legend>
              {s.items.map((item) => (
                <Checkbox key={item.id} label={item.label} checked={!draftHidden.has(item.id)} onCheckedChange={(c) => toggle(item.id, c)} />
              ))}
            </fieldset>
          ))}
        </DrawerFields>
        <p className="text-label text-stone-600">{copy.trayEditHideNote}</p>
        <div>
          <AddMenu label={copy.trayEditAddNew} items={adds} />
        </div>
      </div>
    </Drawer>
  )
}

// ── The spending line drawer ─────────────────────────────────────────────────────────────────────────────────────────

interface NewLine {
  readonly label: string
  readonly amount?: number
  readonly tier: BudgetTier
  readonly startYear?: number
  readonly endYear?: number
}

function LineDrawer({
  open,
  editing,
  draft,
  pending,
  onClose,
  onSave,
  onDelete,
}: {
  readonly open: boolean
  readonly editing: WhatIfBudgetLineV6 | undefined
  readonly draft: ScenarioDraft
  readonly pending: readonly WhatIfLeverV6[]
  readonly onClose: () => void
  readonly onSave: (line: WhatIfBudgetLineV6) => void
  readonly onDelete: (line: WhatIfBudgetLineV6) => void
}) {
  const [line, setLineState] = useState<NewLine>(
    editing !== undefined
      ? { label: editing.label, amount: editing.annualAmountReal, tier: editing.tier, startYear: editing.startYear, ...(editing.endYear !== undefined ? { endYear: editing.endYear } : {}) }
      : { label: '', tier: 'essentials', startYear: 0 },
  )
  // Save reads the line through a ref: the kit's Save blurs the focused box first, and that blur's commit lands here in
  // the same press, before the render that would refresh `line` (insights 036 and 149). A box that refused its text
  // commits nothing and the kit's Save stops on its mark, so no refused figure is ever staged (milestone 3's review, X1).
  const lineRef = useRef(line)
  const setLine = (next: (l: NewLine) => NewLine) => {
    lineRef.current = next(lineRef.current)
    setLineState(lineRef.current)
  }
  const [error, setError] = useState<string | undefined>(undefined)
  const nameId = useId()
  const anyWorking = draft.people.some((p) => p.workStatus === 'working')
  // The what-if's own later stop, where it holds one: its run counts the line's years from there.
  const laterLever = pending.find((l) => l.kind === 'later-stop')
  const triedLater = laterLever?.kind !== 'later-stop' ? laterStopSaved(draft) : laterLever.choice.kind === 'together' ? undefined : { ...laterLever.choice.laterStop, spendingStarts: laterLever.choice.laterStop.spendingStarts ?? laterStopSaved(draft)?.spendingStarts }
  const windowHelp = anyWorking ? (triedLater?.spendingStarts === 'first-stop' && bothWork(draft) ? copy.budgetWindowHelpFirst : copy.budgetWindowHelp) : slots.budgetWindowHelpRetired(draft.startCalendarYear)
  // Where year 0 is the plan's first year (no one working: the help names it), each box names the calendar year its count
  // lands on, as the Living worksheet does; never under a blank box.
  const yearLine = (offset: number | undefined) =>
    !anyWorking && offset !== undefined ? { description: slots.budgetWindowYearIs(draft.startCalendarYear + offset) } : {}
  return (
    <Drawer
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose()
      }}
      title={copy.trayLineTitle}
      closeLabel={copy.profileDrawerClose}
      cancelLabel={copy.trayCancel}
      saveLabel={copy.traySave}
      onSave={() => {
        const now = lineRef.current
        const { amount, startYear, endYear } = now
        if (Math.max(startYear ?? 0, endYear ?? 0) > WINDOW_YEARS_MAX) {
          setError(lineErrorWords('calendar-year-start', anyWorking ? null : draft.startCalendarYear))
          return false
        }
        if (amount === undefined || startYear === undefined || (endYear !== undefined && endYear < startYear)) {
          setError(endYear !== undefined && startYear !== undefined && endYear < startYear ? copy.errBudgetWindowReversed : copy.workbenchRailAddLineNeeds)
          return false
        }
        const id =
          editing?.id ?? freshStableId(new Set([...idsInUse(draft), ...pending.flatMap((l) => (l.kind === 'spending' && l.op !== 'remove' && l.op !== 'total' ? [l.line.id] : []))]))
        onSave(drawerLine(editing, id, { label: now.label.trim(), amount, tier: now.tier, startYear, ...(endYear !== undefined ? { endYear } : {}) }))
        onClose()
        return true
      }}
      {...(editing !== undefined ? { deleteLabel: copy.trayLineDelete, onDelete: () => onDelete(editing) } : {})}
    >
      <div className="flex flex-col gap-6" data-tray-line="">
        <DrawerFields>
          <div className="flex flex-col gap-1">
            <label htmlFor={nameId} className="text-body text-stone-900">
              {copy.budgetLineLabelLabel}
            </label>
            <input
              id={nameId}
              type="text"
              autoComplete="off"
              value={line.label}
              onChange={(e) => setLine((l) => ({ ...l, label: e.target.value }))}
              className="h-10 rounded-control border border-stone-300 bg-bg px-3 text-body text-stone-900 focus:outline-2 focus:outline-offset-2 focus:outline-blue-ink"
            />
          </div>
          <MoneyInput label={copy.budgetAmountLabel} value={line.amount} invalidMessage={copy.errBudgetAmountNonFinite} onCommit={(v) => setLine((l) => ({ ...l, ...(v === undefined ? { amount: undefined } : { amount: v }) }))} />
          <Select<BudgetTier> label={copy.budgetTierLegend} items={TIERS} value={line.tier} onValueChange={(tier) => setLine((l) => ({ ...l, tier }))} />
          <span aria-hidden="true" className="hidden wide:block" />
          <WholeInput
            label={copy.budgetWindowFromLabel}
            value={line.startYear}
            invalidMessage={copy.profileInvalidYearOffset}
            {...yearLine(line.startYear)}
            onCommit={(v) => setLine((l) => ({ ...l, ...(v === undefined ? { startYear: undefined } : { startYear: v }) }))}
          />
          <WholeInput
            label={copy.budgetWindowThroughLabel}
            value={line.endYear}
            invalidMessage={copy.profileInvalidYearOffset}
            {...yearLine(line.endYear)}
            onCommit={(v) => setLine((l) => ({ ...l, ...(v === undefined ? { endYear: undefined } : { endYear: v }) }))}
          />
        </DrawerFields>
        <p className={cn('text-label text-stone-600')}>{windowHelp}</p>
        {error !== undefined ? (
          <p role="alert" className="text-body text-stone-900">
            {error}
          </p>
        ) : null}
      </div>
    </Drawer>
  )
}
