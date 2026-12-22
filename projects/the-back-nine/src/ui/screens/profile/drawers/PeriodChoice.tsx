/**
 * src/ui/screens/profile/drawers/PeriodChoice.tsx: "Each month / Each year" for one yearly figure (his sit-down's note 37:
 * pay, a smaller job's pay, outside interest, and a pension, rent or annuity). It stands before its box, so the choice is
 * made before the typing, on the phone too. The box's own half is `intake/entryPeriod.ts`: the saved figure stays the
 * year's, and a change of choice keeps the digits typed and moves what they mean.
 */
import type { SpendEntryPeriod } from '@shared/model'
import { ChoiceGroup } from '../../../kit'
import { copy } from '../../../copy'

const PERIOD_ITEMS = [
  { value: 'month', label: copy.periodMonth },
  { value: 'year', label: copy.periodYear },
] as const satisfies readonly { value: SpendEntryPeriod; label: string }[]

export function PeriodChoice({ name, value, readOnly, onPeriod }: { readonly name: string; readonly value: SpendEntryPeriod; readonly readOnly: boolean; readonly onPeriod: (period: SpendEntryPeriod) => void }) {
  return <ChoiceGroup<SpendEntryPeriod> legend={copy.periodLegend} name={name} items={PERIOD_ITEMS} value={value} disabled={readOnly} onValueChange={onPeriod} />
}
