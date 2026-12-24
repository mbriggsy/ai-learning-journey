/**
 * src/ui/screens/profile/drawers/TaxDeductionsDrawer.tsx: Income's Tax deductions drawer (lane tax-b5): the loss carried into
 * the plan's first year, where to find it, and what B9 does with it. Every line under the box is what the engine does
 * (`src/engine/capitalLoss.ts`, `taxOverlay.ts`). The pure half is `taxDeductionsFields.ts`.
 */
import { useState } from 'react'
import { capitalLossLimit } from '@engine/constants'
import { formatMoney } from '@intake/moneyFormat'
import { lossFromAnotherYear } from '@intake/lossCarryover'
import { DrawerFields, MoneyInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { ProfileIcon } from '../profileIcons'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { ProfileDrawer } from './ProfileDrawer'
import { buildTaxDeductions, ownTaxDeductionsField, taxDeductionsFormFrom, type TaxDeductionsField, type TaxDeductionsForm } from './taxDeductionsFields'
import { useDrawerEdit } from './useDrawerBuffer'

export function TaxDeductionsDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  // Read once, at open: a Save closes the drawer, and its words never change on the way out.
  const [{ seed, year, old }] = useState(() => {
    const d = model.getSnapshot().draft
    return { seed: taxDeductionsFormFrom(d), year: d.startCalendarYear, old: lossFromAnotherYear(d) ? d.lossCarryover! : null }
  })
  const edit = useDrawerEdit<TaxDeductionsForm, TaxDeductionsField>(seed, open)
  return (
    <ProfileDrawer
      open={open}
      title={copy.taxDeductionsName}
      icon={<ProfileIcon icon="tax-deductions" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildTaxDeductions(d, seed, edit.read()), ownTaxDeductionsField)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={edit.check.elsewhere}
    >
      <p className="text-body text-stone-900">{copy.taxDeductionsLossIntro}</p>
      {old !== null ? (
        <p className="text-body text-stone-900" data-loss-old="">
          {slots.taxDeductionsLossOldDrawer(formatMoney(old.amount), old.year, year)}
        </p>
      ) : null}
      <Fact stamp="lossCarryover">
        <DrawerFields>
          <div className="wide:col-span-2">
            <MoneyInput
              label={slots.taxDeductionsLoss(year)}
              description={slots.taxDeductionsLossHelp(year)}
              value={edit.form.loss}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              onCommit={(loss) => edit.set('loss', { loss })}
            />
          </div>
        </DrawerFields>
      </Fact>
      <div className="flex flex-col gap-3 border-t border-stone-300 pt-6">
        <HelpList
          lead={copy.taxDeductionsLossLead}
          items={[
            copy.taxDeductionsLossGains,
            slots.taxDeductionsLossOther(formatMoney(capitalLossLimit.value)),
            copy.taxDeductionsLossPasses,
            copy.taxDeductionsLossStates,
            copy.taxDeductionsLossOwnSales,
          ]}
        />
      </div>
    </ProfileDrawer>
  )
}
