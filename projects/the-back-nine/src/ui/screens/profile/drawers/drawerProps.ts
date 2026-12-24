/**
 * src/ui/screens/profile/drawers/drawerProps.ts: what the Profile pages hand every drawer body (Act 6 · RC13a). One open
 * drawer at a time, keyed per open by the host (`ProfilePages.tsx`), so a reopened drawer always seeds afresh from the
 * store's draft.
 */
import type { OneYearCost } from '@shared/model'
import type { MemoryModel } from '@store/memoryModel'
import type { BalancesYear } from '../../../resultSave'
import type { DrawerLeaveAsk } from './ProfileDrawer'

export interface DrawerBodyProps {
  readonly model: MemoryModel
  readonly open: boolean
  readonly readOnly: boolean
  readonly leaveAsk?: DrawerLeaveAsk
  /** Close the drawer; `focusCard` is the card focus goes to (a record just added: its new card), null for none (the
   *  opener, else the page's heading). `deleted`: the record is gone, so focus goes to the page's heading, never the
   *  opener (with index keys the next record's card takes the deleted one's node, milestone 3's review, X11). */
  readonly onClose: (focusCard?: string | null, opts?: { readonly deleted?: boolean }) => void
  readonly onClosed: () => void
  readonly finalFocus: () => HTMLElement | null
  /** Opened AT a refusal (Act 6 · RC14: the stepper's Next or Complete found one on this drawer's fields): the drawer opens
   *  showing it under its field, as its Save would (`openCheck`). */
  readonly checkAtOpen?: boolean
  /** The year the balances on screen were entered and whether that is now (`balancesYearFor` over IntakeApp's persist
   *  state and live draft); absent before any save, where the draft's own reading holds (`oneTimeFields.ts`'s header).
   *  Read by the inheritance or gift drawer and the home-sale drawer (R15, R17). */
  readonly balancesYear?: BalancesYear
  /** This year's share of savings drawn (the watched rate, map gap 9's R29), a fraction, for a household already
   *  retired: the plan as entered's first retired year in the steady future, the very figure the Snapshot's withdrawal
   *  rate ring prints (`steadyStats` in `snapshotView.ts`, over the shell's steady rows). Absent before those rows land,
   *  on the date route, inside first-run setup (no run), and where that year opens with no savings. Read by the Living
   *  drawer's Guardrails starting rate (the reacting-spending plan's U6). */
  readonly startRateNow?: number
  /** The one-time costs in this year that Guardrails' starting share leaves out, off the year's own row (a home sold when
   *  care begins is on no page of the plan with a year). Absent before that run lands: the drawer then reads the plan. */
  readonly oneTimeNow?: readonly OneYearCost[]
}
