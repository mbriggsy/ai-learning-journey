/**
 * src/ui/screens/profile/drawers/OtherIncomeDrawer.tsx: one Other income record's drawer (Act 6 · RC13a): a pension,
 * rental, annuity, alimony or other income, every field its arm of the `IncomeStream` union carries, in the walk's words
 * (`OtherIncomeEntry.tsx`'s labels and help). Built by the walk's one decision tree (`otherIncomeFields.ts`), its refusals
 * under the field each names. The walk folds the end age and the taxable part under "Fine-tuning"; the drawer shows them
 * plainly (it has the room, and a hidden field's refusal would point at nothing). Delete removes the record.
 */
import { useState } from 'react'
import type { IncomeType } from '@shared/model'
import { incomeTypeLabel } from '@intake/otherIncome'
import type { IncomeFormState } from '@intake/incomeForm'
import { slots } from '../../../copy'
import { lateIn, spoken } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { incomeCardName } from '../profileView'
import { buildOtherIncome, deleteOtherIncome, otherIncomeFormFrom, ownOtherIncomeField, type OtherIncomeField } from './otherIncomeFields'
import { commitEdit, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { IncomeBoxes } from './IncomeBoxes'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

export function OtherIncomeDrawer({
  at,
  model,
  open,
  readOnly,
  leaveAsk,
  onClose,
  onClosed,
  finalFocus,
}: DrawerBodyProps & { readonly at: { readonly index: number } | { readonly type: IncomeType } }) {
  const [opened] = useState(() => spoken(model.getSnapshot().draft))
  const [seed] = useState<IncomeFormState>(() => otherIncomeFormFrom(opened, at))
  const index = 'index' in at ? at.index : ('new' as const)
  const edit = useDrawerEdit<IncomeFormState, OtherIncomeField>(seed, open)
  const { form, check } = edit
  const stream = index === 'new' ? undefined : opened.incomeStreams[index]
  const title = stream !== undefined ? incomeCardName(opened, stream) : slots.profileNewIncomeTitle(incomeTypeLabel(seed.type ?? 'other'))
  return (
    <ProfileDrawer
      open={open}
      title={title}
      icon={<ProfileIcon icon={form.type ?? 'other'} />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        // A new record lands at the list's end: its card takes focus when the drawer closes.
        const landing = index === 'new' ? model.getSnapshot().draft.incomeStreams.length : index
        const res = saveEdit(model, (d) => buildOtherIncome(d, index, seed, edit.read()), ownOtherIncomeField(landing))
        if (!res.saved) {
          edit.setCheck(res.check)
          return false
        }
        onClose(`income-${landing}`)
        return false
      }}
      {...(index === 'new' || readOnly
        ? {}
        : {
            onDelete: () => {
              const before = model.getSnapshot().draft
              commitEdit(model, before, deleteOtherIncome(before, index))
              onClose(null, { deleted: true })
            },
          })}
      onClose={() => onClose(index === 'new' ? null : undefined)}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <IncomeBoxes edit={edit} opened={opened} readOnly={readOnly} wasLates={stream !== undefined && stream.ownerIndex === lateIn(opened)} />
    </ProfileDrawer>
  )
}
