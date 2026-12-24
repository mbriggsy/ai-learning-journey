/**
 * src/ui/screens/profile/drawers/LifeInsuranceDrawer.tsx: Goals' Life insurance drawer (`docs/plans/features/
 * life-insurance.md`). One section per person, on the care drawer's pattern: when the policy ends, what it pays, and whether
 * the other one gets the money (`lifeInsuranceFields.ts`). The frame is `ProfileDrawer.tsx`.
 */
import { useState } from 'react'
import { ChoiceGroup, DrawerFields, MoneyInput, Select, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { lateIn } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { buildLife, lifeFormFrom, lifeLinesForOne, lifePicks, lifePolicyNotes, type LifeField, type LifeForm, type LifePick, type LifePolicyForm } from './lifeInsuranceFields'
import { saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

const PAYS = [
  { value: 'yes', label: copy.profileYes },
  { value: 'no', label: copy.lifePaysNo },
] as const

const HELP = 'text-label text-stone-600'

export function LifeInsuranceDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const draft = model.getSnapshot().draft
  const [seed] = useState<LifeForm>(() => lifeFormFrom(draft))
  const edit = useDrawerEdit<LifeForm, LifeField>(seed, open)
  const { form, check, set } = edit
  const put = (i: 0 | 1, field: LifeField, change: Partial<LifePolicyForm>): void => {
    const next = { ...form.people[i], ...change }
    set(field, { people: i === 0 ? [next, form.people[1]] : [form.people[0], next] })
  }
  const late = lateIn(draft)
  if (late !== null) {
    // Nothing is asked, so there is nothing to save: the frame has no Save, as on a view-only tab.
    return (
      <ProfileDrawer open={open} title={copy.lifeName} icon={<ProfileIcon icon="life-insurance" />} readOnly isDirty={() => false} onSave={() => true} onClose={() => onClose()} onClosed={onClosed} finalFocus={finalFocus} {...(leaveAsk !== undefined ? { leaveAsk } : {})}>
        {lifeLinesForOne(draft, late).map((line) => (
          <p key={line} className="text-body text-stone-900" data-life-note="">
            {line}
          </p>
        ))}
      </ProfileDrawer>
    )
  }
  const err = (field: LifeField) => (check.fields[field] !== undefined ? { error: check.fields[field] } : {})
  return (
    <ProfileDrawer
      open={open}
      title={copy.lifeName}
      icon={<ProfileIcon icon="life-insurance" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildLife(d, edit.read()), () => null)
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <p className="text-body text-stone-900">{copy.lifeIntro}</p>
      <Fact stamp="lifeInsuranceByPerson">
        {([0, 1] as const).map((i) => {
          const policy = form.people[i]
          const who = tablePerson(draft, i, 0, 0)
          const { pick } = policy
          const notes = pick === 'none' ? [] : lifePolicyNotes(draft, i, { ends: pick, ...(policy.endsAtAge !== undefined ? { endsAtAge: policy.endsAtAge } : {}), paysOther: policy.paysOther }, null)
          return (
            <section key={i} className="flex flex-col gap-3" data-life-person={i}>
              <h3 className="text-body font-medium text-stone-900">{who.label}</h3>
              <DrawerFields>
                <Select<LifePick> label={copy.lifePolicyLabel} items={lifePicks(draft, i, pick)} value={pick} disabled={readOnly} onValueChange={(next) => put(i, `pick${i}`, { pick: next })} />
                {pick === 'age' ? (
                  <WholeInput label={slots.lifeAgeLabel(who.possessive)} value={policy.endsAtAge} invalidMessage={copy.trayInvalidWhole} readOnly={readOnly} {...err(`age${i}`)} onCommit={(endsAtAge) => put(i, `age${i}`, { endsAtAge })} />
                ) : null}
                {pick !== 'none' ? (
                  <>
                    <MoneyInput
                      label={copy.lifeAmountLabel}
                      description={pick === 'work' ? copy.lifeAmountHelpWork : copy.lifeAmountHelp}
                      value={policy.amount}
                      invalidMessage={copy.profileInvalidMoney}
                      readOnly={readOnly}
                      className="wide:col-span-2"
                      {...err(`amount${i}`)}
                      onCommit={(amount) => put(i, `amount${i}`, { amount })}
                    />
                    <ChoiceGroup<'yes' | 'no'>
                      legend={slots.lifePaysLegend(tablePerson(draft, i === 0 ? 1 : 0, 0, 0).mid)}
                      name={`life-pays-${i}`}
                      items={PAYS}
                      value={policy.paysOther === undefined ? null : policy.paysOther ? 'yes' : 'no'}
                      className="wide:col-span-2"
                      disabled={readOnly}
                      required
                      {...err(`pays${i}`)}
                      onValueChange={(v) => put(i, `pays${i}`, { paysOther: v === 'yes' })}
                    />
                  </>
                ) : null}
              </DrawerFields>
              {notes.map((line) => (
                <p key={line} className="text-body text-stone-900" data-life-note="">
                  {line}
                </p>
              ))}
            </section>
          )
        })}
      </Fact>
      <div className="flex flex-col gap-3 border-t border-stone-300 pt-6">
        {[copy.lifePremium, copy.lifeLands, copy.lifeTax, copy.lifePrices, copy.lifeOnePolicy].map((line) => (
          <p key={line} className={HELP}>
            {line}
          </p>
        ))}
        <HelpList lead={copy.lifeNotCountedLead} items={[copy.lifeNotCountedSecond, copy.lifeNotCountedCash, copy.lifeNotCountedInterest]} />
      </div>
    </ProfileDrawer>
  )
}
