/**
 * src/ui/screens/profile/drawers/RetiredIncomeDrawer.tsx: Income's "Income you don't spend" (lane G). One optional question
 * about the years no one works. Nothing is picked for the household, and an answer can be cleared: unanswered, the plan runs
 * as "spent". The pure half is `laterStopFields.ts`'s `buildRetiredIncome`.
 */
import { useId, useState } from 'react'
import type { RetiredIncomeLeftKind } from '@shared/model'
import { Button, ChoiceGroup } from '../../../kit'
import { copy } from '../../../copy'
import { speaksToOne } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { buildRetiredIncome, type RetiredIncomeField, type RetiredIncomeForm } from './laterStopFields'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const ownNothing = (): null => null

const ITEMS = [
  { value: 'saved', label: copy.retiredIncomeSaved },
  { value: 'spent', label: copy.retiredIncomeSpent },
] as const satisfies readonly { value: RetiredIncomeLeftKind; label: string }[]

export function RetiredIncomeDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const [seed] = useState<RetiredIncomeForm>(() => ({ left: model.getSnapshot().draft.retiredIncomeLeft }))
  const edit = useDrawerEdit<RetiredIncomeForm, RetiredIncomeField>(seed, open)
  const helpId = useId()
  return (
    <ProfileDrawer
      open={open}
      title={copy.retiredIncomeName}
      icon={<ProfileIcon icon="other" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildRetiredIncome(d, seed, edit.read()), ownNothing)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={edit.check.elsewhere}
    >
      <Fact stamp="retiredIncomeLeft">
        <ChoiceGroup<RetiredIncomeLeftKind>
          legend={speaksToOne(model.getSnapshot().draft) ? copy.retiredIncomeLegendOne : copy.retiredIncomeLegend}
          name="retired-income"
          vertical
          items={ITEMS}
          value={edit.form.left ?? null}
          describedByIds={helpId}
          disabled={readOnly}
          onValueChange={(left) => edit.set('left', { left })}
        />
      </Fact>
      {edit.form.left !== undefined && !readOnly ? (
        <Button variant="quiet" className="self-start" onClick={() => edit.set('left', { left: undefined })}>
          {copy.retiredIncomeClear}
        </Button>
      ) : null}
      <div id={helpId} className="flex flex-col gap-2 text-label text-stone-600">
        <p>{copy.retiredIncomeHelpWhat}</p>
        <p>{copy.retiredIncomeHelpPart}</p>
        <p>{copy.retiredIncomeHelpBlank}</p>
      </div>
    </ProfileDrawer>
  )
}
