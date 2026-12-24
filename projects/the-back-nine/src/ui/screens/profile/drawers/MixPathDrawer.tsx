/**
 * src/ui/screens/profile/drawers/MixPathDrawer.tsx: Goals' "A mix that shifts with age" (the shifting mix build), opened from
 * Investment → Allocation Path too. It opens on what the plan does today: the mix stays. The pure half is `mixPathFields.ts`.
 */
import { useId, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { blendedMix } from '@intake/householdMix'
import { mixPathPassed } from '@intake/mixPath'
import { ChoiceGroup, DrawerFields, WholeInput } from '../../../kit'
import { cashReturnWords } from '../../../cashReturn'
import { copy, slots } from '../../../copy'
import { mixPercents } from '../../investment/investmentView'
import { runsOn } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { buildMixPath, mixPathFormFrom, type MixPathField, type MixPathForm } from './mixPathFields'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const MOVE_ITEMS = [
  { value: 'no', label: copy.mixPathNo },
  { value: 'yes', label: copy.mixPathYes },
] as const satisfies readonly { value: 'no' | 'yes'; label: string }[]

const PARTS = [
  { key: 'stock', label: copy.workbenchRailMixStocks },
  { key: 'bond', label: copy.workbenchRailMixBonds },
  { key: 'cash', label: copy.workbenchRailMixCash },
] as const

const HELP = 'text-label text-stone-600'

export function MixPathDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const draft = model.getSnapshot().draft
  const [seed] = useState<MixPathForm>(() => mixPathFormFrom(draft))
  const edit = useDrawerEdit<MixPathForm, MixPathField>(seed, open)
  const { form, check, set } = edit
  const mixErrorId = useId()
  // The accounts the run holds: an inherited IRA of the late one's that goes to someone else is not among them.
  const today = blendedMix(runsOn(draft).enteredAccounts, draft.tickerClassifications)
  const now = today === null ? null : mixPercents(today.mix)
  return (
    <ProfileDrawer
      open={open}
      title={copy.mixPathName}
      icon={<ProfileIcon icon="mix-path" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildMixPath(d, seed, edit.read()), () => null)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <Fact stamp="mixPath">
        {now !== null ? <p className="text-body text-stone-900">{slots.mixPathToday(now.stock, now.bond, now.cash)}</p> : null}
        <ChoiceGroup<'no' | 'yes'>
          legend={copy.mixPathLegend}
          name="mix-path"
          vertical
          items={MOVE_ITEMS}
          value={form.moves ? 'yes' : 'no'}
          disabled={readOnly}
          onValueChange={(v) => set('moves', { moves: v === 'yes' })}
        />
        {!form.moves ? (
          <p className={HELP}>{copy.mixPathNoHelp}</p>
        ) : (
          <>
            {mixPathPassed(draft) ? <p className={HELP}>{slots.mixPathPassed(draft.mixPath!.byYear, draft.startCalendarYear)}</p> : null}
            <div role="group" aria-label={copy.mixPathTargetHeading} className="flex flex-col gap-3">
              <h3 className="text-body font-semibold text-stone-900">{copy.mixPathTargetHeading}</h3>
              {/* Three short boxes share one row, so on the phone the two years and their help stay over the footer. */}
              <DrawerFields className="grid-cols-3 gap-x-3 wide:grid-cols-3 wide:gap-x-6">
                {PARTS.map((p) => (
                  <WholeInput
                    key={p.key}
                    label={p.label}
                    value={form[p.key]}
                    invalidMessage={copy.mixPathPartInvalid}
                    readOnly={readOnly}
                    {...(check.fields.mix !== undefined ? { describedByIds: mixErrorId } : {})}
                    onCommit={(v) => set('mix', { [p.key]: v })}
                  />
                ))}
              </DrawerFields>
              {check.fields.mix !== undefined ? (
                <p id={mixErrorId} role="alert" className="flex items-start gap-1.5 text-label text-stone-900" data-mix-path-error="">
                  <CircleAlert size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
                  {check.fields.mix}
                </p>
              ) : null}
            </div>
            <DrawerFields>
              <WholeInput
                label={copy.mixPathByLabel}
                value={form.byYear}
                invalidMessage={copy.trayInvalidWhole}
                readOnly={readOnly}
                {...(check.fields.byYear !== undefined ? { error: check.fields.byYear } : {})}
                onCommit={(byYear) => set('byYear', { byYear })}
              />
              <WholeInput
                label={copy.mixPathFromLabel}
                description={slots.mixPathFromHelp(draft.startCalendarYear + 1)}
                value={form.fromYear}
                invalidMessage={copy.trayInvalidWhole}
                readOnly={readOnly}
                {...(check.fields.fromYear !== undefined ? { error: check.fields.fromYear } : {})}
                onCommit={(fromYear) => set('fromYear', { fromYear })}
              />
            </DrawerFields>
            <p className={HELP}>{copy.mixPathStepHelp}</p>
            <p className={HELP}>{copy.mixPathSalesHelp}</p>
          </>
        )}
        <p className={HELP}>{copy.mixPathFundHelp}</p>
        {form.moves ? <p className={HELP}>{slots.cashGrows(cashReturnWords())}</p> : null}
      </Fact>
    </ProfileDrawer>
  )
}
