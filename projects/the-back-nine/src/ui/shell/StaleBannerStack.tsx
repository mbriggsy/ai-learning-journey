/**
 * src/ui/shell/StaleBannerStack.tsx: the StaleBanner above Snapshot and Probability (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC4 "Interim homes"; section 4.0's disclosure map). Draws `staleLines.ts`'s
 * lines and decides nothing: the staleness note (with its moved-left-over clause where a rules line hosts it), the
 * what-if rules line (a flask beside it, its door the tray at the subsidy row, where the tab can write), the
 * passed-stop line (its door the Retirement age drawer, where the tab can write), the
 * aged-balances line (its door the balances drawer, where the tab can write), and the ONE standing line, its door opening
 * the cause's seat (the shell opens the working-years drawer for the pay check's seats, RC13b). The standing line keeps the old hero's
 * element shapes (a paragraph with the door inline after its sentence; a block of labelled parts with the door last),
 * so its laws and its tests carried over unchanged; its door wears the kit's secondary button.
 */
import { FlaskConical } from 'lucide-react'
import { buttonClasses, StaleBanner } from '../kit'
import { NotePartsBlock } from '../NotePartsBlock'
import { isPlainNote } from '../noteParts'
import type { AssumptionLandingSeat } from '../assumptionRegistry'
import type { StaleLine } from './staleLines'

export interface StaleBannerStackProps {
  readonly lines: readonly StaleLine[]
  /** Open the standing line's seat (the shell picks its home: the W drawer for the pay check's two seats). */
  readonly onOpenSeat: (seat: AssumptionLandingSeat) => void
  /** The balances drawer (the aged line's door); absent: no door. */
  readonly onReconfirm?: () => void
  /** The tray at the subsidy rules' row (the what-if rules line's door); absent: no door. */
  readonly onTryRules?: () => void
  /** The Retirement age drawer (the passed-stop line's door); absent: no door. */
  readonly onOpenStops?: () => void
  /** Asset Allocation, where the answer shows with its cash grown both ways (the cash line's door). */
  readonly onCashBefore?: () => void
  /** Drawn inside a page's panel (Blueprint's, below its folder tabs): the panel's own gutters, none of the page's. */
  readonly inPanel?: boolean
}

/** The standing line's door: the kit's secondary button (exported so the ported tests pin the markup they read). */
export const STANDING_DOOR_CLASSES = buttonClasses('secondary', 'sm', 'band-premise__cta ml-1 align-baseline')
const DOOR = STANDING_DOOR_CLASSES

export function StaleBannerStack({ lines, onOpenSeat, onReconfirm, onTryRules, onOpenStops, onCashBefore, inPanel = false }: StaleBannerStackProps) {
  if (lines.length === 0) return null
  return (
    <div className={inPanel ? 'rc-root flex w-full flex-col gap-2' : 'rc-root mx-auto flex w-full max-w-[90rem] flex-col gap-2 px-4 pt-4 wide:px-10 compact:pt-2'} data-stale-banner="">
      {lines.map((line) => {
        if (line.kind === 'standing') {
          const door =
            line.door === undefined ? undefined : (
              <button type="button" className={`${DOOR} note-parts__cta`} onClick={() => onOpenSeat(line.door!.seat)}>
                {line.door.label}
              </button>
            )
          return (
            <StaleBanner
              key={line.kind}
              message={
                isPlainNote(line.parts) ? (
                  <p className="cs-paycheck-note">
                    <span>{line.parts.opening}</span>
                    {line.door !== undefined && (
                      <>
                        {' '}
                        <button type="button" className={DOOR} onClick={() => onOpenSeat(line.door!.seat)}>
                          {line.door.label}
                        </button>
                      </>
                    )}
                  </p>
                ) : (
                  <NotePartsBlock className="cs-paycheck-note" parts={line.parts} button={door} />
                )
              }
            />
          )
        }
        if (line.kind === 'staleness') return <StaleBanner key={line.kind} message={<p className="cs-staleness-note">{line.text}</p>} />
        if (line.kind === 'later-stop' || line.kind === 'hold' || line.kind === 'prices') return <StaleBanner key={line.kind} message={<p className="cs-plan-rule-note">{line.text}</p>} />
        if (line.kind === 'cash') {
          return (
            <StaleBanner
              key={line.kind}
              message={<p className="cs-plan-rule-note">{line.text}</p>}
              {...(onCashBefore !== undefined ? { action: { label: line.door.label, onSelect: onCashBefore } } : {})}
            />
          )
        }
        if (line.kind === 'stop-passed') {
          return (
            <StaleBanner
              key={line.kind}
              message={<p className="cs-plan-rule-note">{line.text}</p>}
              {...(line.door !== undefined && onOpenStops !== undefined ? { action: { label: line.door.label, onSelect: onOpenStops } } : {})}
            />
          )
        }
        if (line.kind === 'rules') {
          return (
            <StaleBanner
              key={line.kind}
              icon={FlaskConical}
              message={<p className="cs-rules-note">{line.text}</p>}
              {...(line.door !== undefined && onTryRules !== undefined ? { action: { label: line.door.label, onSelect: onTryRules } } : {})}
            />
          )
        }
        return (
          <StaleBanner
            key={line.kind}
            message={<p className="cs-aged-note">{line.text}</p>}
            {...(line.door !== undefined && onReconfirm !== undefined ? { action: { label: line.door.label, onSelect: onReconfirm } } : {})}
          />
        )
      })}
    </div>
  )
}
