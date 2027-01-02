/**
 * src/ui/screens/profile/drawerHost.tsx: the one open Profile drawer and its bookkeeping (Act 6 · RC13a's, moved out of
 * `ProfilePages.tsx` by RC13b so a drawer opens from outside Profile too: the StaleBanner's standing line, Health Care's
 * Action Items tray, the gear's assumption panel, and RC18's Settings). `ProfilePages` hosts the page's drawer; the shell
 * hosts one more for those outside doors, over whatever page shows.
 *
 * ONE DRAWER AT A TIME per host. Each open is numbered, so a reopened drawer always seeds afresh from the store's draft;
 * the drawer stays mounted through its exit and is dropped after it (`onClosed`). On close, focus goes to the card the
 * drawer belongs to (a record just added: its new card), re-found by `data-profile-card` at close, else to the control
 * that opened it while it is still on the page, else to the page's heading (an outside door gone). A DELETE closes with its
 * own signal (`deleted`) and focus goes to the heading: the cards key by index, so the deleted card's node (the opener)
 * stays on the page as the NEXT record's card, and "the opener while it is still on the page" sent focus there (milestone
 * 3's review, X11).
 * Nothing is held from open but what can be re-found (insight 060).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { EnteredAccount, OneYearCost } from '@shared/model'
import type { MemoryModel } from '@store/memoryModel'
import type { BalancesYear } from '../../resultSave'
import { cardIdOf, purchaseTarget, type DrawerTarget } from './profileView'
import { AccountDrawer } from './drawers/AccountDrawer'
import { BalancesDrawer } from './drawers/BalancesDrawer'
import { LivingDrawer } from './drawers/ExpensesDrawers'
import { PastMonthDrawer } from './drawers/PastMonthDrawer'
import { PersonDrawer, StateDrawer } from './drawers/FamilyDrawers'
import { CareDrawer } from './drawers/CareDrawer'
import { HeirsDrawer } from './drawers/HeirsDrawer'
import { LifeInsuranceDrawer } from './drawers/LifeInsuranceDrawer'
import { HealthDrawer, MedicareDrawer } from './drawers/GoalsDrawers'
import { SalaryDrawer, SocialSecurityDrawer, WorkInvestDrawer } from './drawers/IncomeDrawers'
import { HomeKeptDrawer } from './drawers/HomeKeptDrawer'
import { HomeSaleDrawer } from './drawers/HomeSaleDrawer'
import { RetiredIncomeDrawer } from './drawers/RetiredIncomeDrawer'
import { RetirementAgeDrawer, RetirementHoldDrawer } from './drawers/LaterStopDrawers'
import { LoanDrawer } from './drawers/LoanDrawer'
import { OwnRatesDrawer } from './drawers/OwnRatesDrawer'
import { MixPathDrawer } from './drawers/MixPathDrawer'
import { OneTimeDrawer } from './drawers/OneTimeDrawer'
import { PurchaseDrawer } from './drawers/PurchaseDrawer'
import { OtherIncomeDrawer } from './drawers/OtherIncomeDrawer'
import { TaxDeductionsDrawer } from './drawers/TaxDeductionsDrawer'
import { WorkingCostDrawer } from './drawers/WorkingCostDrawer'
import type { DrawerBodyProps } from './drawers/drawerProps'
import type { DrawerLeaveAsk } from './drawers/ProfileDrawer'

/**
 * A readout's door as the LIVE plan holds it (U5's review): the readout read a committed draft, and the household may have
 * moved or deleted the account since. A door that names its account's id opens that account wherever it now sits, and
 * NOTHING where it is gone (never another account, never a new one); a door with no id keeps its place. Every other door
 * passes unchanged. The one rule the shell's doors and the drawer host both read.
 */
export function liveDoor(target: DrawerTarget, accounts: readonly EnteredAccount[]): DrawerTarget | null {
  if (target.kind !== 'account' || target.accountId === undefined) return target
  const index = accounts.findIndex((a) => a.id === target.accountId)
  return index < 0 ? null : { ...target, index }
}

/** A door whose account is gone: no drawer, and the host's open state let go at once (`liveDoor`'s null). */
function NoDrawer({ onClose, onClosed }: Pick<DrawerBodyProps, 'onClose' | 'onClosed'>) {
  useEffect(() => {
    onClose(null)
    onClosed()
  }, [onClose, onClosed])
  return null
}

export function DrawerFor({ target: asked, ...props }: DrawerBodyProps & { readonly target: DrawerTarget }) {
  // An account door is read against the live list here too (the shell's doors already do): an account named by an id
  // that is gone opens no drawer, never another account. A loan's or a purchase's door is always its id, and one gone opens none either
  // (insight 201). Read once, at open (the host keys each open): a Delete inside the drawer then closes it through its own
  // exit, never by swapping it out mid-close.
  const [target] = useState(() => {
    const draft = props.model.getSnapshot().draft
    const live = liveDoor(asked, draft.enteredAccounts)
    if (live !== null && live.kind === 'loan' && !(draft.loans ?? []).some((l) => l.id === live.id)) return null
    if (live === null || live.kind !== 'purchase') return live
    // A home's cost typed on a sale is edited in the sale's drawer: this one would save it with no link.
    const purchase = (draft.purchases ?? []).find((p) => p.id === live.id)
    return purchase === undefined ? null : purchaseTarget(draft, purchase)
  })
  if (target === null) return <NoDrawer onClose={props.onClose} onClosed={props.onClosed} />
  switch (target.kind) {
    case 'person':
      return <PersonDrawer index={target.index} {...props} />
    case 'state':
      return <StateDrawer {...props} />
    case 'salary':
      return <SalaryDrawer index={target.index} {...props} />
    case 'social-security':
      return <SocialSecurityDrawer index={target.index} {...props} />
    case 'work-invest':
      return <WorkInvestDrawer index={target.index} {...props} />
    case 'income':
      return <OtherIncomeDrawer at={{ index: target.index }} {...props} />
    case 'new-income':
      return <OtherIncomeDrawer at={{ type: target.type }} {...props} />
    case 'one-time':
      return <OneTimeDrawer at={{ index: target.index }} {...props} />
    case 'new-one-time':
      return <OneTimeDrawer at="new" {...props} />
    case 'home-sale':
      return <HomeSaleDrawer at={{ index: target.index }} {...props} />
    case 'new-home-sale':
      return <HomeSaleDrawer at="new" {...props} />
    case 'home-kept':
      return <HomeKeptDrawer {...props} />
    case 'loan':
      return <LoanDrawer at={{ id: target.id }} {...props} />
    case 'new-loan':
      return <LoanDrawer at="new" {...props} />
    case 'purchase':
      return <PurchaseDrawer at={{ id: target.id }} {...props} />
    case 'new-purchase':
      return <PurchaseDrawer at="new" {...props} />
    case 'account':
      return (
        <AccountDrawer
          at={{ index: target.index, facet: target.facet, ...(target.section !== undefined ? { section: target.section } : {}) }}
          {...props}
        />
      )
    case 'new-account':
      return (
        <AccountDrawer
          at={{
            kind: target.accountKind,
            ...(target.ownerIndex !== undefined ? { ownerIndex: target.ownerIndex } : {}),
            ...(target.bank === true ? { bank: true } : {}),
            ...(target.onSavings === true ? { onSavings: true } : {}),
          }}
          {...props}
        />
      )
    case 'balances':
      return <BalancesDrawer {...props} />
    case 'past-month':
      return <PastMonthDrawer month={target.month} {...props} />
    case 'living':
      return <LivingDrawer {...(target.section !== undefined ? { section: target.section } : {})} {...props} />
    case 'working-cost':
      return <WorkingCostDrawer costOnly={target.costOnly === true} pictureOnly={target.pictureOnly === true} {...props} />
    case 'health':
      return <HealthDrawer {...props} />
    case 'medicare':
      return <MedicareDrawer {...(target.section !== undefined ? { section: target.section } : {})} {...props} />
    case 'later-stop':
      return <RetirementAgeDrawer {...props} />
    case 'retired-income':
      return <RetiredIncomeDrawer {...props} />
    case 'retirement-hold':
      return <RetirementHoldDrawer {...props} />
    case 'long-term-care':
      return <CareDrawer {...props} />
    case 'life-insurance':
      return <LifeInsuranceDrawer {...props} />
    case 'mix-path':
      return <MixPathDrawer {...props} />
    case 'tax-deductions':
      return <TaxDeductionsDrawer {...props} />
    case 'heirs':
      return <HeirsDrawer {...props} />
    case 'own-rates':
      return <OwnRatesDrawer {...(target.section !== undefined ? { section: target.section } : {})} {...props} />
  }
}

interface OpenDrawer {
  readonly seq: number
  readonly target: DrawerTarget
  readonly open: boolean
  /** The card the drawer was opened from (null: none, an outside door). */
  readonly card: string | null
  /** Opened at a refusal (the first-run stepper's Next or Complete, Act 6 · RC14). */
  readonly checkAtOpen: boolean
}

export interface DrawerHost {
  /** Open a drawer; `card` is the card it belongs to where the target alone doesn't name it (Goals' Retirement cards open
   *  the person drawer), `null` for an outside door. */
  readonly open: (target: DrawerTarget, card?: string | null, opts?: { readonly checkAtOpen?: boolean }) => void
  /** Close the drawer (its exit runs, then it is dropped); `card` re-aims where focus goes; `deleted` sends it to the
   *  page's heading (the record is gone). */
  readonly close: (card?: string | null, opts?: { readonly deleted?: boolean }) => void
  readonly isOpen: boolean
  /** The card whose drawer is open (it reads selected; the rest dim). */
  readonly selected: string | null
  /** The drawer itself, or null. */
  readonly render: (props: {
    readonly model: MemoryModel
    readonly readOnly: boolean
    readonly leaveAsk?: DrawerLeaveAsk
    /** The balances' year frame (`DrawerBodyProps.balancesYear`). */
    readonly balancesYear?: BalancesYear
    /** This year's share of savings drawn (`DrawerBodyProps.startRateNow`). */
    readonly startRateNow?: number
    /** What this year's starting share leaves out (`DrawerBodyProps.oneTimeNow`). */
    readonly oneTimeNow?: readonly OneYearCost[]
  }) => React.ReactNode
}

export function useDrawerHost(fallback: () => HTMLElement | null): DrawerHost {
  const [drawer, setDrawer] = useState<OpenDrawer | null>(null)
  const seq = useRef(0)
  /** The card focus goes to on close (null: the opener, else the page's heading). */
  const focusCard = useRef<string | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  const open = useCallback((target: DrawerTarget, card?: string | null, opts?: { readonly checkAtOpen?: boolean }) => {
    seq.current += 1
    const id = card === undefined ? cardIdOf(target) : card
    focusCard.current = id
    opener.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null
    setDrawer({ seq: seq.current, target, open: true, card: id, checkAtOpen: opts?.checkAtOpen === true })
  }, [])
  const close = useCallback((card?: string | null, opts?: { readonly deleted?: boolean }) => {
    if (card !== undefined) focusCard.current = card
    if (opts?.deleted === true) {
      focusCard.current = null
      opener.current = null
    }
    setDrawer((d) => (d === null ? d : { ...d, open: false }))
  }, [])
  const closed = useCallback(() => setDrawer((d) => (d !== null && !d.open ? null : d)), [])
  const finalFocus = useCallback((): HTMLElement | null => {
    const id = focusCard.current
    const card = id === null ? null : document.querySelector<HTMLElement>(`[data-profile-card="${id}"]`)
    if (card !== null) return card
    const back = opener.current
    return back !== null && back.isConnected ? back : fallback()
  }, [fallback])

  const isOpen = drawer?.open === true
  return {
    open,
    close,
    isOpen,
    selected: isOpen ? drawer.card : null,
    render: ({ model, readOnly, leaveAsk, balancesYear, startRateNow, oneTimeNow }) =>
      drawer === null ? null : (
        <DrawerFor
          key={drawer.seq}
          target={drawer.target}
          model={model}
          open={drawer.open}
          readOnly={readOnly}
          {...(leaveAsk !== undefined && drawer.open ? { leaveAsk } : {})}
          onClose={close}
          onClosed={closed}
          finalFocus={finalFocus}
          {...(drawer.checkAtOpen ? { checkAtOpen: true } : {})}
          {...(balancesYear !== undefined ? { balancesYear } : {})}
          {...(startRateNow !== undefined ? { startRateNow } : {})}
          {...(oneTimeNow !== undefined ? { oneTimeNow } : {})}
        />
      ),
  }
}
